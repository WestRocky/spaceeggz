import {
  getGithubConnection,
  getInstallation,
  githubAppConfig,
  installationBelongsToGithubUser,
  listInstallationRepos,
  pickDefaultRepo
} from '../../../_lib/githubApp.js';
import { getUserFromRequest } from '../../../_lib/session.js';

function redirect(location) {
  return new Response(null, {
    status: 302,
    headers: { Location: location, 'Cache-Control': 'no-store' }
  });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const origin = new URL(request.url).origin;
  const fail = (reason) => redirect(`${origin}/?github=${encodeURIComponent(reason)}`);

  try {
    const cfg = githubAppConfig(env);
    if (!cfg.configured) return fail('unconfigured');
    if (!env.DB) return fail('error');

    const user = await getUserFromRequest(env.DB, request);
    if (!user) return fail('signin');

    const connection = await getGithubConnection(env.DB, user.id);
    if (!connection) return fail('link');

    const url = new URL(request.url);
    const installationId = url.searchParams.get('installation_id');
    const setupAction = url.searchParams.get('setup_action') || 'install';
    if (setupAction === 'request') return fail('install-requested');
    if (!installationId) return fail('install');

    const installationRes = await getInstallation(env, installationId);
    if (!installationRes.ok) return fail('install');
    if (!installationBelongsToGithubUser(installationRes.data, connection.github_user_id, connection.github_login)) {
      return fail('install-mismatch');
    }

    const repos = await listInstallationRepos(env, installationId, null);
    const selected = pickDefaultRepo(repos);
    const now = new Date().toISOString();
    await env.DB.prepare(
      `UPDATE github_connections
       SET installation_id = ?, repo_full_name = ?, updated_at = ?
       WHERE user_id = ?`
    )
      .bind(installationId, selected ? selected.full_name : connection.repo_full_name, now, user.id)
      .run();

    return redirect(`${origin}/?github=installed`);
  } catch (err) {
    console.error('github install callback failed', err);
    return fail('error');
  }
}
