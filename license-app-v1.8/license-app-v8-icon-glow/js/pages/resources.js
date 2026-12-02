/* ==========================================================================
   Section 7 — Base resources: products & versions · features · security profiles
   Shared kit (LA.kit) is also used by the handover / users / activity / settings pages.
   ========================================================================== */
(function(){
'use strict';
const D = LA.data, $ = LA.$, $$ = LA.$$, esc = LA.esc, ic = LA.icon, n = LA.n, l = LA.L;
const K = LA.kit = {};
K.me = () => LA.pick(LA.user().name);
K.head = (h, s, a) => `<div class="ph-head"><div><h1>${esc(h)}</h1>${s ? `<p class="sub">${esc(s)}</p>` : ''}</div>${a || ''}</div>`;
K.back = (h, tx) => `<a class="link back" href="#${h}">${ic('chevl', 'flip-rtl')}${esc(tx)}</a>`;
K.empty = (icon, title, text, btn) => `<div class="card cu-empty"><div class="empty-state"><div class="es-ic">${ic(icon)}</div><b>${esc(title)}</b>${text ? `<p>${esc(text)}</p>` : ''}${btn || ''}</div></div>`;
K.kv = (k, v) => `<div class="kv"><dt>${esc(k)}</dt><dd>${v}</dd></div>`;
K.ev = (fa, en, rt, title, o) => D.audit.unshift(Object.assign({ aid: null, rt, title, ic: 'key', fa, en, by: K.me(), t: 0 }, o || {}));
K.copy = async (txt, msg) => { try{ await navigator.clipboard.writeText(txt); }catch(_){} LA.toast(msg || l('کپی شد', 'Copied')); };
K.today = '1405/07/25';
K.steps = (names, cur, done) => `<ol class="kit-steps card" aria-label="${esc(l('مراحل', 'Steps'))}">${names.map((x, i) => `<li class="${done || i + 1 < cur ? 'is-done' : i + 1 === cur ? 'is-cur' : ''}"><i>${done || i + 1 < cur ? ic('check', '', 2.8) : n(i + 1)}</i>${esc(x)}</li>`).join('')}</ol>`;
K.pg = (page, total, size, noun) => { const pages = Math.max(1, Math.ceil(total / size)); return LA.pager({ page, pages, total, from: total ? (page - 1) * size + 1 : 0, to: Math.min(total, page * size), size, noun }).replace(/<span class="pg-size">.*<\/span>(?=<\/div>$)/, ''); };
K.opt = (sel, title, sub, attrs, extra) => `<button type="button" class="kit-opt ${sel ? 'is-sel' : ''}" role="radio" aria-checked="${!!sel}" ${attrs || ''}><span class="rd"></span><span style="flex:1"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${extra || ''}</button>`;
K.b64 = (seed, len) => D.b64(seed, len);
/* side drawer */
K.drawer = o => {
  const layer = $('#layer'), dim = document.createElement('div'), d = document.createElement('aside'); dim.className = 'kit-dim'; d.className = 'kit-drawer glass glass--panel'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  layer.appendChild(dim); layer.appendChild(d); const prev = document.activeElement; let closed = false;
  const api = { el: d, paint(){ d.innerHTML = o.render(api); if(o.onPaint) o.onPaint(d, api); }, close(){ if(closed) return; closed = true; document.removeEventListener('keydown', esc_); d.classList.add('out'); dim.classList.add('out'); setTimeout(() => { d.remove(); dim.remove(); }, 260); if(prev && prev.isConnected) prev.focus({ preventScroll: true }); if(o.onClose) o.onClose(); } };
  const esc_ = e => { if(e.key === 'Escape' && !$('.modal')){ e.preventDefault(); api.close(); } }; document.addEventListener('keydown', esc_);
  dim.addEventListener('click', () => api.close()); d.addEventListener('click', e => { if(e.target.closest('[data-dclose]')) api.close(); if(o.onClick) o.onClick(e, api); });
  api.paint(); setTimeout(() => { const f = $('button,input', d); f && f.focus({ preventScroll: true }); }, 80); return api;
};

const role = () => LA.role(), isMgr = () => role() === 'manager';
const fd = s => LA.fmtJ(s);
const fname = k => LA.pick(D.featureCat[k].name);
const prodLatin = id => id;
const vcount = v => D.verCustomers(v);
const VST = ['all', 'ready_assign', 'awaiting_handover', 'archived'];
const lbl = k => k === 'all' ? l('همه', 'All') : LA.pick(D.status[k]);
const nowtag = () => K.today;
const pendingItems = v => D.handProgress(v.id).left.length;
const deliveredFeat = f => { const h = D.hand.find(x => x.type === 'feature_priv' && x.ref === f); return !h || h.st === 'delivered'; };
const featVersions = f => D.featsUsedBy(f).map(v => D.verName(v));
const stOf = v => v.st;

/* ============================================================ PRODUCTS & VERSIONS */
const PV = LA.pages.products = {};
PV.crumbs = ctx => { const id = ctx.seg[1]; if(!id) return [{ l: LA.t('nav.products') }]; if(id === 'new') return [{ l: LA.t('nav.products'), h: '#/products' }, { l: l('ایجاد نسخه', 'Create version') }]; const v = D.verById(id); return [{ l: LA.t('nav.products'), h: '#/products' }, { l: v ? D.verName(v) : id }]; };
PV.render = ctx => ctx.seg[1] === 'new' ? wzView() : ctx.seg[1] ? verView(ctx) : verList();
PV.mount = (el, ctx) => ctx.seg[1] === 'new' ? wzMount(el, ctx) : ctx.seg[1] ? verMount(el, ctx) : verListMount(el, ctx);

function verList(){ return `<div class="pv">${K.head(LA.t('nav.products'), l('هر نسخه محصول یک پروفایل امنیتی و مجموعه‌ای از قابلیت‌ها دارد. تا تحویل همه اقلام امنیتی، نسخه قابل تخصیص نیست.', 'Each product version has one security profile and a set of features. Until every security item is delivered the version cannot be allocated.'))}<div class="cu-tools" id="pvTools"></div><div class="fb-active" id="pvAct"></div><div id="pvRes"></div></div>`; }
function verListMount(el, ctx){
  let s = Object.assign({ view: 'group', st: 'all', prof: 'all', feat: 'all' }, ctx.query);
  const ALL = { v: 'all', label: l('همه', 'All') };
  const groups = () => [{ k: 'st', label: l('وضعیت', 'Status'), value: s.st, options: VST.map(v => ({ v, label: lbl(v), n: D.vers.filter(x => v === 'all' || x.st === v).length })) },
    { k: 'prof', label: l('پروفایل امنیتی', 'Security profile'), value: s.prof, options: [ALL].concat(D.profs.map(p => ({ v: p.id, label: p.name }))) },
    { k: 'feat', label: l('قابلیت', 'Feature'), value: s.feat, options: [ALL].concat(Object.keys(D.featureCat).map(f => ({ v: f, label: fname(f) }))) }];
  const paint = () => {
    LA.fb.tools($('#pvTools'), { groups: groups(), primary: `<a class="btn btn--primary" href="#/products/new">${ic('plus')}${esc(l('ایجاد نسخه', 'Create version'))}</a>`, end: LA.tabs([{ k: 'group', label: l('نمای گروهی', 'Grouped') }, { k: 'flat', label: l('فهرست ساده', 'Flat list') }], s.view, 'data-view') }); LA.tabsThumb($('#pvTools'), false);
    $('#pvAct').innerHTML = LA.fb.active(groups());
    const rows = D.vers.filter(v => (s.st === 'all' || v.st === s.st) && (s.prof === 'all' || v.prof === s.prof) && (s.feat === 'all' || v.feats.includes(s.feat)));
    const row = v => `<tr class="cu-row" data-href="#/products/${v.id}"><td><b>${esc(D.prodName(v.prod))}</b></td><td class="mono">${esc(v.ver)}</td><td class="num">${n(v.feats.length)}</td><td>${esc(D.profById(v.prof).name)}${D.profVersions(D.profById(v.prof)).length > 1 ? ` <span class="muted">${esc(l('(مشترک)', '(shared)'))}</span>` : ''}</td><td class="num">${n(vcount(v))}</td><td>${LA.badge(v.st)}</td><td class="mod">${esc(fd(v.date))}</td><td class="col-act">${LA.cap([{ icon: 'eye', label: LA.t('cu.view'), href: '#/products/' + v.id }])}</td></tr>`;
    let body = '';
    if(s.view === 'group'){ D.prodList.forEach(p => { const vs = rows.filter(v => v.prod === p.id); if(!vs.length) return; body += `<tr class="kit-grp"><td colspan="8">${esc(p.name)} <span class="muted">· ${esc(l(n(D.vers.filter(v => v.prod === p.id).length) + ' نسخه', D.vers.filter(v => v.prod === p.id).length + ' versions'))} · <bdi class="mono">${esc(p.id)}</bdi></span></td></tr>` + vs.map(row).join(''); }); }
    else body = rows.map(row).join('');
    $('#pvRes').innerHTML = rows.length ? `<div class="card cu-tablewrap anim"><div class="cu-scroll"><table class="tbl cu-table"><caption class="sr-only">${esc(l('محصولات و نسخه‌ها', 'Products and versions'))}</caption><thead><tr><th>${esc(l('نام محصول', 'Product'))}</th><th>${esc(l('نسخه', 'Version'))}</th><th>${esc(l('تعداد قابلیت‌ها', 'Features'))}</th><th>${esc(l('پروفایل امنیتی', 'Security profile'))}</th><th>${esc(l('مشتریان', 'Customers'))}</th><th>${esc(l('وضعیت', 'Status'))}</th><th>${esc(l('تاریخ ایجاد', 'Created'))}</th><th></th></tr></thead><tbody>${body}</tbody></table></div><div class="pager"><span class="pg-info">${esc(l(`نمایش ${n(rows.length)} نسخه از ${n(D.prodList.length)} محصول`, `Showing ${rows.length} versions of ${D.prodList.length} products`))}</span></div></div>` : K.empty('search', LA.t('cu.nores.t'), '', `<button class="btn" data-clear>${esc(LA.t('f.clear.long'))}</button>`);
    LA.setQuery('/products', { view: s.view === 'group' ? '' : s.view, st: s.st, prof: s.prof, feat: s.feat });
  };
  paint();
  LA.fb.bind(el, { groups, set: (k, v) => { s[k] = v; paint(); }, clear: () => { s.st = s.prof = s.feat = 'all'; paint(); } }, ctx.signal);
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-view],[data-clear]'), row = e.target.closest('.cu-row');
    if(!b){ if(row && !e.target.closest('a,button')) LA.go(row.dataset.href.slice(1)); return; }
    if(b.dataset.view){ s.view = b.dataset.view; return paint(); } if('clear' in b.dataset){ s = { view: s.view, st: 'all', prof: 'all', feat: 'all' }; return paint(); }
  }, { signal: ctx.signal });
}

