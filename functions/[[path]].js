import { isPublicSpaPath } from "./_lib/spaRoutes.js";
import { loadPublicProfileGate } from "./_lib/publicProfile.js";

const ALIAS_REDIRECTS = {
  "/rooms": "/learning-path",
  "/tracker": "/ops-tracker",
  "/badges": "/field-manual",
  "/codex": "/field-manual",
  "/primer": "/foundations"
};

function normalizePath(pathname) {
  const path = String(pathname || "/").replace(/\/+$/, "");
  return path || "/";
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

function upsertHeadTag(html, pattern, tag) {
  if (pattern.test(html)) return html.replace(pattern, tag);
  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head[^>]*>/i, (open) => `${open}\n  ${tag}`);
  }
  return `${tag}${html}`;
}

function applyHeadMeta(html, { title, description, canonical }) {
  const safeTitle = escapeAttr(title);
  const safeDescription = escapeAttr(description);
  const safeCanonical = escapeAttr(canonical);
  let out = html;
  out = upsertHeadTag(out, /<title>[^<]*<\/title>/, `<title>${safeTitle}</title>`);
  out = upsertHeadTag(
    out,
    /<meta\s+name=["']description["'][^>]*>/i,
    `<meta name="description" content="${safeDescription}" />`
  );
  out = upsertHeadTag(
    out,
    /<link\s+rel=["']canonical["'][^>]*>/i,
    `<link rel="canonical" href="${safeCanonical}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+property=["']og:title["'][^>]*>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+property=["']og:description["'][^>]*>/i,
    `<meta property="og:description" content="${safeDescription}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+property=["']og:url["'][^>]*>/i,
    `<meta property="og:url" content="${safeCanonical}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+name=["']twitter:title["'][^>]*>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+name=["']twitter:description["'][^>]*>/i,
    `<meta name="twitter:description" content="${safeDescription}" />`
  );
  return out;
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

async function htmlFromAsset(asset, { status, noindex, meta }) {
  let html = await asset.text();
  if (meta) html = applyHeadMeta(html, meta);
  if (noindex) html = injectRobotsMeta(html);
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
  return serveNotFound(context, origin, 404);
}

function appShellMeta(path) {
  if (path === "/ops-tracker") {
    return {
      title: "Ops Tracker — SpaceEggz",
      description: "Local practice tracker for SpaceEggz rooms. Completions here are not hiring evidence.",
      canonical: "https://spaceeggz.com/ops-tracker"
    };
  }
  if (path === "/operator/me") {
    return {
      title: "Local practice dossier — SpaceEggz",
      description: "Local practice dossier for this browser. It is not a public profile and not hiring evidence.",
      canonical: "https://spaceeggz.com/operator/me"
    };
  }
  const operator = path.match(/^\/operator\/([A-Za-z0-9._-]+)$/);
  if (operator && operator[1] !== "reference") {
    return {
      title: "Operator dossier — SpaceEggz",
      description: "SpaceEggz operator dossier. Public learner records live at /u/<handle> when published.",
      canonical: `https://spaceeggz.com${path}`
    };
  }
  return null;
}

async function serveAppShell(context, path, origin, { noindex = true } = {}) {
  const prerendered = await context.env.ASSETS.fetch(new URL(`${path}/index.html`, origin));
  if (prerendered.ok) {
    if (!noindex) return prerendered;
    return htmlFromAsset(prerendered, { status: 200, noindex: true });
  }
  const shell = await context.env.ASSETS.fetch(new URL("/index.html", origin));
  const meta = appShellMeta(path);
  if (!meta) return serveNotFound(context, origin, 404);
  return htmlFromAsset(shell, { status: 200, noindex, meta });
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
  return htmlFromAsset(shell, {
    status: 200,
    noindex: gate.allowIndex !== true,
    meta: {
      title: `${gate.handle} — SpaceEggz`,
      description: "Public SpaceEggz completion record. This page lists server-verified completions only.",
      canonical: `https://spaceeggz.com/u/${gate.handle}`
    }
  });
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const path = normalizePath(url.pathname);

  if (path.startsWith("/api/")) {
    return context.next();
  }

  if (path === "/command-hq") {
    return Response.redirect(new URL("/", url.origin), 302);
  }

  if (ALIAS_REDIRECTS[path]) {
    return Response.redirect(new URL(ALIAS_REDIRECTS[path], url.origin), 301);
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

  if (url.pathname.length > 1 && /\/+$/.test(url.pathname)) {
    const dest = new URL(url);
    dest.pathname = path;
    return Response.redirect(dest, 301);
  }

  if (/^\/u\/[A-Za-z0-9._-]+$/.test(path)) {
    return servePublicProfile(context, path, url.origin);
  }

  if (path === "/ops-tracker" || path === "/operator/me" || (/^\/operator\/[A-Za-z0-9._-]+$/.test(path) && path !== "/operator/reference")) {
    return serveAppShell(context, path, url.origin, { noindex: true });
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
