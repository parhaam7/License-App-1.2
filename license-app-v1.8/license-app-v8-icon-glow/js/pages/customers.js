/* ==========================================================================
   S03 — Customers: list · create/edit form · detail (4 tabs)
   ========================================================================== */
(function(){
'use strict';
const D = LA.data, $ = LA.$, $$ = LA.$$, esc = LA.esc, ic = LA.icon, t = LA.t, n = LA.n;
const P = LA.pages.customers = {};
const mobileMQ = matchMedia('(max-width: 860px)');
const norm = s => LA.normDigits(s).replace(/ي/g, 'ی').replace(/ك/g, 'ک').toLowerCase();
const typeLabel = c => LA.pick(D.types[c.type]);

P.crumbs = ctx => {
  const seg = ctx.seg, root = { l: t('nav.customers'), h: '#/customers' };
  if(seg[1] === 'new') return [root, { l: t('crumb.new') }];
  if(seg[1]){ const c = D.customerById(seg[1]); const name = c ? c.name : seg[1];
    return seg[2] === 'edit' ? [root, { l: name, h: '#/customers/' + seg[1] }, { l: t('crumb.edit') }] : [root, { l: name }]; }
  return [{ l: t('nav.customers') }];
};
P.render = ctx => {
  const seg = ctx.seg;
  if(seg[1] === 'new') return form(ctx, null);
  if(seg[1]){ const c = D.customerById(seg[1]); if(!c) return notFound(); return seg[2] === 'edit' ? form(ctx, c) : detail(ctx, c); }
  return list(ctx);
};
P.mount = (el, ctx) => {
  const seg = ctx.seg;
  if(seg[1] === 'new') mountForm(el, ctx, null);
  else if(seg[1]){ const c = D.customerById(seg[1]); if(!c) return; seg[2] === 'edit' ? mountForm(el, ctx, c) : mountDetail(el, ctx, c); }
  else mountList(el, ctx);
};
function notFound(){
  return `<div class="ph"><div class="card ph-card rise"><div class="ph-ic">${ic('users')}</div><h1>${esc(t('nav.customers'))}</h1><p>${esc(t('cu.notfound'))}</p><a class="btn btn--primary" href="#/customers">${ic('chevl', 'flip-rtl')}${esc(t('dt.back'))}</a></div></div>`;
}

/* ===================================================================== LIST */
const QUICK = [['all', () => true], ['none', c => !c.allocs.length], ['multi', c => c.allocs.length > 1], ['draft', c => c.status === 'draft'], ['pending', c => c.status === 'pending_approval'], ['changes', c => c.status === 'changes_requested']];
const STATUS_OPTS = ['draft', 'pending_approval', 'changes_requested', 'ready_to_install', 'partially_active', 'active', 'active_needs_action', 'install_failed', 'expired', 'no_alloc'];
const DEFAULTS = { q: '', quick: 'all', type: 'all', product: 'all', status: 'all', mod: 'all', sort: 'mod', dir: 'desc', page: 1, size: 25 };
let firstLoad = true;

function readState(q){
  const s = Object.assign({}, DEFAULTS, q); s.page = Math.max(1, +s.page || 1); s.size = [10, 25, 50].includes(+s.size) ? +s.size : 25; return s;
}
function apply(s){
  const nq = norm(s.q.trim()), qf = QUICK.find(x => x[0] === s.quick) || QUICK[0];
  let rows = D.customers.filter(c => {
    if(nq && !norm(c.name + ' ' + c.contact).includes(nq)) return false;
    if(!qf[1](c)) return false;
    if(s.type !== 'all' && c.type !== s.type) return false;
    if(s.product !== 'all' && !c.allocs.some(a => a.p === s.product)) return false;
    if(s.status !== 'all' && !(s.status === 'no_alloc' ? !c.allocs.length : (c.status === s.status || c.allocs.some(a => a.st === s.status)))) return false;
    if(s.mod !== 'all' && c.mod > (+s.mod) * 1440) return false;
    return true;
  });
  if(s.sort === 'name'){ const d = s.dir === 'asc' ? 1 : -1; rows.sort((x, y) => x.name.localeCompare(y.name, 'fa') * d); }
  else rows.sort((x, y) => (s.dir === 'desc' ? 1 : -1) * (x.mod - y.mod));
  return rows;
}
function filterChips(s){
  const out = [];
  if(s.type !== 'all') out.push({ k: 'type', l: t('f.type'), v: LA.pick(D.types[s.type]) });
  if(s.product !== 'all') out.push({ k: 'product', l: t('f.product'), v: D.products[s.product].full });
  if(s.status !== 'all') out.push({ k: 'status', l: t('f.status'), v: LA.pick(D.status[s.status]) });
  if(s.mod !== 'all') out.push({ k: 'mod', l: t('f.mod'), v: t('f.mod.' + s.mod) });
  return out;
}
const savedKey = () => 'cu.saved.' + LA.state.userId;

function list(ctx){
  const total = D.customers.length;
  return `<div class="cu" data-view="list">
    <div class="ph-head cu-head"><div><h1>${esc(t('cu.title'))}</h1><p class="sub">${esc(t('cu.desc'))}</p></div></div>
    <div id="cuBody">${LA.state.sim.noCustomers ? emptyState() : `<div class="cu-tools" id="cuTools"></div><div class="fb-active" id="cuActive"></div><div id="cuResults" aria-live="polite"></div>`}</div></div>`;
}
function emptyState(){
  return `<div class="card cu-empty"><div class="empty-state"><div class="es-ic">${ic('users')}</div><b>${esc(t('cu.empty.t'))}</b><p>${esc(t('cu.empty.d'))}</p><a class="btn btn--primary" href="#/customers/new">${ic('plus')}${esc(t('cu.create'))}</a></div></div>`;
}

function mountList(el, ctx){
  if(LA.state.sim.noCustomers) return;
  let s = readState(ctx.query), shown = 12, token = 0, loading = false;
  const tools = $('#cuTools'), act = $('#cuActive'), res = $('#cuResults');
  const isMob = () => mobileMQ.matches;
  const saved = () => LA.prefs.get(savedKey(), []);
  const persist = () => LA.setQuery('/customers', { q: s.q.trim(), quick: s.quick, type: s.type, product: s.product, status: s.status, mod: s.mod, sort: s.sort === 'mod' ? '' : s.sort, dir: s.dir === 'desc' ? '' : s.dir, page: s.page > 1 ? s.page : '', size: s.size === 25 ? '' : s.size });

  const ALLO = { v: 'all', label: t('f.all') };
  const groups = () => [
    { k: 'quick', label: t('f.view') === 'f.view' ? LA.L('نما', 'View') : t('f.view'), value: s.quick, options: QUICK.map(([k, fn]) => ({ v: k, label: t('q.' + k), n: D.customers.filter(fn).length })) },
    { k: 'type', label: t('f.type'), value: s.type, options: [ALLO].concat(Object.keys(D.types).map(x => ({ v: x, label: LA.pick(D.types[x]) }))) },
    { k: 'product', label: t('f.product'), value: s.product, options: [ALLO].concat(Object.keys(D.products).map(x => ({ v: x, label: D.products[x].full }))) },
    { k: 'status', label: t('f.status'), value: s.status, options: [ALLO].concat(STATUS_OPTS.map(x => ({ v: x, label: LA.pick(D.status[x]) }))) },
    { k: 'mod', label: t('f.mod'), value: s.mod, options: [{ v: 'all', label: t('f.alltime') }, { v: '1', label: t('f.mod.1') }, { v: '7', label: t('f.mod.7') }, { v: '30', label: t('f.mod.30') }] }];
  const paintTools = first => {
    LA.fb.tools(tools, { id: 'cuQ', ph: t('cu.search'), q: s.q, groups: groups(), extra: [{ icon: 'updown', label: t('cu.sort'), attrs: 'data-act="cu-sortm"' }], primary: `<a class="btn btn--primary" href="#/customers/new">${ic('plus')}${esc(t('cu.create'))}</a>` }); act.innerHTML = LA.fb.active(groups());
  };
  const foot = () => { const sv = saved(); return `<div class="fp-foot">${sv.length ? `<h3 class="fp-sh">${esc(t('f.saved.t') === 'f.saved.t' ? LA.L('فیلترهای ذخیره‌شده', 'Saved filters') : t('f.saved.t'))}</h3>` + sv.map(x => `<div class="fp-sv"><button type="button" class="fp-o" data-fp-apply="${x.id}">${ic('bookmark')}<span class="fp-t">${esc(x.label)}</span></button><button class="chip-x" type="button" data-fp-unsave="${x.id}" aria-label="${esc(t('f.saved.rm'))}">${ic('x')}</button></div>`).join('') : ''}<button class="btn btn--sm" type="button" data-fp-save>${ic('bookmark')}${esc(t('f.save'))}</button></div>`; };
  const saveCurrent = () => {
    const chips = filterChips(s); const parts = [s.q.trim() && '«' + s.q.trim() + '»', s.quick !== 'all' && t('q.' + s.quick)].concat(chips.map(c => c.v)).filter(Boolean);
    if(!parts.length) return LA.toast(t('f.saved.none'), 'info');
    const sv = saved(), label = parts.join(' · '), params = Object.assign({}, s, { page: 1 });
    if(sv.some(v => v.label === label)) return LA.toast(t('f.saved.exists'), 'info');
    sv.push({ id: 'f' + Date.now(), label, params }); LA.prefs.set(savedKey(), sv); return LA.toast(t('f.saved'));
  };
  const skeleton = () => isMob() ? `<div class="cu-cards">${[0, 1, 2, 3].map(() => `<div class="card cu-card"><span class="sk" style="width:55%;height:16px"></span><span class="sk" style="width:70%;height:12px;margin-top:12px"></span><span class="sk" style="width:90%;height:12px;margin-top:10px"></span></div>`).join('')}</div>`
    : `<div class="card cu-tablewrap"><div class="cu-skel">${[0, 1, 2, 3, 4, 5].map(() => `<div class="cu-skrow"><span class="sk" style="width:20%;height:14px"></span><span class="sk" style="width:9%;height:12px"></span><span class="sk" style="width:12%;height:12px"></span><span class="sk" style="width:26%;height:12px"></span><span class="sk" style="width:5%;height:12px"></span><span class="sk" style="width:12%;height:24px;border-radius:12px"></span></div>`).join('')}</div></div>`;

  function paintResults(animate = true){
    const rows = apply(s), totalN = rows.length, chips = filterChips(s);
    if(!totalN){
      const msg = chips.length || s.quick !== 'all' ? [t('cu.nores.t'), t('cu.nores.d', { n: chips.length + (s.quick !== 'all' ? 1 : 0) })] : [t('cu.nores.q', { q: s.q }), t('search.none.sub')];
      res.innerHTML = `<div class="card cu-empty"><div class="empty-state"><div class="es-ic">${ic('search')}</div><b>${esc(msg[0])}</b><p>${esc(msg[1])}</p><button class="btn" data-act="cu-clear-all">${esc(t('f.clear.long'))}</button></div></div>`; return;
    }
    const sortL = t(s.sort === 'name' ? 'cu.sort.name' : 'cu.sort.mod');
    const cls = animate ? 'anim' : '';
    if(isMob()){
      const list = rows.slice(0, shown);
      res.innerHTML = `<div class="cu-cards ${cls}">${list.map((c, i) => card(c, i)).join('')}</div><div class="cu-more"><span>${esc(t('cu.showing', { a: list.length, b: totalN }))}</span>${list.length < totalN ? `<button class="btn" data-act="cu-more">${esc(t('cu.more', { n: Math.min(6, totalN - list.length) }))}</button>` : ''}</div>`; return;
    }
    const pages = Math.max(1, Math.ceil(totalN / s.size)); if(s.page > pages) s.page = pages;
    const from = (s.page - 1) * s.size, slice = rows.slice(from, from + s.size);
    const aria = k => s.sort === k ? (s.dir === 'asc' ? 'ascending' : 'descending') : 'none';
    res.innerHTML = `<div class="card cu-tablewrap ${cls}"><div class="cu-scroll"><table class="tbl cu-table"><caption class="sr-only">${esc(t('cu.caption', { n: totalN, s: sortL }))}</caption>
      <thead><tr><th scope="col" aria-sort="${aria('name')}"><button class="th-sort" data-sort="name">${esc(t('th.name'))}${ic('chevd', 'th-arr')}</button></th><th scope="col" class="col-type">${esc(t('th.type'))}</th><th scope="col" class="col-contact">${esc(t('th.contact'))}</th><th scope="col">${esc(t('th.allocs'))}</th><th scope="col" class="col-dev num">${esc(t('th.devices'))}</th><th scope="col">${esc(t('th.status'))}</th><th scope="col" aria-sort="${aria('mod')}"><button class="th-sort" data-sort="mod">${esc(t('th.mod'))}${ic('chevd', 'th-arr')}</button></th><th scope="col" class="col-act"><span class="sr-only">${esc(t('th.action'))}</span></th></tr></thead>
      <tbody>${slice.map((c, i) => row(c, i)).join('')}</tbody></table></div>
      ${LA.pager({ page: s.page, pages, total: totalN, from: from + 1, to: from + slice.length, size: s.size, noun: ['مشتری', 'customers'] })}</div>`;
  }
  const alloc = c => { const a = D.allocSummary(c); return a ? `<b>${esc(t(a.n > 1 ? 'cu.allocNs' : 'cu.allocN', { n: a.n }))}</b><small>${esc(a.text)}</small>` : '<span class="muted">—</span>'; };
  const stat = c => c.status === 'no_alloc' ? `<span class="muted">${esc(t('dt.none'))}</span>` : `<span class="stat-cell">${c.extra ? `<small>${esc(LA.pick(c.extra))}</small>` : ''}${LA.badge(c.status)}</span>`;
  const row = (c, i) => `<tr class="cu-row" data-href="#/customers/${c.id}" style="--i:${Math.min(i, 14)}"><th scope="row"><a class="link" href="#/customers/${c.id}">${esc(c.name)}</a></th><td class="col-type">${esc(typeLabel(c))}</td><td class="col-contact">${esc(c.contact)}</td><td class="al">${alloc(c)}</td><td class="col-dev num">${c.devices ? n(c.devices) : '<span class="muted">—</span>'}</td><td>${stat(c)}</td><td class="mod">${esc(LA.agoFull(c.mod))}</td><td class="col-act">${LA.cap([{ icon: 'eye', label: t('cu.view'), href: '#/customers/' + c.id }])}</td></tr>`;
  const card = (c, i) => { const a = D.allocSummary(c); return `<a class="card cu-card" href="#/customers/${c.id}" style="--i:${Math.min(i, 8)}"><div class="cc-top"><b>${esc(c.name)}</b><small>${esc(LA.agoFull(c.mod))}</small></div><p>${esc(typeLabel(c))} · ${esc(c.contact)}</p>
      <p class="cc-al">${a ? esc((a.n > 1 ? t('cu.allocNs', { n: a.n }) + ' · ' : '') + a.text) + ' · ' + (c.devices ? esc(t('dt.devs.n', { n: c.devices })) : esc(t('cu.nodevice'))) : esc(t('cu.noproduct'))}</p>
      <div class="cc-bot">${c.status === 'no_alloc' ? `<span class="muted">${esc(t('dt.none'))}</span>` : LA.badge(c.status)}<span class="capsule" aria-hidden="true"><span class="btn btn--ghost btn--icon btn--sm cap-b">${ic(c.status === 'no_alloc' ? 'plus' : 'eye')}</span></span><span class="sr-only">${esc(c.status === 'no_alloc' ? t('dt.createAlloc') : t('cu.view'))}</span></div></a>`; };

  /* re-render pieces; `load` shows a short skeleton like a real fetch */
  async function refresh(load, keepTools){
    persist(); paintTools(!keepTools);
    if(load){ const my = ++token; loading = true; res.innerHTML = skeleton(); await LA.wait(firstLoad ? 650 : 260); if(my !== token) return; loading = false; firstLoad = false; }
    paintResults(true);
  }
  refresh(true);

  const sig = { signal: ctx.signal };
  const fbi = LA.fb.bind(el, { groups, foot, set: (k, v) => { s[k] = v; s.page = 1; shown = 12; refresh(true, true); }, clear: () => { s = readState({ q: s.q, sort: s.sort, dir: s.dir, size: s.size }); shown = 12; refresh(true, true); },
    onFoot: (e, repaint) => { const sv = e.target.closest('[data-fp-save]'), ap = e.target.closest('[data-fp-apply]'), un = e.target.closest('[data-fp-unsave]');
      if(sv){ saveCurrent(); repaint(); return true; }
      if(ap){ const x = saved().find(v => v.id === ap.dataset.fpApply); if(x){ s = readState(x.params); shown = 12; refresh(true); LA.pop.close(); } return true; }
      if(un){ LA.prefs.set(savedKey(), saved().filter(v => v.id !== un.dataset.fpUnsave)); LA.toast(t('f.saved.rm'), 'info'); repaint(); return true; } return false; } }, ctx.signal);
  const onInput = LA.debounce(() => { s.page = 1; shown = 12; refresh(true, true); }, 280);
  tools.addEventListener('input', e => { if(e.target.id !== 'cuQ') return; s.q = e.target.value; onInput(); }, sig);
  mobileMQ.addEventListener('change', () => { if(el.isConnected) paintResults(false); }, sig);

  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-sort],[data-pg],[data-act]');
    const rowEl = e.target.closest('.cu-row');
    if(!b){ if(rowEl && !e.target.closest('a,button')) LA.go(rowEl.dataset.href.slice(1)); return; }
    if(b.dataset.sort){ const k = b.dataset.sort; if(s.sort === k) s.dir = s.dir === 'asc' ? 'desc' : 'asc'; else { s.sort = k; s.dir = k === 'name' ? 'asc' : 'desc'; } s.page = 1; persist(); return paintResults(true); }
    if(b.dataset.pg){ s.page = +b.dataset.pg; persist(); paintResults(true); $('#cuResults').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    switch(b.dataset.act){
      case 'cu-clear': case 'cu-clear-all': s = readState({ sort: s.sort, dir: s.dir, size: s.size }); shown = 12; return refresh(true);
      case 'cu-more': shown += 6; return paintResults(false);
      case 'pg-size': return LA.select(b, { value: String(s.size), options: [10, 25, 50].map(v => ({ v: String(v), label: n(v) })), onPick: v => { s.size = +v; s.page = 1; persist(); paintResults(true); } });
      case 'cu-sortm': return LA.select(b, { title: t('cu.sort'), value: s.sort + ':' + s.dir, options: [{ v: 'mod:desc', label: t('th.mod') + ' ↓' }, { v: 'mod:asc', label: t('th.mod') + ' ↑' }, { v: 'name:asc', label: t('th.name') + ' ↑' }, { v: 'name:desc', label: t('th.name') + ' ↓' }], onPick: v => { [s.sort, s.dir] = v.split(':'); s.page = 1; persist(); paintResults(true); } });
    }
  }, sig);

}

