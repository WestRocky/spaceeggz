/**
 * Read-only BUILDER-03 practice CI verification.
 * Thin wrapper around the shared Builder CI verifier.
 */

import { verifyBuilderCiRun } from './builderCiVerify.js';

export async function verifyBuilder03Run(body, env, request, fetchImpl = fetch) {
  return verifyBuilderCiRun({ ...(body || {}), lessonId: 'builder-03' }, env, request, fetchImpl);
}
