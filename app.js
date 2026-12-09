'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const fields = ['mrp','monthlyVolume','distributorPrice','distributorLogisticsMonthly','directPrice','directLogisticsMonthly'];
  const defaults = { mrp:100, monthlyVolume:1000, distributorPrice:80, distributorLogisticsMonthly:2000, directPrice:70, directLogisticsMonthly:8000, targetMarginPct:25 };
  const presets = {
    kirana:   { ...defaults },
    pharmacy: { mrp:250, monthlyVolume:400, distributorPrice:200, distributorLogisticsMonthly:1500, directPrice:172, directLogisticsMonthly:6000, targetMarginPct:25 },
    thin:     { mrp:60, monthlyVolume:3000, distributorPrice:54, distributorLogisticsMonthly:3000, directPrice:51, directLogisticsMonthly:14000, targetMarginPct:15 },
  };
  const inr = (v) => (v < 0 ? '−₹' : '₹') + Math.abs(v).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = null;

  /* ---- Three.js margin bars (meaningful: heights = computed ₹/unit) ---- */
  let bars = [], renderer = null, scene = null, camera = null, targets = [0,0,0,0];
  function initScene() {
    const el = $('scene');
    if (!window.THREE || !el) { el.textContent = '3D chart unavailable — the values below carry the same numbers.'; return; }
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(4.6, 3.6, 7.2); camera.lookAt(0, 1.1, 0);
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    el.appendChild(renderer.domElement);
    scene.add(new THREE.AmbientLight(0xfff2dd, 0.85));
    const key = new THREE.DirectionalLight(0xffe9c4, 1.6); key.position.set(4, 7, 5); scene.add(key);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.12, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xc49a3f, roughness: 0.55, metalness: 0.25 }));
    floor.position.y = -0.06; scene.add(floor);
    const colors = [0xf7efe0, 0xa63a55, 0xc49a3f, 0xe8e0d0];
    bars = colors.map((c, i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1, 1.05),
        new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, metalness: i === 2 ? 0.35 : 0.08 }));
      m.position.x = -2.55 + i * 1.7; scene.add(m); return m;
    });
    resize(); window.addEventListener('resize', resize);
    if (reduced) renderOnce(); else requestAnimationFrame(tick);
  }
  function resize() {
    if (!renderer) return;
    const el = $('scene'), w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); renderOnce();
  }
  function applyBars(t) {
    bars.forEach((b, i) => {
      const cur = b.scale.y + (targets[i] - b.scale.y) * (reduced ? 1 : 0.16);
      b.scale.y = Math.max(cur, 0.02); b.position.y = b.scale.y / 2;
    });
    if (scene && !reduced) scene.rotation.y = Math.sin(t * 0.00035) * 0.14;
  }
  function renderOnce() { if (renderer) { applyBars(0); renderer.render(scene, camera); } }
  function tick(t) { applyBars(t); renderer.render(scene, camera); requestAnimationFrame(tick); }
  function updateBars(waterfall) {
    const max = Math.max(1, ...waterfall.map(w => Math.abs(w.value)));
    targets = waterfall.map(w => Math.max(0.04, (Math.abs(w.value) / max) * 3.1));
    if (reduced) renderOnce();
  }

  /* ---- Calculator wiring ---- */
  function read() {
    const o = {}; fields.forEach(f => { o[f] = $(f).value; });
    o.targetMarginPct = $('targetMarginPct').value; return o;
  }
  function setRoute(prefix, r) {
    $(prefix + '-margin').textContent = inr(r.trueMarginPerUnit);
    $(prefix + '-pct').textContent = r.trueMarginPctOfMrp + '%';
    $(prefix + '-gross').textContent = inr(r.grossMarginPerUnit);
    $(prefix + '-log').textContent = inr(r.logisticsPerUnit);
    $(prefix + '-month').textContent = inr(r.monthlyProfit);
    $(prefix + '-year').textContent = inr(r.yearlyProfit);
  }
  function update() {
    $('target-out').textContent = $('targetMarginPct').value + '%';
    const r = window.MarginMitrLogic.calculate(read());
    const err = $('errors');
    if (!r.ok) { err.hidden = false; err.textContent = r.errors.join(' '); return; }
    err.hidden = true; last = r;
    setRoute('dist', r.distributor); setRoute('direct', r.direct);
    $('leak-month').textContent = inr(r.leakage.monthly);
    $('leak-unit').textContent = inr(r.leakage.perUnit);
    $('leak-year').textContent = inr(r.leakage.yearly);
    $('breakeven').textContent = r.breakEven.volume === null ? 'Never on these inputs'
      : r.breakEven.volume === 0 ? 'Already wins' : r.breakEven.volume.toLocaleString('en-IN') + ' units / month';
    $('breakeven-note').textContent = r.breakEven.note;
    const titles = { 'direct-ahead': 'Direct buying is ahead — the distributor route is leaking.',
      'distributor-ahead': 'The distributor route is ahead on these numbers.',
      'level': 'Both routes land level on these numbers.' };
    $('verdict-title').textContent = titles[r.leakage.verdict];
    $('verdict-line').textContent = r.leakage.verdict === 'level'
      ? 'Change any number and the gap, break-even volume and target price move with it.'
      : 'Gap: ' + inr(Math.abs(r.leakage.monthly)) + ' a month, ' + inr(Math.abs(r.leakage.yearly)) +
        ' a year (' + inr(Math.abs(r.leakage.perUnit)) + ' per unit), at ' +
        r.inputs.monthlyVolume.toLocaleString('en-IN') + ' units a month sold at MRP.';
    $('match-price').textContent = inr(r.negotiation.matchDirectPrice);
    $('match-cut').textContent = r.negotiation.cutNeededToMatchDirect > 0
      ? '— a cut of ' + inr(r.negotiation.cutNeededToMatchDirect) + ' (' + r.negotiation.cutPctToMatchDirect + '%) from today’s distributor price.'
      : '— today’s distributor price is already at or below that.';
    $('target-price').textContent = inr(r.negotiation.targetMarginPrice);
    $('target-cut').textContent = r.negotiation.cutNeededForTarget > 0
      ? '— a cut of ' + inr(r.negotiation.cutNeededForTarget) + ' (' + r.negotiation.cutPctForTarget + '%).'
      : '— today’s price already leaves you that margin.';
    $('leg-mrp').textContent = inr(r.waterfall[0].value);
    $('leg-dist').textContent = inr(r.waterfall[1].value);
    $('leg-direct').textContent = inr(r.waterfall[2].value);
    $('leg-leak').textContent = inr(r.waterfall[3].value);
    updateBars(r.waterfall);
  }
  function applyPreset(name) {
    const p = presets[name]; if (!p) return;
    fields.forEach(f => { $(f).value = p[f]; });
    $('targetMarginPct').value = p.targetMarginPct; update();
    document.getElementById('calculator').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }
  fields.concat(['targetMarginPct']).forEach(f => $(f).addEventListener('input', update));
  document.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => applyPreset(b.dataset.preset)));
  $('reset').addEventListener('click', () => applyPreset('kirana'));
  $('copy').addEventListener('click', async () => {
    if (!last) return;
    const text = 'MarginMitr: at MRP ' + inr(last.inputs.mrp) + ' and ' + last.inputs.monthlyVolume +
      ' units/month, distributor true margin is ' + inr(last.distributor.trueMarginPerUnit) + '/unit vs direct ' +
      inr(last.direct.trueMarginPerUnit) + '/unit. Leakage ' + inr(last.leakage.monthly) + '/month. ' +
      'Distributor price to match direct: ' + inr(last.negotiation.matchDirectPrice) + '.';
    try { await navigator.clipboard.writeText(text); $('copy-status').textContent = 'Copied.'; }
    catch (e) { $('copy-status').textContent = text; }
  });

  initScene(); update();
})();
