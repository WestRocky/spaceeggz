const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function validateEmail(email) {
  const value = normalizeEmail(email);
  if (!value || value.length > 254 || !EMAIL_RE.test(value)) {
    return { ok: false, error: 'Enter a valid email address.' };
  }
  return { ok: true, value };
}

export function validatePassword(password) {
  const value = String(password || '');
  if (value.length < 8) {
    return { ok: false, error: 'Password must be at least 8 characters.' };
  }
  if (value.length > 128) {
    return { ok: false, error: 'Password must be 128 characters or fewer.' };
  }
  return { ok: true, value };
}

export function validateDisplayName(displayName) {
  const value = String(displayName || '').trim();
  if (value.length < 1 || value.length > 40) {
    return { ok: false, error: 'Display name must be 1–40 characters.' };
  }
  return { ok: true, value };
}

export function validateProgressState(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    return { ok: false, error: 'Progress state must be a JSON object.' };
  }
  const encoded = JSON.stringify(state);
  if (encoded.length > 200_000) {
    return { ok: false, error: 'Progress payload is too large.' };
  }
  return { ok: true, value: state, encoded };
}
