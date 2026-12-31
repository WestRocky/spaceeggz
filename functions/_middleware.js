import { applySecurityHeaders } from './_lib/securityHeaders.js';

export async function onRequest(context) {
  const response = await context.next();
  try {
    return applySecurityHeaders(response, context.request);
  } catch (_) {
    return response;
  }
}
