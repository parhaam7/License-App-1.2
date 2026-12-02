/* ==========================================================================
   Core runtime: state, storage, i18n, icons, popovers, tooltips, toasts, router.
   Classic script (no modules) so the app opens straight from the file system.
   ========================================================================== */
(function(){
'use strict';
const LA = window.LA = { pages: {}, routes: {}, dict: { fa: {}, en: {} }, data: {}, hooks: {} };

/* ---------- storage (wrapped: may be blocked) ---------- */
function mk(store){
  return {
    get(k, d){ try{ const v = store.getItem('la.' + k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } },
    set(k, v){ try{ store.setItem('la.' + k, JSON.stringify(v)); }catch(e){} },
    del(k){ try{ store.removeItem('la.' + k); }catch(e){} }
  };
}
let ls, ss; try{ ls = mk(window.localStorage); ss = mk(window.sessionStorage); }catch(e){ ls = ss = { get:(k,d)=>d, set(){}, del(){} }; }
LA.prefs = ls; LA.session = ss;

/* ---------- state ---------- */
LA.state = {
  lang: ls.get('lang', 'fa'),
  theme: ls.get('theme', 'dark'),
  collapsed: ls.get('collapsed', false),
  solid: ls.get('solid', false),
  userId: ss.get('user', null),
  sim: { network: false, loading: false, empty: false }    // demo switches (see role menu)
};
LA.isRTL = () => LA.state.lang === 'fa';

/* ---------- helpers ---------- */
const FA = '۰۱۲۳۴۵۶۷۸۹';
LA.n = v => String(v).replace(/\d/g, d => LA.state.lang === 'fa' ? FA[d] : d);
LA.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
LA.L = (fa, en) => LA.state.lang === 'fa' ? fa : en;
LA.pick = o => (o && typeof o === 'object') ? (o[LA.state.lang] ?? o.fa) : o;
LA.add = (lang, obj) => Object.assign(LA.dict[lang], obj);
LA.t = (k, p) => {
  let s = LA.dict[LA.state.lang][k]; if(s == null) s = LA.dict.fa[k]; if(s == null) return k;
  return p ? s.replace(/\{(\w+)\}/g, (m, x) => p[x] == null ? m : (typeof p[x] === 'number' ? LA.n(p[x]) : p[x])) : s;
};
LA.$ = (s, r = document) => r.querySelector(s);
LA.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
LA.wait = ms => new Promise(r => setTimeout(r, ms));
LA.isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
LA.kbd = () => LA.isMac ? '⌘K' : 'Ctrl K';
/* mono id: LTR isolate so identifiers keep their order inside RTL text */
LA.id = s => `<span class="mono">${LA.esc(s)}</span>`;
LA.mark = (text, q) => {
  const e = LA.esc(text); if(!q) return e;
  const i = text.toLowerCase().indexOf(q.toLowerCase()); if(i < 0) return e;
  return LA.esc(text.slice(0, i)) + '<mark>' + LA.esc(text.slice(i, i + q.length)) + '</mark>' + LA.esc(text.slice(i + q.length));
};
/* relative time: minutes ago → localized string */
LA.ago = min => {
  if(min < 1) return LA.L('همین حالا', 'Just now');
  if(min < 60) return LA.L(`${LA.n(min)} دقیقه پیش`, `${min} min ago`);
  if(min < 60 * 24) { const h = Math.round(min / 60); return LA.L(`${LA.n(h)} ساعت پیش`, `${h} hour${h > 1 ? 's' : ''} ago`); }
  if(min < 60 * 48) return LA.L('دیروز', 'Yesterday');
  const d = Math.round(min / 1440); return LA.L(`${LA.n(d)} روز پیش`, `${d} days ago`);
};
LA.today = () => (LA.cal && LA.cal() === 'jalali') ? LA.L('شنبه ۱۴۰۵/۰۷/۲۵', 'Saturday 1405/07/25') : LA.L('شنبه ۱۷ اکتبر ۲۰۲۶', 'Saturday, 17 Oct 2026');
LA.initials = name => LA.state.lang === 'fa' ? (name || '').trim().charAt(0) : (name || '').trim().charAt(0);

/* ---------- icons (24px grid, 1.75 stroke, round caps) ---------- */
const P = {
  home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9.5"/><path d="M9.5 21v-6h5v6"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.7a3.5 3.5 0 0 1 0 6.6"/><path d="M18 14.3c2 .7 3.5 2.6 3.5 5.7"/>',
  filecheck:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="m9 14.2 2 2 4-4"/>',
  clipcheck:'<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4.2V3.8A1.8 1.8 0 0 1 10.8 2h2.4A1.8 1.8 0 0 1 15 3.8v.4"/><path d="m9 13.2 2 2 4-4"/>',
  list:'<path d="M8.5 6H21M8.5 12H21M8.5 18H21"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" stroke-width="2.6"/>',
  monitor:'<rect x="2.5" y="4" width="19" height="13" rx="2.5"/><path d="M8 21h8M12 17v4"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12.5 9 5 9-5"/><path d="m3 17 9 5 9-5" opacity=".0"/>',
  box:'<path d="m12 2.6 8.4 4.7v9.4L12 21.4l-8.4-4.7V7.3z"/><path d="m3.8 7.2 8.2 4.7 8.2-4.7M12 12v9.2"/>',
  shield:'<path d="M12 3 4.5 6v5.5c0 4.5 3.1 8.2 7.5 9.5 4.4-1.3 7.5-5 7.5-9.5V6z"/>',
  shieldcheck:'<path d="M12 3 4.5 6v5.5c0 4.5 3.1 8.2 7.5 9.5 4.4-1.3 7.5-5 7.5-9.5V6z"/><path d="m8.8 12 2.2 2.2 4.2-4.4"/>',
  send:'<path d="M21 3 10.5 13.5"/><path d="M21 3l-6.5 18-4-7.5L3 9.5z"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
  userplus:'<circle cx="10" cy="8" r="4"/><path d="M2.5 21c0-4 3.4-6.5 7.5-6.5 1.4 0 2.7.3 3.8.8"/><path d="M19 14v6M16 17h6"/>',
  activity:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="m20.5 20.5-4.7-4.7"/>',
  bell:'<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20.3a2.2 2.2 0 0 0 4 0"/>',
  moon:'<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  copy:'<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/>',
  eyeoff:'<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.7C3.9 8.5 2 12 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  checkc:'<circle cx="12" cy="12" r="9"/><path d="m8 12.2 2.8 2.8L16 9.5"/>',
  xc:'<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
  circle:'<circle cx="12" cy="12" r="9"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  download:'<path d="M12 3v12M7 10.5l5 5 5-5M4.5 20h15"/>',
  pencil:'<path d="M4 20l1-4.2L16.3 4.5a2.1 2.1 0 0 1 3 3L8 18.8z"/><path d="m14.5 6.3 3 3"/>',
  ban:'<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  chevd:'<path d="m6 9 6 6 6-6"/>', chevr:'<path d="m9 6 6 6-6 6"/>', chevl:'<path d="m15 6-6 6 6 6"/>',
  panel:'<rect x="3" y="4" width="18" height="16" rx="3.5"/><path d="M9 4v16"/>',
  swap:'<path d="M4 8h14.5l-3.5-3.5M20 16H5.5L9 19.5"/>',
  logout:'<path d="M9.5 4H6.5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3M16 8l4 4-4 4M20 12H9.5"/>',
  sliders:'<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.5" cy="7" r="2.3"/><circle cx="8.5" cy="17" r="2.3"/>',
  alert:'<path d="M12 3.6 2.6 19.8a.8.8 0 0 0 .7 1.2h17.4a.8.8 0 0 0 .7-1.2z"/><path d="M12 10v4.5M12 17.6h.01" stroke-width="2"/>',
  lock:'<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.2 3.2 3.2 14.8 0 18M12 3c-3.2 3.2-3.2 14.8 0 18"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>', check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  arrowur:'<path d="M7 17 17 7M8 7h9v9"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8h.01" stroke-width="2"/>',
  refresh:'<path d="M20 11a8 8 0 0 0-14.5-4M4 4v4h4M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4"/>',
  wifioff:'<path d="M3 3l18 18"/><path d="M8.5 16.4a5 5 0 0 1 7 0M5 12.9a10 10 0 0 1 3.5-2M12 20h.01M10.7 5.2A15 15 0 0 1 22 9M2 9a15 15 0 0 1 4.4-2.6"/>',
  key:'<circle cx="8" cy="15" r="4.5"/><path d="m11.3 11.7 9-9M16.5 6.5l3 3M14 9l2 2"/>',
  building:'<path d="M5 21V4.5A1.5 1.5 0 0 1 6.5 3h8A1.5 1.5 0 0 1 16 4.5V21M16 10h2.5A1.5 1.5 0 0 1 20 11.5V21M3 21h18M9 7.5h2M9 11.5h2M9 15.5h2"/>',
  folder:'<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2.5h7.5A2.5 2.5 0 0 1 21 10v7.5A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5z"/>',
  history:'<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5"/><path d="M3.5 4v4.5H8M12 7.5V12l3 2"/>',
  cmd:'<path d="M9 9h6v6H9zM9 9V6.5A2.5 2.5 0 1 0 6.5 9H9zM15 9h2.5A2.5 2.5 0 1 0 15 6.5zM9 15H6.5A2.5 2.5 0 1 0 9 17.5zM15 15v2.5a2.5 2.5 0 1 0 2.5-2.5z"/>',
  keyret:'<path d="M20 5v7a3 3 0 0 1-3 3H5M9 11l-4 4 4 4"/>',
  updown:'<path d="M8 5v14M5 16l3 3 3-3M16 19V5M13 8l3-3 3 3"/>',
  inbox:'<path d="M3.5 13.5 6 5.8A2 2 0 0 1 7.9 4.5h8.2a2 2 0 0 1 1.9 1.3l2.5 7.7"/><path d="M3.5 13.5V18a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-4.5h-5.2a2.8 2.8 0 0 1-5.6 0z"/>',
  bookmark:'<path d="M6.5 4h11a1 1 0 0 1 1 1v15l-6.5-4-6.5 4V5a1 1 0 0 1 1-1z"/>',
  sparkle:'<path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.3l-1.9-5.5L4.5 10.9 10.1 9z"/>'
};
LA.icon = (n, cls = '', sw) => `<svg class="${cls}" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="${sw || 1.75}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
LA.logo = () => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4.5 6v5.5c0 4.5 3.1 8.2 7.5 9.5 4.4-1.3 7.5-5 7.5-9.5V6z"/><circle cx="12" cy="10.2" r="2"/><path d="M12 12.2V16"/></svg>`;

/* ---------- pointer light (hover glow follows the cursor) ---------- */
const LIT = '.btn,.chip,.radio,.lit,.nav-item,.stat,.sb-org,.sb-user,.menu-item,.pal-row,.notif-item,.search-pill,.role-pill,.demo-chip';
let litRaf = 0;
document.addEventListener('pointermove', e => {
  const el = e.target.closest && e.target.closest(LIT); if(!el) return;
  if(litRaf) return; litRaf = requestAnimationFrame(() => {
    litRaf = 0; const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });
}, { passive: true });

/* ---------- tooltip ---------- */
let tipEl = null;
document.addEventListener('mouseover', e => {
  const t = e.target.closest && e.target.closest('[data-tip]'); if(!t || !t.dataset.tip) return;
  if(tipEl) tipEl.remove();
  tipEl = document.createElement('div'); tipEl.className = 'tip'; tipEl.textContent = t.dataset.tip; document.body.appendChild(tipEl);
  const r = t.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight; let x, y;
  if(t.dataset.tipSide === 'end'){ y = r.top + (r.height - h) / 2; x = LA.isRTL() ? r.left - w - 12 : r.right + 12; }
  else { x = r.left + (r.width - w) / 2; y = r.bottom + 10; }
  tipEl.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + 'px'; tipEl.style.top = y + 'px';
  requestAnimationFrame(() => tipEl && tipEl.classList.add('on'));
});
document.addEventListener('pointerdown', () => { if(tipEl){ const t = tipEl; tipEl = null; t.remove(); } }, true);
document.addEventListener('mouseout', e => { if(tipEl && e.target.closest && e.target.closest('[data-tip]')){ const t = tipEl; tipEl = null; t.classList.remove('on'); setTimeout(() => t.remove(), 180); } });

/* ---------- toasts ---------- */
LA.toast = (msg, kind = 'ok') => {
  let host = LA.$('.toasts'); if(!host){ host = document.createElement('div'); host.className = 'toasts'; host.setAttribute('role', 'status'); host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
  const el = document.createElement('div'); el.className = 'toast' + (kind === 'info' ? ' toast--info' : '');
  el.innerHTML = LA.icon(kind === 'info' ? 'info' : 'checkc') + '<span>' + LA.esc(msg) + '</span>'; host.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 3200);
};

/* ---------- popover manager (one transient surface at a time) ---------- */
const layer = () => LA.$('#layer');
LA.pop = {
  cur: null,
  isOpenFor(anchor){ return !!(this.cur && this.cur.anchor === anchor); },
  open(o){
    this.close(true);
    const el = document.createElement('div'); el.className = 'pop ' + (o.cls || ''); el.setAttribute('role', o.role || 'menu'); el.innerHTML = o.html; el.style.visibility = 'hidden';
    layer().appendChild(el);
    const a = o.anchor.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, rtl = LA.isRTL(), M = 12;
    let x = o.align === 'start' ? (rtl ? a.right - w : a.left) : o.align === 'center' ? a.left + (a.width - w) / 2 : (rtl ? a.left : a.right - w);
    let y = o.side === 'top' ? a.top - h - 10 : a.bottom + 10;
    if(o.side === 'end'){ x = rtl ? a.left - w - 10 : a.right + 10; y = a.top; }
    x = Math.max(M, Math.min(innerWidth - w - M, x)); y = Math.max(M, Math.min(innerHeight - h - M, y));
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.style.setProperty('--ox', Math.max(0, Math.min(w, a.left + a.width / 2 - x)) + 'px');
    el.style.setProperty('--oy', (o.side === 'top' ? h : 0) + 'px');
    el.style.visibility = '';
    this.cur = { el, anchor: o.anchor, onClose: o.onClose };
    o.anchor.setAttribute('aria-expanded', 'true');
    if(o.onOpen) o.onOpen(el);
    const first = el.querySelector('[data-autofocus],.menu-item'); if(first && o.focus !== false) first.focus({ preventScroll: true });
    return el;
  },
  close(silent){
    const c = this.cur; if(!c) return; this.cur = null;
    c.anchor.removeAttribute('aria-expanded'); c.el.classList.add('out');
    setTimeout(() => c.el.remove(), 200);
    if(c.onClose) c.onClose();
    if(!silent && document.activeElement && c.el.contains(document.activeElement)) c.anchor.focus({ preventScroll: true });
  }
};
document.addEventListener('pointerdown', e => {
  const c = LA.pop.cur; if(!c) return;
  if(!c.el.contains(e.target) && !c.anchor.contains(e.target)) LA.pop.close(true);
}, true);
document.addEventListener('keydown', e => {
  const c = LA.pop.cur; if(!c) return;
  if(e.key === 'Escape'){ e.preventDefault(); LA.pop.close(); return; }
  if(e.key === 'ArrowDown' || e.key === 'ArrowUp'){
    const items = LA.$$('.menu-item', c.el); if(!items.length) return; e.preventDefault();
    const i = items.indexOf(document.activeElement); items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
  }
});
window.addEventListener('resize', () => LA.pop.close(true));

/* ---------- theme / language application ---------- */
LA.applyPrefs = () => {
  const r = document.documentElement, s = LA.state;
  r.lang = s.lang; r.dir = s.lang === 'fa' ? 'rtl' : 'ltr'; r.dataset.theme = s.theme; r.dataset.solid = s.solid ? 'true' : 'false';
  document.title = LA.t('app.name');
  const m = document.querySelector('meta[name="theme-color"]'); if(m) m.content = s.theme === 'light' ? '#e9e9e9' : '#050505';
};
/* run a visual swap with the View Transitions API when available (smooth cross-fade) */
LA.vt = fn => { if(document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(fn); else fn(); };
LA.setTheme = t => { LA.state.theme = t; LA.prefs.set('theme', t); LA.vt(() => { LA.applyPrefs(); }); };
LA.setLang = l => { LA.state.lang = l; LA.prefs.set('lang', l); LA.pop.close(true); LA.vt(() => { LA.applyPrefs(); LA.render(true); }); };

/* ---------- router (hash based) ---------- */
LA.route = () => {
  const h = location.hash.replace(/^#/, '') || '/'; const [p, q] = h.split('?');
  const seg = p.split('/').filter(Boolean);
  return { path: '/' + seg.join('/'), seg, query: Object.fromEntries(new URLSearchParams(q || '')), name: seg[0] || '' };
};
LA.go = path => { if(location.hash === '#' + path) LA.render(); else location.hash = path; };
window.addEventListener('hashchange', () => LA.render());
})();
