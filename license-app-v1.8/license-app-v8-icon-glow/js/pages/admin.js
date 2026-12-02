/* Section 9 — Users & access · Activity log · Personal settings */
(function(){
'use strict';
const D = LA.data, $ = LA.$, $$ = LA.$$, esc = LA.esc, ic = LA.icon, n = LA.n, l = LA.L, K = LA.kit;
const ROLES = ['manager', 'operations', 'marketing'];
const rn = r => LA.t('role.' + r);
const uname = u => LA.pick(u.name);
const nameOf = (u) => u.name && typeof u.name === 'object' ? uname(u) : u.name;
const emailOk = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const meId = () => LA.user().id;
const activeMgrs = () => D.userList().filter(u => u.role === 'manager' && u.active);
let flash = null;
const flashHtml = () => flash ? `<div class="banner banner--${flash.tone} kit-flash" role="status">${ic(flash.tone === 'ok' ? 'checkc' : 'info')}<div>${flash.html}</div><button class="btn btn--ghost btn--icon btn--sm" data-fx aria-label="${esc(LA.t('common.close'))}">${ic('x')}</button></div>` : '';

/* ================================================================== USERS */
const U = LA.pages.users = {};
U.crumbs = () => [{ l: LA.t('nav.users') }];
U.render = () => `<div class="us">${K.head(LA.t('nav.users'), l('مدیر می‌تواند کاربر بسازد، نقش را تغییر دهد و کاربران را فعال یا غیرفعال کند. تغییر نقش بلافاصله اعمال می‌شود.', 'The manager can create users, change roles and activate or deactivate accounts. A role change applies immediately.'))}<div id="usFlash"></div><div class="cu-tools" id="usTools"></div><div class="fb-active" id="usAct"></div><div id="usRes"></div></div>`;
U.mount = (el, ctx) => {
  let s = Object.assign({ q: '', role: 'all', st: 'all', page: 1 }, ctx.query); s.page = +s.page || 1; const SIZE = 6;
  const ALL = { v: 'all', label: l('همه', 'All') };
  const groups = () => { const us = D.userList(); return [{ k: 'role', label: l('نقش', 'Role'), value: s.role, options: [ALL].concat(ROLES.map(r => ({ v: r, label: rn(r), n: us.filter(u => u.role === r).length }))) },
    { k: 'st', label: l('وضعیت', 'Status'), value: s.st, options: [ALL, { v: 'active', label: LA.pick(D.status.active_user), n: us.filter(u => u.active).length }, { v: 'inactive', label: LA.pick(D.status.inactive_user), n: us.filter(u => !u.active).length }] }]; };
  const tools = () => LA.fb.tools($('#usTools'), { id: 'usQ', ph: l('نام یا ایمیل', 'Name or email'), q: s.q, groups: groups(), primary: `<button class="btn btn--primary" data-new>${ic('plus')}${esc(l('ایجاد کاربر', 'Create user'))}</button>` });
  const table = () => {
    const q = s.q.trim().toLowerCase(), all = D.userList().filter(u => (s.role === 'all' || u.role === s.role) && (s.st === 'all' || (s.st === 'active') === u.active) && (!q || (uname(u) + ' ' + u.email).toLowerCase().includes(q)));
    const pages = Math.max(1, Math.ceil(all.length / SIZE)); s.page = Math.min(s.page, pages); const rows = all.slice((s.page - 1) * SIZE, s.page * SIZE);
    $('#usRes').innerHTML = all.length ? `<div class="card cu-tablewrap anim"><div class="cu-scroll"><table class="tbl cu-table"><caption class="sr-only">${esc(LA.t('nav.users'))}</caption><thead><tr><th>${esc(l('نام', 'Name'))}</th><th>${esc(l('ایمیل', 'Email'))}</th><th>${esc(l('نقش', 'Role'))}</th><th>${esc(l('وضعیت', 'Status'))}</th><th>${esc(l('آخرین ورود', 'Last sign-in'))}</th><th>${esc(l('تاریخ ایجاد', 'Created'))}</th><th></th></tr></thead><tbody>${rows.map(u => `<tr><td><b>${esc(uname(u))}</b>${u.id === meId() ? ` <span class="muted">${esc(l('(شما)', '(you)'))}</span>` : ''}${u.temp ? ` <span class="badge badge--warn">${esc(l('رمز موقت', 'Temp password'))}</span>` : ''}</td><td class="mono">${esc(u.email)}</td><td>${esc(rn(u.role))}</td><td>${LA.badge(u.active ? 'active_user' : 'inactive_user')}</td><td class="mod">${esc(l(u.meta.last, u.meta.lastEn))}</td><td class="mod">${esc(LA.fmtJ(u.meta.created))}</td><td class="col-act">${LA.cap([{ icon: 'user', label: l('تغییر نقش', 'Change role'), attrs: `data-role="${u.id}"` }, { icon: u.active ? 'ban' : 'check', label: u.active ? l('غیرفعال‌سازی', 'Deactivate') : l('فعال‌سازی', 'Activate'), attrs: `data-tog="${u.id}"`, cls: u.active ? 'is-danger' : 'is-accent' }])}</td></tr>`).join('')}</tbody></table></div>${K.pg(s.page, all.length, SIZE, ['کاربر', 'users'])}</div>` : K.empty('search', LA.t('cu.nores.t'), '', `<button class="btn" data-clear>${esc(LA.t('f.clear.long'))}</button>`);
    LA.setQuery('/users', { q: s.q, role: s.role, st: s.st, page: s.page > 1 ? s.page : '' });
  };
  const head = () => { $('#usFlash').innerHTML = flashHtml(); tools(); $('#usAct').innerHTML = LA.fb.active(groups()); };
  head(); table();
  LA.fb.bind(el, { groups, set: (k, v) => { s[k] = v; s.page = 1; head(); table(); }, clear: () => { s.role = s.st = 'all'; s.page = 1; head(); table(); } }, ctx.signal);
  const byId = id => D.userList().find(u => u.id === id);
  const log = (fa, en, title) => K.ev(fa, en, 'user', title, { mgr: true, ic: 'user' });

  async function createUser(){
    const r = await LA.dialog({ title: l('ایجاد کاربر', 'Create user'), icon: 'user', cls: 'modal--wide', dismiss: 'no', focus: '#nuN',
      body: `<div class="fg"><label class="field-label" for="nuN">${esc(l('نام کامل', 'Full name'))}</label><div class="field"><input id="nuN"></div><div class="help help--error" id="nuNe" hidden>${ic('alert')}<span>${esc(l('نام را وارد کنید.', 'Enter the name.'))}</span></div></div><div class="fg"><label class="field-label" for="nuE">${esc(l('ایمیل', 'Email'))}</label><div class="field"><input id="nuE" dir="ltr" class="mono-in" placeholder="name@example.local"></div><div class="help help--error" id="nuEe" hidden>${ic('alert')}<span></span></div></div><div class="fg"><span class="field-label">${esc(l('نقش', 'Role'))}</span><div class="radios" role="radiogroup" id="nuR">${ROLES.map((r, i) => K.opt(i === 2, rn(r), '', `data-r="${r}"`)).join('')}</div></div><p class="help">${esc(l('یک رمز موقت تولید می‌شود و فقط یک‌بار نمایش داده می‌شود؛ کاربر در اولین ورود باید آن را تغییر دهد.', 'A temporary password is generated and shown only once; the user must change it at first sign-in.'))}</p>`,
      onOpen: m => { m.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if(b) $$('[data-r]', m).forEach(x => { x.classList.toggle('is-sel', x === b); x.setAttribute('aria-checked', x === b); }); }); },
      validate: (v, m) => { if(v !== 'ok') return true; const nm = $('#nuN', m).value.trim(), em = $('#nuE', m).value.trim().toLowerCase(); $('#nuNe', m).hidden = !!nm; const ee = $('#nuEe', m); let msg = ''; if(!emailOk(em)) msg = l('ایمیل معتبر وارد کنید.', 'Enter a valid email.'); else if(D.users[em]) msg = l('این ایمیل قبلاً ثبت شده است.', 'This email is already registered.'); ee.hidden = !msg; if(msg) $('span', ee).textContent = msg; return !!nm && !msg; },
      actions: [{ label: l('ایجاد کاربر', 'Create user'), value: 'ok', kind: 'primary' }, { label: l('انصراف', 'Cancel'), value: 'no', kind: 'ghost' }] });
    if(r !== 'ok') return; const m = $('.modal'); const nm = $('#nuN', m).value.trim(), em = $('#nuE', m).value.trim().toLowerCase(), role = ($('#nuR .is-sel', m) || $('[data-r]', m)).dataset.r;
    const pw = D.tempPw(); D.userNo++; D.users[em] = { id: 'u' + D.userNo, pw, role, name: { fa: nm, en: nm }, temp: true, listed: true };
    log(`ایجاد کاربر ${nm}`, `User ${nm} created`, em); flash = null; head(); s.page = 1; table();
    await LA.dialog({ title: l('کاربر ایجاد شد', 'User created'), icon: 'checkc', tone: 'ok', cls: 'modal--wide',
      body: `<p>${esc(l('رمز موقت را همین حالا به کاربر بدهید؛ پس از بستن این پنجره دیگر نمایش داده نمی‌شود.', 'Give the temporary password to the user now; it is not shown again after this window closes.'))}</p><div class="kit-secret" style="margin-top:12px"><span class="v" id="tpV">${esc(pw)}</span><button class="btn btn--sm btn--icon" id="tpC" aria-label="${esc(l('کپی', 'Copy'))}">${ic('copy')}</button></div><p class="help mono">${esc(em)}</p>`,
      onOpen: m2 => $('#tpC', m2).addEventListener('click', () => K.copy(pw, l('رمز موقت کپی شد', 'Temporary password copied'))),
      actions: [{ label: l('متوجه شدم', 'Done'), value: 'ok', kind: 'primary' }] });
  }
  async function changeRole(u){
    const r1 = await LA.dialog({ title: l('تغییر نقش', 'Change role'), icon: 'user', cls: 'modal--wide', dismiss: 'no',
      body: `<p><b>${esc(uname(u))}</b> · <span class="mono">${esc(u.email)}</span><br>${esc(l('نقش فعلی: ', 'Current role: '))}${esc(rn(u.role))}</p><div class="radios" role="radiogroup" id="crR" style="margin-top:12px">${ROLES.map(r => K.opt(r === u.role, rn(r), '', `data-r="${r}"`)).join('')}</div><div class="help help--error" id="crE" hidden>${ic('alert')}<span></span></div>`,
      onOpen: m => m.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if(b) $$('[data-r]', m).forEach(x => { x.classList.toggle('is-sel', x === b); x.setAttribute('aria-checked', x === b); }); }),
      validate: (v, m) => { if(v !== 'next') return true; const r = $('#crR .is-sel', m).dataset.r; let msg = ''; if(r === u.role) msg = l('نقش جدید با نقش فعلی یکسان است.', 'The new role equals the current role.'); else if(u.role === 'manager' && u.active && activeMgrs().length <= 1) msg = l('حداقل یک مدیر فعال باید باقی بماند؛ این کاربر آخرین مدیر فعال است.', 'At least one active manager must remain; this is the last active manager.'); const e = $('#crE', m); e.hidden = !msg; if(msg) $('span', e).textContent = msg; return !msg; },
      actions: [{ label: l('ادامه', 'Continue'), value: 'next', kind: 'primary' }, { label: l('انصراف', 'Cancel'), value: 'no', kind: 'ghost' }] });
    if(r1 !== 'next') return; const nr = ($('#crR .is-sel') || {}).dataset ? $('#crR .is-sel').dataset.r : u.role;
    const r2 = await LA.dialog({ title: l('تأیید تغییر نقش', 'Confirm role change'), icon: 'alert', tone: 'warn', cls: 'modal--wide', dismiss: 'no', focus: '#crC',
      body: `<p>${esc(l(`نقش ${uname(u)} از «${rn(u.role)}» به «${rn(nr)}» تغییر می‌کند و دسترسی‌های او بلافاصله عوض می‌شود. برای تأیید ایمیل کاربر را تایپ کنید.`, `${uname(u)}’s role changes from “${rn(u.role)}” to “${rn(nr)}” and their access changes immediately. Type the user’s email to confirm.`))}</p><div class="fg" style="margin-top:12px"><div class="field"><input id="crC" dir="ltr" class="mono-in" placeholder="${esc(u.email)}" autocomplete="off"></div><div class="help help--error" id="crCe" hidden>${ic('alert')}<span>${esc(l('ایمیل واردشده با ایمیل کاربر یکسان نیست.', 'The email does not match.'))}</span></div></div>`,
      validate: (v, m) => { if(v !== 'ok') return true; const ok = $('#crC', m).value.trim().toLowerCase() === u.email.toLowerCase(); $('#crCe', m).hidden = ok; return ok; },
      actions: [{ label: l('تغییر نقش', 'Change role'), value: 'ok', kind: 'primary' }, { label: l('انصراف', 'Cancel'), value: 'no', kind: 'ghost' }] });
    if(r2 !== 'ok') return; D.users[u.email].role = nr; log(`تغییر نقش ${uname(u)} به ${rn(nr)}`, `Role of ${uname(u)} changed to ${rn(nr)}`, u.email);
    flash = { tone: 'ok', html: esc(l(`نقش ${uname(u)} به «${rn(nr)}» تغییر کرد.`, `${uname(u)}’s role is now “${rn(nr)}”.`)) }; head(); table();
    if(u.id === meId()) LA.render(true);
  }
  async function toggle(u){
    if(u.active){
      if(u.id === meId()) return LA.dialog({ title: l('امکان‌پذیر نیست', 'Not possible'), icon: 'alert', tone: 'warn', body: `<p>${esc(l('نمی‌توانید حساب خودتان را غیرفعال کنید.', 'You cannot deactivate your own account.'))}</p>`, actions: [{ label: l('متوجه شدم', 'OK'), value: 'ok', kind: 'primary' }] });
      if(u.role === 'manager' && activeMgrs().length <= 1) return LA.dialog({ title: l('امکان‌پذیر نیست', 'Not possible'), icon: 'alert', tone: 'warn', body: `<p>${esc(l('حداقل یک مدیر فعال باید باقی بماند.', 'At least one active manager must remain.'))}</p>`, actions: [{ label: l('متوجه شدم', 'OK'), value: 'ok', kind: 'primary' }] });
    }
    const r = await LA.dialog({ title: u.active ? l('غیرفعال‌سازی کاربر؟', 'Deactivate user?') : l('فعال‌سازی کاربر؟', 'Activate user?'), icon: u.active ? 'lock' : 'check', tone: u.active ? 'warn' : 'ok', dismiss: 'no',
      body: `<p>${esc(u.active ? l(`${uname(u)} دیگر نمی‌تواند وارد شود. سابقه فعالیت او حفظ می‌شود.`, `${uname(u)} will no longer be able to sign in. Their activity history is kept.`) : l(`${uname(u)} دوباره می‌تواند وارد شود.`, `${uname(u)} will be able to sign in again.`))}</p>`,
      actions: [{ label: u.active ? l('غیرفعال‌سازی', 'Deactivate') : l('فعال‌سازی', 'Activate'), value: 'ok', kind: u.active ? 'danger' : 'primary' }, { label: l('انصراف', 'Cancel'), value: 'no', kind: 'ghost' }] });
    if(r !== 'ok') return; const rec = D.users[u.email]; if(u.active) rec.disabled = true; else delete rec.disabled;
    log(u.active ? `غیرفعال‌سازی کاربر ${uname(u)}` : `فعال‌سازی کاربر ${uname(u)}`, u.active ? `User ${uname(u)} deactivated` : `User ${uname(u)} activated`, u.email);
    flash = { tone: 'ok', html: esc(u.active ? l(`${uname(u)} غیرفعال شد.`, `${uname(u)} was deactivated.`) : l(`${uname(u)} فعال شد.`, `${uname(u)} was activated.`)) }; head(); table();
  }
  el.addEventListener('input', LA.debounce(e => { if(e.target.id !== 'usQ') return; s.q = e.target.value; s.page = 1; table(); }, 180), { signal: ctx.signal });
  el.addEventListener('click', e => {
    if(e.target.closest('[data-fx]')){ flash = null; return $('#usFlash').innerHTML = ''; }
    const b = e.target.closest('[data-new],[data-role],[data-tog],[data-clear],[data-pg]'); if(!b) return;
    if('new' in b.dataset) return createUser(); if(b.dataset.role) return changeRole(byId(b.dataset.role)); if(b.dataset.tog) return toggle(byId(b.dataset.tog));
    if(b.dataset.pg){ if(!b.disabled){ s.page = +b.dataset.pg; table(); } return; }
    if('clear' in b.dataset){ s = { q: '', role: 'all', st: 'all', page: 1 }; head(); return table(); }
  }, { signal: ctx.signal });
};

