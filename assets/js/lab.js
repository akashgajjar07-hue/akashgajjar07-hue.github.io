// Planning demos shown on the project pages. Illustrative numbers only; formulas are standard planning maths.
(() => {
  let W = 640, H = 250; const PADL = 44, PADR = 12, PADT = 14, PADB = 28;
  const fmt = (n, dp = 0) => Number(n).toLocaleString('en-GB', { minimumFractionDigits: dp, maximumFractionDigits: dp });
  const NS = 'http://www.w3.org/2000/svg';
  // seeded noise so a chart only changes when the user changes it
  const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const gauss = (r) => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const zOf = (p) => { // inverse normal CDF (Acklam), p in (0,1)
    const a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924], b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857], c = [-0.00778489400243029, -0.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878], dd = [0.00778469570904146, 0.32246712907004, 2.445134137143, 3.75440866190742];
    const pl = 0.02425; let q, r;
    if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((dd[0] * q + dd[1]) * q + dd[2]) * q + dd[3]) * q + 1); }
    if (p > 1 - pl) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((dd[0] * q + dd[1]) * q + dd[2]) * q + dd[3]) * q + 1); }
    q = p - 0.5; r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  };

  function svg(el) { W = el.clientWidth && el.clientWidth < 520 ? 380 : 640; H = W < 640 ? 270 : 250; el.innerHTML = ''; const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.setAttribute('aria-hidden', 'true'); el.appendChild(s); return s; }
  function add(s, tag, attrs, text) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; s.appendChild(e); return e; }
  function scales(n, lo, hi) {
    const x = (i) => PADL + (i / Math.max(1, n - 1)) * (W - PADL - PADR);
    const y = (v) => PADT + (1 - (v - lo) / (hi - lo || 1)) * (H - PADT - PADB);
    return { x, y };
  }
  function grid(s, lo, hi, y, ticks = 4, unit = '') {
    for (let k = 0; k <= ticks; k++) { const v = lo + (hi - lo) * k / ticks, yy = y(v);
      add(s, 'line', { x1: PADL, x2: W - PADR, y1: yy, y2: yy, stroke: 'rgba(248,247,244,.08)' });
      add(s, 'text', { x: PADL - 8, y: yy + 4, 'text-anchor': 'end' }, fmt(v) + unit); }
  }
  const path = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
  const C = { ink: 'rgba(248,247,244,.55)', peri: '#8097FF', peach: '#FFA891', lav: '#B4A2F4', dim: 'rgba(248,247,244,.18)' };

  function bind(id, run) {
    const root = document.querySelector(`[data-lab="${id}"]`); if (!root) return;
    const form = root.querySelector('form');
    const read = () => { const o = {}; new FormData(form).forEach((v, k) => { o[k] = isNaN(+v) ? v : +v; }); return o; };
    const paint = () => {
      form.querySelectorAll('input[type=range]').forEach((r) => {
        const out = form.querySelector(`[data-out="${r.name}"]`); if (out) out.textContent = fmt(+r.value, String(r.step).includes('.') ? 1 : 0) + (r.dataset.unit || '');
        r.style.setProperty('--fill', `${((r.value - r.min) / (r.max - r.min)) * 100}%`);
      });
      const res = run(read(), root.querySelector('[data-chart]'));
      for (const k in res.r) { const el = root.querySelector(`[data-r="${k}"]`); if (el) el.textContent = res.r[k]; }
      root.querySelector('[data-advice]').textContent = res.advice;
    };
    form.addEventListener('input', paint); paint();
  }

  // 01 forecasting
  bind('forecast', (v, el) => {
    const r = rng(11), n = 30, base = 500, hist = [];
    for (let t = 0; t < n; t++) hist.push(Math.max(0, base + v.trend * t + base * v.season / 100 * Math.sin((2 * Math.PI * t) / 13) + base * v.noise / 100 * gauss(r)));
    const f1 = (h) => { // one-step forecast from history h
      if (v.method === 'naive') return h[h.length - 1];
      if (v.method === 'ma') { const k = h.slice(-4); return k.reduce((a, b) => a + b, 0) / k.length; }
      let L = h[0], T = 0; const a = 0.4, b = 0.2; for (let i = 1; i < h.length; i++) { const pL = L; L = a * h[i] + (1 - a) * (L + T); T = b * (L - pL) + (1 - b) * T; } return L + T;
    };
    const trendOf = () => { if (v.method !== 'ses') return 0; let L = hist[0], T = 0; for (let i = 1; i < n; i++) { const pL = L; L = 0.4 * hist[i] + 0.6 * (L + T); T = 0.2 * (L - pL) + 0.8 * T; } return T; };
    const back = []; let absErr = 0, act = 0, se = 0;
    for (let t = n - 8; t < n; t++) { const f = f1(hist.slice(0, t)); back.push([t, f]); absErr += Math.abs(hist[t] - f); act += hist[t]; se += (hist[t] - f) ** 2; }
    const wape = absErr / act * 100, sigma = Math.sqrt(se / 8);
    const f0 = f1(hist), T = trendOf(), fut = [1, 2, 3, 4].map((k) => f0 + T * (k - 1));
    const sum4 = fut.reduce((a, b) => a + b, 0), cover = sum4 + 1.645 * sigma * 2;
    const all = hist.concat(fut), lo = Math.min(...all) * 0.85, hi = Math.max(...all.map((x, i) => x + (i >= n ? 1.3 * sigma : 0))) * 1.05;
    const s = svg(el), { x, y } = scales(n + 4, lo, hi); grid(s, lo, hi, y);
    add(s, 'rect', { x: x(n - 8), y: PADT, width: x(n - 1) - x(n - 8), height: H - PADT - PADB, fill: 'rgba(248,247,244,.04)' });
    add(s, 'text', { x: x(n - 8) + 6, y: H - 8 }, 'backtest');
    add(s, 'path', { d: path(hist.map((h, i) => [x(i), y(h)])), fill: 'none', stroke: C.ink, 'stroke-width': 2 });
    add(s, 'path', { d: path(back.map(([t, f]) => [x(t), y(f)])), fill: 'none', stroke: C.lav, 'stroke-width': 2, 'stroke-dasharray': '5 5' });
    const band = fut.map((f, k) => [x(n + k), y(f + 1.28 * sigma)]).concat(fut.map((f, k) => [x(n + k), y(Math.max(lo, f - 1.28 * sigma))]).reverse());
    add(s, 'path', { d: path(band) + 'Z', fill: 'rgba(128,151,255,.22)' });
    add(s, 'path', { d: path([[x(n - 1), y(hist[n - 1])]].concat(fut.map((f, k) => [x(n + k), y(f)]))), fill: 'none', stroke: C.peri, 'stroke-width': 3 });
    add(s, 'text', { x: x(n + 3), y: y(fut[3]) - 12, 'text-anchor': 'end', fill: C.peri }, 'forecast');
    let advice;
    if (v.season >= 25 && wape > 8) advice = `Seasonality is strong and none of these simple methods models it, so the error is ${fmt(wape, 1)}%. Add a seasonal method before trusting the number, and hold the 95% cover until then.`;
    else if (v.noise >= 20) advice = `Demand is noisy, so no method will be precise. Plan to the 95% cover of ${fmt(cover)} units and review this item by exception rather than every week.`;
    else if (v.method !== 'ses' && Math.abs(v.trend) >= 3) advice = `Demand is trending, and ${v.method === 'naive' ? 'last week' : 'a 4-week average'} lags behind it. A method that follows trend should cut the error.`;
    else advice = `The forecast tracks demand with a ${fmt(wape, 1)}% backtest error. Order to the forecast and keep the buffer for the 95% cover.`;
    return { r: { f4: `${fmt(sum4)} units`, wape: `${fmt(wape, 1)}%`, cover: `${fmt(cover)} units` }, advice };
  });

  // 02 inventory
  bind('inventory', (v, el) => {
    const z = zOf(v.sl / 100), SS = z * Math.sqrt(v.L * v.sd ** 2 + v.d ** 2 * v.sL ** 2), ROP = v.d * v.L + SS, rate = 0.2;
    const hold = SS * v.cost * rate, Q = v.d * 14;
    const r = rng(5); let inv = ROP + Q * 0.6, pipe = [], so = 0; const series = [];
    for (let t = 0; t < 120; t++) {
      pipe = pipe.filter((o) => { if (o.at === t) { inv += o.q; return false; } return true; });
      const dem = Math.max(0, v.d + v.sd * gauss(r)); if (inv < dem) so++; inv = Math.max(0, inv - dem);
      const pos = inv + pipe.reduce((a, o) => a + o.q, 0);
      if (pos <= ROP) pipe.push({ q: Q, at: t + Math.max(1, Math.round(v.L + v.sL * gauss(r))) });
      series.push(inv);
    }
    const hi = Math.max(...series, ROP) * 1.1, s = svg(el), { x, y } = scales(120, 0, hi); grid(s, 0, hi, y);
    add(s, 'rect', { x: PADL, y: y(SS), width: W - PADL - PADR, height: y(0) - y(SS), fill: 'rgba(128,151,255,.14)' });
    add(s, 'line', { x1: PADL, x2: W - PADR, y1: y(ROP), y2: y(ROP), stroke: C.peach, 'stroke-dasharray': '6 5', 'stroke-width': 1.5 });
    add(s, 'text', { x: W - PADR, y: y(ROP) - 6, 'text-anchor': 'end', fill: C.peach }, 'reorder point');
    add(s, 'text', { x: W - PADR, y: y(SS) - 6, 'text-anchor': 'end', fill: C.peri }, 'safety stock');
    add(s, 'path', { d: path(series.map((h, i) => [x(i), y(h)])), fill: 'none', stroke: 'rgba(248,247,244,.85)', 'stroke-width': 2 });
    const ss99 = zOf(0.99) * Math.sqrt(v.L * v.sd ** 2 + v.d ** 2 * v.sL ** 2);
    // share of safety stock that would go if delivery times never varied: 1 - sqrt(L*sd^2 / (L*sd^2 + d^2*sL^2))
    const tot = v.L * v.sd ** 2 + v.d ** 2 * v.sL ** 2;
    const ltShare = tot > 0 ? 1 - Math.sqrt((v.L * v.sd ** 2) / tot) : 0;
    let advice;
    if (ltShare > 0.5) advice = `${fmt(ltShare * 100)}% of this safety stock is there because delivery times vary. More reliable deliveries would cut it more than a better forecast would.`;
    else if (v.sl < 99) advice = `Going from ${fmt(v.sl, 1)}% to 99% service would need ${fmt(ss99 - SS)} more units of safety stock (${fmt((ss99 / SS - 1) * 100)}% more). Set the level by item: high for basics that lose customers, lower for slow lines.`;
    else advice = `At 99% and above, each extra point of service costs more stock than the last. Check this item really needs it.`;
    return { r: { ss: `${fmt(SS)} units`, rop: `${fmt(ROP)} units`, hold: `AED ${fmt(hold)}`, so: `${so} days` }, advice };
  });

  // 03 logistics
  bind('logistics', (v, el) => {
    const p = v.risk / 100, late = (days) => Math.max(0, days - v.days);
    const opts = [
      { n: 'Sea', freight: 9000, ok: 18, bad: 32, worst: 34 },
      { n: 'Alternative port', freight: 13500, ok: 20, bad: 24, worst: 25 },
      { n: 'Air', freight: 42000, ok: 3, bad: 3, worst: 4 },
    ].map((o) => ({ ...o, exp: o.freight + v.pen * ((1 - p) * late(o.ok) + p * late(o.bad)), wc: o.freight + v.pen * late(o.worst) }));
    const hi = Math.max(...opts.map((o) => o.wc)) * 1.15, s = svg(el), y = (val) => PADT + (1 - val / hi) * (H - PADT - PADB);
    grid(s, 0, hi, y, 4);
    const best = opts.reduce((a, b) => (b.exp < a.exp ? b : a)), safe = opts.reduce((a, b) => (b.wc < a.wc ? b : a));
    const gw = (W - PADL - PADR) / 3;
    opts.forEach((o, i) => {
      const x0 = PADL + i * gw + gw * 0.18, bw = gw * 0.28;
      add(s, 'rect', { x: x0, y: y(o.exp), width: bw, height: y(0) - y(o.exp), rx: 4, fill: o === best ? C.peri : C.dim });
      add(s, 'rect', { x: x0 + bw + 6, y: y(o.wc), width: bw, height: y(0) - y(o.wc), rx: 4, fill: o === safe ? C.peach : 'rgba(255,168,145,.28)' });
      add(s, 'text', { x: x0, y: H - 8 }, W < 640 && o.n === 'Alternative port' ? 'Alt. port' : o.n);
    });
    add(s, 'text', { x: W - PADR, y: PADT + 4, 'text-anchor': 'end', fill: C.peri }, 'expected cost');
    add(s, 'text', { x: W - PADR, y: PADT + 20, 'text-anchor': 'end', fill: C.peach }, 'worst case');
    const advice = best === safe
      ? `${best.n} is cheapest on average and on a bad day, so the choice is easy here.`
      : `${best.n} is cheapest on average (AED ${fmt(best.exp)}), but ${safe.n.toLowerCase()} costs least on a bad day (AED ${fmt(safe.wc)}). If one stockout would hurt a key customer, pay the AED ${fmt(Math.max(0, safe.exp - best.exp))} premium for the safer option. That is the same lesson as Against the Current: judge a plan on its bad days, not only its average.`;
    return { r: { best: `${best.n}, AED ${fmt(best.exp)}`, safe: `${safe.n}, AED ${fmt(safe.wc)}` }, advice };
  });

  // 04 supply
  bind('supply', (v, el) => {
    const weeks = 12, dem = Array.from({ length: weeks }, (_, i) => (i >= 7 && i <= 9 ? 1150 : 1000));
    let inv = 500, back = 0, onTime = 0, peak = 0; const prod = [], invs = [], backs = [];
    const target = 300;
    for (let w = 0; w < weeks; w++) {
      const short = w >= 4 && w < 4 + v.wk, cap = short ? v.cap * (1 - v.cut / 100) : v.cap;
      let p = (v.build === 1 && w < 4) ? cap : Math.min(cap, Math.max(0, dem[w] + back + target - inv));
      inv += p; prod.push(p);
      const shipBack = Math.min(inv, back); inv -= shipBack; back -= shipBack;
      const ship = Math.min(inv, dem[w]); inv -= ship; onTime += ship; back += dem[w] - ship;
      peak = Math.max(peak, back); invs.push(inv); backs.push(back);
    }
    const otif = onTime / dem.reduce((a, b) => a + b, 0) * 100;
    const hi = Math.max(...dem, ...prod, ...invs, ...backs) * 1.15, s = svg(el), { x, y } = scales(weeks, 0, hi); grid(s, 0, hi, y);
    const bw = (W - PADL - PADR) / weeks * 0.5;
    add(s, 'rect', { x: x(4) - bw, y: PADT, width: x(Math.min(weeks - 1, 3 + v.wk)) - x(4) + bw * 2, height: H - PADT - PADB, fill: 'rgba(255,168,145,.08)' });
    add(s, 'text', { x: x(4) - bw + 4, y: PADT + 12, fill: C.peach }, 'shortage');
    prod.forEach((pv, i) => add(s, 'rect', { x: x(i) - bw / 2, y: y(pv), width: bw, height: y(0) - y(pv), rx: 3, fill: C.dim }));
    add(s, 'path', { d: path(dem.map((dv, i) => [x(i), y(dv)])), fill: 'none', stroke: 'rgba(248,247,244,.85)', 'stroke-width': 2 });
    add(s, 'path', { d: path(invs.map((iv, i) => [x(i), y(iv)])), fill: 'none', stroke: C.peri, 'stroke-width': 2.5 });
    if (peak > 0) add(s, 'path', { d: path(backs.map((bv, i) => [x(i), y(bv)])), fill: 'none', stroke: C.peach, 'stroke-width': 2.5 });
    dem.forEach((_, i) => add(s, 'text', { x: x(i), y: H - 8, 'text-anchor': 'middle' }, `W${i + 1}`));
    let advice;
    if (peak === 0) advice = v.build === 1 ? `Building ahead carried the plan through the shortage with no late orders. Check the extra stock has somewhere to sit and is not tying up cash for long.` : `The plan absorbs this shortage with no late orders. Keep the safety stock where it is.`;
    else if (v.build === 0) advice = `The shortage leaves a peak backlog of ${fmt(peak)} units. Try building ahead in weeks 1 to 4 while capacity is free; it is usually cheaper than expediting later.`;
    else if (v.cap < 1150) advice = `Even with building ahead, capacity is below the week 8 to 10 peak of 1,150 units. Plan overtime or a second source for those weeks.`;
    else advice = `Building ahead helps but the shortage is too deep. Agree an allocation with sales so the most important customers are served first.`;
    return { r: { otif: `${fmt(otif, 1)}%`, peak: `${fmt(peak)} units`, endinv: `${fmt(invs[weeks - 1])} units` }, advice };
  });
})();
