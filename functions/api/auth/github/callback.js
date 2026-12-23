import { githubAppConfig } from '../../../_lib/githubApp.js';
import {
  clearOauthStateCookieHeader,
  exchangeOauthCode,
  fetchGithubIdentity,
  readOauthState,
  resolveGithubLogin
} from '../../../_lib/githubOauth.js';
import { createSession, getUserFromRequest, sessionCookieHeader } from '../../../_lib/session.js';

function redirectWithCookies(location, cookies) {
  const headers = new Headers({
    Location: location,
    'Cache-Control': 'no-store'
  });
  for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  return new Response(null, { status: 302, headers });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const origin = new URL(request.url).origin;
  const fail = (reason) =>
    redirectWithCookies(`${origin}/?github=${encodeURIComponent(reason)}`, [
      clearOauthStateCookieHeader(request)
    ]);

  try {
    const cfg = githubAppConfig(env);
    if (!cfg.configured) return fail('unconfigured');
    if (!env.DB) return fail('error');

    const url = new URL(request.url);
    if (url.searchParams.get('error')) return fail('denied');

    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const stored = readOauthState(request);
    if (!code || !state || !stored.nonce || state !== stored.nonce) {
      return fail('state');
    }

    const accessToken = await exchangeOauthCode(request, env, code);
    const identity = await fetchGithubIdentity(accessToken);
    const currentUser = await getUserFromRequest(env.DB, request);
    const user = await resolveGithubLogin(env.DB, identity, currentUser, stored.intent);
    const session = await createSession(env.DB, user.id);

    return redirectWithCookies(`${origin}/?github=${stored.intent === 'link' ? 'linked' : 'signed-in'}`, [
      sessionCookieHeader(session.token, request),
      clearOauthStateCookieHeader(request)
    ]);
  } catch (err) {
    console.error('github oauth callback failed', err);
    const reason = err.status === 409 ? 'conflict' : 'error';
    return fail(reason);
  }
}
