// Packs must play as families: cover, its cards (with quizzes only on that pack), recap, teach, apply.
// Another pack may only start at a family boundary, except when the learner jumps on purpose.
import { launch, testPage, assert } from './util.mjs';

function violations(items) {
  let fam = null; const errs = [];
  items.forEach((it, i) => {
    if (it.k === 'cover') {
      if (fam && fam.open) {
        const resumed = items.slice(i + 1).some(x => x.k === 'cover' && x.pid === fam.pid);
        if (!resumed && items.length - i > 12) errs.push(`${i}: pack ${fam.pid} interrupted and never resumed`);
      }
      fam = { pid: it.pid, open: true }; return;
    }
    if (it.k === 'card' || it.k === 'quiz') {
      const p = it.id.replace(/-\d+$/, '');
      if (it.k === 'card' && (!fam || !fam.open)) errs.push(`${i}: card ${it.id} outside a pack`);
      if (fam && fam.open && p !== fam.pid) errs.push(`${i}: ${it.k} ${it.id} inside pack ${fam.pid}`);
      return;
    }
    if (it.k === 'recap') { if (!fam || fam.pid !== it.pid) errs.push(`${i}: recap mismatch`); else { fam.open = false; fam.tail = it.pid; } return; }
    if (it.k === 'teach' || it.k === 'apply') { if (!fam || fam.tail !== it.pid) errs.push(`${i}: ${it.k} mismatch ${it.pid}`); return; }
    if (['stage', 'done', 'warm'].includes(it.k) && fam && fam.open) errs.push(`${i}: ${it.k} inside pack ${fam.pid}`);
  });
  return errs;
}

export default async function run() {
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 400, height: 820 } });
  const pageErrors = []; p.on('pageerror', e => pageErrors.push(e.message));
  await p.goto(testPage()); await p.waitForTimeout(400);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const down = async n => {
    for (let i = 0; i < n; i++) {
      await p.keyboard.press('ArrowDown'); await p.waitForTimeout(350);
      const vis = await p.evaluate(() => { const f = document.querySelector('#feed'); const i = Math.round(f.scrollTop / f.clientHeight); const c = f.children[i]; return c && c.querySelector('.opt:not([disabled])') ? i : -1; });
      if (vis >= 0 && rnd() < 0.8) {
        const pick = Math.floor(rnd() * 3);
        await p.evaluate(([i, k]) => { const o = document.querySelector('#feed').children[i].querySelectorAll('.opt'); o[k % o.length].click(); }, [vis, pick]);
        await p.waitForTimeout(100);
      }
    }
  };
  const items = () => p.evaluate(() => window.__items());
  await down(4);
  await p.click('nav.tabs button[data-tab=learn]'); await p.waitForTimeout(200);
  await p.click('#plist [data-pid="ai"]'); await p.waitForTimeout(400);
  await down(12);
  await p.evaluate(() => window.__pp('startup', 'next')); await p.waitForTimeout(200);
  await down(40);
  let v = violations(await items()); assert(v.length === 0, 'packs stay together after a jump and a queued pack ' + v.slice(0, 3).join(' | '));
  await p.click('#lang'); await p.waitForTimeout(300); await down(15);
  v = violations(await items()); assert(v.length === 0, 'packs stay together after switching language ' + v.slice(0, 3).join(' | '));
  await p.reload(); await p.waitForTimeout(500); await down(25);
  v = violations(await items()); assert(v.length === 0, 'packs stay together after a reload ' + v.slice(0, 3).join(' | '));
  const seen = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('akili.v1')).srs).length);
  assert(seen > 0, `progress persists in the browser (${seen} ideas seen)`);
  assert(pageErrors.length === 0, 'no page errors ' + pageErrors.join(' | '));
  await b.close();
}
