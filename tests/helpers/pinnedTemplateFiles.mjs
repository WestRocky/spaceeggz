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
