/**
 * Post-build generator: emits static standalone /templates/<id>/index.html files
 * into client/dist/templates/ for all 108 templates after vite build finishes,
 * preserving handcrafted overrides in client/public/templates/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WEBSITE_TEMPLATES } from '../src/data/templatesCatalog.js';
import { renderTemplateHtml } from '../src/templates/renderTemplateHtml.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientRoot = path.resolve(__dirname, '..');
const publicTemplatesDir = path.join(clientRoot, 'public', 'templates');
const distTemplatesDir = path.join(clientRoot, 'dist', 'templates');

fs.mkdirSync(distTemplatesDir, { recursive: true });

let generatedCount = 0;
let preservedCount = 0;

for (const tpl of WEBSITE_TEMPLATES) {
  const customPublicPath = path.join(publicTemplatesDir, tpl.id, 'index.html');
  const outDir = path.join(distTemplatesDir, tpl.id);
  const outFile = path.join(outDir, 'index.html');
  fs.mkdirSync(outDir, { recursive: true });

  if (fs.existsSync(customPublicPath)) {
    fs.copyFileSync(customPublicPath, outFile);
    preservedCount += 1;
  } else {
    fs.writeFileSync(outFile, renderTemplateHtml(tpl), 'utf8');
    generatedCount += 1;
  }
}

console.log(
  `[templates] Emitted ${WEBSITE_TEMPLATES.length} standalone demos into dist/templates/ (${preservedCount} handcrafted, ${generatedCount} generated).`
);
