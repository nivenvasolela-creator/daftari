// Tutor memory and daily brief against a stand-in Claude runtime with web search.
import { launch, testPage, assert } from './util.mjs';

function fakeRuntime() {
  window.__prompts = [];
  const card = (i) => ({ c: 0, cf: 'high',
    en: { t: 'Policy rate ' + i, b: 'On 18 December the central bank held its policy rate, which shows how rates steer borrowing costs for banks and households across the economy this month.', a: 'Like a tap that sets how fast money flows to everyone.', w: 'Your loan and savings rates follow it within months.', q: 'What does a rate hold do?', o: ['Keeps borrowing costs steady', 'Prints money', 'Cuts taxes'] },
    sw: { t: 'Riba ya sera ' + i, b: 'Tarehe 18 Desemba benki kuu ilibakiza riba ya sera, ikionyesha jinsi riba inavyoongoza gharama za mikopo kwa benki na kaya katika uchumi mwezi huu.', a: 'Kama bomba linaloamua kasi ya pesa kwa kila mtu.', w: 'Riba za mikopo na akiba hufuata ndani ya miezi.', q: 'Kubakiza riba hufanya nini?', o: ['Huweka gharama za mikopo sawa', 'Huchapisha pesa', 'Hupunguza kodi'] } });
  const brief = { title: { en: 'x', sw: 'x' }, do: { en: 'Check the rate on your savings account today and compare it with inflation.', sw: 'Angalia riba ya akaunti yako ya akiba leo na ulinganishe na mfumuko wa bei.' }, cards: [card(1), card(2), card(3)] };
  const sample = async (m, o = {}) => {
    const txt = typeof m === 'string' ? m : String(m[m.length - 1].content);
    const all = typeof m === 'string' ? m : m.map(x => x.content).join('\n');
    window.__prompts.push({ kind: 'sample', all, search: !!o.webSearch });
    if (txt.includes('daily brief')) return { text: JSON.stringify(brief), sources: [{ url: 'https://www.bot.go.tz/', title: 'Bank of Tanzania' }] };
    return { text: 'Tutor reply. Your turn?' };
  };
  sample.json = async (p) => {
    window.__prompts.push({ kind: 'json', all: p });
    if (p.includes("tutor's private memory")) return { notes: ['Confuses nominal and real interest rates'], profile: 'Learns finance; likes Tanzanian examples.' };
    return {};
  };
  sample.limits = async () => ({ webSearch: true });
  let tst;
  const tts = { speak() { tst && tst({ state: 'speaking' }); return new Promise(r => setTimeout(() => { tst && tst({ state: 'idle' }); r(); }, 50)); }, stop() {}, onState(f) { tst = f; } };
  window.claude = { use: x => Promise.resolve({ sample, tts }[x] || null) };
}

export default async function run() {
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(fakeRuntime);
  await p.goto(testPage()); await p.waitForTimeout(600);

  // Call: no mic here, so typing mode. One learner turn, then end the call.
  await p.click('#fab'); await p.waitForTimeout(300);
  if (!(await p.isVisible('#callI'))) await p.click('#ckey');
  await p.fill('#callI', 'I think real interest is the same as the bank rate'); await p.press('#callI', 'Enter');
  await p.waitForTimeout(400);
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  const mem = await p.evaluate(() => JSON.parse(localStorage.getItem('akili.v1')).mem);
  assert(mem.notes.some(n => n.t.includes('nominal and real')), 'a call leaves a memory note');
  assert(mem.profile.includes('Tanzanian'), 'a call updates the profile');

  // The next call's prompt carries the memory.
  await p.click('#fab'); await p.waitForTimeout(300);
  const last = await p.evaluate(() => window.__prompts.filter(x => x.kind === 'sample').pop().all);
  assert(last.includes('Confuses nominal and real interest rates'), 'the next call is told what the tutor remembers');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);

  // Me tab shows memory and lets you delete a note.
  await p.click('[data-tab="me"]'); await p.waitForTimeout(200);
  assert((await p.textContent('#mepane')).includes('Confuses nominal'), 'Me tab lists the note');
  await p.click('[data-mdel]'); await p.waitForTimeout(100);
  assert(!(await p.textContent('#mepane')).includes('Confuses nominal'), 'a note can be forgotten');
  await p.click('#memTog'); await p.waitForTimeout(100);
  assert(await p.evaluate(() => JSON.parse(localStorage.getItem('akili.v1')).mem.on === false), 'memory can be turned off');

  // Daily brief from the Learn tab.
  await p.click('[data-tab="learn"]'); await p.waitForTimeout(200);
  assert(await p.isVisible('#briefGo'), 'Learn tab shows the daily brief');
  const before = await p.evaluate(() => window.__prompts.length);
  await p.click('#briefGo'); await p.waitForTimeout(800);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem('akili.v1')).brief);
  const bp = await p.evaluate(n => window.__prompts.slice(n).find(x => x.all.includes('daily brief')), before);
  assert(bp && bp.search, 'the brief is written with web search');
  assert(!bp.all.includes('What you remember about this learner'), 'memory off keeps it out of the brief prompt');
  assert(st && st.day && st.pid, 'today\'s brief is saved');
  const items = await p.evaluate(() => window.__items().map(x => x.pid + ':' + x.type));
  assert(items.some(x => x.startsWith(st.pid)), 'the brief cards are in the feed');
  const nBrief = await p.evaluate(() => window.__prompts.filter(x => x.all.includes('daily brief')).length);
  await p.click('[data-tab="learn"]'); await p.waitForTimeout(200);
  assert((await p.textContent('#briefGo')).includes('Play'), 'button becomes Play once made');
  await p.click('#briefGo'); await p.waitForTimeout(300);
  assert(await p.evaluate(n => window.__prompts.filter(x => x.all.includes('daily brief')).length === n, nBrief), 'a second tap replays, no new request');
  assert(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close();
}
