'use strict';
/* MarginMitr logic — honest calculator, user inputs only. No market data. */
(function (root) {
  const num = (v) => (typeof v === 'number' ? v : Number(v));
  const round2 = (v) => Math.round((v + Number.EPSILON) * 100) / 100;

  function validate(input) {
    const errors = [];
    const fields = ['mrp','distributorPrice','directPrice','monthlyVolume','distributorLogisticsMonthly','directLogisticsMonthly'];
    for (const f of fields) {
      const v = num(input && input[f]);
      if (!Number.isFinite(v)) errors.push(f + ' must be a number.');
      else if (v < 0) errors.push(f + ' cannot be negative.');
    }
    if (Number.isFinite(num(input && input.mrp)) && num(input.mrp) <= 0) errors.push('mrp must be above zero.');
    if (Number.isFinite(num(input && input.monthlyVolume)) && num(input.monthlyVolume) <= 0) errors.push('monthlyVolume must be above zero.');
    const t = input && input.targetMarginPct;
    if (t !== undefined && t !== null && t !== '') {
      if (!Number.isFinite(num(t))) errors.push('targetMarginPct must be a number.');
      else if (num(t) < -100 || num(t) > 100) errors.push('targetMarginPct must be between -100 and 100.');
    }
    return errors;
  }

  /**
   * Assumes units sell at MRP. Logistics = transport + storage for that route, per month (₹).
   * True margin/unit = MRP − buy price − logistics/monthlyVolume.
   */
  function calculate(input) {
    const errors = validate(input);
    if (errors.length) return { ok: false, errors };
    const mrp = num(input.mrp), dist = num(input.distributorPrice), direct = num(input.directPrice);
    const vol = num(input.monthlyVolume);
    const distLog = num(input.distributorLogisticsMonthly), directLog = num(input.directLogisticsMonthly);
    const targetPct = (input.targetMarginPct === undefined || input.targetMarginPct === null || input.targetMarginPct === '')
      ? null : num(input.targetMarginPct);

    const route = (price, logistics) => {
      const grossPerUnit = mrp - price;
      const logisticsPerUnit = logistics / vol;
      const truePerUnit = grossPerUnit - logisticsPerUnit;
      return {
        buyPrice: round2(price),
        grossMarginPerUnit: round2(grossPerUnit),
        logisticsPerUnit: round2(logisticsPerUnit),
        trueMarginPerUnit: round2(truePerUnit),
        trueMarginPctOfMrp: round2((truePerUnit / mrp) * 100),
        monthlyProfit: round2(vol * grossPerUnit - logistics),
        yearlyProfit: round2((vol * grossPerUnit - logistics) * 12),
      };
    };
    const distributor = route(dist, distLog);
    const directRoute = route(direct, directLog);

    // Leakage = what staying on distributor route costs vs direct, at same volume/MRP.
    const leakageMonthlyRaw = directRoute.monthlyProfit - distributor.monthlyProfit;

    // Break-even: V*(dist-direct) = directLog-distLog
    const savingPerUnit = dist - direct;            // >0 means direct buys cheaper
    const extraLogistics = directLog - distLog;     // >0 means direct costs more to run
    let breakEven;
    if (savingPerUnit > 0 && extraLogistics <= 0) {
      breakEven = { status: 'already-wins', volume: 0, note: 'Direct is cheaper per unit and no dearer to run — it wins at any volume above zero.' };
    } else if (savingPerUnit > 0 && extraLogistics > 0) {
      const v = extraLogistics / savingPerUnit;
      breakEven = { status: 'threshold', volume: Math.ceil(v), exactVolume: round2(v),
        note: 'At or above this monthly volume, direct buying covers its extra transport/storage.' };
    } else if (savingPerUnit < 0 && extraLogistics < 0) {
      const v = extraLogistics / savingPerUnit; // positive upper bound
      breakEven = { status: 'wins-below', volume: Math.floor(v), exactVolume: round2(v),
        note: 'Direct buys dearer per unit but is cheaper to run, so it only wins below this volume.' };
    } else if (savingPerUnit === 0 && extraLogistics < 0) {
      breakEven = { status: 'already-wins', volume: 0, note: 'Same buy price, direct is cheaper to run — it wins at any volume above zero.' };
    } else {
      breakEven = { status: 'never', volume: null, note: 'On these inputs direct buying never catches up: it is not cheaper per unit enough to cover its running costs.' };
    }

    // Negotiation solvers (distributor price needed)
    const matchDirectPrice = direct + extraLogistics / vol;
    const negotiation = {
      matchDirectPrice: round2(matchDirectPrice),
      cutNeededToMatchDirect: round2(dist - matchDirectPrice),
      cutPctToMatchDirect: dist > 0 ? round2(((dist - matchDirectPrice) / dist) * 100) : null,
      targetMarginPrice: null, cutNeededForTarget: null, cutPctForTarget: null,
    };
    if (targetPct !== null) {
      const p = mrp * (1 - targetPct / 100) - distLog / vol;
      negotiation.targetMarginPrice = round2(p);
      negotiation.cutNeededForTarget = round2(dist - p);
      negotiation.cutPctForTarget = dist > 0 ? round2(((dist - p) / dist) * 100) : null;
    }

    const verdict = leakageMonthlyRaw > 0.005 ? 'direct-ahead'
      : leakageMonthlyRaw < -0.005 ? 'distributor-ahead' : 'level';

    return {
      ok: true, errors: [],
      inputs: { mrp, distributorPrice: dist, directPrice: direct, monthlyVolume: vol,
        distributorLogisticsMonthly: distLog, directLogisticsMonthly: directLog, targetMarginPct: targetPct },
      distributor, direct: directRoute,
      leakage: {
        perUnit: round2(leakageMonthlyRaw / vol),
        monthly: round2(leakageMonthlyRaw),
        yearly: round2(leakageMonthlyRaw * 12),
        verdict,
      },
      breakEven, negotiation,
      waterfall: [
        { label: 'MRP', value: round2(mrp) },
        { label: 'Distributor true margin / unit', value: distributor.trueMarginPerUnit },
        { label: 'Direct true margin / unit', value: directRoute.trueMarginPerUnit },
        { label: 'Leakage / unit', value: round2(leakageMonthlyRaw / vol) },
      ],
    };
  }

  const api = { calculate, validate, round2 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MarginMitrLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
