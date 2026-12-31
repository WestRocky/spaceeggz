export const CONTENT_SECURITY_POLICY = "frame-ancestors 'none'";
export const PERMISSIONS_POLICY = [
  'camera=()',
  'microphone=()',
  'geolocation=()',
  'payment=()',
  'usb=()',
  'display-capture=()',
  'accelerometer=()',
  'gyroscope=()',
  'magnetometer=()',
  'midi=()',
  'bluetooth=()',
  'serial=()',
  'hid=()',
  'autoplay=()',
  'fullscreen=()',
  'picture-in-picture=()',
  'document-domain=()'
].join(', ');
export const HSTS_VALUE = 'max-age=31536000';
export const FRAME_OPTIONS = 'DENY';
export const CONTENT_TYPE_OPTIONS = 'nosniff';
export const REFERRER_POLICY = 'strict-origin-when-cross-origin';

const CORS_HEADERS = [
  'Access-Control-Allow-Origin',
  'Access-Control-Allow-Credentials',
  'Access-Control-Allow-Methods',
  'Access-Control-Allow-Headers',
  'Access-Control-Expose-Headers',
  'Access-Control-Max-Age'
];

function requestIsHttps(request) {
  const url = new URL(request.url);
  if (url.protocol === 'https:') return true;
  const forwarded = String(request.headers.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  if (forwarded === 'https') return true;
  const visitor = String(request.headers.get('cf-visitor') || '');
  return /"scheme"\s*:\s*"https"/i.test(visitor);
}

export function applySecurityHeaders(response, request) {
  const headers = new Headers(response.headers);
  for (const name of CORS_HEADERS) headers.delete(name);

  headers.set('X-Content-Type-Options', CONTENT_TYPE_OPTIONS);
  headers.set('Referrer-Policy', REFERRER_POLICY);
  headers.set('X-Frame-Options', FRAME_OPTIONS);
  headers.set('Content-Security-Policy', CONTENT_SECURITY_POLICY);
  headers.set('Permissions-Policy', PERMISSIONS_POLICY);

  if (requestIsHttps(request)) {
    headers.set('Strict-Transport-Security', HSTS_VALUE);
  } else {
    headers.delete('Strict-Transport-Security');
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
