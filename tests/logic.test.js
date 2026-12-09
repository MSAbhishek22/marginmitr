'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, validate } = require('../logic.js');

const base = { mrp: 100, distributorPrice: 80, directPrice: 70, monthlyVolume: 1000,
  distributorLogisticsMonthly: 2000, directLogisticsMonthly: 8000, targetMarginPct: 25 };

test('true margin per unit both routes', () => {
  const r = calculate(base);
  assert.equal(r.ok, true);
  assert.equal(r.distributor.trueMarginPerUnit, 18);   // 20 - 2
  assert.equal(r.direct.trueMarginPerUnit, 22);        // 30 - 8
  assert.equal(r.distributor.trueMarginPctOfMrp, 18);
  assert.equal(r.direct.monthlyProfit, 22000);
});

test('leakage monthly/yearly/per-unit', () => {
  const r = calculate(base);
  assert.equal(r.leakage.monthly, 4000);
  assert.equal(r.leakage.yearly, 48000);
  assert.equal(r.leakage.perUnit, 4);
  assert.equal(r.leakage.verdict, 'direct-ahead');
});

test('break-even volume for direct buying', () => {
  const r = calculate(base); // extra logistics 6000 / saving 10 = 600
  assert.equal(r.breakEven.status, 'threshold');
  assert.equal(r.breakEven.volume, 600);
  // at exactly 600 both routes profit equally
  const at = calculate({ ...base, monthlyVolume: 600 });
  assert.equal(at.leakage.monthly, 0);
});

test('negotiation solver: match direct and target margin', () => {
  const r = calculate(base);
  assert.equal(r.negotiation.matchDirectPrice, 76);    // 70 + 6000/1000
  assert.equal(r.negotiation.cutNeededToMatchDirect, 4);
  assert.equal(r.negotiation.targetMarginPrice, 73);   // 100*0.75 - 2
  assert.equal(r.negotiation.cutPctForTarget, 8.75);
});

test('direct never wins when dearer and costlier to run', () => {
  const r = calculate({ ...base, directPrice: 85, directLogisticsMonthly: 9000 });
  assert.equal(r.breakEven.status, 'never');
  assert.equal(r.breakEven.volume, null);
  assert.equal(r.leakage.verdict, 'distributor-ahead');
  assert.ok(r.leakage.monthly < 0);
});

test('direct already wins when cheaper and no extra logistics', () => {
  const r = calculate({ ...base, directLogisticsMonthly: 1000 });
  assert.equal(r.breakEven.status, 'already-wins');
  assert.equal(r.breakEven.volume, 0);
});

test('wins-below case: dearer buy, cheaper logistics', () => {
  const r = calculate({ ...base, directPrice: 82, directLogisticsMonthly: 0, distributorLogisticsMonthly: 4000 });
  assert.equal(r.breakEven.status, 'wins-below');
  assert.equal(r.breakEven.volume, 2000); // 4000/2
});

test('negative margin is reported, not hidden', () => {
  const r = calculate({ ...base, distributorPrice: 105 });
  assert.equal(r.distributor.trueMarginPerUnit, -7);
  assert.ok(r.distributor.monthlyProfit < 0);
});

test('validation rejects bad inputs', () => {
  assert.equal(calculate({ ...base, mrp: 0 }).ok, false);
  assert.equal(calculate({ ...base, monthlyVolume: 0 }).ok, false);
  assert.equal(calculate({ ...base, directPrice: -1 }).ok, false);
  assert.equal(calculate({ ...base, mrp: 'abc' }).ok, false);
  assert.ok(validate({ ...base, targetMarginPct: 150 }).length > 0);
});

test('waterfall mirrors computed values', () => {
  const r = calculate(base);
  assert.deepEqual(r.waterfall.map(w => w.value), [100, 18, 22, 4]);
});
