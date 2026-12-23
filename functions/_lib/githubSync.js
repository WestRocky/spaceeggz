import { loadCapstone } from './capstone.js';
import { GITHUB_API, githubFetch, githubHeaders, mintInstallationToken } from './githubApp.js';
import { generateProofOfWorkFiles } from './proofOfWork.js';

function utf8ToBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

async function getRepo(token, repoFullName) {
  return githubFetch(`${GITHUB_API}/repos/${repoFullName}`, {
    headers: githubHeaders(token)
  });
}

async function getRef(token, repoFullName, branch) {
  return githubFetch(`${GITHUB_API}/repos/${repoFullName}/git/ref/heads/${encodeURIComponent(branch)}`, {
    headers: githubHeaders(token)
  });
}

async function createBlob(token, repoFullName, content) {
  const { ok, data, status } = await githubFetch(`${GITHUB_API}/repos/${repoFullName}/git/blobs`, {
    method: 'POST',
    headers: githubHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ content: utf8ToBase64(content), encoding: 'base64' })
  });
  if (!ok || !data || !data.sha) {
    throw Object.assign(new Error((data && data.message) || 'Unable to create blob'), { status: 502, githubStatus: status });
  }
  return data.sha;
}

async function putContentsFile(token, repoFullName, path, content, branch, sha) {
  const body = {
    message: `Add AgentBox proof of work: ${path}`,
    content: utf8ToBase64(content),
    branch
  };
  if (sha) body.sha = sha;
  const { ok, data, status } = await githubFetch(
    `${GITHUB_API}/repos/${repoFullName}/contents/${path.split('/').map(encodeURIComponent).join('/')}`,
    {
      method: 'PUT',
      headers: githubHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(body)
    }
  );
  if (!ok) {
    throw Object.assign(new Error((data && data.message) || `Unable to write ${path}`), {
      status: 502,
      githubStatus: status
    });
  }
  return data;
}

async function getContentSha(token, repoFullName, path, branch) {
  const { ok, data } = await githubFetch(
    `${GITHUB_API}/repos/${repoFullName}/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(branch)}`,
    { headers: githubHeaders(token) }
  );
  if (ok && data && data.sha) return data.sha;
  return null;
}

async function initializeEmptyRepo(token, repoFullName, files, branch) {
  let last = null;
  for (const [path, content] of Object.entries(files)) {
    last = await putContentsFile(token, repoFullName, path, content, branch);
  }
  const commitSha = last && last.commit && last.commit.sha;
  const commitUrl = last && last.commit && last.commit.html_url;
  return { commitSha, commitUrl };
}

async function commitToExistingRepo(token, repoFullName, files, branch, parentSha, baseTreeSha) {
  const tree = [];
  for (const [path, content] of Object.entries(files)) {
    const sha = await createBlob(token, repoFullName, content);
    tree.push({ path, mode: '100644', type: 'blob', sha });
  }

  const treeRes = await githubFetch(`${GITHUB_API}/repos/${repoFullName}/git/trees`, {
    method: 'POST',
    headers: githubHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ base_tree: baseTreeSha, tree })
  });
  if (!treeRes.ok || !treeRes.data || !treeRes.data.sha) {
    throw Object.assign(new Error((treeRes.data && treeRes.data.message) || 'Unable to create tree'), { status: 502 });
  }

  const commitRes = await githubFetch(`${GITHUB_API}/repos/${repoFullName}/git/commits`, {
    method: 'POST',
    headers: githubHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      message: 'Sync AgentBox proof of work from spaceeggz.com',
      tree: treeRes.data.sha,
      parents: [parentSha]
    })
  });
  if (!commitRes.ok || !commitRes.data || !commitRes.data.sha) {
    throw Object.assign(new Error((commitRes.data && commitRes.data.message) || 'Unable to create commit'), { status: 502 });
  }

  const updateRes = await githubFetch(
    `${GITHUB_API}/repos/${repoFullName}/git/refs/heads/${encodeURIComponent(branch)}`,
    {
      method: 'PATCH',
      headers: githubHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ sha: commitRes.data.sha })
    }
  );
  if (!updateRes.ok) {
    throw Object.assign(new Error((updateRes.data && updateRes.data.message) || 'Unable to update branch'), { status: 502 });
  }

  return {
    commitSha: commitRes.data.sha,
    commitUrl: commitRes.data.html_url || `https://github.com/${repoFullName}/commit/${commitRes.data.sha}`
  };
}