/* ==================================================================== FORM */
let fv = null, fo = null, fkey = '';
const FIELD_NAMES = () => ({ name: t('fm.name'), type: t('fm.type'), cname: t('fm.cname').replace(/ \(.*\)$/, '').replace(/ \(.*\)$/, ''), email: t('fm.email').replace(/ \(.*\)$/, ''), phone: t('fm.phone').replace(/ \(.*\)$/, ''), address: t('fm.address').replace(/ \(.*\)$/, ''), notes: t('fm.notes').replace(/ \(.*\)$/, '') });
const blank = () => ({ name: '', type: 'private', cname: '', email: '', phone: '', address: '', notes: '' });
const dirtyFields = () => fv && fo ? Object.keys(fv).filter(k => fv[k] !== fo[k]) : [];
function fmtPhone(raw){
  let d = LA.normDigits(raw).replace(/\D/g, ''); if(d.startsWith('0098')) d = '0' + d.slice(4); else if(d.startsWith('98') && d.length === 12) d = '0' + d.slice(2);
  if(/^09\d{9}$/.test(d)) return { ok: true, v: d.slice(0, 4) + '-' + d.slice(4, 7) + '-' + d.slice(7) };
  if(/^0\d{10}$/.test(d)) return { ok: true, v: d.slice(0, 3) + '-' + d.slice(3) };
  return { ok: false, v: raw.trim() };
}
const validEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const bidi = h => h.replace(/[A-Za-z0-9][A-Za-z0-9@._-]*/g, m => `<bdi class="mono">${m}</bdi>`);
function validate(){
  const e = {}; if(!fv.name.trim()) e.name = 'req';
  if(fv.email.trim() && !validEmail(fv.email.trim())) e.email = 'email';
  if(fv.phone.trim() && !fmtPhone(fv.phone).ok) e.phone = 'phone';
  return e;
}

