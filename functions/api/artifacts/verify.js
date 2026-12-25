import { checkGithubReachability, checkPassingCiRun, validateVerifiedArtifactUrl } from '../../_lib/artifacts.js';
import { assertSameOrigin, error, json, readJson } from '../../_lib/http.js';

export async function onRequestPost(context) {
  const { request } = context;
  try {
    assertSameOrigin(request);
    const body = await readJson(request, 8_000);
    const checked = validateVerifiedArtifactUrl(body.url);
    if (!checked.ok) return error(checked.error, 400);

    const live = checked.type === 'workflow'
      ? await checkPassingCiRun(checked.apiUrl)
      : await checkGithubReachability(checked.apiUrl);
    if (!live.ok) return error(live.error, live.status === 404 ? 404 : live.status);

    return json({
      ok: true,
      status: 'verified',
      url: checked.url,
      type: checked.type,
      verifiedAt: new Date().toISOString()
    });
  } catch (err) {
    const status = err.status || 500;
    return error(status === 500 ? 'Unable to verify artifact.' : err.message, status);
  }
}
