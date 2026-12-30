import { isPublicSpaPath } from "./_lib/spaRoutes.js";

function normalizePath(pathname) {
  const path = String(pathname || "/").replace(/\/+$/, "");
  return path || "/";
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const path = normalizePath(url.pathname);

  if (path.startsWith("/api/")) {
    return context.next();
  }

  if (isPublicSpaPath(path)) {
    const assetPath = path === "/" ? "/index.html" : `${path}/index.html`;
    const prerendered = await context.env.ASSETS.fetch(new URL(assetPath, url.origin));
    if (prerendered.ok) return prerendered;
    return context.env.ASSETS.fetch(new URL("/index.html", url.origin));
  }

  const notFound = await context.env.ASSETS.fetch(new URL("/404.html", url.origin));
  const body = await notFound.text();
  return new Response(body, {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=0, must-revalidate"
    }
  });
}
