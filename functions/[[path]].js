import { isPublicSpaPath } from "./_lib/spaRoutes.js";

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

async function servePrerendered(context, path, origin) {
  const assetPath = path === "/" ? "/index.html" : `${path}/index.html`;
  const prerendered = await context.env.ASSETS.fetch(new URL(assetPath, origin));
  if (prerendered.ok) return prerendered;
  return context.env.ASSETS.fetch(new URL("/index.html", origin));
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const path = normalizePath(url.pathname);

  if (path === "/command-hq") {
    return Response.redirect(new URL("/", url.origin), 302);
  }

  if (path.startsWith("/api/")) {
    return context.next();
  }

  if (isPublicSpaPath(path) || /^\/u\/[A-Za-z0-9._-]+$/.test(path)) {
    if (/^\/u\/[A-Za-z0-9._-]+$/.test(path)) {
      const shell = await context.env.ASSETS.fetch(new URL("/index.html", url.origin));
      return shell;
    }
    return servePrerendered(context, path, url.origin);
  }

  const asset = await context.env.ASSETS.fetch(context.request);
  if (asset.status !== 404) {
    return asset;
  }

  const notFound = await context.env.ASSETS.fetch(new URL("/404.html", url.origin));
  return notFoundResponse(await notFound.text());
}
