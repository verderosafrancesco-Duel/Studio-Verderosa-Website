import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

// npm can't install into this Google Drive folder, so puppeteer-core lives on local disk.
// Falls back to a project-local install if one is ever present.
const CANDIDATES = [
  'puppeteer',
  'puppeteer-core',
  'C:/Users/verde/.claude-tools/puppeteer/node_modules/puppeteer-core',
];
let puppeteer;
for (const c of CANDIDATES) {
  try { puppeteer = require(c); break; } catch {}
}
if (!puppeteer) throw new Error(`Could not resolve puppeteer. Tried:\n  ${CANDIDATES.join('\n  ')}`);

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS_DIR = path.join(__dirname, 'temporary screenshots');

if (!fs.existsSync(SHOTS_DIR)) fs.mkdirSync(SHOTS_DIR, { recursive: true });

// Find next screenshot number
const existing = fs.readdirSync(SHOTS_DIR).filter(f => f.startsWith('screenshot-'));
let maxN = 0;
for (const f of existing) {
  const m = f.match(/^screenshot-(\d+)/);
  if (m) maxN = Math.max(maxN, parseInt(m[1], 10));
}
const n = maxN + 1;

const url = process.argv[2] || 'http://localhost:3000';
const label = process.argv[3] ? `-${process.argv[3]}` : '';
const outFile = path.join(SHOTS_DIR, `screenshot-${n}${label}.png`);

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
await new Promise(r => setTimeout(r, 800)); // let fonts/animations settle

const full = process.argv[4] !== 'viewport';
await page.screenshot({ path: outFile, fullPage: full });
await browser.close();

console.log(`Screenshot saved: ${outFile}`);