/* ---------- version detail ---------- */
function verView(ctx){
  const v = D.verById(ctx.seg[1]); if(!v) return `<div class="ph"><div class="card ph-card rise"><div class="ph-ic">${ic('layers')}</div><h1>${esc(LA.t('nav.products'))}</h1><p>${esc(l('این نسخه پیدا نشد.', 'This version was not found.'))}</p><a class="btn btn--primary" href="#/products">${esc(l('بازگشت', 'Back'))}</a></div></div>`;
  const p = D.handProgress(v.id), tabs = [{ k: 'summary', label: l('خلاصه', 'Summary') }, { k: 'features', label: l('قابلیت‌ها', 'Features'), n: v.feats.length }, { k: 'profile', label: l('پروفایل امنیتی', 'Security profile') }, { k: 'customers', label: l('مشتریان', 'Customers'), n: vcount(v) }, { k: 'handover', label: l('تحویل امنیتی', 'Security handover'), badge: `${p.done}/${p.total}` }];
  const cur = tabs.find(x => x.k === ctx.query.tab) ? ctx.query.tab : 'summary';
  return `<div class="pvd">${K.back('/products', l('بازگشت به محصولات و نسخه‌ها', 'Back to products and versions'))}<div class="ph-head dt-head"><div><h1>${esc(D.verName(v))}</h1><p class="dt-meta">${LA.badge(v.st)}<span>${esc(l('پروفایل: ', 'Profile: '))}<b>${esc(D.profById(v.prof).name)}</b></span><span class="dt-sep">·</span><span>${esc(l('ایجاد: ', 'Created: '))}${esc(v.by)} · ${esc(fd(v.date))}</span><span class="tag-lock-n">${ic('lock')} ${esc(l('غیرقابل‌ویرایش پس از ثبت', 'Read-only after save'))}</span></p></div>
    <div class="dt-actions">${LA.cap([{ icon: 'pencil', label: l('تغییر فهرست قابلیت‌ها', 'Change feature list'), attrs: 'data-act="chg"' }], 'capsule--lg')}${v.st === 'awaiting_handover' ? `<a class="btn btn--primary btn--lg" href="#/handover?version=${v.id}">${ic('send')}${esc(l('رفتن به تحویل امنیتی', 'Go to security handover'))}</a>` : ''}</div></div>
    ${v.st === 'awaiting_handover' ? `<div class="banner banner--warn" role="note">${ic('shield')}<div><b>${esc(l(`${n(p.left.length)} قلم از ${n(p.total)} قلم تحویل امنیتی انجام نشده است.`, `${p.left.length} of ${p.total} security handover items are not delivered.`))}</b> ${esc(l('تا تحویل همه اقلام، این نسخه در wizard تخصیص قابل انتخاب نیست.', 'Until all items are delivered this version cannot be selected in the allocation wizard.'))}</div></div>` : ''}
    <div id="pvTabs">${LA.tabs(tabs, cur)}</div><div id="pvBody" class="dt-body"></div></div>`;
}
function verMount(el, ctx){
  const v = D.verById(ctx.seg[1]); if(!v) return; let tab = ctx.query.tab || 'summary'; LA.tabsThumb(el, false); setTimeout(() => LA.tabsThumb(el, false), 120);
  const pr = D.profById(v.prof), p = () => D.handProgress(v.id);
  const panes = {
    summary: () => `<div class="dt-grid"><div class="dt-main"><section class="card ac-card"><header class="ac-h"><h2>${esc(l('اطلاعات نسخه', 'Version information'))}</h2></header><dl class="kvgrid">${K.kv(l('نام محصول', 'Product'), esc(D.prodName(v.prod)))}${K.kv(l('نام لاتین محصول', 'Product Latin name'), `<span class="mono">${esc(v.prod)}</span>`)}${K.kv(l('نسخه', 'Version'), `<span class="mono">${esc(v.ver)}</span>`)}${K.kv(l('بر اساس', 'Based on'), v.based ? esc(v.based) : '—')}${K.kv(l('پروفایل امنیتی', 'Security profile'), `<a class="link" href="#/profiles/${pr.id}">${esc(pr.name)} ${esc(pr.ver)}</a> <span class="mono muted">${esc(pr.latin)}</span>`)}${K.kv(l('نام میزبان', 'Host name'), `<span class="mono">${esc(pr.host)}</span>`)}${K.kv(l('قابل انتخاب در wizard تخصیص', 'Selectable in allocation wizard'), v.st === 'ready_assign' ? esc(l('بله', 'Yes')) : esc(l('خیر — تا تحویل کامل', 'No — until fully delivered')))}${K.kv(l('قابلیت‌ها', 'Features'), esc(l(n(v.feats.length) + ' قابلیت', v.feats.length + ' features')))}</dl></section></div>
      <aside class="dt-side"><section class="card infocard"><h3 class="side-h">${esc(l('تحویل امنیتی', 'Security handover'))}</h3><div class="kit-meter ${p().done === p().total ? '' : 'warn'}"><i style="width:${p().total ? p().done / p().total * 100 : 0}%"></i></div><p>${esc(l(`${n(p().done)} از ${n(p().total)} قلم تحویل‌شده`, `${p().done} of ${p().total} items delivered`))}</p></section></aside></div>`,
    features: () => `<section class="card ac-card"><div class="cu-scroll"><table class="tbl"><thead><tr><th>${esc(l('نام', 'Name'))}</th><th>${esc(l('نام لاتین', 'Latin name'))}</th><th>${esc(l('نسخه', 'Version'))}</th><th>${esc(l('محدودیت‌ها', 'Limits'))}</th><th>${esc(l('تحویل کلید', 'Key delivery'))}</th></tr></thead><tbody>${v.feats.map(f => { const c = D.featureCat[f]; return `<tr class="cu-row" data-href="#/features/${f}"><td><a class="link" href="#/features/${f}">${esc(fname(f))}</a></td><td class="mono">${esc(c.latin || f)}</td><td class="mono">${esc(c.ver)}</td><td>${c.limits.length ? esc(l(n(c.limits.length) + ' محدودیت', c.limits.length + ' limits')) : esc(l('بدون محدودیت', 'No limits'))}</td><td>${LA.badge(deliveredFeat(f) ? 'delivered' : 'undelivered')}</td></tr>`; }).join('')}</tbody></table></div></section>`,
    profile: () => `<section class="card ac-card"><header class="ac-h"><h2>${esc(pr.name)} <span class="mono">${esc(pr.ver)}</span></h2></header><dl class="kvgrid">${K.kv(l('نام لاتین', 'Latin name'), `<span class="mono">${esc(pr.latin)}</span>`)}${K.kv(l('میزبان', 'Host'), `<span class="mono">${esc(pr.host)}</span>`)}${K.kv(l('نسخه‌های استفاده‌کننده', 'Versions using it'), D.profVersions(pr).map(x => `<a class="link" href="#/products/${x.id}">${esc(D.verName(x))}</a>`).join('، '))}</dl><p style="padding:0 22px 18px">${LA.cap([{ icon: 'eye', label: l('مشاهده پروفایل', 'View profile'), href: '#/profiles/' + pr.id }])}</p></section>`,
    customers: () => `<section class="card ac-card"><p style="padding:18px 22px">${v.st === 'ready_assign' ? esc(l(`این نسخه برای ${n(vcount(v))} مشتری تخصیص داده شده است.`, `This version is allocated to ${vcount(v)} customers.`)) : esc(l('این نسخه هنوز قابل تخصیص نیست؛ مشتری‌ای ندارد.', 'This version is not allocatable yet; it has no customers.'))}</p></section>`,
    handover: () => `<section class="card ac-card"><div class="cu-scroll"><table class="tbl"><thead><tr><th>${esc(l('قلم', 'Item'))}</th><th>${esc(l('منبع', 'Source'))}</th><th>${esc(l('وضعیت', 'Status'))}</th></tr></thead><tbody>${D.handItems(v.id).map(h => `<tr><td>${esc(LA.kit.hname(h))}</td><td class="mono">${esc(LA.kit.hlatin(h))}</td><td>${LA.badge(h.st)}</td></tr>`).join('')}</tbody></table></div><p style="padding:14px 22px">${LA.cap([{ icon: 'send', label: l('رفتن به تحویل امنیتی', 'Go to security handover'), href: '#/handover?version=' + v.id }])}</p></section>`
  };
  const paint = () => { $$('.tab', $('#pvTabs')).forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab)); LA.tabsThumb(el, true); $('#pvBody').innerHTML = panes[tab](); };
  paint();
  el.addEventListener('click', async e => {
    const tb = e.target.closest('[data-tab]'); if(tb && tb.closest('#pvTabs')){ tab = tb.dataset.tab; LA.setQuery('/products/' + v.id, { tab: tab === 'summary' ? '' : tab }); return paint(); }
    const row = e.target.closest('.cu-row[data-href]'); if(row && !e.target.closest('a,button')) return LA.go(row.dataset.href.slice(1));
    if(e.target.closest('[data-act="chg"]')){
      const all = Object.keys(D.featureCat);
      const r = await LA.dialog({ title: l('تغییر فهرست قابلیت‌ها', 'Change feature list'), icon: 'pencil', cls: 'modal--wide', dismiss: 'no',
        body: `<p>${esc(l('اگر کلید قابلیت افزوده‌شده تحویل نشده باشد، نسخه به «منتظر تحویل امنیتی» برمی‌گردد. این تغییر در گزارش فعالیت‌ها ثبت می‌شود.', 'If an added feature’s key is not delivered the version returns to “Awaiting security handover”. The change is recorded in the activity log.'))}</p><div class="feats" style="margin-top:12px">${all.map(f => `<label class="cbx feat ${v.feats.includes(f) ? 'is-sel' : ''}"><input type="checkbox" data-cf="${f}" ${v.feats.includes(f) ? 'checked' : ''}><i></i><span class="ft-t"><b>${esc(fname(f))} <span class="mono">${esc(D.featureCat[f].ver)}</span></b><small>${esc(deliveredFeat(f) ? l('کلید تحویل‌شده', 'Key delivered') : l('کلید تحویل‌نشده', 'Key not delivered'))}</small></span></label>`).join('')}</div><div class="help help--error" id="cfE" hidden>${ic('alert')}<span>${esc(l('حداقل یک قابلیت لازم است.', 'At least one feature is required.'))}</span></div>`,
        validate: (val, m) => { if(val !== 'ok') return true; const ok = $$('[data-cf]', m).some(x => x.checked); $('#cfE', m).hidden = ok; return ok; },
        actions: [{ label: l('ثبت تغییر', 'Save change'), value: 'ok', kind: 'primary' }, { label: l('انصراف', 'Cancel'), value: 'no', kind: 'ghost' }] });
      if(r !== 'ok') return; const m = $('.modal') || document; const sel = $$('[data-cf]', m).filter(x => x.checked).map(x => x.dataset.cf);
      v.feats = sel; const cv = D.catalog.find(k => k.id === v.cat); if(cv) cv.features = sel.slice(); const before = v.st; D.syncVersionState();
      K.ev(`تغییر فهرست قابلیت‌های ${D.verName(v)}`, `Feature list of ${D.verName(v)} changed`, 'version', D.verName(v)); LA.toast(v.st !== before ? l('نسخه به «منتظر تحویل امنیتی» برگشت', 'The version returned to “Awaiting security handover”') : l('فهرست قابلیت‌ها ذخیره شد', 'Feature list saved'), v.st !== before ? 'info' : 'ok'); LA.render(true);
    }
  }, { signal: ctx.signal });
}