function form(ctx, c){
  const key = ctx.path;
  if(!(ctx.force && fkey === key && fv)){ fkey = key; fv = c ? { name: c.name, type: c.type, cname: c.contact, email: c.email, phone: c.phone, address: c.address, notes: c.notes } : blank(); fo = Object.assign({}, fv); }
  const edit = !!c, tp = k => D.types[k];
  const field = (id, label, extra = '', mono = false) => `<div class="fg"><label class="field-label" for="f-${id}">${esc(label)}</label><div class="field" id="w-${id}"><input id="f-${id}" ${mono ? 'dir="ltr" class="mono-in"' : ''} ${extra} value="${esc(fv[id])}" data-f="${id}"></div><div id="e-${id}"></div></div>`;
  return `<div class="cu-form">
    <div class="ph-head"><div><h1>${esc(t(edit ? 'fm.edit' : 'fm.create'))}</h1><p class="sub">${esc(t('fm.hint'))}</p></div></div>
    ${edit ? `<div class="banner banner--info" role="note">${ic('info')}<div>${esc(t('fm.editnote', { n: c.allocs.length }))}</div></div>` : ''}
    <div id="fSum"></div>
    <form id="cuForm" novalidate>
      <section class="card fcard rise" style="--i:1"><h2>${esc(t('fm.info'))}</h2>
        ${field('name', t('fm.name'), 'autocomplete="organization" required aria-required="true"')}
        <div class="fg"><span class="field-label" id="tl">${esc(t('fm.type'))}</span><div class="radios" role="radiogroup" aria-labelledby="tl">${['private', 'gov', 'person'].map(k => `<button type="button" class="radio" role="radio" data-type="${k}" aria-checked="${fv.type === k}" tabindex="${fv.type === k ? 0 : -1}"><i></i>${esc(LA.pick(tp(k)))}</button>`).join('')}</div></div></section>
      <section class="card fcard rise" style="--i:2"><h2>${esc(t('fm.contact'))}</h2>
        <div class="fgrid">${field('cname', t('fm.cname'), 'autocomplete="name"')}${field('email', t('fm.email'), 'type="email" autocomplete="email" inputmode="email"', true)}${field('phone', t('fm.phone'), 'type="tel" autocomplete="tel" inputmode="tel"', true)}</div>
        <p class="help">${esc(t('fm.contact.help'))}</p></section>
      <section class="card fcard rise" style="--i:3"><h2>${esc(t('fm.addr'))}</h2>
        <div class="fg"><label class="field-label" for="f-address">${esc(t('fm.address'))}</label><div class="field field--area"><textarea id="f-address" rows="2" data-f="address">${esc(fv.address)}</textarea></div></div>
        <div class="fg"><label class="field-label" for="f-notes">${esc(t('fm.notes'))}</label><div class="field field--area"><textarea id="f-notes" rows="3" maxlength="500" data-f="notes">${esc(fv.notes)}</textarea></div>
          <div class="help help--row"><span>${esc(t('fm.notes.help'))}</span><span id="ncount">${esc(t('fm.count', { n: fv.notes.length }))}</span></div></div></section>
      <div class="fbar rise" style="--i:4"><button class="btn btn--primary btn--lg" type="submit" data-go="detail">${esc(t(edit ? 'fm.save.edit' : 'fm.save'))}</button>
        ${edit ? '' : `<button class="btn btn--lg" type="submit" data-go="alloc">${ic('plus')}${esc(t('fm.save.alloc'))}</button>`}
        <button class="btn btn--lg btn--ghost" type="button" data-act="fm-cancel">${esc(t('fm.cancel'))}</button></div>
    </form></div>`;
}