export async function syncProofOfWork({ env, db, user, connection, state, progressUpdatedAt, capstone }) {
  if (!connection || !connection.installation_id || !connection.repo_full_name) {
    throw Object.assign(new Error('Install the GitHub App on a repository before syncing.'), { status: 400 });
  }

  const token = await mintInstallationToken(env, connection.installation_id, connection.repo_full_name);
  const repoRes = await getRepo(token, connection.repo_full_name);
  if (!repoRes.ok) {
    throw Object.assign(new Error((repoRes.data && repoRes.data.message) || 'Unable to read the selected repository.'), {
      status: 502
    });
  }

  const branch = repoRes.data.default_branch || 'main';
  let capstoneData = capstone;
  if (capstoneData === undefined) {
    try {
      const loaded = await loadCapstone(db, user.id);
      capstoneData = loaded.capstone;
    } catch {
      capstoneData = null;
    }
  }

  const { files } = generateProofOfWorkFiles(state || {}, {
    displayName: user.displayName,
    githubLogin: connection.github_login,
    progressUpdatedAt,
    capstone: capstoneData
  });

  const refRes = await getRef(token, connection.repo_full_name, branch);
  let result;
  if (!refRes.ok) {
    result = await initializeEmptyRepo(token, connection.repo_full_name, files, branch);
  } else {
    const parentSha = refRes.data.object && refRes.data.object.sha;
    const commitRes = await githubFetch(`${GITHUB_API}/repos/${connection.repo_full_name}/git/commits/${parentSha}`, {
      headers: githubHeaders(token)
    });
    const baseTreeSha = commitRes.data && commitRes.data.tree && commitRes.data.tree.sha;
    if (!parentSha || !baseTreeSha) {
      // Fall back to Contents API updates if the Git Data API cannot see a tree yet.
      let last = null;
      for (const [path, content] of Object.entries(files)) {
        const existingSha = await getContentSha(token, connection.repo_full_name, path, branch);
        last = await putContentsFile(token, connection.repo_full_name, path, content, branch, existingSha);
      }
      result = {
        commitSha: last && last.commit && last.commit.sha,
        commitUrl: last && last.commit && last.commit.html_url
      };
    } else {
      result = await commitToExistingRepo(
        token,
        connection.repo_full_name,
        files,
        branch,
        parentSha,
        baseTreeSha
      );
    }
  }

  const now = new Date().toISOString();
  await db
    .prepare(
      `UPDATE github_connections
       SET last_synced_at = ?, last_commit_sha = ?, last_commit_url = ?, updated_at = ?
       WHERE user_id = ?`
    )
    .bind(now, result.commitSha || null, result.commitUrl || null, now, user.id)
    .run();

  return {
    ok: true,
    repoFullName: connection.repo_full_name,
    lastSyncedAt: now,
    lastCommitSha: result.commitSha || null,
    lastCommitUrl: result.commitUrl || null,
    files: Object.keys(files)
  };
}

export async function maybeAutoSync(env, db, user) {
  try {
    const connection = await db.prepare('SELECT * FROM github_connections WHERE user_id = ?').bind(user.id).first();
    if (!connection || !connection.auto_sync || !connection.installation_id || !connection.repo_full_name) {
      return null;
    }
    const row = await db.prepare('SELECT state_json, updated_at FROM progress WHERE user_id = ?').bind(user.id).first();
    let state = {};
    if (row && row.state_json) {
      try {
        state = JSON.parse(row.state_json);
      } catch {
        state = {};
      }
    }
    let capstone = null;
    try {
      capstone = (await loadCapstone(db, user.id)).capstone;
    } catch {
      capstone = null;
    }
    return await syncProofOfWork({
      env,
      db,
      user,
      connection,
      state,
      progressUpdatedAt: row ? row.updated_at : null,
      capstone
    });
  } catch (err) {
    console.error('auto sync failed', err);
    return null;
  }
}
