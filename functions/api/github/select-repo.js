import { assertSameOrigin, error, json, readJson } from '../../_lib/http.js';
import { getUserFromRequest } from '../../_lib/session.js';
import {
  getGithubConnection,
  githubAppConfig,
  listInstallationRepos
} from '../../_lib/githubApp.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    assertSameOrigin(request);
    if (!env.DB) return error('Database is not configured.', 500);
    if (!githubAppConfig(env).configured) return error('GitHub App is not configured.', 503);

    const user = await getUserFromRequest(env.DB, request);
    if (!user) return error('Not signed in.', 401);

    const connection = await getGithubConnection(env.DB, user.id);
    if (!connection || !connection.installation_id) {
      return error('Install the GitHub App before selecting a repository.', 400);
    }

    const body = await readJson(request);
    const repoFullName = String(body.repo_full_name || body.repoFullName || '').trim();
    if (!/^[^/\s]+\/[^/\s]+$/.test(repoFullName)) {
      return error('Choose a repository in owner/name form.', 400);
    }

    const repos = await listInstallationRepos(env, connection.installation_id, null);
    const match = repos.find((repo) => repo.full_name === repoFullName);
    if (!match) return error('That repository is not authorized for this installation.', 403);

    const now = new Date().toISOString();
    await env.DB.prepare(
      `UPDATE github_connections SET repo_full_name = ?, updated_at = ? WHERE user_id = ?`
    )
      .bind(repoFullName, now, user.id)
      .run();

    return json({ ok: true, repo_full_name: repoFullName });
  } catch (err) {
    const status = err.status || 500;
    return error(status === 500 ? 'Unable to select repository.' : err.message, status);
  }
}
