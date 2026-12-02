/* ==========================================================================
   Shared components (reused by every later section):
   LA.dialog · LA.sheet · LA.select · LA.pager · LA.tabs
   Overlays: focus trap, Esc to close, focus returns to the launching control.
   ========================================================================== */
(function(){
'use strict';
const $ = LA.$, $$ = LA.$$, esc = LA.esc, ic = LA.icon, t = LA.t;
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

function trap(root, onEsc){
  const h = e => {
    if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); onEsc(); }
    else if(e.key === 'Tab'){
      const f = $$(FOCUSABLE, root).filter(x => x.offsetParent !== null); if(!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    }
  };
  root.addEventListener('keydown', h); return () => root.removeEventListener('keydown', h);
}

/* ---------- dialog (confirm / message). Primary action comes first in DOM = start edge ---------- */
LA.dialog = o => new Promise(resolve => {
  const prev = document.activeElement, layer = $('#layer');
  const sc = document.createElement('div'); sc.className = 'scrim-layer';
  const m = document.createElement('div'); m.className = 'modal ' + (o.cls || ''); m.setAttribute('role', o.alert ? 'alertdialog' : 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'dlgT');
  m.innerHTML = `<div class="modal-body"><div class="modal-ic ${o.tone ? 'tone-' + o.tone : ''}">${ic(o.icon || 'info')}</div><div class="modal-t"><h2 id="dlgT">${esc(o.title)}</h2><div class="modal-d">${o.body || ''}</div></div></div>
    <div class="modal-foot">${o.actions.map((a, i) => `<button class="btn ${a.kind === 'primary' ? 'btn--primary' : a.kind === 'danger' ? 'btn--danger' : ''} ${a.kind === 'ghost' ? 'btn--ghost' : ''}" data-v="${esc(a.value)}" ${i === 0 ? 'data-autofocus' : ''}>${a.icon ? ic(a.icon) : ''}${esc(a.label)}</button>`).join('')}</div>`;
  layer.appendChild(sc); layer.appendChild(m);
  let done = false; const close = v => { if(done) return; done = true; off(); m.classList.add('out'); sc.classList.add('out'); setTimeout(() => { m.remove(); sc.remove(); }, 230); if(prev && prev.focus && prev.isConnected) prev.focus({ preventScroll: true }); resolve(v); };
  const off = trap(m, () => close(o.dismiss === undefined ? null : o.dismiss));
  m.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if(!b) return; if(o.validate && o.validate(b.dataset.v, m) === false) return; close(b.dataset.v); });
  sc.addEventListener('click', () => close(o.dismiss === undefined ? null : o.dismiss));
  m.addEventListener('keydown', e => { if(e.key === 'Enter' && o.enter && e.target.tagName === 'INPUT'){ e.preventDefault(); const b = $(`[data-v="${o.enter}"]`, m); b && b.click(); } });
  if(o.onOpen) o.onOpen(m);
  setTimeout(() => { const f = (o.focus ? $(o.focus, m) : null) || $('[data-autofocus]', m); if(f) f.focus({ preventScroll: true }); }, 60);
});

/* ---------- bottom sheet (mobile filters) ---------- */
LA.sheet = o => {
  const prev = document.activeElement, layer = $('#layer');
  const sc = document.createElement('div'); sc.className = 'scrim-layer';
  const s = document.createElement('div'); s.className = 'sheet'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.setAttribute('aria-label', o.title);
  s.innerHTML = `<div class="sheet-grab" aria-hidden="true"></div><div class="sheet-h"><h2>${esc(o.title)}</h2><button class="btn btn--ghost btn--icon btn--sm" data-sheet="close" aria-label="${esc(t('common.close'))}">${ic('x')}</button></div><div class="sheet-b"></div><div class="sheet-f"></div>`;
  layer.appendChild(sc); layer.appendChild(s);
  let done = false;
  const api = { el: s, body: $('.sheet-b', s), foot: $('.sheet-f', s), close(){ if(done) return; done = true; off(); s.classList.add('out'); sc.classList.add('out'); setTimeout(() => { s.remove(); sc.remove(); }, 330); if(prev && prev.focus && prev.isConnected) prev.focus({ preventScroll: true }); if(o.onClose) o.onClose(); } };
  const off = trap(s, () => api.close());
  sc.addEventListener('click', () => api.close());
  s.addEventListener('click', e => { if(e.target.closest('[data-sheet="close"]')) api.close(); });
  /* drag the grabber / header down to dismiss */
  let y0 = null; const head = $('.sheet-grab', s), hh = $('.sheet-h', s);
  [head, hh].forEach(h => h.addEventListener('pointerdown', e => { if(e.target.closest('button')) return; y0 = e.clientY; h.setPointerCapture(e.pointerId); s.style.transition = 'none'; }));
  [head, hh].forEach(h => h.addEventListener('pointermove', e => { if(y0 == null) return; s.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; }));
  [head, hh].forEach(h => h.addEventListener('pointerup', e => { if(y0 == null) return; const d = e.clientY - y0; y0 = null; s.style.transition = ''; if(d > 90) api.close(); else s.style.transform = ''; }));
  if(o.render) o.render(api); setTimeout(() => { const f = $('[data-autofocus]', s) || $('.sheet-h button', s); if(f) f.focus({ preventScroll: true }); }, 80);
  return api;
};