/* ---------- create version: 4 steps ---------- */
let V = null;
const VSTEPS = () => [l('محصول و شماره نسخه', 'Product and version'), l('پروفایل امنیتی', 'Security profile'), l('قابلیت‌ها', 'Features'), l('مرور و ثبت', 'Review and register')];
function wzNew(){ return { step: 1, isNew: false, prod: D.prodList[0].id, newName: '', ver: '', prof: '', feats: [], pp: 1, fp: 1, err: {}, done: null, dirty: false }; }
function wzView(){ if(!V || V.done) V = wzNew(); return `<div class="pvw" id="pvw">${K.head(l('ایجاد نسخه محصول', 'Create product version'), l('نسخه جدید بعد از ثبت «منتظر تحویل امنیتی» می‌شود، مگر همه اقلام پروفایل و قابلیت‌هایش از قبل تحویل شده باشد.', 'After registration the version is “Awaiting security handover” unless every item of its profile and features is already delivered.'))}<div id="pvwSteps"></div><div id="pvwBody"></div></div>`; }
function wzMount(el, ctx){
  const S = V; const prodId = () => S.isNew ? null : S.prod;
  const profList = () => D.profs.filter(p => p.st !== 'archived');
  const okProf = p => S.isNew ? !p.bound : (!p.bound || p.bound === S.prod);
  const pending = () => { const hs = D.hand.filter(h => (h.type.startsWith('profile') && h.ref === S.prof) || (h.type === 'feature_priv' && S.feats.includes(h.ref))); return hs.filter(h => h.st !== 'delivered').length; };
  function check(step){ const e = {}; if(step === 1){ if(S.isNew && !S.newName.trim()) e.prod = l('نام محصول را وارد کنید.', 'Enter the product name.'); const vv = LA.normDigits(S.ver).trim(); if(!/^\d+\.\d+\.\d+$/.test(vv)) e.ver = l('شماره نسخه را به قالب x.y.z وارد کنید؛ مثال: 4.4.0', 'Enter the version as x.y.z, for example 4.4.0'); else if(!S.isNew && D.vers.some(x => x.prod === S.prod && x.ver === vv)) e.ver = l('این نسخه برای این محصول قبلاً ثبت شده است.', 'This version is already registered for this product.'); }
    if(step === 2 && !S.prof) e.prof = l('یک پروفایل امنیتی انتخاب کنید.', 'Select a security profile.'); if(step === 3 && !S.feats.length) e.feats = l('حداقل یک قابلیت را انتخاب کنید.', 'Select at least one feature.'); return e; }
  const err = k => S.err[k] ? `<div class="help help--error" role="alert">${ic('alert')}<span>${esc(S.err[k])}</span></div>` : '';
  function body(){
    if(S.done){ const v = D.verById(S.done); return `<section class="card wp ok" style="max-width:640px;margin:20px auto;text-align:center"><div class="ok-ic">${ic('check', '', 2.4)}</div><h2>${esc(l('نسخه ثبت شد', 'Version registered'))}</h2><p class="muted">${esc(v.st === 'awaiting_handover' ? l('نسخه «منتظر تحویل امنیتی» است؛ تا تحویل همه اقلام قابل تخصیص نیست.', 'The version is “Awaiting security handover”; it cannot be allocated until every item is delivered.') : l('همه اقلام امنیتی قبلاً تحویل شده است؛ نسخه «آماده تخصیص» است.', 'All security items were already delivered; the version is “Ready to assign”.'))}</p><div class="ok-a"><a class="btn btn--lg" href="#/products/${v.id}">${esc(l('مشاهده نسخه', 'View version'))}</a>${v.st === 'awaiting_handover' ? `<a class="btn btn--primary btn--lg" href="#/handover?version=${v.id}">${esc(l('رفتن به تحویل امنیتی', 'Go to security handover'))}</a>` : ''}</div></section>`; }
    let h = '';
    if(S.step === 1) h = `<section class="card fcard"><h2>${esc(VSTEPS()[0])}</h2><div class="seg2" role="radiogroup" style="margin-bottom:14px">${[[false, l('محصول موجود', 'Existing product')], [true, l('محصول جدید', 'New product')]].map(([k, x]) => `<button role="radio" data-isnew="${k}" aria-checked="${S.isNew === k}">${esc(x)}</button>`).join('')}</div>
      ${S.isNew ? `<div class="fg"><label class="field-label" for="vwN">${esc(l('نام محصول جدید', 'New product name'))}</label><div class="field ${S.err.prod ? 'field--error' : ''}"><input id="vwN" value="${esc(S.newName)}"></div>${err('prod')}</div>` : `<div class="fg"><span class="field-label">${esc(l('محصول', 'Product'))}</span><div class="radios" role="radiogroup">${D.prodList.map(p => K.opt(S.prod === p.id, esc(p.name), `<bdi class="mono">${esc(p.id)}</bdi>`, `data-prod="${p.id}"`)).join('')}</div></div>`}
      <div class="fg" style="margin-top:14px;max-width:260px"><label class="field-label" for="vwV">${esc(l('شماره نسخه', 'Version number'))}</label><div class="field ${S.err.ver ? 'field--error' : ''}"><input id="vwV" class="mono-in" dir="ltr" value="${esc(S.ver)}" placeholder="4.4.0"></div>${err('ver') || `<p class="help">${esc(l('قالب x.y.z؛ برای هر محصول یکتا است.', 'Format x.y.z; unique per product.'))}</p>`}</div></section>`;
    if(S.step === 2){ const all = profList(), sl = all.slice((S.pp - 1) * 4, S.pp * 4); h = `<section class="card fcard"><div class="ac-h" style="display:flex;gap:12px;align-items:center"><div style="flex:1"><h2>${esc(l('انتخاب پروفایل امنیتی', 'Choose security profile'))}</h2><p class="muted">${esc(l('پروفایل بین نسخه‌های یک محصول مشترک است؛ پروفایل محصول دیگر قابل انتخاب نیست.', 'A profile is shared across versions of one product; another product’s profile cannot be chosen.'))}</p></div>${LA.cap([{ icon: 'plus', label: l('ایجاد پروفایل', 'Create profile'), href: '#/profiles/new' }])}</div><div class="radios" role="radiogroup" style="margin-top:12px">${sl.map(p => K.opt(S.prof === p.id, esc(p.name) + ' <span class="mono">' + esc(p.ver) + '</span>', `<bdi class="mono">${esc(p.latin)}</bdi> · <bdi class="mono">${esc(p.host)}</bdi>${p.bound ? ' · ' + esc(D.prodName(p.bound)) : ''}${okProf(p) ? '' : ' · ' + esc(l('متعلق به محصول دیگر', 'belongs to another product'))}`, `data-prof="${p.id}" ${okProf(p) ? '' : 'aria-disabled="true"'}`)).join('')}</div>${err('prof')}${K.pg(S.pp, all.length, 4, ['پروفایل', 'profiles'])}</section>`; }
    if(S.step === 3){ const all = Object.keys(D.featureCat), sl = all.slice((S.fp - 1) * 5, S.fp * 5); h = `<section class="card fcard"><div class="ac-h" style="display:flex;gap:12px;align-items:center"><div style="flex:1"><h2>${esc(l('انتخاب قابلیت‌ها', 'Choose features'))}</h2><p class="muted">${esc(l(`${n(S.feats.length)} قابلیت انتخاب شده است.`, `${S.feats.length} features selected.`))}</p></div>${LA.cap([{ icon: 'plus', label: l('ایجاد قابلیت', 'Create feature'), href: '#/features/new' }])}</div><div class="feats ${S.err.feats ? 'is-err' : ''}" style="margin-top:12px">${sl.map(f => { const c = D.featureCat[f], on = S.feats.includes(f); return `<label class="cbx feat ${on ? 'is-sel' : ''}"><input type="checkbox" data-feat="${f}" ${on ? 'checked' : ''}><i></i><span class="ft-t"><b>${esc(fname(f))} <span class="mono">${esc(c.ver)}</span></b><small>${esc(LA.pick(c.desc))}</small></span><span class="muted">${esc(c.limits.length ? l(n(c.limits.length) + ' محدودیت', c.limits.length + ' limits') : l('بدون محدودیت', 'No limits'))}</span></label>`; }).join('')}</div>${err('feats')}${K.pg(S.fp, all.length, 5, ['قابلیت', 'features'])}</section>`; }
    if(S.step === 4){ const pr = D.profById(S.prof), pn = pending(); h = `<section class="card fcard"><h2>${esc(VSTEPS()[3])}</h2><dl class="kvgrid">${K.kv(l('محصول', 'Product'), esc(S.isNew ? S.newName : D.prodName(S.prod)))}${K.kv(l('نسخه', 'Version'), `<span class="mono">${esc(LA.normDigits(S.ver).trim())}</span>`)}${K.kv(l('پروفایل امنیتی', 'Security profile'), esc(pr.name))}${K.kv(l('قابلیت‌ها', 'Features'), `<div class="chips-row">${S.feats.map(f => `<span class="chip">${esc(fname(f))}</span>`).join(' ')}</div>`)}</dl><div class="banner ${pn ? 'banner--warn' : 'banner--info'}" style="margin-top:14px">${ic(pn ? 'shield' : 'checkc')}<div>${esc(pn ? l(`${n(pn)} قلم تحویل امنیتی انجام نشده؛ پس از ثبت نسخه «منتظر تحویل امنیتی» می‌ماند.`, `${pn} security items are not delivered; after registration the version stays “Awaiting security handover”.`) : l('همه اقلام امنیتی تحویل شده؛ نسخه بلافاصله «آماده تخصیص» می‌شود.', 'All security items are delivered; the version becomes “Ready to assign” immediately.'))}</div></div></section>`; }
    return h + `<div class="fbar" style="margin-top:16px;display:flex;gap:10px">${S.step > 1 ? `<button class="btn btn--lg" data-prev>${esc(l('قبلی', 'Previous'))}</button>` : ''}<button class="btn btn--primary btn--lg" data-next>${esc(S.step === 4 ? l('ثبت نهایی', 'Register version') : l('بعدی', 'Next'))}</button><a class="btn btn--lg btn--ghost" href="#/products">${esc(LA.t('common.cancel') || l('انصراف', 'Cancel'))}</a></div>`;
  }
  const paint = (anim) => { $('#pvwSteps').innerHTML = K.steps(VSTEPS(), S.step, !!S.done); $('#pvwBody').innerHTML = body(); if(anim){ const b = $('#pvwBody'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = 'swapIn .45s var(--ease-out) both'; } };
  paint(false);
  LA.guard = { dirty: () => S.dirty && !S.done, ask: async target => { const v = await LA.dialog({ title: l('تغییرات ذخیره‌نشده دارید', 'You have unsaved changes'), icon: 'alert', tone: 'warn', body: `<p>${esc(l('اگر خارج شوید، اطلاعات این نسخه از بین می‌رود.', 'If you leave, this version’s data is lost.'))}</p>`, actions: [{ label: l('ماندن', 'Stay'), value: 'stay', kind: 'primary' }, { label: l('خروج بدون ذخیره', 'Leave without saving'), value: 'leave', kind: 'danger' }] }); if(v === 'leave'){ LA.guard = null; V = null; LA.go(target.replace(/^#/, '')); } } };
  ctx.signal.addEventListener('abort', () => { if(S.done) V = null; LA.guard = null; });
  el.addEventListener('input', e => { if(e.target.id === 'vwN'){ S.newName = e.target.value; S.dirty = true; } if(e.target.id === 'vwV'){ S.ver = e.target.value; S.dirty = true; } });
  el.addEventListener('change', e => { const f = e.target.dataset.feat; if(f){ S.feats = e.target.checked ? S.feats.concat(f) : S.feats.filter(x => x !== f); S.dirty = true; S.err.feats = ''; paint(false); } });
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-isnew],[data-prod],[data-prof],[data-prev],[data-next],[data-pg]'); if(!b) return;
    if(b.dataset.isnew != null){ S.isNew = b.dataset.isnew === 'true'; S.prof = ''; S.dirty = true; S.err = {}; return paint(false); }
    if(b.dataset.prod){ S.prod = b.dataset.prod; S.prof = ''; S.dirty = true; return paint(false); }
    if(b.dataset.prof){ S.prof = b.dataset.prof; S.err.prof = ''; S.dirty = true; return paint(false); }
    if(b.dataset.pg){ if(S.step === 2) S.pp = +b.dataset.pg; else S.fp = +b.dataset.pg; return paint(false); }
    if('prev' in b.dataset){ S.step--; S.err = {}; return paint(true); }
    if('next' in b.dataset){
      S.err = check(S.step); if(Object.keys(S.err).length) return paint(false);
      if(S.step === 2 && !okProf(D.profById(S.prof))){ S.err = { prof: l('این پروفایل برای محصول دیگری است.', 'This profile belongs to another product.') }; return paint(false); }
      if(S.step < 4){ S.step++; return paint(true); }
      /* register */
      const ver = LA.normDigits(S.ver).trim(); let prod = S.prod; if(S.isNew){ prod = S.newName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'product_' + (D.prodList.length + 1); D.prodList.push({ id: prod, name: S.newName.trim() }); }
      const pr = D.profById(S.prof); const cat = (prod === 'video_surveillance' ? 'V' : prod === 'smart_vehicle_management' ? 'A' : 'N') + '-' + ver.replace(/\./g, '').slice(0, 3);
      const v = { id: 'ver_' + D.b64(prod + ver, 5).replace(/[+/]/g, 'x').toUpperCase(), cat, prod, ver, prof: S.prof, feats: S.feats.slice(), st: 'awaiting_handover', date: K.today + ' · 14:40', by: K.me(), based: null };
      D.vers.unshift(v); if(prod === 'video_surveillance' || prod === 'smart_vehicle_management') D.catalog.push({ id: cat, p: prod === 'video_surveillance' ? 'V' : 'A', name: D.prodName(prod) + ' ' + ver, profile: pr.name, host: pr.host, features: S.feats.slice(), st: 'awaiting_handover', pending: 0 });
      if(!pr.bound){ pr.bound = prod; pr.boundAt = K.today + ' · ' + ver; } D.syncVersionState(); K.ev(`ثبت نسخه محصول ${D.verName(v)}`, `Product version ${D.verName(v)} registered`, 'version', D.verName(v));
      D.vers.find(x => x.id === v.id).date = K.today; S.done = v.id; S.dirty = false; LA.guard = null; LA.toast(l('نسخه ثبت شد', 'Version registered')); paint(true);
    }
  }, { signal: ctx.signal });
}
})();
