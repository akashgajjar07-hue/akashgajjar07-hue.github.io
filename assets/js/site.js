// Site interactions: header state, menu, project filters, copy email, reveals, case-study contents.
(() => {
  const d = document;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // header hairline once scrolled
  const top = d.querySelector('[data-top]');
  const onScroll = () => top && top.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // mobile menu
  const btn = d.querySelector('[data-menu]'), sheet = d.getElementById('sheet');
  if (btn && sheet) {
    const set = (open) => { btn.setAttribute('aria-expanded', open); sheet.hidden = !open; btn.textContent = open ? 'Close' : 'Menu'; };
    btn.addEventListener('click', () => set(sheet.hidden));
    d.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) { set(false); btn.focus(); } });
    sheet.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  }

  // project filters
  d.querySelectorAll('[data-filter]').forEach((bar) => {
    const list = d.querySelector(`[data-list="${bar.dataset.filter}"]`);
    if (!list) return;
    const items = [...list.children], chips = [...bar.querySelectorAll('.chip')];
    const count = bar.querySelector('[data-count]'), empty = list.parentElement.querySelector('[data-empty]');
    chips.forEach((c) => c.addEventListener('click', () => {
      const key = c.dataset.key;
      chips.forEach((x) => x.setAttribute('aria-pressed', x === c));
      let n = 0;
      items.forEach((it) => { const ok = key === 'all' || it.dataset.tags.split(' ').includes(key); it.hidden = !ok; if (ok) n++; });
      if (count) count.textContent = n;
      const vis = items.filter((it) => !it.hidden); items.forEach((it) => it.classList.remove('span')); if (vis.length % 2) vis[vis.length - 1].classList.add('span');
      if (empty) empty.hidden = n > 0;
    }));
  });

  // copy email
  d.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const s = b.querySelector('.copy-state');
    try { await navigator.clipboard.writeText(b.dataset.copy); s.textContent = 'Copied'; } catch { s.textContent = 'Select to copy'; }
    setTimeout(() => { s.textContent = ''; }, 1800);
  }));

  // headline words rise out of a mask
  const split = (el, d0) => {
    if (!el || reduce) return;
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span class="wi" style="--i:${i}">${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span></span>`).join(' ');
    el.classList.add('split'); if (d0) el.style.setProperty('--d0', d0);
    return el;
  };
  [d.querySelector('.hello-h'), d.querySelector('.page-head h1'), d.querySelector('.cs-title')].forEach((h) => { if (split(h, '120ms')) requestAnimationFrame(() => h.classList.add('go')); });

  // scroll reveals (transform and opacity only), staggered within a group
  const targets = d.querySelectorAll('.help, .wcard, .xrole, .skg, .edu-list li, .principles li, .lab-grid, .contact-card, .story, .dpanel.big, .next-band a, .creds li, .shead');
  const later = [];
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    targets.forEach((el) => {
      const sibs = [...el.parentElement.children].filter((c) => c.tagName === el.tagName);
      el.style.setProperty('--d', `${Math.max(0, Math.min(sibs.indexOf(el), 5)) * 80}ms`);
      el.querySelectorAll('.xr-did li, .xr-rec li, .lv').forEach((c, j) => c.style.setProperty('--j', [...c.parentElement.children].indexOf(c)));
      if (el.getBoundingClientRect().top > innerHeight * 0.92) { el.setAttribute('data-reveal', ''); io.observe(el); }
    });
    // company names rise when their role comes into view
    d.querySelectorAll('.xr-org').forEach((h) => { split(h); later.push(h); });
    const io3 = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('go'); io3.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    later.forEach((h) => io3.observe(h));
  }

  // results count up the first time they are seen
  const counters = d.querySelectorAll('.metric-v, .wcard-fig, .fact-v');
  if ('IntersectionObserver' in window && !reduce) {
    const run = (el) => {
      const orig = el.textContent; const re = /\d[\d,]*(?:\.\d+)?/g;
      const nums = orig.match(re); if (!nums) return;
      const t0 = performance.now(), dur = 1100;
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        let k = 0;
        el.textContent = orig.replace(re, (m) => {
          const v = parseFloat(m.replace(/,/g, '')), dec = (m.split('.')[1] || '').length;
          const x = (v * e).toFixed(dec); k++;
          return m.includes(',') ? Number(x).toLocaleString('en-GB', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : x;
        });
        if (p < 1) requestAnimationFrame(step); else el.textContent = orig;
      };
      el.setAttribute('aria-label', orig);
      requestAnimationFrame(step);
    };
    const io4 = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { run(e.target); io4.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    counters.forEach((c) => io4.observe(c));
  }

  // reading progress and a gentle drift on the portrait
  const bar = d.createElement('div'); bar.className = 'progress'; bar.setAttribute('aria-hidden', 'true'); d.body.appendChild(bar);
  const pimg = d.querySelector('.portrait img');
  let ticking = false;
  const frame = () => {
    ticking = false;
    const h = d.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`;
    if (pimg && !reduce && scrollY < innerHeight * 1.2) { pimg.style.animation = 'none'; pimg.style.transform = `translateY(${scrollY * 0.06}px) scale(1.06)`; }
  };
  if (!reduce) addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });


  // case-study contents: mark the section in view
  const toc = [...d.querySelectorAll('.cs-toc a')];
  if (toc.length && 'IntersectionObserver' in window) {
    const map = new Map(toc.map((a) => [a.getAttribute('href').slice(1), a]));
    const io2 = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { toc.forEach((a) => a.classList.remove('on')); map.get(e.target.id)?.classList.add('on'); } }), { rootMargin: '-20% 0px -70% 0px' });
    d.querySelectorAll('.cs-sec').forEach((s) => io2.observe(s));
  }
})();