function mountForm(el, ctx, c){
  const edit = !!c, sig = { signal: ctx.signal }; let touched = false, busy = false, errs = {};
  const showErr = () => {
    ['name', 'email', 'phone'].forEach(k => { const w = $('#w-' + k), h = $('#e-' + k); if(!w) return; w.classList.toggle('field--error', !!errs[k]); const inp = $('#f-' + k); errs[k] ? (inp.setAttribute('aria-invalid', 'true'), inp.setAttribute('aria-describedby', 'e-' + k)) : (inp.removeAttribute('aria-invalid'), inp.removeAttribute('aria-describedby')); h.innerHTML = errs[k] ? `<p class="help help--error">${ic('alert')}<span>${bidi(esc(t('fm.err.' + errs[k])))}</span></p>` : ''; });
    const keys = Object.keys(errs).filter(k => errs[k]), box = $('#fSum');
    box.innerHTML = keys.length ? `<div class="banner banner--bad fsum" role="alert" tabindex="-1" id="fsumBox">${ic('alert')}<div><b>${esc(t('fm.sum', { n: keys.length }))}</b><ul>${keys.map(k => `<li><a href="#f-${k}" class="link" data-focus="f-${k}">${esc(t('fm.sum.' + k))}: ${esc(t('fm.sum.e.' + errs[k]))}</a></li>`).join('')}</ul></div></div>` : '';
  };
  el.addEventListener('input', e => {
    const k = e.target.dataset.f; if(!k) return; fv[k] = e.target.value;
    if(k === 'notes') $('#ncount').textContent = t('fm.count', { n: fv.notes.length });
    if(touched){ const ne = validate(); if(Object.keys(errs).some(x => errs[x] && !ne[x]) || JSON.stringify(ne) !== JSON.stringify(errs)){ errs = ne; showErr(); } }
  }, sig);
  el.addEventListener('focusout', e => {      /* normalise digits / format on blur */
    const k = e.target.dataset && e.target.dataset.f; if(!k) return;
    if(k === 'phone' && fv.phone.trim()){ const r = fmtPhone(fv.phone); fv.phone = r.v; e.target.value = r.v; }
    if(k === 'email'){ fv.email = LA.normDigits(fv.email).trim().toLowerCase(); e.target.value = fv.email; }
    if(k === 'name'){ fv.name = fv.name.replace(/\s+/g, ' ').trim(); e.target.value = fv.name; }
  }, sig);
  el.addEventListener('click', e => {
    const r = e.target.closest('[data-type]'); if(r){ fv.type = r.dataset.type; $$('.radio', el).forEach(x => { const on = x === r; x.setAttribute('aria-checked', on); x.tabIndex = on ? 0 : -1; }); return; }
    const f = e.target.closest('[data-focus]'); if(f){ e.preventDefault(); const t0 = $('#' + f.dataset.focus); t0 && t0.focus(); return; }
    if(e.target.closest('[data-act="fm-cancel"]')) return leave(edit ? '#/customers/' + c.id : '#/customers');
  }, sig);
  el.addEventListener('keydown', e => {        /* radio group: arrow keys */
    const r = e.target.closest('.radio'); if(!r || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault();
    const all = $$('.radio', el), i = all.indexOf(r), d = (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) * (LA.isRTL() && e.key.startsWith('Arrow') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') ? -1 : 1);
    const nx = all[(i + d + all.length) % all.length]; nx.click(); nx.focus();
  }, sig);

  async function commit(go, silent){
    touched = true; errs = validate(); showErr();
    if(Object.keys(errs).length){ const b = $('#fsumBox'); if(b) b.focus({ preventScroll: false }); return false; }
    busy = true; const btns = $$('.fbar .btn', el); btns.forEach(b => b.disabled = true);
    const clicked = $(`.fbar [data-go="${go}"]`, el); if(clicked) clicked.innerHTML = '<span class="spinner"></span>' + esc(t('fm.saving'));
    await LA.wait(700); if(!el.isConnected) return false;
    let id;
    if(edit){ Object.assign(c, { name: fv.name, type: fv.type, contact: fv.cname, email: fv.email, phone: fv.phone, address: fv.address, notes: fv.notes, kind: D.types[fv.type], mod: 0 }); id = c.id; }
    else { id = 'C-' + (D.nextCustomerNo++); D.customers.unshift({ id, name: fv.name, type: fv.type, contact: fv.cname || fv.name, allocs: [], devices: 0, status: 'no_alloc', mod: 0, phone: fv.phone, email: fv.email, address: fv.address, notes: fv.notes, by: LA.pick(LA.user().name), date: '1405/07/25', kind: D.types[fv.type] }); }
    fo = Object.assign({}, fv); LA.guard = null; window.onbeforeunload = null;
    if(silent) return id;
    LA.toast(edit ? t('cu.updated') : t('cu.created', { n: fv.name }));
    LA.go(go === 'alloc' ? '/allocations/new?customer=' + id : '/customers/' + id); return id;
  }
  el.addEventListener('submit', e => { e.preventDefault(); if(busy) return; commit((e.submitter && e.submitter.dataset.go) || 'detail'); }, sig);

  /* unsaved-changes guard (sidebar links, breadcrumbs, back button, reload) */
  async function ask(target){
    const f = dirtyFields(), names = FIELD_NAMES();
    const v = await LA.dialog({ title: t('dlg.unsaved'), icon: 'alert', tone: 'warn', alert: true, dismiss: 'stay', body: `<p>${esc(t(f.length > 1 ? 'dlg.unsaved.dn' : 'dlg.unsaved.d1', { n: f.length, f: f.map(k => names[k]).join('، ') }))}</p>`,
      actions: [{ label: t('dlg.saveleave'), value: 'save', kind: 'primary' }, { label: t('dlg.leave'), value: 'leave', kind: 'danger' }, { label: t('dlg.stay'), value: 'stay', kind: 'ghost' }] });
    if(v === 'leave'){ LA.guard = null; window.onbeforeunload = null; LA.go(target.replace(/^#/, '')); }
    else if(v === 'save'){ const id = await commit('detail', true); if(id) LA.go(target.replace(/^#/, '')); }
  }
  function leave(target){ if(dirtyFields().length) ask(target); else LA.go(target.replace(/^#/, '')); }
  LA.guard = { dirty: () => dirtyFields().length > 0 && !busy, ask };
  window.onbeforeunload = () => dirtyFields().length ? '' : undefined;
  ctx.signal.addEventListener('abort', () => { if(LA.guard && LA.guard.ask === ask) LA.guard = null; window.onbeforeunload = null; });
  if(!ctx.force) setTimeout(() => { const f = $('#f-name'); f && f.focus({ preventScroll: true }); }, 450);
}

/* ================================================================== DETAIL */
function mountDetail(el, ctx, c){
  const sig = { signal: ctx.signal }; let tab = ctx.query.tab || (c.allocs.length ? 'allocs' : 'info'); if(!['info', 'allocs', 'devices', 'activity'].includes(tab)) tab = 'info';
  const body = $('#dtBody'), tabsHost = $('#dtTabs');
  LA.tabsThumb(el, false); setTimeout(() => LA.tabsThumb(el, false), 120);
  const devs = D.customerDevices(c);
  function paint(anim){
    $$('.tab', tabsHost).forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab)); LA.tabsThumb(el, true);
    body.classList.remove('swap'); void body.offsetWidth; body.innerHTML = panel(); if(anim !== false) body.classList.add('swap');
  }
  const kv = (l, v, cls = '') => `<div class="kv"><dt>${esc(l)}</dt><dd class="${cls}">${v}</dd></div>`;
  const unset = `<span class="muted">${esc(t('dt.unset'))}</span>`;
  const infoCard = full => `<dl class="card infocard ${full ? 'infocard--full' : ''}">${full ? kv(t('dt.l.name'), esc(c.name)) : ''}${kv(t('dt.l.type'), esc(typeLabel(c)))}${kv(t('dt.l.contact'), esc(c.contact))}${kv(t('dt.l.phone'), c.phone ? `<span class="mono">${esc(c.phone)}</span>` : unset)}${kv(t('dt.l.email'), c.email ? `<span class="mono">${esc(c.email)}</span>` : unset)}${kv(t('dt.l.address'), c.address ? esc(c.address) : unset)}${full ? kv(t('dt.l.created'), esc(c.by) + ' · ' + n(c.date)) + kv(t('dt.l.notes'), c.notes ? esc(c.notes) : '<span class="muted">—</span>') : ''}</dl>`;
  const noAlloc = () => `<div class="card cu-empty"><div class="empty-state"><div class="es-ic">${ic('filecheck')}</div><b>${esc(t('dt.none.t'))}</b><p>${esc(t('dt.none.d'))}</p><a class="btn btn--primary" href="#/allocations/new?customer=${c.id}">${ic('plus')}${esc(t('dt.createAlloc'))}</a></div></div>`;
  function seg(a){ let h = ''; for(let i = 0; i < a.tot; i++) h += `<i class="${i < a.act ? 'on' : ''}"></i>`; return `<span class="segs" aria-hidden="true">${h}</span>`; }
  function allocPanel(){
    if(!c.allocs.length) return noAlloc();
    const role = LA.role(), q = c.allocs.find(a => a.st === 'queued_trial'), tr = c.allocs.find(a => a.k === 'trial');
    const counts = {}; devs.forEach(d => counts[d.st] = (counts[d.st] || 0) + 1);
    const order = ['active', 'installing', 'install_failed', 'reissue_required', 'ready', 'defined', 'expired'];
    return `<section class="card ac-card"><header class="ac-h"><div><h2>${esc(t('dt.allocs.t'))}</h2><p>${esc(t('dt.allocs.d'))}</p></div>${LA.cap([{ icon: 'plus', label: t('dt.createAlloc'), href: '#/allocations/new?customer=' + c.id }])}</header>
      <div class="cu-scroll"><table class="tbl ac-tbl"><caption class="sr-only">${esc(t('dt.allocs.of', { n: c.name }))}</caption><thead><tr><th>${esc(t('dt.th.id'))}</th><th>${esc(t('dt.th.pv'))}</th><th>${esc(t('dt.th.kind'))}</th><th>${esc(t('dt.th.status'))}</th><th>${esc(t('dt.th.dev'))}</th><th>${esc(t('dt.th.valid'))}</th><th><span class="sr-only">${esc(t('th.action'))}</span></th></tr></thead><tbody>
      ${c.allocs.map((a, i) => `<tr class="cu-row" data-href="#/allocations/${a.id}" style="--i:${i}"><td><a class="link mono" href="#/allocations/${a.id}">${esc(a.id)}</a></td><td>${esc(D.productLabel(a.p))}</td><td><span class="kind">${esc(t('dt.kind.' + a.k))}</span></td><td>${LA.badge(a.st)}</td>
        <td>${a.tot ? `<span class="devc">${esc(t('dt.devs', { a: a.act, b: a.tot }))}</span>${seg(a)}` : `<span class="muted">${esc(t('dt.devs.none'))}</span>`}</td><td class="mono-d"><span>${esc(n(a.from))}</span><span><em>${esc(LA.L('تا', 'to'))}</em>${esc(n(a.to))}</span></td><td>${LA.cap([{ icon: 'eye', label: t('cu.view'), href: '#/allocations/' + a.id }])}</td></tr>`).join('')}</tbody></table></div>
      ${q && tr ? `<div class="banner banner--info qnote" role="note">${ic('clock')}<div>${esc(t('dt.queued', { a: q.id, b: tr.id, c: n(tr.to) }))}</div></div>` : ''}
      <div class="ac-pg"><span>${esc(t('dt.page', { a: n(1), b: n(c.allocs.length), c: n(c.allocs.length) }))}</span><span class="pg-ctrl"><button class="btn btn--sm btn--icon" disabled aria-label="${esc(LA.L('قبلی', 'Previous'))}">${ic('chevl', 'flip-rtl')}</button><span>${n('1 / 1')}</span><button class="btn btn--sm btn--icon" disabled aria-label="${esc(LA.L('بعدی', 'Next'))}">${ic('chevr', 'flip-rtl')}</button></span></div>
      <footer class="ac-f"><h3>${esc(t('dt.sumdev'))}</h3><div class="ds">${order.filter(k => counts[k]).map(k => `<span class="ds-i">${LA.badge(k)}<b>${n(counts[k])}</b></span>`).join('')}</div><p>${esc(t(role === 'marketing' ? 'dt.note.mk' : 'dt.note.ops'))}</p></footer></section>`;
  }
  function devPanel(){
    if(!devs.length) return `<div class="card cu-empty"><div class="empty-state"><div class="es-ic">${ic('monitor')}</div><b>${esc(t('dt.dev.none'))}</b></div></div>`;
    return `<section class="card ac-card"><div class="cu-scroll"><table class="tbl dv-tbl"><thead><tr><th>${esc(t('th.devices'))}</th><th>${esc(t('dt.th.id'))}</th><th>${esc(t('dt.th.pv'))}</th><th>${esc(t('dt.th.status'))}</th></tr></thead><tbody>${devs.map((d, i) => `<tr class="cu-row" style="--i:${Math.min(i, 12)}"><td><b>${esc(t('dt.dev.n', { n: d.no }))}</b></td><td>${d.id ? `<span class="mono">${esc(d.id)}</span>` : `<span class="muted">${esc(t('dt.dev.noid'))}</span>`}</td><td><a class="link mono" href="#/allocations/${d.alloc}">${esc(d.alloc)}</a></td><td>${LA.badge(d.st)}</td></tr>`).join('')}</tbody></table></div></section>`;
  }
  function actPanel(){
    const ev = D.customerEvents(c);
    return `<section class="card ac-card"><ul class="log-list tl">${ev.map((a, i) => `<li class="log-row" style="--i:${i};animation:none"><span class="log-ic tone-${a.tone || 'neutral'}">${ic(a.ic)}</span><div><p>${esc(LA.pick({ fa: a.fa, en: a.en }))}</p><small>${esc(a.by)} · ${a.t != null ? esc(LA.agoFull(a.t)) : esc(n(a.date))}</small></div></li>`).join('')}</ul></section>`;
  }
  function panel(){
    if(tab === 'info') return `<div class="dt-stack">${infoCard(true)}${c.allocs.length ? '' : noAlloc()}</div>`;
    return `<div class="dt-grid"><div class="dt-main">${tab === 'allocs' ? allocPanel() : tab === 'devices' ? devPanel() : actPanel()}</div><aside class="dt-side">${infoCard(false)}</aside></div>`;
  }
  paint(false);
  tabsHost.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if(!b || b.dataset.tab === tab) return; tab = b.dataset.tab; LA.setQuery('/customers/' + c.id, { tab }); paint(); }, sig);
  tabsHost.addEventListener('keydown', e => { if(!['ArrowLeft', 'ArrowRight'].includes(e.key)) return; const all = $$('.tab', tabsHost), i = all.findIndex(x => x.dataset.tab === tab), d = (e.key === 'ArrowRight' ? 1 : -1) * (LA.isRTL() ? -1 : 1), nx = all[(i + d + all.length) % all.length]; nx.click(); nx.focus(); }, sig);
  el.addEventListener('click', e => { const r = e.target.closest('.cu-row[data-href]'); if(r && !e.target.closest('a,button')) LA.go(r.dataset.href.slice(1)); }, sig);
}
function detail(ctx, c){
  const mains = c.allocs.filter(a => a.k === 'main').length, trials = c.allocs.filter(a => a.k === 'trial').length;
  const sum = !c.allocs.length ? t('dt.none') : trials ? t('dt.sum.trial', { m: mains, t: trials, d: c.devices }) : t('dt.sum', { a: c.allocs.length, d: c.devices });
  const tabs = [{ k: 'info', label: t('dt.tab.info') }, { k: 'allocs', label: t('dt.tab.allocs'), n: c.allocs.length }, { k: 'devices', label: t('dt.tab.devices'), n: c.devices }, { k: 'activity', label: t('dt.tab.activity') }];
  const act = ctx.query.tab || (c.allocs.length ? 'allocs' : 'info');
  return `<div class="cu-detail"><div class="ph-head dt-head"><div><h1>${esc(c.name)}</h1><p class="dt-meta"><span class="badge badge--n dt-type">${esc(typeLabel(c))}</span><span>${esc(sum)}</span><span class="dt-sep">·</span><span>${esc(t('dt.mod', { x: LA.agoFull(c.mod) }))}</span></p></div>
    <div class="dt-actions">${LA.acts([{ icon: 'pencil', label: t('dt.edit'), href: '#/customers/' + c.id + '/edit' }, { icon: 'plus', label: t('dt.createAlloc'), href: '#/allocations/new?customer=' + c.id, primary: 1 }])}</div></div>
    <div id="dtTabs">${LA.tabs(tabs, act)}</div><div id="dtBody" class="dt-body" role="tabpanel"></div></div>`;
}
})();
