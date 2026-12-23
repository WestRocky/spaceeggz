import { githubAppConfig } from '../../../_lib/githubApp.js';
import {
  buildAuthorizeUrl,
  createOauthState,
  oauthStateCookieHeader
} from '../../../_lib/githubOauth.js';
import { getUserFromRequest } from '../../../_lib/session.js';

function redirect(location, extraHeaders = {}) {
  return new Response(null, {
    status: 302,
    headers: { Location: location, 'Cache-Control': 'no-store', ...extraHeaders }
  });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const cfg = githubAppConfig(env);
  const origin = new URL(request.url).origin;
  if (!cfg.configured) {
    return redirect(`${origin}/?github=unconfigured`);
  }

  const url = new URL(request.url);
  let intent = url.searchParams.get('intent') === 'link' ? 'link' : 'login';
  if (intent === 'link') {
    if (!env.DB) return redirect(`${origin}/?github=error`);
    const user = await getUserFromRequest(env.DB, request);
    if (!user) return redirect(`${origin}/?github=signin`);
  }

  const state = createOauthState(intent);
  return redirect(buildAuthorizeUrl(request, env, state.nonce), {
    'Set-Cookie': oauthStateCookieHeader(state.cookieValue, request)
  });
}
