import { json } from '../../_lib/http.js';
import { githubAppConfig } from '../../_lib/githubApp.js';
import { emailBindingReady } from '../../_lib/passwordReset.js';

export async function onRequestGet(context) {
  const { env } = context;
  const github = githubAppConfig(env);
  return json({
    githubConfigured: github.configured === true,
    emailResetAvailable: emailBindingReady(env),
    githubSignIn: github.configured === true
      ? 'GitHub sign-in is available on this deployment.'
      : 'GitHub sign-in is unavailable on this deployment. Email and password still work.',
    passwordReset: emailBindingReady(env)
      ? 'Self-serve password reset is available when outbound email is bound.'
      : 'Self-serve password reset is not live yet. Email security@spaceeggz.com from the registered address.'
  });
}
