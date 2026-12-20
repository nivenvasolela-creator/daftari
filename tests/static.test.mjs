// The page must stay a single file with no third-party requests: no web fonts, CDNs or trackers.
import { readFileSync } from 'node:fs';
import { assert } from './util.mjs';

export default async function run() {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert(!/fonts\.googleapis|fonts\.gstatic/.test(html), 'no Google Fonts');
  assert(!/<script[^>]+src=/i.test(html), 'no external scripts');
  assert(!/<link[^>]+href=["']https?:/i.test(html), 'no external stylesheets');
  assert(!/AIza[0-9A-Za-z_-]{20,}|sk-ant-[0-9A-Za-z_-]{10,}/.test(html), 'no API keys in the page');
}
