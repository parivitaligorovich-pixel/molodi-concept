(() => {
  const body = document.body;
  let lastFocus = null;

  /* ---------- Модалки ---------- */
  const open = (name, source) => {
    const modal = document.getElementById('modal-' + name);
    if (!modal) return;
    document.querySelectorAll('.modal:not([hidden])').forEach(close);
    lastFocus = document.activeElement;
    modal.hidden = false;
    body.classList.add('is-locked');

    if (name === 'lead') {
      modal.querySelector('[name="source"]').value = source || '';
      setTimeout(() => modal.querySelector('[name="name"]').focus(), 60);
    }
    if (name === 'video') {
      const v = modal.querySelector('video');
      v.currentTime = 0;
      v.play().catch(() => {});
    }
    if (name !== 'lead') modal.querySelector('.modal__close').focus();
  };

  const close = (modal) => {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    const v = modal.querySelector('video');
    if (v) v.pause();
    if (!document.querySelector('.modal:not([hidden])')) {
      body.classList.remove('is-locked');
      if (lastFocus) lastFocus.focus();
    }
  };

  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-open]');
    if (opener) {
      e.preventDefault();
      open(opener.dataset.open, opener.dataset.source);
      return;
    }
    if (e.target.closest('[data-close]')) close(e.target.closest('.modal'));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') document.querySelectorAll('.modal:not([hidden])').forEach(close);
  });

  /* ---------- Вкладки планувань ---------- */
  const tabs = document.querySelectorAll('[data-plan]');
  tabs.forEach((tab) => tab.addEventListener('click', () => {
    tabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
    document.querySelectorAll('[data-plan-img]').forEach((img) => {
      img.hidden = img.dataset.planImg !== tab.dataset.plan;
    });
  }));

  /* ---------- Маска телефону +380 XX XXX XX XX ---------- */
  const phone = document.querySelector('input[name="phone"]');
  const digits = (v) => {
    let d = v.replace(/\D/g, '');
    if (d.startsWith('380')) d = d.slice(3);
    else if (d.startsWith('0')) d = d.slice(1);
    return d.slice(0, 9);
  };
  const format = (d) => {
    const p = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean);
    return '+380' + (p.length ? ' ' + p.join(' ') : ' ');
  };
  phone.addEventListener('focus', () => { if (!phone.value) phone.value = '+380 '; });
  phone.addEventListener('blur', () => { if (!digits(phone.value)) phone.value = ''; });
  phone.addEventListener('input', () => {
    phone.value = format(digits(phone.value));
    phone.closest('.field').classList.remove('is-error');
  });

  /* ---------- Відправка заявки ---------- */
  const form = document.querySelector('.lead__form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (digits(phone.value).length !== 9) {
      phone.closest('.field').classList.add('is-error');
      phone.focus();
      return;
    }
    const data = Object.fromEntries(new FormData(form));
    // TODO: підключити CRM / Telegram / Wix Forms. Зараз заявка лише логується.
    console.log('Lead:', data);
    window.dataLayer && window.dataLayer.push({ event: 'lead_submit', lead_source: data.source, floor: data.floor });

    form.querySelector('.lead__step').hidden = true;
    form.querySelector('.lead__done').hidden = false;
  });

  // Після закриття — повертаємо форму у вихідний стан
  document.getElementById('modal-lead').addEventListener('click', (e) => {
    if (!e.target.closest('[data-close]')) return;
    setTimeout(() => {
      form.reset();
      form.querySelector('.lead__step').hidden = false;
      form.querySelector('.lead__done').hidden = true;
    }, 300);
  });

  /* ---------- Мобільна панель: з’являється, коли CTA героя пішли з екрана ---------- */
  const bar = document.querySelector('.m-bar');
  const heroCta = document.querySelector('[data-bar-anchor]');
  if ('IntersectionObserver' in window && bar && heroCta) {
    new IntersectionObserver(([en]) => bar.classList.toggle('is-on', !en.isIntersecting))
      .observe(heroCta);
  }

  /* ---------- Прев’ю-відео: не крутимо, коли не видно ---------- */
  const preview = document.querySelector('.loc-card__video');
  if ('IntersectionObserver' in window && preview) {
    new IntersectionObserver(([en]) => {
      en.isIntersecting ? preview.play().catch(() => {}) : preview.pause();
    }).observe(preview);
  }
})();
