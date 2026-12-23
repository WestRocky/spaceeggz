import { error, json } from '../../_lib/http.js';
import { getUserFromRequest } from '../../_lib/session.js';
import {
  getGithubConnection,
  githubAppConfig,
  installUrl,
  listInstallationRepos
} from '../../_lib/githubApp.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  try {
    const cfg = githubAppConfig(env);
    const payload = {
      configured: cfg.configured,
      signedIn: false,
      linked: false,
      github_login: null,
      github_avatar_url: null,
      installation_id: null,
      repo_full_name: null,
      repos: [],
      auto_sync: false,
      last_synced_at: null,
      last_commit_sha: null,
      last_commit_url: null,
      install_url: cfg.configured ? installUrl(cfg.slug) : null
    };

    if (!env.DB) return json(payload);

    const user = await getUserFromRequest(env.DB, request);
    if (!user) return json(payload);
    payload.signedIn = true;

    const connection = await getGithubConnection(env.DB, user.id);
    if (!connection) return json(payload);

    payload.linked = true;
    payload.github_login = connection.github_login;
    payload.github_avatar_url = connection.github_avatar_url;
    payload.installation_id = connection.installation_id;
    payload.repo_full_name = connection.repo_full_name;
    payload.auto_sync = !!connection.auto_sync;
    payload.last_synced_at = connection.last_synced_at;
    payload.last_commit_sha = connection.last_commit_sha;
    payload.last_commit_url = connection.last_commit_url;

    if (cfg.configured && connection.installation_id) {
      try {
        payload.repos = await listInstallationRepos(
          env,
          connection.installation_id,
          connection.repo_full_name
        );
      } catch (err) {
        console.error('unable to list installation repos', err);
        payload.repos = [];
      }
    }

    return json(payload);
  } catch (err) {
    console.error('github status failed', err);
    return error('Unable to load GitHub status.', 500);
  }
}