/* ============================================================ ACTIVITY LOG */
const A = LA.pages.activity = {};
A.crumbs = () => [{ l: LA.t('nav.activity') }];
A.render = () => `<div class="ac">${K.head(LA.t('nav.activity'), LA.role() === 'manager' ? l('رویدادهای ثبت‌شده سامانه. مدیر همه رویدادها و خروجی را می‌بیند.', 'Events recorded by the system. The manager sees every event and can export.') : l('نمای محدود عملیات: رویدادهای مدیریتی (تأیید، کد رمزگشایی، کاربران) نمایش داده نمی‌شود.', 'Operations view: manager-only events (approvals, decrypt codes, users) are not shown.'))}<div id="acFlash"></div><div class="cu-tools" id="acTools"></div><div class="fb-active" id="acAct"></div><div id="acRes"></div></div>`;
A.mount = (el, ctx) => {
  let s = Object.assign({ q: '', rt: 'all', res: 'all', page: 1 }, ctx.query); s.page = +s.page || 1; const SIZE = 10, mgr = LA.role() === 'manager';
  const data = () => D.events().filter(e => mgr || !e.mgr);
  const RTS = ['allocation', 'device', 'install', 'customer', 'user', 'profile', 'feature', 'version', 'system'];
  const groups = () => { const d = data(); return [{ k: 'rt', label: l('نوع منبع', 'Resource type'), value: s.rt, options: [{ v: 'all', label: l('همه', 'All'), n: d.length }].concat(RTS.map(v => ({ v, label: D.rtLabel(v), n: d.filter(e => e.rt === v).length }))) },
    { k: 'res', label: l('نتیجه', 'Result'), value: s.res, options: [{ v: 'all', label: l('همه', 'All') }, { v: 'ok', label: LA.pick(D.status.ok_ev), n: d.filter(e => e.res === 'ok').length }, { v: 'fail', label: LA.pick(D.status.fail_ev), n: d.filter(e => e.res === 'fail').length }] }]; };
  const tools = () => LA.fb.tools($('#acTools'), { id: 'acQ', ph: l('رویداد، منبع یا کاربر', 'Event, resource or user'), q: s.q, groups: groups(), extra: [mgr && { icon: 'download', label: l('خروجی CSV', 'Export CSV'), attrs: 'data-export' }] });
  const filt = () => { const q = s.q.trim().toLowerCase(); return data().filter(e => (s.rt === 'all' || e.rt === s.rt) && (s.res === 'all' || e.res === s.res) && (!q || (LA.pick({ fa: e.fa, en: e.en }) + ' ' + e.title + ' ' + e.name + ' ' + e.id).toLowerCase().includes(q))); };
  const table = () => {
    const all = filt(), pages = Math.max(1, Math.ceil(all.length / SIZE)); s.page = Math.min(s.page, pages); const rows = all.slice((s.page - 1) * SIZE, s.page * SIZE);
    $('#acRes').innerHTML = all.length ? `<div class="card cu-tablewrap anim"><div class="cu-scroll"><table class="tbl cu-table"><caption class="sr-only">${esc(LA.t('nav.activity'))}</caption><thead><tr><th>${esc(l('زمان', 'Time'))}</th><th>${esc(l('کاربر', 'User'))}</th><th>${esc(l('رویداد', 'Event'))}</th><th>${esc(l('منبع', 'Resource'))}</th><th>${esc(l('نتیجه', 'Result'))}</th></tr></thead><tbody>${rows.map(e => `<tr class="cu-row" data-eid="${e.id}"><td class="mod">${esc(LA.stamp(e.t))}</td><td>${esc(e.name)}${e.role ? `<br><span class="muted">${esc(rn(e.role))}</span>` : ''}</td><td><b>${esc(l(e.fa, e.en))}</b></td><td>${esc(D.rtLabel(e.rt))}<br><span class="muted">${esc(e.title)}</span></td><td>${LA.badge(e.res + '_ev')}</td></tr>`).join('')}</tbody></table></div>${K.pg(s.page, all.length, SIZE, ['رویداد', 'events'])}</div>` : K.empty('search', LA.t('cu.nores.t'), '', `<button class="btn" data-clear>${esc(LA.t('f.clear.long'))}</button>`);
    LA.setQuery('/activity', { q: s.q, rt: s.rt, res: s.res, page: s.page > 1 ? s.page : '' });
  };
  const head = () => { $('#acFlash').innerHTML = flashHtml(); tools(); $('#acAct').innerHTML = LA.fb.active(groups()); };
  head(); table();
  LA.fb.bind(el, { groups, set: (k, v) => { s[k] = v; s.page = 1; head(); table(); }, clear: () => { s.rt = s.res = 'all'; s.page = 1; head(); table(); } }, ctx.signal);
  const openEv = id => { const e = data().find(x => x.id === id); if(!e) return;
    K.drawer({ render: () => `<header class="dh"><h2>${esc(l(e.fa, e.en))}</h2><button class="btn btn--ghost btn--icon" data-dclose aria-label="${esc(LA.t('common.close'))}">${ic('x')}</button></header><div class="db"><p>${LA.badge(e.res + '_ev')}</p><dl class="kvgrid">${K.kv(l('شناسه رویداد', 'Event ID'), `<span class="mono">${esc(e.id)}</span>`)}${K.kv(l('زمان', 'Time'), esc(LA.stamp(e.t)))}${K.kv(l('کاربر', 'User'), esc(e.name) + (e.role ? ` · ${esc(rn(e.role))}` : ''))}${K.kv(l('نوع منبع', 'Resource type'), esc(D.rtLabel(e.rt)))}${K.kv(l('منبع', 'Resource'), esc(e.title))}</dl>${e.secret ? `<div class="banner banner--warn" style="margin-top:12px">${ic('shield')}<div>${esc(l('این رویداد نمایش یک مقدار خصوصی است؛ خود مقدار در گزارش ثبت نمی‌شود.', 'This event is a private-value reveal; the value itself is never recorded.'))}</div></div>` : ''}</div><footer class="df"><button class="btn" data-dclose>${esc(LA.t('common.close'))}</button></footer>` });
  };
  el.addEventListener('input', LA.debounce(e => { if(e.target.id !== 'acQ') return; s.q = e.target.value; s.page = 1; table(); }, 180), { signal: ctx.signal });
  el.addEventListener('click', e => {
    if(e.target.closest('[data-fx]')){ flash = null; return $('#acFlash').innerHTML = ''; }
    const b = e.target.closest('[data-export],[data-clear],[data-pg]');
    if(!b){ const r = e.target.closest('.cu-row[data-eid]'); if(r) openEv(r.dataset.eid); return; }
    if('export' in b.dataset){
      if(!mgr) return; const rows = filt(), esc2 = v => '"' + String(v).replace(/"/g, '""') + '"';
      const csv = '﻿' + ['id,time,user,role,event,resource_type,resource,result'].concat(rows.map(r => [r.id, LA.stamp(r.t), r.name, r.role || '', LA.pick({ fa: r.fa, en: r.en }), r.rt, r.title, r.res].map(esc2).join(','))).join('\n');
      try{ const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'activity-log.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }catch(_){}
      K.ev('خروجی گزارش فعالیت‌ها', 'Activity log exported', 'system', 'CSV', { mgr: true, ic: 'download' }); flash = { tone: 'ok', html: esc(l(`خروجی ${n(rows.length)} رویداد آماده شد.`, `Export of ${rows.length} events is ready.`)) }; head(); table(); return;
    }
    if(b.dataset.pg){ if(!b.disabled){ s.page = +b.dataset.pg; table(); } return; }
    if('clear' in b.dataset){ s = { q: '', rt: 'all', res: 'all', page: 1 }; head(); return table(); }
  }, { signal: ctx.signal });
};

/* ================================================================ SETTINGS */
const S = LA.pages.settings = {};
S.crumbs = () => [{ l: LA.t('nav.settings') }];
const samples = cal => cal === 'jalali' ? { d: l('۱۴۰۵/۰۷/۲۵', '1405/07/25'), long: l('شنبه ۱۴۰۵/۰۷/۲۵', 'Saturday 1405/07/25') } : { d: '2026-10-17', long: l('شنبه ۱۷ اکتبر ۲۰۲۶', 'Saturday, 17 Oct 2026') };
let draft = null;
S.render = () => { const u = LA.user(); draft = { lang: LA.state.lang, theme: LA.state.theme, cal: LA.cal(), solid: !!LA.state.solid }; return `<div class="st">${K.head(LA.t('nav.settings'), l('این تنظیمات فقط برای حساب شما است و روی دسترسی‌ها یا داده‌های دیگران اثری ندارد.', 'These settings apply to your account only and do not affect anyone else’s access or data.'))}<div class="kit-form" id="stBody"></div></div>`; };
S.mount = (el, ctx) => {
  const u = LA.user(), saved = () => ({ lang: LA.state.lang, theme: LA.state.theme, cal: LA.cal(), solid: !!LA.state.solid }), changed = () => { const a = saved(); return Object.keys(a).some(k => a[k] !== draft[k]); };
  const grp = (k, title, opts, sub) => `<section class="card fcard"><h2>${esc(title)}</h2>${sub ? `<p class="muted" style="margin-top:-8px">${esc(sub)}</p>` : ''}<div class="radios" role="radiogroup" aria-label="${esc(title)}">${opts.map(o => K.opt(draft[k] === o.v, esc(o.t), o.s ? esc(o.s) : '', `data-set="${k}" data-v="${o.v}"`)).join('')}</div></section>`;
  const paint = () => {
    const sj = samples('jalali'), sg = samples('gregorian');
    $('#stBody').innerHTML = `<section class="card fcard"><h2>${esc(l('حساب کاربری', 'Account'))}</h2><dl class="kvgrid">${K.kv(l('نام', 'Name'), esc(nameOf(u)))}${K.kv(l('ایمیل', 'Email'), `<span class="mono">${esc(u.email)}</span>`)}${K.kv(l('نقش', 'Role'), esc(rn(u.role)))}</dl><p class="help">${esc(l('نقش را فقط مدیر می‌تواند تغییر دهد.', 'Only a manager can change roles.'))}</p></section>
    ${grp('lang', l('زبان', 'Language'), [{ v: 'fa', t: 'فارسی', s: l('راست‌به‌چپ', 'Right-to-left') }, { v: 'en', t: 'English', s: l('چپ‌به‌راست', 'Left-to-right') }])}
    ${grp('theme', l('پوسته', 'Theme'), [{ v: 'light', t: l('روشن', 'Light') }, { v: 'dark', t: l('تیره', 'Dark') }])}
    ${grp('cal', l('تقویم', 'Calendar'), [{ v: 'jalali', t: l('شمسی (جلالی)', 'Solar Hijri (Jalali)'), s: l('نمونه: ', 'Sample: ') + sj.long }, { v: 'gregorian', t: l('میلادی', 'Gregorian'), s: l('نمونه: ', 'Sample: ') + sg.long }], l('همه تاریخ‌های برنامه با تقویم انتخابی نمایش داده می‌شود.', 'Every date in the app is shown in the chosen calendar.'))}
    <section class="card fcard"><h2>${esc(l('نمایش', 'Display'))}</h2><label class="cbx"><input type="checkbox" id="stSolid" ${draft.solid ? 'checked' : ''}><i></i><span class="ft-t"><b>${esc(LA.t('acct.solid'))}</b><small>${esc(l('شفافیت و محو‌شدگی شیشه‌ای را کم می‌کند.', 'Reduces glass transparency and blur.'))}</small></span></label></section>
    <div class="kit-savebar glass glass--panel ${changed() ? '' : 'is-idle'}" ${changed() ? '' : 'hidden'}><span class="tx">${esc(l('تغییرات ذخیره‌نشده دارید.', 'You have unsaved changes.'))}</span><button class="btn btn--ghost" data-discard>${esc(l('بازگردانی', 'Discard'))}</button><button class="btn btn--primary" data-savest>${esc(l('ذخیره تنظیمات', 'Save settings'))}</button></div>`;
  };
  paint();
  LA.guard = { dirty: changed, ask: async target => { const v = await LA.dialog({ title: l('تغییرات ذخیره‌نشده دارید', 'You have unsaved changes'), icon: 'alert', tone: 'warn', actions: [{ label: l('ذخیره و خروج', 'Save and leave'), value: 'save', kind: 'primary' }, { label: l('خروج بدون ذخیره', 'Leave without saving'), value: 'leave', kind: 'danger' }, { label: l('ماندن', 'Stay'), value: 'stay', kind: 'ghost' }] }); if(v === 'save'){ apply(); LA.guard = null; LA.go(target.replace(/^#/, '')); } else if(v === 'leave'){ LA.guard = null; LA.go(target.replace(/^#/, '')); } } };
  ctx.signal.addEventListener('abort', () => { LA.guard = null; });
  const apply = () => {
    const a = saved(); LA.prefs.set('cal', draft.cal); LA.state.solid = draft.solid; LA.prefs.set('solid', draft.solid);
    const langChanged = a.lang !== draft.lang, themeChanged = a.theme !== draft.theme;
    if(langChanged){ LA.guard = null; LA.setLang(draft.lang); } if(themeChanged) LA.setTheme(draft.theme);
    if(!langChanged){ LA.applyPrefs(); LA.render(true); }
    LA.toast(l('تنظیمات ذخیره شد', 'Settings saved'));
  };
  el.addEventListener('change', e => { if(e.target.id === 'stSolid'){ draft.solid = e.target.checked; const bar = $('.kit-savebar', el); paintBar(); } }, { signal: ctx.signal });
  const paintBar = () => { const bar = $('.kit-savebar', el); if(bar) bar.hidden = !changed(); };
  el.addEventListener('click', e => {
    const o = e.target.closest('[data-set]'); if(o){ draft[o.dataset.set] = o.dataset.v; $$(`[data-set="${o.dataset.set}"]`, el).forEach(x => { const on = x === o; x.classList.toggle('is-sel', on); x.setAttribute('aria-checked', on); }); return paintBar(); }
    if(e.target.closest('[data-discard]')){ draft = saved(); return paint(); }
    if(e.target.closest('[data-savest]')){ if(!changed()) return; apply(); }
  }, { signal: ctx.signal });
};
})();
