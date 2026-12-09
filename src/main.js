import raw from './data.json';
import { slides, derive, fmt } from './slides.js';

{
  const D = derive(raw);
  const stage = document.getElementById('stage');
  const host = document.getElementById('slides');
  const barsEl = document.getElementById('bars');
  const pauseBtn = document.getElementById('pause');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = 'cubic-bezier(.2,.85,.25,1)';
  let i = 0;
  let paused = false;
  let timer = null;
  let left = 0;
  let startedAt = 0;

  barsEl.innerHTML = slides.map(() => '<i><b></b></i>').join('');
  const bars = [...barsEl.children];

  const css = (el, name) => getComputedStyle(el).getPropertyValue(name).trim();

  // ---------- charts ----------
  const charts = {
    dots(cv, root) {
      const W = cv.clientWidth, H = cv.clientHeight, dpr = devicePixelRatio || 1;
      cv.width = W * dpr; cv.height = H * dpr;
      const ctx = cv.getContext('2d');
      ctx.scale(dpr, dpr);
      const N = D.totals.likes, reels = D.totals.reelsLiked;
      const cell = Math.sqrt((W * H) / N);
      const cols = Math.floor(W / cell), rows = Math.ceil(N / cols);
      const ch = H / rows, cw = W / cols, r = Math.max(0.7, Math.min(cw, ch) * 0.36);
      const fg = css(root, '--fg'), ac = css(root, '--ac');
      // seeded shuffle so reels and posts interleave like a real feed, but reels dominate
      let s = 7;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const kinds = Array.from({ length: N }, (_, k) => (k < reels ? 1 : 0)).sort(() => rnd() - 0.5);
      const drawUpTo = (from, to) => {
        for (let k = from; k < to; k++) {
          const x = (k % cols) * cw + cw / 2, y = Math.floor(k / cols) * ch + ch / 2;
          ctx.fillStyle = kinds[k] ? ac : fg;
          ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
        }
      };
      if (reduced) return drawUpTo(0, N);
      let done = 0;
      const t0 = performance.now();
      const step = (t) => {
        if (!cv.isConnected) return;
        const p = Math.min(1, (t - t0) / 2200);
        const target = Math.floor(N * (1 - (1 - p) ** 3));
        drawUpTo(done, target); done = target;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },

    clock(svg) {
      const W = svg.clientWidth, H = svg.clientHeight;
      const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 26, r0 = R * 0.34;
      const max = Math.max(...D.hourly.map((h) => h.all));
      const a = (h) => (h / 24) * Math.PI * 2 - Math.PI / 2;
      const bw = ((Math.PI * 2) / 24) * 0.62;
      const wedge = (h, len) => {
        const a0 = a(h) - bw / 2, a1 = a(h) + bw / 2, r1 = r0 + len;
        const p = (rr, aa) => `${(cx + rr * Math.cos(aa)).toFixed(1)},${(cy + rr * Math.sin(aa)).toFixed(1)}`;
        return `M${p(r0, a0)} L${p(r1, a0)} A${r1},${r1} 0 0 1 ${p(r1, a1)} L${p(r0, a1)} A${r0},${r0} 0 0 0 ${p(r0, a0)}Z`;
      };
      const labels = [0, 6, 12, 18].map((h) => {
        const x = cx + (R + 14) * Math.cos(a(h)), y = cy + (R + 14) * Math.sin(a(h));
        return `<text x="${x}" y="${y}" font-size="13" fill="currentColor" opacity=".6" text-anchor="middle" dominant-baseline="middle">${['12a', '6a', '12p', '6p'][h / 6]}</text>`;
      }).join('');
      svg.innerHTML = `
        <circle cx="${cx}" cy="${cy}" r="${r0 - 6}" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-dasharray="2 5"/>
        <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="currentColor" stroke-opacity=".08"/>
        ${D.hourly.map((h) => `<path d="${wedge(h.h, Math.max(3, ((R - r0) * h.all) / max))}" fill="${h.h === D.peakHour ? 'var(--ac)' : 'currentColor'}" fill-opacity="${h.h === D.peakHour ? 1 : 0.28 + 0.5 * (h.all / max)}" style="transform-origin:${cx}px ${cy}px" data-spoke="${h.h}"/>`).join('')}
        ${labels}
        <text x="${cx}" y="${cy - 6}" text-anchor="middle" font-size="13" fill="currentColor" opacity=".6">at peak</text>
        <text x="${cx}" y="${cy + 14}" text-anchor="middle" font-size="16" font-weight="700" fill="var(--ac)">${fmt(D.hourly[D.peakHour].all)}</text>`;
      if (!reduced) svg.querySelectorAll('[data-spoke]').forEach((p, k) =>
        p.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 600, delay: 200 + k * 35, easing: ease, fill: 'both' }));
    },

    ridge(svg) {
      const W = svg.clientWidth, H = svg.clientHeight;
      const m = D.monthly, n = m.length;
      const pad = { l: 4, r: 4, t: 34, b: 24 };
      const max = Math.max(...m.map((x) => x.all));
      const X = (k) => pad.l + (k * (W - pad.l - pad.r)) / (n - 1);
      const Y = (v) => H - pad.b - (v / max) * (H - pad.t - pad.b);
      let d = `M${X(0)},${Y(m[0].all)}`;
      for (let k = 1; k < n; k++) {
        const x0 = X(k - 1), x1 = X(k), xm = (x0 + x1) / 2;
        d += ` C${xm},${Y(m[k - 1].all)} ${xm},${Y(m[k].all)} ${x1},${Y(m[k].all)}`;
      }
      const pk = m.indexOf(D.peakMonth);
      const px = X(pk), py = Y(D.peakMonth.all);
      const anchor = px > W * 0.7 ? 'end' : px < W * 0.3 ? 'start' : 'middle';
      svg.innerHTML = `
        <path d="${d} L${X(n - 1)},${H - pad.b} L${X(0)},${H - pad.b}Z" fill="currentColor" data-mass/>
        <path d="${d}" fill="none" stroke="var(--ac)" stroke-width="3" data-line/>
        <circle cx="${px}" cy="${py}" r="7" fill="var(--ac)" stroke="currentColor" stroke-width="3"/>
        <text x="${px}" y="${py - 16}" text-anchor="${anchor}" font-size="14" font-weight="700" fill="currentColor">${fmt(D.peakMonth.all)} actions</text>
        ${m.map((x, k) => (n > 8 && k % 2 && k !== pk ? '' : `<text x="${X(k)}" y="${H - 4}" text-anchor="${k === 0 ? 'start' : k === n - 1 ? 'end' : 'middle'}" font-size="13" fill="currentColor" opacity="${k === pk ? 1 : 0.6}">${x.m}${k === n - 1 && D.partialLast ? ' so far' : ''}</text>`)).join('')}`;
      if (!reduced) {
        const mass = svg.querySelector('[data-mass]');
        mass.style.transformOrigin = `0 ${H - pad.b}px`;
        mass.animate([{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 1100, delay: 250, easing: ease, fill: 'both' });
        const line = svg.querySelector('[data-line]');
        const L = line.getTotalLength();
        line.animate([{ strokeDasharray: `${L}`, strokeDashoffset: L }, { strokeDasharray: `${L}`, strokeDashoffset: 0 }], { duration: 1400, delay: 400, easing: ease, fill: 'both' });
      }
    },

    reels(svg) {
      // two stacks of reel "cards", one per 50 reels, received vs sent
      const W = svg.clientWidth, H = svg.clientHeight;
      const per = 50;
      const a = Math.ceil(D.totals.reelsReceived / per), b = Math.ceil(D.totals.reelsSent / per);
      const cols = Math.ceil(Math.max(a, b) / Math.max(1, Math.floor((H - 30) / 16)));
      const colW = (W / 2 - 18) / Math.max(1, cols);
      const rowsMax = Math.ceil(Math.max(a, b) / cols);
      const ch = Math.min(14, (H - 30) / rowsMax - 2);
      const stack = (count, x0, fill) => Array.from({ length: count }, (_, k) => {
        const c = k % cols, rI = Math.floor(k / cols);
        return `<rect x="${x0 + c * colW + 1}" y="${H - 28 - (rI + 1) * (ch + 2)}" width="${colW - 3}" height="${ch}" rx="2" fill="${fill}" data-card style="--k:${rI}"/>`;
      }).join('');
      svg.innerHTML = `
        ${stack(a, 0, 'var(--ac)')}${stack(b, W / 2 + 18, 'currentColor')}
        <text x="0" y="${H - 6}" font-size="14" fill="currentColor">Received</text>
        <text x="${W / 2 + 18}" y="${H - 6}" font-size="14" fill="currentColor">Sent</text>
        <text x="${W}" y="16" text-anchor="end" font-size="13" fill="currentColor" opacity=".6">each block = ${per} reels</text>`;
      if (!reduced) svg.querySelectorAll('[data-card]').forEach((r) => {
        const k = +r.style.getPropertyValue('--k');
        r.animate([{ opacity: 0, transform: 'translateY(-20px)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 250 + k * 45, easing: ease, fill: 'both' });
      });
    },
  };

  // big figures shrink to fit their column instead of overflowing
  function fit(root) {
    // measure with final figures even if a count-up is mid-flight
    const counters = [...root.querySelectorAll('[data-count]')].map((c) => [c, c.textContent]);
    counters.forEach(([c]) => { c.textContent = fmt(+c.dataset.count); });
    root.querySelectorAll('.num, .person, .quote, .stat strong').forEach((el) => {
      el.style.fontSize = '';
      el.style.whiteSpace = el.classList.contains('num') ? 'nowrap' : '';
      const pc = getComputedStyle(el.parentElement);
      const avail = el.parentElement.clientWidth - parseFloat(pc.paddingLeft) - parseFloat(pc.paddingRight);
      const need = el.scrollWidth;
      if (need > avail) el.style.fontSize = `${parseFloat(getComputedStyle(el).fontSize) * (avail / need) * 0.98}px`;
    });
    counters.forEach(([c, t]) => { c.textContent = t; });
  }

  // ---------- entrance motion ----------
  function enter(root) {
    if (reduced) return;
    let k = 0;
    root.querySelectorAll('[data-a], .reveal > span').forEach((el) => {
      const isReveal = el.parentElement.classList.contains('reveal');
      el.animate(
        isReveal ? [{ transform: 'translateY(105%)' }, { transform: 'none' }] : [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }],
        { duration: isReveal ? 850 : 650, delay: 80 + k++ * 90, easing: ease, fill: 'both' });
    });
    root.querySelectorAll('[data-grow]').forEach((el, j) =>
      el.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 900, delay: 350 + j * 80, easing: ease, fill: 'both' }));
    root.querySelectorAll('[data-rise]').forEach((el, j) =>
      el.animate([{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 700, delay: 400 + j * 50, easing: ease, fill: 'both' }));
    root.querySelectorAll('[data-pop]').forEach((el) =>
      el.animate([{ transform: 'scale(.2) rotate(-30deg)' }, { transform: 'scale(1.12) rotate(6deg)', offset: 0.7 }, { transform: 'none' }], { duration: 900, delay: 150, easing: ease, fill: 'both' }));
    root.querySelectorAll('[data-count]').forEach((el) => {
      const target = +el.dataset.count, t0 = performance.now() + 150, d = 1400;
      const tick = (t) => {
        if (!el.isConnected) return;
        const p = Math.max(0, Math.min(1, (t - t0) / d));
        el.textContent = fmt(target * (1 - (1 - p) ** 4));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  // ---------- navigation ----------
  function schedule(ms) {
    clearTimeout(timer);
    left = ms;
    if (!ms || reduced || paused) return;
    startedAt = performance.now();
    timer = setTimeout(() => go(i + 1), ms);
  }

  function setPaused(v) {
    paused = v;
    stage.classList.toggle('paused', v);
    pauseBtn.textContent = v ? '▶' : 'II';
    pauseBtn.setAttribute('aria-label', v ? 'Play' : 'Pause');
    if (v) { clearTimeout(timer); left -= performance.now() - startedAt; }
    else schedule(left);
  }

  function go(n) {
    if (n < 0 || n >= slides.length) return;
    i = n;
    const s = slides[i];
    host.innerHTML = '';
    const el = document.createElement('section');
    el.className = `slide ${s.theme}`;
    el.setAttribute('aria-label', `Slide ${i + 1} of ${slides.length}`);
    el.innerHTML = s.html(D);
    host.append(el);
    fit(el);
    document.fonts.ready.then(() => el.isConnected && fit(el));
    stage.className = `stage ${s.theme}${paused ? ' paused' : ''}`;
    document.documentElement.className = s.theme;
    document.querySelector('meta[name=theme-color]').content = css(el, '--bg');
    bars.forEach((b, k) => {
      b.className = k < i ? 'done' : k === i ? 'now' : '';
      b.style.setProperty('--dur', `${s.dur || 9999}s`);
      if (k === i && !s.dur) b.className = 'done';
    });
    // restart the bar animation
    const nb = bars[i].firstChild; nb.style.animation = 'none'; void nb.offsetWidth; nb.style.animation = '';
    requestAnimationFrame(() => {
      el.querySelectorAll('[data-chart]').forEach((c) => charts[c.dataset.chart]?.(c, el));
      enter(el);
    });
    if (s.id === 'summary') wireSummary(el);
    schedule(s.dur * 1000);
  }

  function wireSummary(el) {
    el.querySelector('#again').addEventListener('click', (e) => { e.stopPropagation(); go(0); });
    el.querySelector('#save').addEventListener('click', async (e) => {
      e.stopPropagation();
      const btn = e.currentTarget;
      btn.textContent = 'Rendering…';
      try {
        const { toPng } = await import('html-to-image');
        await document.fonts.ready;
        const node = el.querySelector('#poster');
        const url = await toPng(node, { pixelRatio: 3, cacheBust: true });
        const a = document.createElement('a');
        a.href = url; a.download = `afterscroll-${D.year}-${D.profile.username}.png`; a.click();
        btn.textContent = 'Saved';
      } catch (err) {
        console.error(err);
        btn.textContent = 'Could not save';
      }
    });
  }

  // tap zones: left third back, rest forward; press-and-hold pauses
  let downAt = 0, holdT = null, held = false;
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    downAt = performance.now(); held = false;
    holdT = setTimeout(() => { held = true; if (!paused) setPaused(true); }, 260);
  });
  stage.addEventListener('pointerup', (e) => {
    clearTimeout(holdT);
    if (e.target.closest('button') || !downAt) return;
    downAt = 0;
    if (held) { setPaused(false); return; }
    const r = stage.getBoundingClientRect();
    go(e.clientX - r.left < r.width * 0.3 ? i - 1 : i + 1);
  });
  stage.addEventListener('pointercancel', () => { clearTimeout(holdT); if (held) setPaused(false); });
  pauseBtn.addEventListener('click', (e) => { e.stopPropagation(); setPaused(!paused); });
  document.querySelector('.nav-prev').addEventListener('click', () => go(i - 1));
  document.querySelector('.nav-next').addEventListener('click', () => go(i + 1));
  addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') go(i + 1);
    else if (e.key === 'ArrowLeft') go(i - 1);
    else if (e.key === ' ') { e.preventDefault(); setPaused(!paused); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !paused) setPaused(true); });

  // redraw charts at real size when the stage resizes
  let rz;
  const ro = new ResizeObserver(() => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      const el = host.firstElementChild;
      if (el) fit(el);
      el?.querySelectorAll('[data-chart]').forEach((c) => charts[c.dataset.chart]?.(c, el));
    }, 150);
  });
  ro.observe(stage);

  window.__afterscroll = { go, slides: slides.map((s) => s.id) }; // debug hook for layout checks

  // preload images, then start
  const srcs = [D.profile.avatar, ...D.storyMedia.map((s) => s.src), ...D.posts.flatMap((p) => p.images)];
  srcs.forEach((src) => { const im = new Image(); im.src = src; });
  const start = new URLSearchParams(location.search).get('s');
  Promise.all(['900 100px Archivo', '800 100px Archivo', '500 16px "Instrument Sans"', '700 16px "Instrument Sans"'].map((f) => document.fonts.load(f).catch(() => null)))
    .then(() => document.fonts.ready).then(() => go(Math.max(0, slides.findIndex((s) => s.id === start))));
}
