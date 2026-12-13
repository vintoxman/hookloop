/* HOOKLOOP UI v2: active link, phone menu, header state, scroll reveals, card spotlight. */
(() => {
  'use strict';
  const d = document;
  const path = location.pathname.replace(/index\.html$/, '');
  d.querySelectorAll('.hl-links a, .hl-sheet a, .hl-flow a').forEach(a => {
    const h = (a.getAttribute('href') || '').split('#')[0];
    if (h && h !== '/' && path.startsWith(h) && !(a.getAttribute('href') || '').includes('#')) a.setAttribute('aria-current', 'page');
  });
  const burger = d.querySelector('.hl-burger'), sheet = d.getElementById('hl-sheet');
  if (burger && sheet) {
    const set = open => { sheet.hidden = !open; burger.setAttribute('aria-expanded', String(open)); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); };
    burger.addEventListener('click', () => set(sheet.hidden));
    sheet.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    d.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  }
  const nav = d.querySelector('.hl-nav');
  const onScroll = () => nav && nav.classList.toggle('is-scrolled', window.scrollY > 6);
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    const arm = () => d.querySelectorAll('[data-reveal]:not(.hl-armed):not(.is-in)').forEach(el => {
      if (el.getBoundingClientRect().top > window.innerHeight * 0.9) { el.classList.add('hl-armed'); io.observe(el); } else el.classList.add('is-in');
    });
    window.hlReveal = arm;
    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', arm); else arm();
  }
  d.addEventListener('pointermove', e => {
    const c = e.target.closest && e.target.closest('.hl-spot'); if (!c) return;
    const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });
})();
