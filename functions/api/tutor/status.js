import { json } from '../../_lib/http.js';

export async function onRequestGet(context) {
  return json({ configured: Boolean(context.env && context.env.AI) });
}
