import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../apps/web/dist');

const BUDGET_GZIP_KB = 500;

if (!fs.existsSync(distDir)) {
  console.error('Dist directory not found. Run build first.');
  process.exit(1);
}

function getGzipSize(filePath) {
  const content = fs.readFileSync(filePath);
  return zlib.gzipSync(content).length;
}

const files = fs.readdirSync(path.join(distDir, 'assets'));
const jsFiles = files.filter(f => f.endsWith('.js'));

let initialJsSize = 0;
let hasPdfInMain = false;
let hasZipInMain = false;

// We assume the main entry point is the one starting with 'index-' or just the largest if not sure.
// Vite usually names it index-[hash].js
const mainJsFile = jsFiles.find(f => f.startsWith('index-'));

if (!mainJsFile) {
  console.error('Could not find main index JS file.');
  process.exit(1);
}

initialJsSize = getGzipSize(path.join(distDir, 'assets', mainJsFile));

const mainContent = fs.readFileSync(path.join(distDir, 'assets', mainJsFile), 'utf-8');

// Rough check for pdf-lib and jszip presence in main chunk
if (mainContent.includes('pdf-lib') || mainContent.includes('PDFDocument')) {
  hasPdfInMain = true;
}
if (mainContent.includes('jszip') || mainContent.includes('JSZip')) {
  hasZipInMain = true;
}

console.log(`Main JS file: ${mainJsFile}`);
console.log(`Gzip size: ${(initialJsSize / 1024).toFixed(2)} KB`);
console.log(`Budget: ${BUDGET_GZIP_KB} KB`);

let failed = false;

if (initialJsSize > BUDGET_GZIP_KB * 1024) {
  console.error('❌ FAILED: Main JS gzip size exceeds budget!');
  failed = true;
} else {
  console.log('✅ Main JS size within budget.');
}

if (hasPdfInMain) {
  console.error('❌ FAILED: pdf-lib found in main chunk!');
  failed = true;
} else {
  console.log('✅ pdf-lib not in main chunk.');
}

if (hasZipInMain) {
  console.error('❌ FAILED: jszip found in main chunk!');
  failed = true;
} else {
  console.log('✅ jszip not in main chunk.');
}

if (failed) {
  process.exit(1);
}
