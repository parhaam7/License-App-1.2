/* Shared minimal filter pattern: search + one "Filters" button → anchored glass panel; active filters appear as removable chips only when set. */
(function(){
'use strict';
const $ = LA.$, esc = LA.esc, ic = LA.icon, l = LA.L;
const FB = LA.fb = {};
const def = g => g.def === undefined ? 'all' : g.def;
const act = gs => gs.filter(g => g.value !== def(g));
const lab = g => { const o = g.options.find(x => x.v === g.value); return o ? o.label : String(g.value); };
FB.count = gs => act(gs).length;
FB.inner = (gs, extra) => { const c = act(gs || []).length; return (gs && gs.length ? `<button class="btn btn--ghost btn--icon btn--sm cap-b fb-btn ${c ? 'is-on' : ''}" type="button" data-fb aria-haspopup="dialog" aria-label="${esc(l('فیلترها', 'Filters'))}" data-tip="${esc(l('فیلترها', 'Filters'))}">${ic('sliders')}<span class="chip-n" ${c ? '' : 'hidden'}>${LA.n(c)}</span></button>` : '') + (extra || []).filter(Boolean).map(LA.capBtn).join(''); };
FB.btn = (gs, extra) => `<span class="capsule fb-cap" role="group">${FB.inner(gs, extra)}</span>`;
/* Whole list toolbar: [search · filter · extras] capsule + primary action + trailing slot.
   Tapping search expands it to a full-width field (close button inside, filter on its end) and hides everything else.
   host: container element; c: { id?, ph?, q, groups?, extra?, primary?, end? }. The input node survives repaints. */
FB.tools = (host, c) => {
  const st = host._tb || (host._tb = { open: !!c.q }); st.cfg = c; if(c.id && c.q) st.open = true; if(!c.id) st.open = false;
  const mode = st.open ? 's' : 'c', cur = host.firstElementChild && host.firstElementChild.dataset.tb;
  const filt = FB.inner(c.groups, st.open ? [] : c.extra);
  const searchBtn = c.id ? `<button type="button" class="btn btn--ghost btn--icon btn--sm cap-b" data-tb-open aria-label="${esc(l('جست‌وجو', 'Search'))}" data-tip="${esc(l('جست‌وجو', 'Search'))}">${ic('search')}</button>` : '';
  if(cur === mode){
    const f = host.querySelector('[data-slot=filter]'); f.innerHTML = (st.open ? '' : searchBtn) + filt; const p = host.querySelector('[data-slot=primary]'); if(p) p.innerHTML = c.primary || ''; const e = host.querySelector('[data-slot=end]'); if(e) e.innerHTML = c.end || ''; return;
  }
  if(st.open){
    host.innerHTML = `<div class="tb is-search" data-tb="s"><label class="tb-search field"><span class="sr-only">${esc(c.ph)}</span>${ic('search')}<input id="${c.id}" type="search" autocomplete="off" placeholder="${esc(c.ph)}" value="${esc(c.q || '')}"><button type="button" class="btn btn--ghost btn--icon btn--sm" data-tb-close aria-label="${esc(l('بستن جست‌وجو', 'Close search'))}" data-tip="${esc(l('بستن جست‌وجو', 'Close search'))}">${ic('x')}</button></label>${c.groups && c.groups.length ? `<span class="capsule fb-cap" role="group" data-slot="filter">${filt}</span>` : '<span data-slot="filter" hidden></span>'}</div>`;
  } else {
    host.innerHTML = `<div class="tb" data-tb="c"><span class="tb-primary" data-slot="primary">${c.primary || ''}</span><span class="capsule fb-cap" role="group" data-slot="filter">${searchBtn}${filt}</span><span class="fb-end" data-slot="end">${c.end || ''}</span></div>`;
  }
  const tb = host.firstElementChild; tb.classList.add('tb-in');
};
if(!FB._tbBound){ FB._tbBound = true; document.addEventListener('click', e => {
  const o = e.target.closest('[data-tb-open]'), x = e.target.closest('[data-tb-close]'); if(!o && !x) return; const host = (o || x).closest('.cu-tools'); if(!host || !host._tb) return;
  const st = host._tb;
  if(o){ st.open = true; FB.tools(host, st.cfg); setTimeout(() => { const i = host.querySelector('input[type=search]'); i && i.focus(); }, 30); }
  else { const i = host.querySelector('input[type=search]'); if(i && i.value){ i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); } st.open = false; st.cfg = Object.assign({}, st.cfg, { q: '' }); FB.tools(host, st.cfg); setTimeout(() => { const b = host.querySelector('[data-tb-open]'); b && b.focus(); }, 30); }
}); document.addEventListener('keydown', e => { if(e.key !== 'Escape') return; const x = e.target.closest && e.target.closest('.tb-search'); if(x){ const b = x.querySelector('[data-tb-close]'); b && b.click(); } }); }
FB.active = (gs, extra) => { const a = act(gs); if(!a.length && !(extra && extra.length)) return ''; return `<span class="cu-active-l">${esc(l('فیلترهای فعال:', 'Active filters:'))}</span>${a.map(g => `<span class="chip chip--on"><span>${esc(g.label)}: ${esc(lab(g))}</span><button class="chip-x" type="button" data-fb-rm="${g.k}" aria-label="${esc(l('حذف فیلتر ', 'Remove filter ') + g.label)}">${ic('x')}</button></span>`).join('')}${(extra || []).join('')}<button class="btn btn--sm btn--ghost" type="button" data-fb-clear>${esc(l('پاک‌کردن همه', 'Clear all'))}</button>`; };
const sec = g => {
  const list = g.options.length > 4;
  return `<section class="fp-g" role="radiogroup" aria-label="${esc(g.label)}"><h3>${esc(g.label)}</h3><div class="${list ? 'fp-list' : 'fp-pills'}">${g.options.map(o => `<button type="button" class="fp-o" role="radio" aria-checked="${o.v === g.value}" data-fp="${g.k}" data-v="${esc(o.v)}"><span class="fp-t">${esc(o.label)}</span>${o.n != null ? `<span class="fp-n">${LA.n(o.n)}</span>` : ''}${list ? ic('check', 'fp-ck', 2.4) : ''}</button>`).join('')}</div></section>`;
};
const html = c => { const gs = c.groups(), n = act(gs).length; return `<header class="fp-h"><b>${esc(c.title || l('فیلترها', 'Filters'))}</b><button class="btn btn--sm btn--ghost" type="button" data-fp-reset ${n ? '' : 'disabled'}>${esc(l('بازنشانی', 'Reset'))}</button></header><div class="fp-b">${gs.map(sec).join('')}${c.foot ? c.foot() : ''}</div>`; };
/* c: { root, groups(), set(k,v), clear(), title?, foot?(), onFoot?(e, repaint), signal? } */
FB.bind = (root, c, signal) => {
  let el = null;
  const repaint = () => { if(!el || !el.isConnected) return; const b = $('.fp-b', el), top = b ? b.scrollTop : 0; el.innerHTML = html(c); $('.fp-b', el).scrollTop = top; const a = root.querySelector('[data-fb]'); if(a && LA.pop.cur && LA.pop.cur.el === el){ LA.pop.cur.anchor = a; a.setAttribute('aria-expanded', 'true'); } };
  const open = a => {
    if(LA.pop.isOpenFor(a)) return LA.pop.close();
    el = LA.pop.open({ anchor: a, align: 'start', cls: 'fpop', role: 'dialog', html: html(c), focus: false, onClose: () => { el = null; } });
    el.addEventListener('click', e => {
      const o = e.target.closest('[data-fp]'); if(o){ c.set(o.dataset.fp, o.dataset.v); return setTimeout(repaint, 0); }
      if(e.target.closest('[data-fp-reset]')){ c.clear(); return setTimeout(repaint, 0); }
      if(c.onFoot && c.onFoot(e, repaint)) return;
    });
  };
  root.addEventListener('click', e => {
    const a = e.target.closest('[data-fb]'); if(a) return open(a);
    const r = e.target.closest('[data-fb-rm]'); if(r) return c.set(r.dataset.fbRm, def(c.groups().find(g => g.k === r.dataset.fbRm)) + '');
    if(e.target.closest('[data-fb-clear]')) return c.clear();
  }, signal ? { signal } : undefined);
  return { repaint };
};
})();