/* ---------- select (dropdown menu) ---------- */
LA.select = (anchor, o) => {
  if(LA.pop.isOpenFor(anchor)) return LA.pop.close();
  LA.pop.open({ anchor, align: 'start', cls: 'select-pop', html: (o.title ? `<div class="menu-sec">${esc(o.title)}</div>` : '') + o.options.map(x => `<button class="menu-item" role="menuitemradio" aria-checked="${x.v === o.value}" data-opt="${esc(x.v)}">${x.ic ? ic(x.ic) : ''}<span class="mi-txt">${esc(x.label)}</span>${x.count != null ? `<span class="mi-count">${LA.n(x.count)}</span>` : ''}${x.v === o.value ? ic('check', 'mi-end') : ''}</button>`).join(''),
    onOpen: el => el.addEventListener('click', e => { const b = e.target.closest('[data-opt]'); if(b){ LA.pop.close(); o.onPick(b.dataset.opt); } }) });
};

/* ---------- pager ---------- */
LA.pager = o => {
  const { page, pages, total, from, to, size, sizes } = o;
  const nums = []; for(let i = 1; i <= pages; i++) if(i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i); else if(nums[nums.length - 1] !== '…') nums.push('…');
  return `<div class="pager" role="navigation" aria-label="${esc(LA.L('صفحه‌بندی', 'Pagination'))}"><span class="pg-info">${esc(LA.L(`نمایش ${LA.n(from)} تا ${LA.n(to)} از ${LA.n(total)} ${o.noun[0]}`, `Showing ${from}–${to} of ${total} ${o.noun[1]}`))}</span>
    <span class="pg-ctrl"><button class="btn btn--sm" data-pg="${page - 1}" ${page <= 1 ? 'disabled' : ''}>${ic('chevl', 'flip-rtl')}${esc(LA.L('قبلی', 'Previous'))}</button>
    ${nums.map(n => n === '…' ? '<span class="pg-gap">…</span>' : `<button class="btn btn--sm btn--icon pg-n" data-pg="${n}" ${n === page ? 'aria-current="page"' : ''}>${LA.n(n)}</button>`).join('')}
    <button class="btn btn--sm" data-pg="${page + 1}" ${page >= pages ? 'disabled' : ''}>${esc(LA.L('بعدی', 'Next'))}${ic('chevr', 'flip-rtl')}</button></span>
    <span class="pg-size"><span>${esc(LA.L('ردیف در صفحه', 'Rows per page'))}</span><button class="btn btn--sm" data-act="pg-size" aria-haspopup="menu">${LA.n(size)}${ic('chevd')}</button></span></div>`;
};

/* ---------- tabs (glass segmented control with a sliding thumb) ---------- */
LA.tabs = (items, active, attr = 'data-tab') => `<div class="tabs" role="tablist"><span class="tab-thumb"></span>${items.map(i => `<button role="tab" class="tab" ${attr}="${i.k}" aria-selected="${i.k === active}" id="tab-${i.k}">${esc(i.label)}${i.n != null ? `<span class="tab-n">${LA.n(i.n)}</span>` : ''}</button>`).join('')}</div>`;
LA.tabsThumb = (root, animate = true) => {
  const tabs = $('.tabs', root); if(!tabs) return; const cur = $('.tab[aria-selected="true"]', tabs), th = $('.tab-thumb', tabs); if(!cur) return;
  if(!animate) th.style.transition = 'none';
  th.style.width = cur.offsetWidth + 'px'; th.style.transform = `translateX(${cur.offsetLeft}px)`;
  if(!animate){ th.offsetWidth; th.style.transition = ''; }
};
window.addEventListener('resize', () => LA.tabsThumb(document, false));

/* number / date helpers shared by list pages */
LA.debounce = (fn, ms) => { let h; return (...a) => { clearTimeout(h); h = setTimeout(() => fn(...a), ms); }; };
LA.normDigits = s => String(s || '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
/* update the hash query without triggering a re-render */
LA.setQuery = (path, params) => {
  const qs = new URLSearchParams(); Object.entries(params).forEach(([k, v]) => { if(v !== '' && v != null && v !== 'all') qs.set(k, v); });
  const s = qs.toString(); history.replaceState(null, '', '#' + path + (s ? '?' + s : ''));
};
})();
