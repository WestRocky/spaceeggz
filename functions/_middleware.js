import { applySecurityHeaders } from './_lib/securityHeaders.js';

export async function onRequest(context) {
  const response = await context.next();
  return applySecurityHeaders(response, context.request);
}