/* Shared minimal secret-code display: six quiet cells + icon-only tools (used by approval flow and the batch code box). */
(function(){
const ic = LA.icon, esc = LA.esc;
LA.codeCells = (code, show, o = {}) => { const d = String(code || '').split(''); return `<div class="cc6 ${show ? '' : 'is-hidden'}" dir="ltr" role="img" aria-label="${esc(show ? LA.n(code) : LA.L('کد پنهان است', 'Code hidden'))}">${[0, 1, 2, 3, 4, 5].map(i => `<i class="${d[i] ? 'on' : ''}">${d[i] ? (show ? LA.n(d[i]) : '•') : ''}</i>`).join('')}</div>`; };
LA.iconBtn = (icon, label, attrs, cls) => `<button type="button" class="btn btn--ghost btn--icon ${cls || ''}" ${attrs || ''} aria-label="${esc(label)}" data-tip="${esc(label)}">${ic(icon)}</button>`;
})();

/* Icon-only liquid-glass capsule: one or more related actions grouped in a single glass pill (tooltips + aria-labels carry the words). */
(function(){
const ic = LA.icon, esc = LA.esc;
LA.capBtn = i => { const a = `class="btn btn--ghost btn--icon btn--sm cap-b ${i.cls || ''}" aria-label="${esc(i.label)}" data-tip="${esc(i.label)}" ${i.attrs || ''}`, g = ic(i.icon, i.flip ? 'flip-rtl' : ''); return i.href ? `<a ${a} href="${i.href}">${g}</a>` : `<button type="button" ${a}>${g}</button>`; };
LA.cap = (items, cls) => `<span class="capsule ${cls || ''}" role="group">${items.filter(Boolean).map(LA.capBtn).join('')}</span>`;
/* page-header actions: secondary → one icon capsule, primary stays a labelled button */
LA.acts = items => { const L = items.filter(Boolean), sec = L.filter(i => !i.primary), pri = L.filter(i => i.primary); return (sec.length ? LA.cap(sec, 'capsule--lg') : '') + pri.map(i => i.href ? `<a class="btn btn--primary btn--lg" href="${i.href}">${ic(i.icon)}${esc(i.label)}</a>` : `<button class="btn btn--primary btn--lg" type="button" ${i.attrs || ''}>${ic(i.icon)}${esc(i.label)}</button>`).join(''); };
})();
