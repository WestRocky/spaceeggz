import { isPublicSpaPath } from "./_lib/spaRoutes.js";
import { loadPublicProfileGate } from "./_lib/publicProfile.js";

function normalizePath(pathname) {
  const path = String(pathname || "/").replace(/\/+$/, "");
  return path || "/";
}

function notFoundResponse(body) {
  return new Response(body, {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=0, must-revalidate"
    }
  });
}

function injectRobotsMeta(html) {
  const tag = '<meta name="robots" content="noindex,nofollow">';
  if (/<meta\s+name=["']robots["'][^>]*>/i.test(html)) {
    return html.replace(/<meta\s+name=["']robots["'][^>]*>/i, tag);
  }
  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head[^>]*>/i, (open) => `${open}\n  ${tag}`);
  }
  return `${tag}${html}`;
}

async function htmlFromAsset(asset, { status, noindex }) {
  const html = noindex ? injectRobotsMeta(await asset.text()) : await asset.text();
  const headers = new Headers(asset.headers);
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("cache-control", "public, max-age=0, must-revalidate");
  if (noindex) headers.set("X-Robots-Tag", "noindex, nofollow");
  else headers.delete("X-Robots-Tag");
  return new Response(html, { status, headers });
}

async function serveNotFound(context, origin, status = 404) {
  const notFound = await context.env.ASSETS.fetch(new URL("/404.html", origin));
  return htmlFromAsset(notFound, { status, noindex: true });
}

async function servePrerendered(context, path, origin) {
  const assetPath = path === "/" ? "/index.html" : `${path}/index.html`;
  const prerendered = await context.env.ASSETS.fetch(new URL(assetPath, origin));
  if (prerendered.ok) return prerendered;
  return context.env.ASSETS.fetch(new URL("/index.html", origin));
}

async function servePublicProfile(context, path, origin) {
  const handle = path.slice(3);
  if (!context.env.DB) {
    return serveNotFound(context, origin, 503);
  }
  let gate;
  try {
    gate = await loadPublicProfileGate(context.env.DB, handle);
  } catch {
    return serveNotFound(context, origin, 503);
  }
  if (!gate) {
    return serveNotFound(context, origin, 404);
  }
  const shell = await context.env.ASSETS.fetch(new URL("/index.html", origin));
  return htmlFromAsset(shell, { status: 200, noindex: gate.allowIndex !== true });
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const path = normalizePath(url.pathname);

  if (path === "/command-hq") {
    return Response.redirect(new URL("/", url.origin), 302);
  }

  const authRedirects = {
    "/login": "/?auth=login",
    "/signin": "/?auth=login",
    "/sign-in": "/?auth=login",
    "/signup": "/?auth=signup",
    "/register": "/?auth=signup",
    "/account": "/?auth=account"
  };
  if (authRedirects[path]) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: new URL(authRedirects[path], url.origin).toString(),
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow"
      }
    });
  }

  if (path.startsWith("/api/")) {
    return context.next();
  }

  if (/^\/u\/[A-Za-z0-9._-]+$/.test(path)) {
    return servePublicProfile(context, path, url.origin);
  }

  if (isPublicSpaPath(path)) {
    return servePrerendered(context, path, url.origin);
  }

  const asset = await context.env.ASSETS.fetch(context.request);
  if (asset.status !== 404) {
    return asset;
  }

  const notFound = await context.env.ASSETS.fetch(new URL("/404.html", url.origin));
  return notFoundResponse(await notFound.text());
}
