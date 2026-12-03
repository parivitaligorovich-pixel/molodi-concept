(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;

  /* ---------- 3D-нахил картки за курсором ---------- */
  const card = document.querySelector('.vcard');
  const stage = document.querySelector('.vcard-stage');
  const shadow = document.querySelector('.vcard-shadow');
  const REST = { rx: 9, ry: -7 };

  const setTilt = (rx, ry, gx, gy) => {
    card.style.setProperty('--rx', rx + 'deg');
    card.style.setProperty('--ry', ry + 'deg');
    card.style.setProperty('--gx', gx + '%');
    card.style.setProperty('--gy', gy + '%');
    shadow && shadow.style.setProperty('--sx', (-ry * 1.6).toFixed(1));
  };

  if (card && !reduce) {
    // Нахил рахуємо від курсора в межах розширеної зони навколо картки
    const zone = stage.closest('.h2');
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = card.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const inside = e.clientX > r.left - 40 && e.clientX < r.right + 40 && e.clientY > r.top - 40 && e.clientY < r.bottom + 40;
      const k = inside ? 1 : 0.25;                            // далеко — ледь помітно, на картці — сильно
      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / (r.width / 2)));
      const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / (r.height / 2)));
      card.classList.add('is-live');
      setTilt((-ny * 16 * k + (inside ? 0 : REST.rx * .75)).toFixed(2),
              (nx * 20 * k + (inside ? 0 : REST.ry * .75)).toFixed(2),
              (50 + nx * 50).toFixed(1), (50 + ny * 50).toFixed(1));
    });
    zone.addEventListener('pointerleave', () => {
      card.classList.remove('is-live');
      setTilt(REST.rx, REST.ry, 30, 20);
    });

    // Тач: легке «дихання» картки замість курсора
    if (!fine) {
      let t = 0;
      const idle = () => {
        t += 0.012;
        setTilt((REST.rx * .6 + Math.sin(t) * 4).toFixed(2), (REST.ry * .6 + Math.cos(t * .8) * 6).toFixed(2),
                (50 + Math.cos(t * .8) * 40).toFixed(1), (40 + Math.sin(t) * 30).toFixed(1));
        requestAnimationFrame(idle);
      };
      requestAnimationFrame(idle);
    }
  }

  /* ---------- Відеофон: проявляємо, коли готовий ---------- */
  const bgv = document.querySelector('.h2__video');
  if (bgv) {
    if (reduce) bgv.remove();
    else {
      bgv.defaultPlaybackRate = bgv.playbackRate = 0.8;                    // повільніший, «дорожчий» наїзд камери
      const on = () => bgv.classList.add('is-ready');
      bgv.readyState >= 3 ? on() : bgv.addEventListener('canplay', on, { once: true });
      bgv.addEventListener('error', () => bgv.remove(), { once: true });
    }
  }

  /* ---------- Легкий паралакс фону ---------- */
  const bg = document.querySelector('.h2__bg img');
  if (bg && fine && !reduce) {
    addEventListener('pointermove', (e) => {
      const x = (e.clientX / innerWidth - .5) * -14;
      const y = (e.clientY / innerHeight - .5) * -10;
      bg.style.setProperty('--px', x.toFixed(1) + 'px');
      bg.style.setProperty('--py', y.toFixed(1) + 'px');
    });
  }

  /* ---------- Тривалість відео на картці ---------- */
  const pv = document.querySelector('.vcard video');
  const dur = document.querySelector('.vcard__dur');
  const showDur = () => {
    if (!pv.duration || !isFinite(pv.duration)) return;
    const s = Math.round(pv.duration);
    dur.textContent = '▶ ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
  if (pv && dur) {
    pv.readyState >= 1 ? showDur() : pv.addEventListener('loadedmetadata', showDur, { once: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => en.isIntersecting ? pv.play().catch(() => {}) : pv.pause()).observe(pv);
    }
  }

  /* ---------- Пил у промені світла ---------- */
  const cv = document.querySelector('.h2__dust');
  if (cv && !reduce) {
    const ctx = cv.getContext('2d');
    let W, H, dpr, parts = [];
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(70, W / 22));
      parts = Array.from({ length: n }, () => ({
        x: Math.random() * W * .7, y: Math.random() * H,
        r: Math.random() * 1.4 + .3, vx: Math.random() * .18 + .04, vy: -(Math.random() * .22 + .05),
        a: Math.random() * .5 + .15, p: Math.random() * Math.PI * 2
      }));
    };
    const tick = () => {
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; p.p += .02;
        if (p.y < -10 || p.x > W * .8) { p.y = H + 10; p.x = Math.random() * W * .6; }
        // яскравіше ближче до джерела світла (лівий верх)
        const lit = Math.max(0, 1 - Math.hypot(p.x - W * .22, p.y - H * .1) / (W * .65));
        ctx.globalAlpha = p.a * (.35 + .65 * lit) * (.7 + .3 * Math.sin(p.p));
        ctx.fillStyle = '#ffe2b0';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      requestAnimationFrame(tick);
    };
    resize(); addEventListener('resize', resize); requestAnimationFrame(tick);
  }
})();

/* ---------- Інтро: чекаємо фон (макс. 3 с), мінімум 1.6 с показу ---------- */
(() => {
  const body = document.body;
  if (!body.classList.contains('is-intro')) return;
  const bar = document.querySelector('.intro__bar i');
  const img = document.querySelector('.h2__bg img');
  const t0 = performance.now();
  let p = 0, done = false;
  const tick = () => { if (done) return; p += (0.9 - p) * 0.04; bar && bar.style.setProperty('--p', p.toFixed(3)); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  const finish = () => {
    if (done) return; done = true;
    bar && bar.style.setProperty('--p', 1);
    setTimeout(() => {
      body.classList.replace('is-intro', 'is-in');
      setTimeout(() => document.querySelector('.intro')?.remove(), 1400);
    }, Math.max(0, 1600 - (performance.now() - t0)) + 250);
  };
  if (img && !img.complete) {
    img.addEventListener('load', finish, { once: true });
    img.addEventListener('error', finish, { once: true });
  } else finish();
  setTimeout(finish, 3000);
})();
