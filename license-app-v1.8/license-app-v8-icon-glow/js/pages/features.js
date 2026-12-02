/* Section 7 (cont.) — Features and Security profiles */
(function(){
'use strict';
const D = LA.data, $ = LA.$, $$ = LA.$$, esc = LA.esc, ic = LA.icon, n = LA.n, l = LA.L, K = LA.kit;
const fd = s => LA.fmtJ(s), fname = k => LA.pick(D.featureCat[k].name);
const HT = { profile_pub: l('کلید عمومی پروفایل', 'Profile public key'), profile_cert: l('گواهی ارتباط امن', 'Secure-connection certificate'), profile_priv: l('کلید خصوصی پروفایل', 'Profile private key'), feature_priv: l('کلید خصوصی قابلیت', 'Feature private key') };
K.htype = h => (h.type === 'profile_pub' ? l('کلید عمومی پروفایل', 'Profile public key') : h.type === 'profile_cert' ? l('گواهی ارتباط امن', 'Secure-connection certificate') : h.type === 'profile_priv' ? l('کلید خصوصی پروفایل', 'Profile private key') : l('کلید خصوصی قابلیت', 'Feature private key'));
K.hname = h => h.type === 'feature_priv' ? fname(h.ref) : D.profById(h.ref).name;
K.hlatin = h => h.type === 'feature_priv' ? (D.featureCat[h.ref].latin || h.ref) : D.profById(h.ref).latin;
K.hpriv = h => h.type === 'profile_priv' || h.type === 'feature_priv';
const lowerKey = s => String(s || '').trim();
const dirty = {};
const guardFor = (S, back) => ({ dirty: () => S.dirty && !S.done, ask: async target => { const v = await LA.dialog({ title: l('تغییرات ذخیره‌نشده دارید', 'You have unsaved changes'), icon: 'alert', tone: 'warn', body: `<p>${esc(l('اگر خارج شوید، اطلاعات واردشده از بین می‌رود.', 'If you leave, the entered data is lost.'))}</p>`, actions: [{ label: l('ماندن', 'Stay'), value: 'stay', kind: 'primary' }, { label: l('خروج بدون ذخیره', 'Leave without saving'), value: 'leave', kind: 'danger' }] }); if(v === 'leave'){ LA.guard = null; back(); LA.go(target.replace(/^#/, '')); } } });

/* ================================================================ FEATURES */
const F = LA.pages.features = {};
F.crumbs = ctx => { const id = ctx.seg[1]; if(!id) return [{ l: LA.t('nav.features') }]; if(id === 'new') return [{ l: LA.t('nav.features'), h: '#/features' }, { l: l('ایجاد قابلیت', 'Create feature') }]; return [{ l: LA.t('nav.features'), h: '#/features' }, { l: D.featureCat[id] ? fname(id) : id }]; };
F.render = ctx => ctx.seg[1] === 'new' ? fNewView() : ctx.seg[1] ? fDetail(ctx.seg[1]) : fList();
F.mount = (el, ctx) => ctx.seg[1] === 'new' ? fNewMount(el, ctx) : ctx.seg[1] ? fDetailMount(el, ctx) : fListMount(el, ctx);
const limText = x => x.type === 'bool' ? l('روشن/خاموش', 'On/Off') : x.type === 'enum' ? x.opts.map(o => LA.pick(o)).join(' / ') : x.type === 'text' ? l(`حداکثر ${n(x.max)} نویسه`, `max ${x.max} chars`) : `${n(x.min)} – ${n(x.max)}`;
const typeName = t => ({ int: l('عدد صحیح', 'Integer'), dec: l('عدد اعشاری', 'Decimal'), bool: l('بله/خیر', 'Boolean'), text: l('متن', 'Text'), enum: l('انتخابی', 'Choice') })[t];
const defText = x => x.type === 'bool' ? (x.def ? l('روشن', 'On') : l('خاموش', 'Off')) : x.type === 'enum' ? LA.pick(x.opts[x.def]) : n(x.def);

function fList(){ return `<div class="fl">${K.head(LA.t('nav.features'), l('قابلیت‌ها بخش‌های قابل مجوز یک نسخه‌اند. هر قابلیت نام لاتین یکتا، نسخه و محدودیت‌های پیش‌فرض خودش را دارد.', 'Features are the licensable parts of a version. Each has a unique Latin name, a version and default limits.'))}<div class="cu-tools" id="fTools"></div><div id="fRes"></div></div>`; }
function fListMount(el, ctx){
  let s = Object.assign({ q: '', page: 1 }, ctx.query); s.page = +s.page || 1; const size = 6;
  LA.fb.tools($('#fTools'), { id: 'fQ', ph: l('نام یا نام لاتین قابلیت', 'Feature name or Latin name'), q: s.q, primary: `<a class="btn btn--primary" href="#/features/new">${ic('plus')}${esc(l('ایجاد قابلیت', 'Create feature'))}</a>` });
  const paint = () => {
    const q = s.q.trim().toLowerCase(), all = Object.keys(D.featureCat).filter(f => !q || (fname(f) + ' ' + (D.featureCat[f].latin || f)).toLowerCase().includes(q));
    const pages = Math.max(1, Math.ceil(all.length / size)); s.page = Math.min(s.page, pages); const rows = all.slice((s.page - 1) * size, s.page * size);
    $('#fRes').innerHTML = all.length ? `<div class="card cu-tablewrap anim"><div class="cu-scroll"><table class="tbl cu-table"><caption class="sr-only">${esc(LA.t('nav.features'))}</caption><thead><tr><th>${esc(l('نام', 'Name'))}</th><th>${esc(l('نام لاتین', 'Latin name'))}</th><th>${esc(l('نسخه', 'Version'))}</th><th>${esc(l('محدودیت‌ها', 'Limits'))}</th><th>${esc(l('نسخه‌های محصول', 'Product versions'))}</th><th>${esc(l('تاریخ ایجاد', 'Created'))}</th><th></th></tr></thead><tbody>${rows.map(f => { const c = D.featureCat[f]; return `<tr class="cu-row" data-href="#/features/${f}"><td><b>${esc(fname(f))}</b></td><td class="mono">${esc(c.latin || f)}</td><td class="mono">${esc(c.ver)}</td><td class="num">${n(c.limits.length)}</td><td class="num">${n(D.featsUsedBy(f).length)}</td><td class="mod">${esc(fd(c.date || '1405/07/25'))}</td><td class="col-act">${LA.cap([{ icon: 'eye', label: LA.t('cu.view'), href: '#/features/' + f }])}</td></tr>`; }).join('')}</tbody></table></div>${K.pg(s.page, all.length, size, ['قابلیت', 'features'])}</div>` : K.empty('search', LA.t('cu.nores.t'), '', `<button class="btn" data-clear>${esc(LA.t('f.clear.long'))}</button>`);
    LA.setQuery('/features', { q: s.q, page: s.page > 1 ? s.page : '' });
  };
  paint();
  el.addEventListener('input', LA.debounce(e => { if(e.target.id === 'fQ'){ s.q = e.target.value; s.page = 1; paint(); } }, 180), { signal: ctx.signal });
  el.addEventListener('click', e => { const g = e.target.closest('[data-pg]'); if(g && !g.disabled){ s.page = +g.dataset.pg; return paint(); } if(e.target.closest('[data-clear]')){ s.q = ''; $('#fQ').value = ''; return paint(); } const r = e.target.closest('.cu-row'); if(r && !e.target.closest('a,button')) LA.go(r.dataset.href.slice(1)); }, { signal: ctx.signal });
}
function fDetail(id){
  const c = D.featureCat[id]; if(!c) return `<div class="ph"><div class="card ph-card rise"><div class="ph-ic">${ic('box')}</div><h1>${esc(LA.t('nav.features'))}</h1><p>${esc(l('این قابلیت پیدا نشد.', 'This feature was not found.'))}</p><a class="btn btn--primary" href="#/features">${esc(l('بازگشت', 'Back'))}</a></div></div>`;
  const h = D.hand.find(x => x.type === 'feature_priv' && x.ref === id), vs = D.featsUsedBy(id);
  return `<div class="fd">${K.back('/features', l('بازگشت به قابلیت‌ها', 'Back to features'))}<div class="ph-head dt-head"><div><h1>${esc(fname(id))}</h1><p class="dt-meta"><span class="mono">${esc(c.latin || id)}</span><span class="dt-sep">·</span><span class="mono">${esc(c.ver)}</span><span class="dt-sep">·</span><span>${esc(l('ایجاد: ', 'Created: '))}${esc(c.by || '')} · ${esc(fd(c.date || '1405/07/25'))}</span></p></div></div>
  <div class="dt-grid"><div class="dt-main"><section class="card ac-card"><header class="ac-h"><h2>${esc(l('توضیحات', 'Description'))}</h2></header><p style="padding:0 22px 18px">${esc(LA.pick(c.desc))}</p></section>
  <section class="card ac-card" style="margin-top:16px"><header class="ac-h"><h2>${esc(l('محدودیت‌های پیش‌فرض', 'Default limits'))}</h2></header>${c.limits.length ? `<div class="cu-scroll"><table class="tbl"><thead><tr><th>${esc(l('محدودیت', 'Limit'))}</th><th>${esc(l('شناسه', 'ID'))}</th><th>${esc(l('نوع', 'Type'))}</th><th>${esc(l('پیش‌فرض', 'Default'))}</th><th>${esc(l('بازه یا گزینه‌ها', 'Range or options'))}</th></tr></thead><tbody>${c.limits.map(x => `<tr><td>${esc(LA.pick(x.name))}${x.unit ? ` <span class="muted">(${esc(LA.pick(x.unit))})</span>` : ''}</td><td class="mono">${esc(x.id)}</td><td>${esc(typeName(x.type))}</td><td>${esc(defText(x))}</td><td>${esc(limText(x))}</td></tr>`).join('')}</tbody></table></div>` : `<p style="padding:0 22px 18px" class="muted">${esc(l('این قابلیت محدودیت پیش‌فرض ندارد.', 'This feature has no default limits.'))}</p>`}</section></div>
  <aside class="dt-side"><section class="card infocard"><h3 class="side-h">${esc(l('کلید خصوصی', 'Private key'))}</h3><p>${h ? LA.badge(h.st) : ''}</p>${LA.cap([{ icon: 'send', label: l('رفتن به تحویل امنیتی', 'Go to security handover'), href: '#/handover?q=' + encodeURIComponent(c.latin || id) }])}</section>
  <section class="card infocard" style="margin-top:16px"><h3 class="side-h">${esc(l('نسخه‌های استفاده‌کننده', 'Versions using it'))}</h3>${vs.length ? `<ul class="kit-tl">${vs.map(v => `<li><a class="link" href="#/products/${v.id}">${esc(D.verName(v))}</a> ${LA.badge(v.st)}</li>`).join('')}</ul>` : `<p class="muted">${esc(l('در هیچ نسخه‌ای استفاده نشده است.', 'Not used in any version.'))}</p>`}</section></aside></div></div>`;
}
function fDetailMount(el, ctx){}

/* ---------- create feature ---------- */
let FS = null;
const newLimit = () => ({ type: 'int', name: '', id: '', def: '', min: '', max: '', unit: '', opts: '', defOpt: 0, defBool: true, err: {} });
function fNewView(){ if(!FS || FS.done) FS = { name: '', latin: '', ver: '1.0.0', desc: '', limits: [], err: {}, dirty: false, done: null }; return `<div class="fnw">${K.back('/features', l('بازگشت به قابلیت‌ها', 'Back to features'))}${K.head(l('ایجاد قابلیت', 'Create feature'), l('نام لاتین پس از ثبت قابل تغییر نیست و در همه نسخه‌ها یکتا است. کلید خصوصی قابلیت پس از ثبت در صف تحویل امنیتی قرار می‌گیرد.', 'The Latin name cannot be changed after registration and is unique everywhere. The feature’s private key is queued for security handover after registration.'))}<div id="fnBody"></div></div>`; }
function fNewMount(el, ctx){
  const S = FS;
  const eh = k => S.err[k] ? `<div class="help help--error" role="alert">${ic('alert')}<span>${esc(S.err[k])}</span></div>` : '';
  const lh = (x, k) => x.err[k] ? `<div class="help help--error" role="alert">${ic('alert')}<span>${esc(x.err[k])}</span></div>` : '';
  const inp = (id, v, o = {}) => `<div class="field ${o.err ? 'field--error' : ''}"><input id="${id}" ${o.dir ? 'dir="ltr" class="mono-in"' : ''} value="${esc(v)}" ${o.ph ? `placeholder="${esc(o.ph)}"` : ''} ${o.attr || ''}></div>`;
  function paint(){
    if(S.done){ $('#fnBody').innerHTML = `<section class="card wp ok" style="max-width:640px;margin:20px auto;text-align:center"><div class="ok-ic">${ic('check', '', 2.4)}</div><h2>${esc(l('قابلیت ثبت شد', 'Feature registered'))}</h2><p class="muted">${esc(l('کلید خصوصی این قابلیت در صف تحویل امنیتی است. نسخه‌هایی که این قابلیت را بگیرند تا تحویل کلید «منتظر تحویل امنیتی» می‌مانند.', 'This feature’s private key is queued for security handover. Versions that include it stay “Awaiting security handover” until the key is delivered.'))}</p><div class="ok-a"><a class="btn btn--lg" href="#/features/${S.done}">${esc(l('مشاهده قابلیت', 'View feature'))}</a><a class="btn btn--primary btn--lg" href="#/handover?q=${encodeURIComponent(S.latin)}">${esc(l('رفتن به تحویل امنیتی', 'Go to security handover'))}</a></div></section>`; return; }
    $('#fnBody').innerHTML = `<div class="kit-form"><section class="card fcard"><h2>${esc(l('اطلاعات قابلیت', 'Feature information'))}</h2><div class="kit-row2"><div class="fg"><label class="field-label" for="fnN">${esc(l('نام قابلیت', 'Feature name'))}</label>${inp('fnN', S.name, { err: S.err.name })}${eh('name')}</div><div class="fg"><label class="field-label" for="fnL">${esc(l('نام لاتین', 'Latin name'))}</label>${inp('fnL', S.latin, { err: S.err.latin, dir: 1, ph: 'license_plate_recognition' })}${eh('latin') || `<p class="help">${esc(l('حروف کوچک لاتین، عدد و _ ؛ یکتا و بدون امکان تغییر.', 'Lowercase Latin letters, digits and _; unique and immutable.'))}</p>`}</div><div class="fg"><label class="field-label" for="fnV">${esc(l('نسخه قابلیت', 'Feature version'))}</label>${inp('fnV', S.ver, { err: S.err.ver, dir: 1, ph: '1.0.0' })}${eh('ver')}</div></div><div class="fg" style="margin-top:16px"><label class="field-label" for="fnD">${esc(l('توضیح کوتاه', 'Short description'))}</label><div class="field"><textarea id="fnD" rows="2">${esc(S.desc)}</textarea></div></div></section>
    <section class="card fcard"><div style="display:flex;align-items:center;gap:12px;margin-bottom:12px"><h2 style="flex:1;margin:0">${esc(l('محدودیت‌های پیش‌فرض', 'Default limits'))} <span class="muted">${esc(l(`(${n(S.limits.length)})`, `(${S.limits.length})`))}</span></h2>${LA.cap([{ icon: 'plus', label: l('افزودن محدودیت', 'Add limit'), attrs: 'data-addl' }])}</div>${S.limits.length ? S.limits.map((x, i) => limCard(x, i)).join('') : `<p class="muted">${esc(l('بدون محدودیت؛ هر محدودیت یکی از پنج نوع عدد صحیح، اعشاری، بله/خیر، متن یا انتخابی است.', 'No limits; each limit is one of five types: integer, decimal, boolean, text or choice.'))}</p>`}</section>
    <div class="fbar" style="display:flex;gap:10px"><button class="btn btn--primary btn--lg" data-save>${esc(l('ثبت قابلیت', 'Register feature'))}</button><a class="btn btn--lg btn--ghost" href="#/features">${esc(l('انصراف', 'Cancel'))}</a></div></div>`;
  }
  function limCard(x, i){ return `<div class="kit-lim" data-li="${i}"><div class="kit-row2"><div class="fg"><label class="field-label">${esc(l('نوع', 'Type'))}</label><button class="btn sel" data-ltype="${i}"><b>${esc(typeName(x.type))}</b>${ic('chevd')}</button></div><div class="fg"><label class="field-label">${esc(l('نام محدودیت', 'Limit name'))}</label>${inp('ln' + i, x.name, { err: x.err.name, attr: `data-lf="name" data-i="${i}"` })}${lh(x, 'name')}</div><div class="fg"><label class="field-label">${esc(l('شناسه لاتین', 'Latin ID'))}</label>${inp('li' + i, x.id, { err: x.err.id, dir: 1, ph: 'max_cameras', attr: `data-lf="id" data-i="${i}"` })}${lh(x, 'id')}</div></div>
    <div class="kit-row2" style="margin-top:12px">${x.type === 'int' || x.type === 'dec' ? `<div class="fg"><label class="field-label">${esc(l('کمینه', 'Minimum'))}</label>${inp('lm' + i, x.min, { err: x.err.min, dir: 1, attr: `data-lf="min" data-i="${i}"` })}${lh(x, 'min')}</div><div class="fg"><label class="field-label">${esc(l('بیشینه', 'Maximum'))}</label>${inp('lx' + i, x.max, { err: x.err.max, dir: 1, attr: `data-lf="max" data-i="${i}"` })}${lh(x, 'max')}</div><div class="fg"><label class="field-label">${esc(l('مقدار پیش‌فرض', 'Default value'))}</label>${inp('ld' + i, x.def, { err: x.err.def, dir: 1, attr: `data-lf="def" data-i="${i}"` })}${lh(x, 'def')}</div>${x.type === 'int' ? `<div class="fg"><label class="field-label">${esc(l('واحد (اختیاری)', 'Unit (optional)'))}</label>${inp('lu' + i, x.unit, { attr: `data-lf="unit" data-i="${i}"` })}</div>` : ''}` : ''}
    ${x.type === 'text' ? `<div class="fg"><label class="field-label">${esc(l('حداکثر طول', 'Maximum length'))}</label>${inp('lx' + i, x.max, { err: x.err.max, dir: 1, attr: `data-lf="max" data-i="${i}"` })}${lh(x, 'max')}</div><div class="fg"><label class="field-label">${esc(l('مقدار پیش‌فرض', 'Default value'))}</label>${inp('ld' + i, x.def, { err: x.err.def, attr: `data-lf="def" data-i="${i}"` })}${lh(x, 'def')}</div>` : ''}
    ${x.type === 'bool' ? `<div class="fg"><label class="field-label">${esc(l('مقدار پیش‌فرض', 'Default value'))}</label><div class="seg2" role="radiogroup">${[[true, l('روشن', 'On')], [false, l('خاموش', 'Off')]].map(([k, t]) => `<button role="radio" data-lb="${i}" data-v="${k}" aria-checked="${x.defBool === k}">${esc(t)}</button>`).join('')}</div></div>` : ''}
    ${x.type === 'enum' ? `<div class="fg" style="grid-column:1/-1"><label class="field-label">${esc(l('گزینه‌ها (با ویرگول جدا کنید)', 'Options (comma-separated)'))}</label>${inp('lo' + i, x.opts, { err: x.err.opts, attr: `data-lf="opts" data-i="${i}"` })}${lh(x, 'opts') || `<p class="help">${esc(l('گزینه پیش‌فرض، اولین گزینه است.', 'The first option is the default.'))}</p>`}</div>` : ''}</div>
    <div style="margin-top:10px"><button class="btn btn--sm btn--ghost btn--danger-t" data-rml="${i}">${ic('trash')}${esc(l('حذف محدودیت', 'Remove limit'))}</button></div></div>`; }
  paint();
  LA.guard = guardFor(S, () => { FS = null; }); ctx.signal.addEventListener('abort', () => { if(S.done) FS = null; LA.guard = null; });
  el.addEventListener('input', e => { const t = e.target; S.dirty = true; if(t.id === 'fnN') S.name = t.value; else if(t.id === 'fnL') S.latin = t.value; else if(t.id === 'fnV') S.ver = t.value; else if(t.id === 'fnD') S.desc = t.value; else if(t.dataset.lf){ S.limits[+t.dataset.i][t.dataset.lf] = t.value; } }, { signal: ctx.signal });
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-addl],[data-ltype],[data-lb],[data-rml],[data-save]'); if(!b) return;
    if('addl' in b.dataset){ S.limits.push(newLimit()); S.dirty = true; return paint(); }
    if(b.dataset.rml != null){ S.limits.splice(+b.dataset.rml, 1); return paint(); }
    if(b.dataset.lb != null){ S.limits[+b.dataset.lb].defBool = b.dataset.v === 'true'; return paint(); }
    if(b.dataset.ltype != null){ const x = S.limits[+b.dataset.ltype]; return LA.select(b, { value: x.type, options: ['int', 'dec', 'bool', 'text', 'enum'].map(v => ({ v, label: typeName(v) })), onPick: v => { x.type = v; x.err = {}; paint(); } }); }
    if('save' in b.dataset){
      S.err = {}; const name = S.name.trim(), latin = lowerKey(S.latin), ver = LA.normDigits(S.ver).trim();
      if(!name) S.err.name = l('نام قابلیت را وارد کنید.', 'Enter the feature name.');
      if(!/^[a-z][a-z0-9_]*$/.test(latin)) S.err.latin = l('نام لاتین باید با حرف کوچک شروع شود و فقط شامل حروف کوچک، عدد و _ باشد.', 'The Latin name must start with a lowercase letter and contain only lowercase letters, digits and _.');
      else if(Object.keys(D.featureCat).some(k => (D.featureCat[k].latin || k) === latin)) S.err.latin = l('این نام لاتین قبلاً استفاده شده است.', 'This Latin name is already in use.');
      if(!/^\d+\.\d+\.\d+$/.test(ver)) S.err.ver = l('نسخه را به قالب x.y.z وارد کنید.', 'Enter the version as x.y.z.');
      const ids = new Set(); const out = [];
      S.limits.forEach(x => { x.err = {}; const num = v => v !== '' && !isNaN(+LA.normDigits(v)) ? +LA.normDigits(v) : null;
        if(!x.name.trim()) x.err.name = l('نام را وارد کنید.', 'Enter a name.'); if(!/^[a-z][a-z0-9_]*$/.test(x.id.trim())) x.err.id = l('شناسه لاتین معتبر نیست.', 'Invalid Latin ID.'); else if(ids.has(x.id.trim())) x.err.id = l('شناسه تکراری است.', 'Duplicate ID.'); ids.add(x.id.trim());
        const o = { id: x.id.trim(), type: x.type, name: { fa: x.name.trim(), en: x.name.trim() } };
        if(x.type === 'int' || x.type === 'dec'){ const mn = num(x.min), mx = num(x.max), df = num(x.def); if(mn == null) x.err.min = l('عدد وارد کنید.', 'Enter a number.'); if(mx == null) x.err.max = l('عدد وارد کنید.', 'Enter a number.'); else if(mn != null && mx <= mn) x.err.max = l('بیشینه باید از کمینه بزرگ‌تر باشد.', 'Maximum must be greater than minimum.'); if(df == null) x.err.def = l('عدد وارد کنید.', 'Enter a number.'); else if(mn != null && mx != null && (df < mn || df > mx)) x.err.def = l('مقدار پیش‌فرض خارج از بازه است.', 'Default is outside the range.'); else if(x.type === 'int' && !Number.isInteger(df)) x.err.def = l('عدد صحیح وارد کنید.', 'Enter a whole number.'); Object.assign(o, { min: mn, max: mx, def: df }); if(x.unit.trim()) o.unit = { fa: x.unit.trim(), en: x.unit.trim() }; }
        if(x.type === 'text'){ const mx = num(x.max); if(mx == null || mx < 1) x.err.max = l('طول معتبر وارد کنید.', 'Enter a valid length.'); else if(x.def.length > mx) x.err.def = l('مقدار پیش‌فرض از حداکثر طول بلندتر است.', 'Default is longer than the maximum.'); Object.assign(o, { max: mx, def: x.def }); }
        if(x.type === 'bool') o.def = x.defBool;
        if(x.type === 'enum'){ const op = x.opts.split(/[,،]/).map(s => s.trim()).filter(Boolean); if(op.length < 2) x.err.opts = l('حداقل دو گزینه لازم است.', 'At least two options are required.'); o.opts = op.map(s => ({ fa: s, en: s })); o.def = 0; }
        out.push(o); });
      if(Object.keys(S.err).length || S.limits.some(x => Object.keys(x.err).length)){ paint(); const bad = $('.field--error input,.field--error textarea', el); if(bad) bad.focus({ preventScroll: false }); return; }
      D.featureCat[latin] = { name: { fa: name, en: name }, ver, desc: { fa: S.desc.trim() || name, en: S.desc.trim() || name }, limits: out, latin, date: K.today, by: K.me() };
      D.hand.push({ id: 'h_f_' + latin, type: 'feature_priv', ref: latin, st: 'undelivered', at: null, by: null, notes: [] });
      K.ev(`ایجاد قابلیت ${name}`, `Feature ${name} created`, 'feature', name); S.done = latin; S.dirty = false; LA.guard = null; LA.toast(l('قابلیت ثبت شد', 'Feature registered')); paint();
    }
  }, { signal: ctx.signal });
}

/* ============================================================ SECURITY PROFILES */
const P = LA.pages.profiles = {};
P.crumbs = ctx => { const id = ctx.seg[1]; if(!id) return [{ l: LA.t('nav.profiles') }]; if(id === 'new') return [{ l: LA.t('nav.profiles'), h: '#/profiles' }, { l: l('ایجاد پروفایل', 'Create profile') }]; const p = D.profById(id); return [{ l: LA.t('nav.profiles'), h: '#/profiles' }, { l: p ? p.name : id }]; };
P.render = ctx => ctx.seg[1] === 'new' ? pNewView() : ctx.seg[1] ? pDetail(ctx.seg[1]) : pList();
P.mount = (el, ctx) => ctx.seg[1] === 'new' ? pNewMount(el, ctx) : ctx.seg[1] ? pDetailMount(el, ctx) : pListMount(el, ctx);
const pstat = p => p.st === 'archived' ? 'archived' : D.profDelivered(p) ? 'delivered' : 'undelivered';
function pList(){ return `<div class="pl">${K.head(LA.t('nav.profiles'), l('هر پروفایل سه قلم امنیتی دارد: کلید عمومی، گواهی ارتباط امن و کلید خصوصی. پروفایل پس از اولین استفاده به یک محصول متصل می‌شود.', 'Each profile has three security items: public key, secure-connection certificate and private key. A profile binds to one product on first use.'))}<div class="cu-tools" id="pTools"></div><div class="fb-active" id="pAct"></div><div id="pRes"></div></div>`; }
function pListMount(el, ctx){
  let s = Object.assign({ q: '', arch: '' }, ctx.query);
  const groups = () => [{ k: 'arch', label: l('بایگانی‌شده', 'Archived'), value: s.arch ? '1' : '', def: '', options: [{ v: '', label: l('پنهان', 'Hidden') }, { v: '1', label: l('نمایش بایگانی‌شده‌ها', 'Show archived') }] }];
  const paint = () => {
    LA.fb.tools($('#pTools'), { id: 'pQ', ph: l('نام، نام لاتین یا میزبان', 'Name, Latin name or host'), q: s.q, groups: groups(), primary: `<a class="btn btn--primary" href="#/profiles/new">${ic('plus')}${esc(l('ایجاد پروفایل', 'Create profile'))}</a>` }); $('#pAct').innerHTML = LA.fb.active(groups());
    const q = s.q.trim().toLowerCase(), rows = D.profs.filter(p => (s.arch || p.st !== 'archived') && (!q || (p.name + p.latin + p.host).toLowerCase().includes(q)));
    $('#pRes').innerHTML = rows.length ? `<div class="card cu-tablewrap anim"><div class="cu-scroll"><table class="tbl cu-table"><caption class="sr-only">${esc(LA.t('nav.profiles'))}</caption><thead><tr><th>${esc(l('نام', 'Name'))}</th><th>${esc(l('نام لاتین', 'Latin name'))}</th><th>${esc(l('نسخه', 'Version'))}</th><th>${esc(l('نام میزبان', 'Host'))}</th><th>${esc(l('محصول متصل', 'Bound product'))}</th><th>${esc(l('نسخه‌های محصول', 'Versions'))}</th><th>${esc(l('وضعیت تحویل', 'Handover'))}</th><th></th></tr></thead><tbody>${rows.map(p => `<tr class="cu-row" data-href="#/profiles/${p.id}"><td><b>${esc(p.name)}</b></td><td class="mono">${esc(p.latin)}</td><td class="mono">${esc(p.ver)}</td><td class="mono">${esc(p.host)}</td><td>${p.bound ? esc(D.prodName(p.bound)) : `<span class="muted">${esc(l('آزاد', 'Unbound'))}</span>`}</td><td class="num">${n(D.profVersions(p).length)}</td><td>${LA.badge(pstat(p))}</td><td class="col-act">${LA.cap([{ icon: 'eye', label: LA.t('cu.view'), href: '#/profiles/' + p.id }])}</td></tr>`).join('')}</tbody></table></div><div class="pager"><span class="pg-info">${esc(l(`${n(rows.length)} پروفایل`, `${rows.length} profiles`))}</span></div></div>` : K.empty('search', LA.t('cu.nores.t'), '', '');
    LA.setQuery('/profiles', { q: s.q, arch: s.arch });
  };
  paint();
  el.addEventListener('input', LA.debounce(e => { if(e.target.id === 'pQ'){ s.q = e.target.value; $('#pRes').innerHTML && paintRes(); } }, 180), { signal: ctx.signal });
  const paintRes = () => paint();
  LA.fb.bind(el, { groups, set: (k, v) => { s.arch = v; paint(); }, clear: () => { s.arch = ''; paint(); } }, ctx.signal);
  el.addEventListener('click', e => { const r = e.target.closest('.cu-row'); if(r && !e.target.closest('a,button')) LA.go(r.dataset.href.slice(1)); }, { signal: ctx.signal });
}
function pDetail(id){
  const p = D.profById(id); if(!p) return `<div class="ph"><div class="card ph-card rise"><div class="ph-ic">${ic('shield')}</div><h1>${esc(LA.t('nav.profiles'))}</h1><p>${esc(l('این پروفایل پیدا نشد.', 'This profile was not found.'))}</p><a class="btn btn--primary" href="#/profiles">${esc(l('بازگشت', 'Back'))}</a></div></div>`;
  const items = D.hand.filter(h => h.ref === id), vs = D.profVersions(p);
  return `<div class="prd">${K.back('/profiles', l('بازگشت به پروفایل‌ها', 'Back to profiles'))}<div class="ph-head dt-head"><div><h1>${esc(p.name)} <span class="mono">${esc(p.ver)}</span></h1><p class="dt-meta">${LA.badge(pstat(p))}<span class="mono">${esc(p.latin)}</span><span class="dt-sep">·</span><span>${esc(l('ایجاد: ', 'Created: '))}${esc(p.by)} · ${esc(fd(p.date))}</span></p></div><div class="dt-actions">${p.st === 'archived' ? '' : `${LA.cap([{ icon: 'trash', label: l('حذف پروفایل', 'Delete profile'), attrs: 'data-del', cls: 'is-danger' }], 'capsule--lg')}`}</div></div>
  <div class="dt-grid"><div class="dt-main"><section class="card ac-card"><header class="ac-h"><h2>${esc(l('اطلاعات پروفایل', 'Profile information'))}</h2></header><dl class="kvgrid">${K.kv(l('نام میزبان', 'Host name'), `<span class="mono">${esc(p.host)}</span>`)}${K.kv(l('محصول متصل', 'Bound product'), p.bound ? `${esc(D.prodName(p.bound))} <span class="muted">· ${esc(p.boundAt || '')}</span>` : esc(l('هنوز به محصولی متصل نیست', 'Not bound to a product yet')))}${K.kv(l('کلید عمومی', 'Public key'), `<div class="kit-secret"><span class="v">${esc('MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE' + K.b64(p.id + 'pub', 40))}</span><button class="btn btn--sm btn--icon" data-copy="pub" aria-label="${esc(l('کپی', 'Copy'))}">${ic('copy')}</button></div>`)}${K.kv(l('گواهی ارتباط امن', 'Secure-connection certificate'), `<div class="kit-secret"><span class="v">${esc('-----BEGIN CERTIFICATE----- ' + K.b64(p.id + 'crt', 48) + ' -----END CERTIFICATE-----')}</span><button class="btn btn--sm btn--icon" data-copy="crt" aria-label="${esc(l('کپی', 'Copy'))}">${ic('copy')}</button></div>`)}${K.kv(l('کلید خصوصی', 'Private key'), `<div class="kit-secret off"><span class="v">••••••••••••••••••••••••</span></div><p class="help">${esc(l('مقدار خصوصی فقط از صفحه تحویل امنیتی و با ثبت در گزارش فعالیت قابل نمایش است.', 'The private value can only be revealed from the handover page and is recorded in the activity log.'))}</p>`)}</dl></section></div>
  <aside class="dt-side"><section class="card infocard"><h3 class="side-h">${esc(l('اقلام تحویل', 'Handover items'))}</h3><ul class="kit-tl">${items.map(h => `<li>${esc(K.htype(h))} ${LA.badge(h.st)}</li>`).join('')}</ul><div style="margin-top:12px">${LA.cap([{ icon: 'send', label: l('رفتن به تحویل امنیتی', 'Go to security handover'), href: '#/handover?q=' + encodeURIComponent(p.latin) }])}</div></section>
  <section class="card infocard" style="margin-top:16px"><h3 class="side-h">${esc(l('نسخه‌های استفاده‌کننده', 'Versions using it'))}</h3>${vs.length ? `<ul class="kit-tl">${vs.map(v => `<li><a class="link" href="#/products/${v.id}">${esc(D.verName(v))}</a> ${LA.badge(v.st)}</li>`).join('')}</ul>` : `<p class="muted">${esc(l('هنوز در هیچ نسخه‌ای استفاده نشده است.', 'Not used in any version yet.'))}</p>`}</section></aside></div></div>`;
}
function pDetailMount(el, ctx){
  const p = D.profById(ctx.seg[1]); if(!p) return;
  el.addEventListener('click', async e => {
    const c = e.target.closest('[data-copy]'); if(c){ return K.copy($('.v', c.parentElement).textContent, l('مقدار عمومی کپی شد', 'Public value copied')); }
    if(!e.target.closest('[data-del]')) return;
    const used = D.profVersions(p);
    if(used.length || p.bound){
      const r = await LA.dialog({ title: l('حذف ممکن نیست', 'Cannot delete'), icon: 'alert', tone: 'warn', body: `<p>${esc(l(`این پروفایل در ${n(used.length)} نسخه محصول استفاده شده یا به محصول متصل است و حذف آن مجاز نیست. می‌توانید آن را بایگانی کنید تا برای نسخه‌های جدید قابل انتخاب نباشد.`, `This profile is used by ${used.length} product versions or is bound to a product, so it cannot be deleted. You can archive it so it is no longer selectable for new versions.`))}</p>`, actions: [{ label: l('بایگانی پروفایل', 'Archive profile'), value: 'arch', kind: 'primary' }, { label: l('انصراف', 'Cancel'), value: 'no', kind: 'ghost' }], dismiss: 'no' });
      if(r === 'arch'){ p.st = 'archived'; K.ev(`بایگانی پروفایل ${p.name}`, `Profile ${p.name} archived`, 'profile', p.name); LA.toast(l('پروفایل بایگانی شد', 'Profile archived')); LA.render(true); }
      return;
    }
    const r = await LA.dialog({ title: l('حذف پروفایل؟', 'Delete profile?'), icon: 'trash', tone: 'bad', body: `<p>${esc(l('این پروفایل هنوز استفاده نشده و حذف می‌شود. این کار برگشت‌پذیر نیست.', 'This profile has not been used and will be deleted. This cannot be undone.'))}</p>`, actions: [{ label: l('حذف', 'Delete'), value: 'ok', kind: 'danger' }, { label: l('انصراف', 'Cancel'), value: 'no', kind: 'ghost' }], dismiss: 'no' });
    if(r !== 'ok') return; D.profs.splice(D.profs.indexOf(p), 1); for(let i = D.hand.length - 1; i >= 0; i--) if(D.hand[i].ref === p.id) D.hand.splice(i, 1);
    K.ev(`حذف پروفایل ${p.name}`, `Profile ${p.name} deleted`, 'profile', p.name); LA.toast(l('پروفایل حذف شد', 'Profile deleted')); LA.go('/profiles');
  }, { signal: ctx.signal });
}
let PS = null;
function pNewView(){ if(!PS || PS.done) PS = { name: '', latin: '', ver: '1.0.0', host: '', err: {}, dirty: false, done: null }; return `<div class="pnw">${K.back('/profiles', l('بازگشت به پروفایل‌ها', 'Back to profiles'))}${K.head(l('ایجاد پروفایل امنیتی', 'Create security profile'), l('با ثبت پروفایل، سامانه جفت‌کلید و گواهی ارتباط امن را تولید می‌کند و هر سه قلم در صف تحویل امنیتی قرار می‌گیرند.', 'On registration the system generates a key pair and a secure-connection certificate; all three items join the security handover queue.'))}<div id="pnBody"></div></div>`; }
function pNewMount(el, ctx){
  const S = PS, eh = k => S.err[k] ? `<div class="help help--error" role="alert">${ic('alert')}<span>${esc(S.err[k])}</span></div>` : '';
  const fld = (id, lab, v, k, o = {}) => `<div class="fg"><label class="field-label" for="${id}">${esc(lab)}</label><div class="field ${S.err[k] ? 'field--error' : ''}"><input id="${id}" ${o.dir ? 'dir="ltr" class="mono-in"' : ''} value="${esc(v)}" ${o.ph ? `placeholder="${esc(o.ph)}"` : ''}></div>${eh(k) || (o.help ? `<p class="help">${esc(o.help)}</p>` : '')}</div>`;
  function paint(){
    if(S.done){ const p = D.profById(S.done); $('#pnBody').innerHTML = `<section class="card wp ok" style="max-width:640px;margin:20px auto;text-align:center"><div class="ok-ic">${ic('check', '', 2.4)}</div><h2>${esc(l('پروفایل ثبت شد', 'Profile registered'))}</h2><p class="muted">${esc(l('جفت‌کلید و گواهی تولید شد. سه قلم این پروفایل در صف تحویل امنیتی قرار گرفت.', 'The key pair and certificate were generated. Its three items are queued for security handover.'))}</p><div class="ok-a"><a class="btn btn--lg" href="#/profiles/${p.id}">${esc(l('مشاهده پروفایل', 'View profile'))}</a><a class="btn btn--primary btn--lg" href="#/handover?q=${encodeURIComponent(p.latin)}">${esc(l('رفتن به تحویل امنیتی', 'Go to security handover'))}</a></div></section>`; return; }
    $('#pnBody').innerHTML = `<div class="kit-form"><section class="card fcard"><h2>${esc(l('اطلاعات پروفایل', 'Profile information'))}</h2><div class="kit-row2">${fld('pnN', l('نام پروفایل', 'Profile name'), S.name, 'name')}${fld('pnL', l('نام لاتین', 'Latin name'), S.latin, 'latin', { dir: 1, ph: 'central_surveillance', help: l('یکتا؛ پس از ثبت تغییر نمی‌کند.', 'Unique; immutable after registration.') })}${fld('pnV', l('نسخه', 'Version'), S.ver, 'ver', { dir: 1, ph: '1.0.0' })}${fld('pnH', l('نام میزبان', 'Host name'), S.host, 'host', { dir: 1, ph: 'license.example.local', help: l('نام DNS سرور مجوز که در گواهی درج می‌شود.', 'The license server DNS name embedded in the certificate.') })}</div></section><div class="fbar" style="display:flex;gap:10px"><button class="btn btn--primary btn--lg" data-save>${ic('key')}${esc(l('ثبت و تولید کلیدها', 'Register and generate keys'))}</button><a class="btn btn--lg btn--ghost" href="#/profiles">${esc(l('انصراف', 'Cancel'))}</a></div></div>`;
  }
  paint();
  LA.guard = guardFor(S, () => { PS = null; }); ctx.signal.addEventListener('abort', () => { if(S.done) PS = null; LA.guard = null; });
  el.addEventListener('input', e => { const m = { pnN: 'name', pnL: 'latin', pnV: 'ver', pnH: 'host' }[e.target.id]; if(m){ S[m] = e.target.value; S.dirty = true; } }, { signal: ctx.signal });
  el.addEventListener('click', e => {
    if(!e.target.closest('[data-save]')) return; S.err = {}; const name = S.name.trim(), latin = lowerKey(S.latin), ver = LA.normDigits(S.ver).trim(), host = S.host.trim().toLowerCase();
    if(!name) S.err.name = l('نام پروفایل را وارد کنید.', 'Enter the profile name.');
    if(!/^[a-z][a-z0-9_]*$/.test(latin)) S.err.latin = l('نام لاتین نامعتبر است (حروف کوچک، عدد و _).', 'Invalid Latin name (lowercase letters, digits, _).'); else if(D.profs.some(p => p.latin === latin)) S.err.latin = l('این نام لاتین قبلاً استفاده شده است.', 'This Latin name is already in use.');
    if(!/^\d+\.\d+\.\d+$/.test(ver)) S.err.ver = l('نسخه را به قالب x.y.z وارد کنید.', 'Enter the version as x.y.z.');
    if(!/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(host) || !host.includes('.')) S.err.host = l('نام میزبان معتبر وارد کنید؛ مثال: license.example.local', 'Enter a valid host name, e.g. license.example.local');
    if(Object.keys(S.err).length){ paint(); const bad = $('.field--error input', el); if(bad) bad.focus(); return; }
    const id = 'prf_' + K.b64(latin + ver, 4).replace(/[+/]/g, 'x').toUpperCase();
    D.profs.push({ id, name, latin, ver, host, bound: null, by: K.me(), date: K.today + ' · 14:40', st: 'registered' });
    ['profile_pub', 'profile_cert', 'profile_priv'].forEach(t => D.hand.push({ id: 'h_' + id + '_' + t, type: t, ref: id, st: 'undelivered', at: null, by: null, notes: [] }));
    K.ev(`ایجاد پروفایل امنیتی ${name}`, `Security profile ${name} created`, 'profile', name); S.done = id; S.dirty = false; LA.guard = null; LA.toast(l('پروفایل ثبت شد', 'Profile registered')); paint();
  }, { signal: ctx.signal });
}
})();
