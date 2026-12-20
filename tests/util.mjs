// Shared helpers for the browser tests. The page is copied with two test hooks added,
// so the tests can read the feed's item list and queue packs, without changing index.html.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export function testPage() {
  const src = readFileSync(join(root, 'index.html'), 'utf8');
  const hook = 'window.__pp=(a,b)=>playPack(a,b);window.__items=()=>items;function playPack(pid,mode){';
  const out = src.replace(/^function playPack\(pid,mode\)\{/m, hook);
  if (out === src) throw new Error('test hook not inserted: playPack signature changed');
  const dir = mkdtempSync(join(tmpdir(), 'akili-'));
  const file = join(dir, 'index.html');
  writeFileSync(file, out);
  return 'file://' + file;
}

export async function launch() {
  return chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
}

export function assert(ok, msg) {
  if (!ok) throw new Error(msg);
  console.log('  ok:', msg);
}
