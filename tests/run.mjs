const suites = ['static', 'families', 'call', 'memory'];
let failed = 0;
for (const s of suites) {
  console.log(`\n${s}`);
  try { await (await import(`./${s}.test.mjs`)).default(); }
  catch (e) { failed++; console.error('  FAIL:', e.message); }
}
console.log(failed ? `\n${failed} suite(s) failed` : '\nall suites passed');
process.exit(failed ? 1 : 0);
