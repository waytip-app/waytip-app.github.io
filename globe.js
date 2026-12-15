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
  function resize() { const r = box.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); size = r.width; cv.width = size * dpr; cv.height = size * dpr; proj.translate([size / 2, size / 2]).scale(size / 2 * 0.8); }
  const ro = new ResizeObserver(resize); ro.observe(box); resize();
  const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; }); io.observe(box);
  const vis = (ll) => { const p = proj.rotate(); return d3.geoDistance(ll, [-p[0], -p[1]]) < Math.PI / 2 - 0.05; };
  function draw(now) {
    requestAnimationFrame(draw);
    if (!visible || !land || !size) return;
    if (!box.classList.contains('ready')) box.classList.add('ready');
    if (!drag && !RM && !sel) rot[0] += 0.06;
    proj.rotate(rot);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, size, size);
    const R = proj.scale(), C = size / 2;
    const t = (now - t0) / 1000;
    // הולוגרמה בצבעי האתר: ליבה סגולה שקופה, יבשות בקו ניאון ורוד, קרן סריקה וטבעות מסלול
    const g = cx.createRadialGradient(C - R * 0.3, C - R * 0.3, R * 0.1, C, C, R);
    g.addColorStop(0, 'rgba(120,85,190,.72)'); g.addColorStop(0.65, 'rgba(70,45,130,.88)'); g.addColorStop(1, 'rgba(42,26,82,.95)');
    cx.beginPath(); path({ type: 'Sphere' }); cx.fillStyle = g; cx.fill();
    cx.beginPath(); path(grat); cx.strokeStyle = 'rgba(220,190,255,.16)'; cx.lineWidth = 0.7; cx.stroke();
    cx.beginPath(); path(land); cx.fillStyle = 'rgba(255,150,190,.10)'; cx.fill();
    cx.strokeStyle = 'rgba(255,130,180,.28)'; cx.lineWidth = 4; cx.stroke();   // זוהר (בלי shadowBlur – חוסך בטלפון)
    cx.strokeStyle = 'rgba(255,190,215,.95)'; cx.lineWidth = 1.1; cx.stroke();
    // קרן סריקה שעולה ויורדת
    const sy = C + Math.sin(t * 0.6) * R * 0.8;
    cx.save(); cx.beginPath(); path({ type: 'Sphere' }); cx.clip();
    const sb = cx.createLinearGradient(0, sy - R * 0.12, 0, sy + R * 0.12);
    sb.addColorStop(0, 'rgba(255,190,160,0)'); sb.addColorStop(0.5, 'rgba(255,190,160,.28)'); sb.addColorStop(1, 'rgba(255,190,160,0)');
    cx.fillStyle = sb; cx.fillRect(0, sy - R * 0.12, size, R * 0.24); cx.restore();
    const rim = cx.createRadialGradient(C, C, R * 0.86, C, C, R * 1.01);
    rim.addColorStop(0, 'rgba(255,170,210,0)'); rim.addColorStop(1, 'rgba(255,190,220,.85)');
    cx.beginPath(); path({ type: 'Sphere' }); cx.fillStyle = rim; cx.fill();
    // טבעות מסלול עם לוויינים
    const ring = (rx, ry, tilt, col, w, sats, sp) => {
      cx.save(); cx.translate(C, C); cx.rotate(tilt);
      cx.beginPath(); cx.ellipse(0, 0, rx, ry, 0, 0, 7); cx.strokeStyle = col; cx.lineWidth = w; cx.stroke();
      for (const s0 of sats) { const an = s0 + (RM ? 0 : t * sp); cx.beginPath(); cx.arc(rx * Math.cos(an), ry * Math.sin(an), 3, 0, 7); cx.fillStyle = '#fff'; cx.fill(); cx.beginPath(); cx.arc(rx * Math.cos(an), ry * Math.sin(an), 7, 0, 7); cx.fillStyle = col; cx.fill(); }
      cx.restore();
    };
    ring(R * 1.16, R * 0.3, -0.35, 'rgba(176,140,255,.55)', 1.4, [0.6, 3.6], 0.25);
    ring(R * 1.08, R * 0.2, 0.5, 'rgba(255,170,140,.5)', 1.1, [2.2], -0.18);
    // קווי טיסה מתל אביב: קשת מוגבהת, ונקודת אור שנוסעת עליה
    for (const a of arcs) {
      const pts = d3.range(0, 1.001, 0.03).map(a.ip);
      cx.beginPath(); let first = true;
      pts.forEach((pt, i) => { if (!vis(pt)) { first = true; return; } const p = proj(pt), k = Math.sin(Math.PI * i / (pts.length - 1)) * 0.1; const x = C + (p[0] - C) * (1 + k), y = C + (p[1] - C) * (1 + k); if (first) cx.moveTo(x, y); else cx.lineTo(x, y); first = false; });
      cx.strokeStyle = 'rgba(255,170,150,.35)'; cx.lineWidth = 3.5; cx.stroke();
      cx.strokeStyle = 'rgba(255,205,180,.95)'; cx.lineWidth = 1.2; cx.stroke();
      if (!RM) { const f = (t * 0.18 + a.off) % 1, ll = a.ip(f); if (vis(ll)) { const p = proj(ll), k = Math.sin(Math.PI * f) * 0.1; const x = C + (p[0] - C) * (1 + k), y = C + (p[1] - C) * (1 + k); cx.beginPath(); cx.arc(x, y, 5, 0, 7); cx.fillStyle = 'rgba(255,220,200,.35)'; cx.fill(); cx.beginPath(); cx.arc(x, y, 2.4, 0, 7); cx.fillStyle = '#fff'; cx.fill(); } }
    }
    cx.font = '13px "Varela Round", Arial'; cx.textAlign = 'center'; cx.direction = EN() ? 'ltr' : 'rtl';
    const placed = [];
    for (const d of [sel, { he: 'תל אביב', en: 'Tel Aviv', ll: TLV, home: 1 }, ...D].filter((x, i, arr) => x && arr.indexOf(x) === i)) {
      if (!vis(d.ll)) continue;
      const p = proj(d.ll), on = sel === d;
      cx.beginPath(); cx.arc(p[0], p[1], on ? 9 : 6, 0, 7); cx.fillStyle = d.home ? 'rgba(255,205,180,.35)' : 'rgba(255,140,180,.35)'; cx.fill();
      cx.beginPath(); cx.arc(p[0], p[1], on ? 5 : 3.4, 0, 7); cx.fillStyle = d.home ? '#ffd6bf' : '#ff9ec0'; cx.fill();
      const w = cx.measureText(nm(d)).width + 6, bx = [p[0] - w / 2, p[1] - 26, w, 16];
      if (on || !placed.some((q) => bx[0] < q[0] + q[2] && q[0] < bx[0] + bx[2] && bx[1] < q[1] + q[3] && q[1] < bx[1] + bx[3])) { placed.push(bx); cx.lineWidth = 3; cx.strokeStyle = 'rgba(46,29,69,.75)'; cx.strokeText(nm(d), p[0], p[1] - 12); cx.fillStyle = '#fff'; cx.fillText(nm(d), p[0], p[1] - 12); }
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
  box.addEventListener('pointercancel', () => { drag = null; });
  box.addEventListener('lostpointercapture', () => { drag = null; });
  box.addEventListener('pointerup', (e) => { if (!drag) return; const r = cv.getBoundingClientRect(); if (drag.m < 6) { const d = pick(e.clientX - r.left, e.clientY - r.top); if (d) select(d); else { sel = null; pop.classList.add('hide'); } } drag = null; });
})();
