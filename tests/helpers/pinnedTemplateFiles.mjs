import { readFileSync } from 'node:fs';

export function pinnedTemplateText(gate, href) {
  const files = Array.isArray(gate && gate.pinnedFiles) ? [...gate.pinnedFiles] : [];
  files.sort((a, b) => String(b.path).length - String(a.path).length);
  for (const file of files) {
    if (String(href).includes(`/contents/${file.path}`)) {
      return readFileSync(file.templatePath, 'utf8');
    }
  }
  return null;
}

export function cleanTemplateTree(gate, extraEntries = []) {
  const paths = new Set([gate.workflow, 'README.md']);
  for (const file of gate.pinnedFiles || []) paths.add(file.path);
  for (const file of gate.implementationFiles || []) paths.add(file.path);
  for (const path of gate.layoutFiles || []) paths.add(path);
  const tree = [...paths].sort().map((path) => ({
    path,
    mode: '100644',
    type: 'blob',
    sha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
  }));
  return {
    sha: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
    truncated: false,
    tree: [...tree, ...extraEntries]
  };
}

export function templateTreeResponse(gate, href, extra = {}) {
  if (!String(href).includes('/git/trees/')) return null;
  if (extra.treeError) return new Response('tree fetch failed', { status: extra.treeError });
  const body = extra.treeBody || cleanTemplateTree(gate, extra.extraEntries || []);
  return new Response(JSON.stringify(body), { status: 200 });
}
