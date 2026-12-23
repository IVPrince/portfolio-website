(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  // Contact details: the <meta name="contact-email"> tag in index.html is the single source of truth.
  const metaEmail = $('meta[name="contact-email"]');
  const EMAIL = metaEmail ? metaEmail.content.trim() : '';
  // Add real profiles here only when the URLs exist, e.g. { label: 'GitHub', url: 'https://github.com/you' }
  const SOCIALS = [];

  /* ---------- clock (Cebu = Asia/Manila), year, email, socials ---------- */
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', hour12: false });
  const tick = () => { $('#clock').textContent = fmt.format(new Date()); };
  tick(); setInterval(tick, 15000);
  $('#year').textContent = new Date().getFullYear();

  $$('[data-mailto]').forEach((a) => { a.href = 'mailto:' + EMAIL; });
  $$('[data-email-text]').forEach((el) => { el.textContent = EMAIL; });
  const socialList = $('#socials');
  if (socialList && SOCIALS.length) {
    socialList.hidden = false;
    SOCIALS.forEach((s) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = s.url; a.textContent = s.label; a.target = '_blank'; a.rel = 'noopener noreferrer';
      li.appendChild(a); socialList.appendChild(li);
    });
  }

  /* ---------- copy email (Clipboard API, then execCommand, then select the text) ---------- */
  const toast = $('.toast');
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  };
  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* try the legacy path */ }
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }
  $('#copyMail').addEventListener('click', async () => {
    if (!EMAIL) return;
    if (await copyText(EMAIL)) { showToast('Email copied'); return; }
    const shown = $('[data-email-text]');
    if (shown) { const r = document.createRange(); r.selectNodeContents(shown); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    showToast('Copy blocked. Address selected: ' + EMAIL);
  });

  /* ---------- small-screen menu ---------- */
  const menuBtn = $('.menu-btn');
  const setMenu = (open) => {
    html.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'Close' : 'Menu';
  };
  menuBtn.addEventListener('click', () => setMenu(!html.classList.contains('menu-open')));
  $$('#links a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && html.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); }
  });
  addEventListener('resize', () => { if (innerWidth > 760) setMenu(false); });

  /* ---------- hero stage: pick which piece fills it ---------- */
  const stage = $('.stage');
  const stImg = $('.stage__img .look', stage), stXr = $('.stage__img .xr', stage);
  const stProj = $('.stage__proj', stage), stName = $('.stage__name', stage);
  const picks = $$('.stage__pick', stage);
  let swapTimer;
  picks.forEach((b) => b.addEventListener('click', () => {
    if (b.getAttribute('aria-pressed') === 'true') return;
    picks.forEach((p) => p.setAttribute('aria-pressed', String(p === b)));
    const d = b.dataset;
    const next = new Image();
    next.src = d.src;
    stage.classList.add('is-swapping');
    clearTimeout(swapTimer);
    const apply = () => {
      stImg.src = d.src; stImg.alt = d.alt;
      stXr.src = d.xr;
      stProj.textContent = d.proj; stName.textContent = d.name;
      const box = stImg.closest('.pl__img');
      box.style.setProperty('--ar', d.ar);
      box.setAttribute('aria-label', 'View larger: ' + d.alt);
      swapTimer = setTimeout(() => stage.classList.remove('is-swapping'), reduce ? 0 : 60);
    };
    (next.decode ? next.decode() : Promise.resolve()).then(apply, apply);
  }));

  // shows every outline at once (mouse only: style.css hides this button and the outlines on touch screens)
  const linesBtn = $('[data-lines]');
  if (linesBtn) linesBtn.addEventListener('click', () => {
    const on = !html.classList.contains('lines-on');
    html.classList.toggle('lines-on', on);
    linesBtn.setAttribute('aria-pressed', String(on));
    linesBtn.textContent = on ? 'Show the images' : 'Show outlines';
  });

  // the lens follows the pointer
  const place = (el, e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--x', (e.clientX - r.left) + 'px');
    el.style.setProperty('--y', (e.clientY - r.top) + 'px');
  };

  /* ---------- work images: the same lens, plus a full-size viewer ---------- */
  const lb = $('#lightbox');
  const lbImg = lb && $('img', lb), lbCap = lb && $('.lb__cap', lb);
  let lbFrom = null, lbTapped = false;
  const openLb = (img, from) => {
    lbImg.src = img.src; // always the full-size file, even when the page shows the small copy
    lbImg.alt = img.alt;
    const proj = from.closest('.proj');
    const name = proj ? $('.ph', proj).textContent : '';
    const cap = $('figcaption', from.closest('figure'));
    lbCap.textContent = [name, cap && cap.textContent.trim()].filter(Boolean).join(': ');
    lbFrom = from;
    lb.showModal();
  };
  if (lb && lb.showModal) {
    // give keyboard users their place back; after a tap or click, don't leave a focus ring behind
    lb.addEventListener('close', () => { if (lbFrom) lbTapped ? lbFrom.blur() : lbFrom.focus(); });
    lb.addEventListener('click', () => lb.close());
  }
  $$('.pl__img').forEach((box) => {
    if (fine) box.addEventListener('pointermove', (e) => place(box, e));
    const img = $('.look', box);
    if (!img || !lb || !lb.showModal) return;
    box.tabIndex = 0;
    box.setAttribute('role', 'button');
    box.setAttribute('aria-label', 'View larger: ' + img.alt);
    box.addEventListener('click', (e) => { lbTapped = e.detail > 0; openLb(img, box); });
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lbTapped = false; openLb(img, box); }
    });
  });

  /* ---------- optional media: show a figure only once its image really loaded ---------- */
  // (only the finished image counts; an X-ray drawing alone must not reveal a figure)
  const showOpt = (img) => {
    const box = img.closest('[data-opt]');
    if (!box || img.classList.contains('xr') || box.classList.contains('is-ready') || !img.naturalWidth) return;
    box.classList.add('is-ready');
  };
  document.addEventListener('load', (e) => { if (e.target.tagName === 'IMG') showOpt(e.target); }, true);
  $$('[data-opt] img').forEach(showOpt); // images that finished loading before this script ran
})();
