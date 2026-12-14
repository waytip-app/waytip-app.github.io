// כדור הארץ המסתובב בדף הבית: קווי טיסה מתל אביב, לחיצה על יעד בוחרת אותו בחיפוש
(() => {
  const box = document.getElementById('globe'), cv = document.getElementById('gc');
  if (!box || !cv || !window.d3 || !window.topojson) { if (box) box.classList.add('noglobe'); return; }
  const D = [
    { he: 'רומא', c: 'איטליה', ce: 'Italy', en: 'Rome', cc: 'it', ll: [12.5, 41.9] },
    { he: 'פריז', c: 'צרפת', ce: 'France', en: 'Paris', cc: 'fr', ll: [2.35, 48.86] },
    { he: 'ניו יורק', c: 'ארה״ב', ce: 'USA', en: 'New York', cc: 'us', ll: [-74, 40.7] },
    { he: 'בנגקוק', c: 'תאילנד', ce: 'Thailand', en: 'Bangkok', cc: 'th', ll: [100.5, 13.75] },
    { he: 'לונדון', c: 'בריטניה', ce: 'UK', en: 'London', cc: 'gb', ll: [-0.12, 51.5] },
    { he: 'ברצלונה', c: 'ספרד', ce: 'Spain', en: 'Barcelona', cc: 'es', ll: [2.17, 41.39] },
    { he: 'אתונה', c: 'יוון', ce: 'Greece', en: 'Athens', cc: 'gr', ll: [23.73, 37.98] },
    { he: 'טוקיו', c: 'יפן', ce: 'Japan', en: 'Tokyo', cc: 'jp', ll: [139.7, 35.68] },
    { he: 'בודפשט', c: 'הונגריה', ce: 'Hungary', en: 'Budapest', cc: 'hu', ll: [19.04, 47.5] },
    { he: 'דובאי', c: 'איחוד האמירויות', ce: 'UAE', en: 'Dubai', cc: 'ae', ll: [55.27, 25.2] },
    { he: 'ריו דה ז׳ניירו', c: 'ברזיל', ce: 'Brazil', en: 'Rio de Janeiro', cc: 'br', ll: [-43.2, -22.9] },
    { he: 'קייפטאון', c: 'דרום אפריקה', ce: 'South Africa', en: 'Cape Town', cc: 'za', ll: [18.42, -33.92] },
  ];
  const TLV = [34.78, 32.08];
  const EN = () => document.documentElement.lang === 'en';
  const nm = (d) => (EN() ? d.en : d.he);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(document.documentElement), V = (n) => css.getPropertyValue('--' + n).trim();
  const esc = (s) => String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const cx = cv.getContext('2d'), pop = document.getElementById('gpop');
  const proj = d3.geoOrthographic().clipAngle(90), path = d3.geoPath(proj, cx), grat = d3.geoGraticule10();
  const arcs = D.map((d, i) => ({ ip: d3.geoInterpolate(TLV, d.ll), off: i * 0.37 }));
  let land = null, rot = [-30, -25], size = 0, dpr = 1, drag = null, sel = null, t0 = performance.now(), visible = true;
  fetch('data/land-110m.json').then((r) => r.json()).then((t) => { land = topojson.feature(t, t.objects.land); }).catch(() => box.classList.add('noglobe'));
  function resize() { const r = box.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); size = r.width; cv.width = size * dpr; cv.height = size * dpr; proj.translate([size / 2, size / 2]).scale(size / 2 * 0.88); }
  const ro = new ResizeObserver(resize); ro.observe(box); resize();
  const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; }); io.observe(box);
  const vis = (ll) => { const p = proj.rotate(); return d3.geoDistance(ll, [-p[0], -p[1]]) < Math.PI / 2 - 0.05; };
  function draw(now) {
    requestAnimationFrame(draw);
    if (!visible || !land || !size) return;
    if (!drag && !RM && !sel) rot[0] += 0.06;
    proj.rotate(rot);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, size, size);
    const R = proj.scale(), C = size / 2;
    const g = cx.createRadialGradient(C + R * 0.35, C + R * 0.45, R * 0.1, C, C, R);
    g.addColorStop(0, V('oc1')); g.addColorStop(0.7, V('oc2')); g.addColorStop(1, V('oc3'));
    cx.beginPath(); path({ type: 'Sphere' }); cx.fillStyle = g; cx.fill();
    cx.beginPath(); path(grat); cx.strokeStyle = 'rgba(255,255,255,.35)'; cx.lineWidth = 0.6; cx.stroke();
    const lg = cx.createLinearGradient(0, C - R, 0, C + R); lg.addColorStop(0, V('land2')); lg.addColorStop(1, V('land1'));
    cx.beginPath(); path(land); cx.fillStyle = lg; cx.globalAlpha = 0.95; cx.fill(); cx.globalAlpha = 1; cx.strokeStyle = 'rgba(255,255,255,.5)'; cx.lineWidth = 0.5; cx.stroke();
    const rim = cx.createRadialGradient(C, C, R * 0.86, C, C, R * 1.02); rim.addColorStop(0, 'rgba(255,255,255,0)'); rim.addColorStop(1, 'rgba(255,190,200,.6)');
    cx.beginPath(); path({ type: 'Sphere' }); cx.fillStyle = rim; cx.fill();
    const t = (now - t0) / 1000;
    for (const a of arcs) {
      cx.beginPath(); path({ type: 'LineString', coordinates: d3.range(0, 1.001, 0.04).map(a.ip) });
      cx.setLineDash([3, 5]); cx.strokeStyle = 'rgba(106,75,176,.55)'; cx.lineWidth = 1.2; cx.stroke(); cx.setLineDash([]);
      if (!RM) { const ll = a.ip((t * 0.18 + a.off) % 1); if (vis(ll)) { const p = proj(ll); cx.beginPath(); cx.arc(p[0], p[1], 2.6, 0, 7); cx.fillStyle = '#6a4bb0'; cx.fill(); } }
    }
    cx.font = '13px "Varela Round", Arial'; cx.textAlign = 'center'; cx.direction = EN() ? 'ltr' : 'rtl';
    const placed = [];
    for (const d of [sel, { he: 'תל אביב', en: 'Tel Aviv', ll: TLV, home: 1 }, ...D].filter((x, i, arr) => x && arr.indexOf(x) === i)) {
      if (!vis(d.ll)) continue;
      const p = proj(d.ll), on = sel === d;
      cx.beginPath(); cx.arc(p[0], p[1], on ? 9 : 6, 0, 7); cx.fillStyle = d.home ? 'rgba(106,75,176,.3)' : 'rgba(232,96,125,.3)'; cx.fill();
      cx.beginPath(); cx.arc(p[0], p[1], on ? 5 : 3.4, 0, 7); cx.fillStyle = d.home ? '#6a4bb0' : '#e8607d'; cx.fill();
      const w = cx.measureText(nm(d)).width + 6, bx = [p[0] - w / 2, p[1] - 26, w, 16];
      if (on || !placed.some((q) => bx[0] < q[0] + q[2] && q[0] < bx[0] + bx[2] && bx[1] < q[1] + q[3] && q[1] < bx[1] + bx[3])) { placed.push(bx); cx.fillStyle = '#2e1d45'; cx.fillText(nm(d), p[0], p[1] - 12); }
    }
    if (sel) {
      if (vis(sel.ll)) { const p = proj(sel.ll); pop.style.left = Math.max(110, Math.min(size - 110, p[0])) + 'px'; pop.style.top = p[1] + 'px'; pop.style.opacity = ''; pop.classList.toggle('below', p[1] < pop.offsetHeight + 40); }
      else pop.style.opacity = '0';
    }
  }
  requestAnimationFrame(draw);
  function pick(x, y) { let best = null, bd = 22; for (const d of D) { if (!vis(d.ll)) continue; const p = proj(d.ll), dd = Math.hypot(p[0] - x, p[1] - y); if (dd < bd) { bd = dd; best = d; } } return best; }
  function rotateTo(ll) { const from = [...rot], to = [-ll[0], -ll[1] * 0.8], s = performance.now(); (function f(n) { const k = Math.min(1, (n - s) / 700), e = 1 - Math.pow(1 - k, 3); rot = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]; if (k < 1) requestAnimationFrame(f); })(s); }
  addEventListener('langchange', () => { if (sel) select(sel); });
  function select(d) {
    sel = d; rotateTo(d.ll);
    pop.innerHTML = `<b>${esc(nm(d))}</b><small>${esc(EN() ? d.ce : d.c)}</small><button class="btn" type="button">${EN() ? 'Plan ' : 'לתכנן את '}${esc(nm(d))}</button>`;
    pop.classList.remove('hide');
    pop.querySelector('button').onclick = () => { if (window.wtChoose) window.wtChoose(d.en, d.cc); document.getElementById('wz').scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' }); };
  }
  box.addEventListener('pointerdown', (e) => { if (e.target.closest('.gpop')) return; drag = { x: e.clientX, y: e.clientY, r: [...rot], m: 0 }; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m = Math.max(drag.m, Math.abs(dx) + Math.abs(dy)); const k = 180 / size; rot = [drag.r[0] + dx * k, Math.max(-60, Math.min(60, drag.r[1] - dy * k))]; });
  box.addEventListener('pointerup', (e) => { if (!drag) return; const r = cv.getBoundingClientRect(); if (drag.m < 6) { const d = pick(e.clientX - r.left, e.clientY - r.top); if (d) select(d); else { sel = null; pop.classList.add('hide'); } } drag = null; });
})();
