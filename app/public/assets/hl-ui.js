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
  /* Inside the studio: links to a studio step move the studio; other links open in the whole window. */
  if (d.documentElement.classList.contains('hl-embed')) {
    const STEP = {'/swipe/': 'swipe', '/clips/': 'clips', '/post/': 'campaign'};
    d.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      let u; try { u = new URL(a.getAttribute('href'), location.href); } catch (err) { return; }
      if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
      e.preventDefault();
      const view = u.pathname === '/studio/' ? (u.hash.slice(1) || 'song') : STEP[u.pathname];
      if (view && window.parent !== window) window.parent.postMessage({hl: 'go', view, post: u.pathname === '/post/', n: u.searchParams.get('n')}, location.origin);
      else window.top.location.href = u.href;
    }, true);
    window.addEventListener('message', e => {
      if (e.origin === location.origin && e.data && e.data.hl === 'pause') d.querySelectorAll('video, audio').forEach(m => { try { m.pause(); } catch (err) { /* ignore */ } });
    });
  }
})();
