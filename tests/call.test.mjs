// Call mode against a stand-in Claude runtime: tutor speaks, mic opens by itself,
// a pause sends the words, and typing works when the mic is refused.
import { launch, testPage, assert } from './util.mjs';

function fakeRuntime(mode) {
  window.__log = [];
  const log = s => window.__log.push(s);
  let fin, st, tst, starts = 0;
  const dictation = {
    start() { starts++; log('dict.start'); if (mode === 'blocked' && starts === 1) return Promise.reject({ code: 'not_allowed' }); setTimeout(() => st && st({ state: 'listening' }), 10); return Promise.resolve(); },
    stop() { log('dict.stop'); return new Promise(r => setTimeout(() => { st && st({ state: 'idle', reason: 'stopped' }); r(); }, 20)); },
    onFinal(f) { fin = f; }, onPartial() {}, onState(f) { st = f; },
  };
  window.__say = t => fin && fin({ text: t });
  const tts = { speak() { log('tts.speak'); tst && tst({ state: 'speaking' }); return new Promise(r => setTimeout(() => { tst && tst({ state: 'idle' }); r(); }, 150)); }, stop() { log('tts.stop'); }, onState(f) { tst = f; } };
  let n = 0;
  const sample = async msgs => { n++; log('sample:' + String(msgs[msgs.length - 1].content).slice(0, 24)); await new Promise(r => setTimeout(r, 40)); return { text: 'Reply ' + n + '. Your turn?' }; };
  sample.json = async () => ({}); sample.limits = async () => ({});
  window.claude = { use: x => Promise.resolve({ dictation, tts, sample }[x] || null) };
}

export default async function run() {
  for (const mode of ['ok', 'blocked']) {
    const b = await launch();
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    const pageErrors = []; p.on('pageerror', e => pageErrors.push(e.message));
    await p.addInitScript(fakeRuntime, mode);
    await p.goto(testPage()); await p.waitForTimeout(500);
    assert(await p.isVisible('#fab'), `[${mode}] talk button shows when Claude is available`);
    await p.click('#fab'); await p.waitForTimeout(400);
    if (mode === 'ok') {
      assert((await p.textContent('#cstate')).startsWith('Listening'), '[ok] mic opens by itself after the tutor speaks');
      await p.evaluate(() => window.__say('compound interest grows'));
      await p.waitForTimeout(2400);
      const log = await p.evaluate(() => window.__log.join(' | '));
      assert(log.includes('sample:compound interest grows'), '[ok] a pause sends what was said');
      assert((log.match(/dict.start/g) || []).length >= 2, '[ok] mic opens again after the next reply');
    } else {
      assert((await p.textContent('#cstate')).includes('needs a tap'), '[blocked] says a tap is needed when auto-start is refused');
      await p.click('#ckey'); await p.fill('#callI', 'typed answer'); await p.press('#callI', 'Enter'); await p.waitForTimeout(300);
      assert((await p.evaluate(() => window.__log.join('|'))).includes('sample:typed answer'), '[blocked] typing still works');
    }
    await p.keyboard.press('Escape'); await p.waitForTimeout(100);
    assert(!(await p.isVisible('#call')), `[${mode}] Escape ends the call`);
    assert(pageErrors.length === 0, `[${mode}] no page errors ` + pageErrors.join(' | '));
    await b.close();
  }
}
