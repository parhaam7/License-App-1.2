/* ==========================================================================
   S04 — Allocation wizard (6 steps): customer · version · features · limits · devices & validity · review/submit
   Routes: #/allocations/new[?customer=ID]   #/allocations/:id/edit   (everything else under /allocations = placeholder)
   ========================================================================== */
(function(){
'use strict';
const D = LA.data, $ = LA.$, $$ = LA.$$, esc = LA.esc, ic = LA.icon, t = LA.t, n = LA.n;
const P = LA.wizard = {};
const TODAY = '1405/07/25', STEPS = [1, 2, 3, 4, 5, 6];
let W = null, key = '';

const isWizard = ctx => ctx.seg[1] === 'new' || (ctx.seg[2] === 'edit' && ctx.seg[1]);
P.crumbs = ctx => {
  const root = { l: t('nav.allocations'), h: '#/allocations' };
  return [root, { l: t(ctx.seg[1] === 'new' ? 'wz.title' : 'wz.title.edit') }];
};
P.is = isWizard;
P.render = ctx => view(ctx);
P.mount = (el, ctx) => { if(W) mount(el, ctx); };

/* ------------------------------------------------------------------ state */
const clock = () => { const d = new Date(); return n(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')); };
const cust = () => D.customerById(W.customer);
const ver = () => D.catalogById(W.version);
const fname = id => LA.pick(D.featureCat[id].name);
const LIM = (fid, l) => fid + '.' + l.id;
const defStr = l => l.type === 'bool' ? (l.def ? '1' : '0') : l.type === 'dec' ? l.def.toFixed(2) : l.type === 'enum' ? String(l.def) : String(l.def);
const valOf = (fid, l) => { const v = W.limits[LIM(fid, l)]; return v == null ? defStr(l) : v; };
const numOf = s => parseFloat(LA.normDigits(String(s)).replace(/[٫,]/g, '.').trim());
const changed = (fid, l) => { const v = valOf(fid, l); return l.type === 'dec' || l.type === 'int' ? !(numOf(v) === numOf(defStr(l))) : v !== defStr(l); };
function limitErr(fid, l){
  const v = valOf(fid, l);
  if(l.type === 'int'){ const x = numOf(v); if(!/^\s*[\d۰-۹]+\s*$/.test(String(v)) || x < l.min || x > l.max) return t('s4.e.range', { a: n(l.min), b: n(l.max) }); }
  if(l.type === 'dec'){ const x = numOf(v); if(isNaN(x) || x < l.min || x > l.max) return t('s4.e.range', { a: l.min.toFixed(2), b: l.max.toFixed(2) }); }
  if(l.type === 'text' && String(v).length > l.max) return t('s4.e.text', { n: n(l.max) });
  return '';
}
function fmtVal(l, v){
  if(l.type === 'int') return `${n(numOf(v))} ${LA.pick(l.unit)}`; if(l.type === 'dec') return numOf(v).toFixed(2);
  if(l.type === 'bool') return t(v === '1' ? 's4.yes' : 's4.no'); if(l.type === 'enum') return LA.pick(l.opts[+v]); return v;
}
const selFeatures = () => ver() ? ver().features.filter(f => W.features.includes(f)) : [];
const changedList = () => { const out = []; selFeatures().forEach(f => D.featureCat[f].limits.forEach(l => { if(changed(f, l)) out.push({ f, l }); })); return out; };
const normDate = s => LA.normDigits(String(s)).trim().replace(/[-.]/g, '/');
const dateOk = s => { const m = /^(\d{4})\/(\d{2})\/(\d{2})$/.exec(normDate(s)); return !!m && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31; };
const dev = (i, base) => ({ name: LA.L('دستگاه ', 'Device ') + n(i + 1), iid: 'dev_' + (0x9A41 + (W.seq++)).toString(16).toUpperCase(), from: base ? base.from : W.from, to: base ? base.to : W.to });

function create(ctx){
  const cid = ctx.query.customer && D.customerById(ctx.query.customer) ? ctx.query.customer : null;
  W = { id: D.newAllocId(), fresh: true, kind: 'main', customer: cid, version: null, features: [], limits: {}, cap: 3, count: 2, from: '1405/08/01', to: '1406/07/30', devices: [], seq: 0, step: 1, visited: 1, err: {}, status: 'draft', savedAt: null, dirty: false, dirtyAt: 1, locked: !!cid, q: '', shown: 2, busy: false, done: false, note: '', datesTouched: false };
  W.devices = [dev(0), dev(1)];
}
function load(ctx){
  const id = ctx.seg[1]; let d = D.drafts[id], c = null, a = null;
  D.customers.forEach(x => x.allocs.forEach(y => { if(y.id === id){ c = x; a = y; } }));
  if(!d && a) d = D.draftFromAlloc(c, a);
  if(!d) return null;
  d = JSON.parse(JSON.stringify(d)); c = c || D.customerById(d.customer);
  W = Object.assign({ fresh: false, err: {}, seq: 20, dirty: false, q: '', shown: 2, busy: false, done: false, locked: true, datesTouched: true, note: '', savedAt: null }, d);
  W.visited = Math.max(W.visited || 1, 1);
  if(W.devices.length && !W.devices[0].iid) W.devices.forEach(x => x.iid = 'dev_' + (0x9A41 + W.seq++).toString(16).toUpperCase());
  if(!['draft', 'changes_requested'].includes(W.status)) W.done = true;
  return W;
}

/* ------------------------------------------------------------- autosave */
let saveTimer = 0;
function snapshot(){ const o = JSON.parse(JSON.stringify(W)); ['err', 'busy', 'q', 'shown', 'dirty', 'done', 'locked'].forEach(k => delete o[k]); return o; }
function upsertAlloc(){
  const c = cust(); if(!c) return; const v = ver(); const p = v ? v.p : 'V';
  let a = c.allocs.find(x => x.id === W.id);
  const rec = { id: W.id, p, k: W.kind, st: W.status, act: 0, tot: W.devices.length, from: W.from, to: W.to };
  if(a) Object.assign(a, rec); else c.allocs.push(rec);
  c.devices = c.allocs.reduce((s, x) => s + x.tot, 0); if(c.status === 'no_alloc') c.status = 'draft';
}
function save(manual){
  if(!W.customer && !manual){ W.dirty = false; return; }
  D.drafts[W.id] = snapshot(); if(W.customer) upsertAlloc(); W.dirty = false; W.savedAt = clock(); W.fresh = false; clearTimeout(saveTimer); paintSaved();
  if(manual) LA.toast(t('wz.draftsaved'));
}
function touch(label){ W.dirty = true; W.dirtyAt = label || W.step; clearTimeout(saveTimer); paintSaved(); saveTimer = setTimeout(() => { if(W && W.dirty && !W.busy) save(); }, 4000); }
function paintSaved(){
  const b = $('#wzSaved'); if(!b) return;
  b.className = 'wz-saved ' + (W.dirty ? 'is-dirty' : '');
  b.innerHTML = W.done ? `${ic('checkc')}<span>${esc(t('wz.submitted', { t: W.submittedAt || clock() }))}</span>` : W.dirty ? `${ic('clock')}<span>${esc(t('wz.unsaved'))}</span>` : W.savedAt ? `${ic('checkc')}<span>${esc(t('wz.autosave', { t: W.savedAt }))}</span>` : '';
}

/* ------------------------------------------------------------- validation */
function conflict(v){
  const c = cust(); if(!c || !v) return null;
  const same = c.allocs.filter(a => a.id !== W.id && a.p === v.p);
  if(W.kind === 'main'){
    const m = same.find(a => a.k === 'main' && a.st !== 'expired'); if(m) return { type: 'main', a: m };
    const tr = same.find(a => a.k === 'trial' && a.st === 'active'); if(tr) return { type: 'queued', a: tr };
  } else { const tr = same.find(a => a.k === 'trial'); if(tr) return { type: 'trial', a: tr }; }
  return null;
}
function validate(step){
  const e = {};
  if(step === 1 && !W.customer) e.customer = t('s1.err');
  if(step === 2){
    if(!W.version) e.version = t('s2.err');
    else { const cf = conflict(ver()); if(cf && cf.type !== 'queued'){ e.version = cf.type === 'main' ? t('s2.dup.d', { c: cust().name, v: ver().name, a: cf.a.id }) : t('s2.dupt.d', { c: cust().name, v: ver().name, a: cf.a.id }); e.dupType = cf.type; } }
  }
  if(step === 3 && !W.features.length) e.features = t('s3.err');
  if(step === 4){ let k = 0; selFeatures().forEach(f => D.featureCat[f].limits.forEach(l => { const m = limitErr(f, l); if(m){ e[LIM(f, l)] = m; k++; } })); if(k) e.sum = t('s4.sumerr', { n: k }); }
  if(step === 5){
    const names = {}, probs = []; let dup = false;
    if(!(W.cap >= W.devices.length && W.cap >= 1)){ e.cap = t('s5.e.cap'); probs.push(e.cap.replace(/\.$/, '')); }
    if(!W.devices.length){ e.count = t('s5.e.count'); probs.push(e.count.replace(/\.$/, '')); }
    if(!dateOk(W.from) || !dateOk(W.to)){ e.range = t('s5.e.date'); probs.push(e.range.replace(/\.$/, '')); } else if(normDate(W.to) <= normDate(W.from)){ e.range = t('s5.e.vorder'); probs.push(e.range.replace(/\.$/, '')); }
    W.devices.forEach((d, i) => {
      const nm = d.name.trim().toLowerCase();
      if(!nm){ e['d' + i + 'n'] = t('s5.e.name'); probs.push(e['d' + i + 'n'].replace(/\.$/, '')); }
      else if(names[nm] != null){ e['d' + i + 'n'] = t('s5.e.dup'); e['d' + names[nm] + 'n'] = t('s5.e.dup'); if(!dup){ dup = true; probs.push(t('s5.sumerr.dup')); } } else names[nm] = i;
      if(!dateOk(d.from)){ e['d' + i + 'f'] = t('s5.e.date'); probs.push(LA.L('تاریخ شروع دستگاه ', 'start date of device ') + n(i + 1) + LA.L(' نامعتبر است', ' is invalid')); }
      if(!dateOk(d.to)){ e['d' + i + 't'] = t('s5.e.date'); probs.push(LA.L('تاریخ پایان دستگاه ', 'end date of device ') + n(i + 1) + LA.L(' نامعتبر است', ' is invalid')); }
      if(dateOk(d.from) && dateOk(d.to) && normDate(d.to) <= normDate(d.from)){ e['d' + i + 't'] = t('s5.e.order'); probs.push(t('s5.sumerr.order', { n: n(i + 1) })); }
    });
    if(probs.length) e.sum = t('s5.sumerr', { n: probs.length }) + ' ' + probs.join(LA.L(' و ', ' and ')) + '.';
  }
  return e;
}
const rng = (a, b) => `<bdi class="mono">${esc(n(a))}</bdi> ${esc(t('s5.to'))} <bdi class="mono">${esc(n(b))}</bdi>`;
const stepName = i => t('wz.s' + i);
const blockers = () => { const out = []; [1, 2, 3, 4, 5].forEach(s => { const e = validate(s); if(Object.keys(e).length) out.push({ s, msg: e.sum || e.customer || e.version || e.features || Object.values(e)[0] }); }); return out; };

/* -------------------------------------------------------------- rendering */
function sub(i){
  if(i === 1) return cust() ? cust().name : '';
  if(i === 2) return ver() ? D.products[ver().p].short : '';
  if(i === 3) return W.features.length && W.visited > 3 ? t('wz.n.features', { n: W.features.length }) : '';
  if(i === 4) return W.visited > 4 ? (changedList().length ? t('wz.n.changed', { n: changedList().length }) : t('s4.nochange')) : '';
  if(i === 5) return W.visited > 5 ? t('wz.n.devcap', { d: W.devices.length, c: W.cap }) : '';
  return '';
}
function stepper(){
  const items = STEPS.map(i => {
    const hasErr = W.err[i] && Object.keys(W.err[i]).length, valid = W.done || !Object.keys(validate(i)).length, done = W.done || ((i < W.visited || i < W.step) && valid && i !== W.step), cur = i === W.step && !W.done, can = i <= W.visited && !W.done && !W.busy;
    const state = hasErr ? 'err' : cur ? 'cur' : done ? 'done' : 'todo';
    const lab = hasErr ? (i === 2 && W.err[2].dupType ? t(W.err[2].dupType === 'main' ? 's2.dup.badge' : 's2.dupt.badge') : t('wz.fix')) : cur ? t('wz.cur') : sub(i);
    return `<li class="stp-i is-${state}" style="--i:${i}"><button class="stp-b" type="button" data-goto="${i}" ${can ? '' : 'disabled'} ${cur ? 'aria-current="step"' : ''}><span class="stp-dot">${state === 'done' ? ic('check', '', 2.6) : state === 'err' ? '!' : n(i)}</span><span class="stp-t">${esc(stepName(i))}</span><span class="stp-s ${hasErr ? 'is-err' : ''}">${esc(sub(i) && !hasErr && !cur ? sub(i) : lab)}</span></button></li>`;
  }).join('');
  const cur = W.done ? 6 : W.step;
  return `<nav class="card stp-wrap" aria-label="${esc(t('wz.step', { a: cur, b: 6 }))}"><ol class="stp">${items}</ol>
    <div class="stp-m"><div class="stp-m-t"><b>${esc(t('wz.step', { a: n(cur), b: n(6) }))}</b><span>${esc(stepName(cur))}</span></div><div class="stp-m-bar">${STEPS.map(i => `<i class="${i < cur || W.done ? 'on' : i === cur ? 'cur' : ''}"></i>`).join('')}</div></div></nav>`;
}
function header(){
  const c = cust();
  return `<div class="wz-head"><div><h1>${esc(t(W.fresh || W.id === undefined || !W.edit ? 'wz.title' : 'wz.title.edit'))}</h1>
    <p class="wz-meta">${c ? `<b>${esc(c.name)}</b>` : ''}<span class="mono">${esc(W.id)}</span><span class="kind">${esc(t('wz.kind.' + W.kind))}</span>${LA.badge(W.done ? W.status : W.status === 'changes_requested' ? 'changes_requested' : 'draft')}</p></div>
    <div id="wzSaved" class="wz-saved" aria-live="polite"></div></div>`;
}
function view(ctx){
  if(!(ctx.force && key === ctx.path && W)){
    key = ctx.path; W = null;
    if(ctx.seg[1] === 'new') create(ctx); else { load(ctx); if(W) W.edit = true; }
  }
  if(!W) return `<div class="ph"><div class="card ph-card rise"><div class="ph-ic">${ic('filecheck')}</div><h1>${esc(t('nav.allocations'))}</h1><p>${esc(t('wz.notfound'))}</p><a class="btn btn--primary" href="#/overview">${ic('chevl', 'flip-rtl')}${esc(t('ph.back'))}</a></div></div>`;
  return `<div class="wz" id="wz">${header()}${W.note && !W.done ? `<div class="banner banner--warn" role="note">${ic('alert')}<div>${esc(t('s6.note', { n: W.note }))}</div></div>` : ''}${stepper()}<div id="wzBody" class="wz-body">${body()}</div><div id="wzBar">${bar()}</div></div>`;
}
function bar(){
  if(W.done) return '';
  const last = W.step === 6, bl = last ? blockers() : [];
  return `<div class="wz-bar glass" role="toolbar"><div class="wz-bar-l">${LA.cap([{ icon: 'check', label: t('wz.savedraft'), attrs: 'data-act="wz-save"' }, { icon: 'logout', label: t('wz.exit'), attrs: 'data-act="wz-exit"' }], 'capsule--lg')}</div>
    <span class="wz-bar-c">${esc(t('wz.step', { a: n(W.step), b: n(6) }))}</span>
    <div class="wz-bar-r">${W.step > 1 ? `<button class="btn" data-act="wz-prev" ${W.busy ? 'disabled' : ''}>${ic('chevl', 'flip-rtl')}${esc(t('wz.prev'))}</button>` : ''}
      <button class="btn btn--primary" data-act="${last ? 'wz-submit' : 'wz-next'}" ${W.busy || (last && bl.length) ? 'disabled' : ''}>${W.busy ? '<span class="spinner"></span>' + esc(t('wz.submitting')) : esc(t(last ? 'wz.submit' : 'wz.next'))}${last || W.busy ? '' : ic('chevr', 'flip-rtl')}</button></div></div>`;
}
function errBanner(msg){ return msg ? `<div class="banner banner--bad" role="alert" tabindex="-1" id="wzErr">${ic('alert')}<div>${esc(msg)}</div></div>` : ''; }
function body(){
  if(W.done) return successPanel();
  const e = W.err[W.step] || {};
  return [null, p1, p2, p3, p4, p5, p6][W.step](e);
}

/* ---- step 1 */
function p1(e){
  const c = cust();
  if(W.locked && c) return `<section class="card wp"><h2>${esc(t('s1.t'))}</h2><p class="wp-d">${esc(t('s1.d'))}</p>
    <div class="pick is-sel is-locked">${pickRow(c, true)}</div><div class="locknote">${ic('lock')}<div><b>${esc(t('s1.locked'))}</b><span>${esc(t('s1.locked.d'))}</span></div></div></section>`;
  const nq = LA.normDigits(W.q).toLowerCase();
  const all = D.customers.filter(x => !nq || LA.normDigits(x.name + ' ' + x.contact).toLowerCase().includes(nq));
  const list = all.slice(0, W.shown);
  return `${errBanner(e.customer)}<section class="card wp"><h2>${esc(t('s1.t'))}</h2><p class="wp-d">${esc(t('s1.d'))}</p>
    <label class="field-label" for="wzQ">${esc(t('s1.search'))}</label><div class="field wz-q">${ic('search')}<input id="wzQ" type="search" autocomplete="off" value="${esc(W.q)}"></div>
    <div class="pick-list ${e.customer ? 'is-err' : ''}" role="radiogroup" aria-label="${esc(t('s1.t'))}">${list.length ? list.map(x => `<button type="button" class="pick ${W.customer === x.id ? 'is-sel' : ''}" role="radio" aria-checked="${W.customer === x.id}" data-cust="${x.id}">${pickRow(x)}</button>`).join('') : `<p class="muted pick-none">${esc(t('s1.nores'))}</p>`}</div>
    ${e.customer ? `<p class="help help--error">${ic('alert')}<span>${esc(t('s1.pick'))}</span></p>` : ''}
    <div class="pick-foot"><span>${esc(t('s1.show', { a: n(list.length), b: n(all.length) }))}</span>${list.length < all.length ? `<button class="btn btn--sm" data-act="wz-more">${esc(t('s1.more', { n: Math.min(6, all.length - list.length) }))}</button>` : ''}</div>
    <div class="quick"><div><b>${esc(t('s1.lost'))}</b><span>${esc(t('s1.quick.d'))}</span></div>${LA.cap([{ icon: 'userplus', label: t('s1.quick'), attrs: 'data-act="wz-quick"' }], 'capsule--lg')}</div></section>`;
}
function pickRow(c, locked){
  const a = D.allocSummary(c);
  return `<span class="pk-r"><i></i></span><span class="pk-t"><b>${esc(c.name)}</b><small>${esc(LA.pick(D.types[c.type]))} · ${c.phone ? `<span class="mono">${esc(c.phone)}</span>` : esc(LA.L('ایمیل و تلفن ثبت نشده', 'No email or phone'))}</small></span>
    <span class="pk-a">${a ? `<b>${esc(t(a.n > 1 ? 'cu.allocNs' : 'cu.allocN', { n: a.n }))}</b><small>${esc(a.text)}</small>` : `<span class="muted">${esc(t('s1.noalloc'))}</span>`}</span>${locked ? `<span class="pk-ok">${ic('check', '', 2.4)}</span>` : ''}`;
}

/* ---- step 2 */
function p2(e){
  const c = cust(), cur = c.allocs.filter(a => a.id !== W.id);
  const curH = `<div class="curalloc"><h3>${esc(t('s2.cur', { n: c.name }))}</h3>${cur.length ? `<ul>${cur.map(a => `<li><span class="mono">${esc(a.id)}</span><span>${esc(D.productLabel(a.p))}</span><span class="kind">${esc(t('dt.kind.' + a.k))}</span>${LA.badge(a.st)}<small>${a.st === 'expired' ? esc(t('s2.expired', { d: n(a.to), r: n(a.k === 'trial' ? 1 : 0) })) : esc(n(a.from) + ' ' + LA.L('تا', 'to') + ' ' + n(a.to) + ' · ' + t('s2.devs', { n: a.tot }))}</small></li>`).join('')}</ul>` : `<p>${esc(t('s2.cur.none'))}</p>`}</div>`;
  const rows = D.catalog.map(v => {
    const ok = v.st === 'ready_assign', sel = W.version === v.id, cf = ok ? conflict(v) : null, bad = sel && cf && cf.type !== 'queued';
    let note = '';
    if(ok && cf){
      if(cf.type === 'main') note = `<div class="vr-n is-bad">${esc(sel ? t('s2.dup.row', { c: c.name, v: v.name, a: cf.a.id }) : t('s2.has', { a: cf.a.id }))}${sel ? `<a class="link" href="#/allocations/${cf.a.id}">${esc(t('s2.view', { a: cf.a.id }))}</a>` : ''}</div>`;
      else if(cf.type === 'trial') note = sel ? `<div class="vr-n is-bad">${esc(t('s2.dupt.row', { c: c.name, v: v.name, a: cf.a.id, s: cf.a.st === 'expired' ? t('s2.expired', { d: n(cf.a.to), r: n(1) }) : LA.pick(D.status[cf.a.st]) }))}<a class="link" href="#/allocations/${cf.a.id}">${esc(t('s2.view', { a: cf.a.id }))}</a></div>` : '';
      else if(cf.type === 'queued') note = `<div class="vr-n is-info">${ic('clock')}${esc(t('s2.queued', { a: cf.a.id, d: n(cf.a.to) }))}</div>`;
    }
    return `<div class="ver ${sel ? 'is-sel' : ''} ${bad ? 'is-bad' : ''} ${ok ? '' : 'is-off'}" ${ok ? '' : 'aria-disabled="true"'}><button type="button" class="ver-b" role="radio" aria-checked="${sel}" data-ver="${v.id}" ${ok ? '' : 'disabled'}>
      <span class="pk-r"><i></i></span><span class="pk-t"><b>${esc(v.name)}</b><small>${esc(t('s2.profile', { p: v.profile }))}</small></span><span class="ver-n">${esc(t('wz.n.features', { n: v.features.length }))}</span>${LA.badge(v.st)}</button>
      ${ok ? note : `<div class="vr-n is-warn">${esc(t('s2.handover', { n: v.pending }))} <a class="link" href="#/handover">${esc(t('s2.handover.go'))}</a></div>`}</div>`;
  }).join('');
  const dupT = e.dupType ? (e.dupType === 'main' ? t('s2.dup.t') : t('s2.dupt.t')) : '';
  return `${e.version ? errBanner((dupT ? dupT + ' ' : '') + e.version) : ''}<section class="card wp"><h2>${esc(t('s2.t'))}</h2><p class="wp-d">${esc(t('s2.d'))}</p>
    <div class="fg"><span class="field-label" id="kl">${esc(t('s2.type'))}</span><div class="kinds" role="radiogroup" aria-labelledby="kl">${['main', 'trial'].map(k => `<button type="button" class="kindc ${W.kind === k ? 'is-sel' : ''}" role="radio" aria-checked="${W.kind === k}" data-kind="${k}"><span class="pk-r"><i></i></span><span><b>${esc(t('wz.kind.' + k))} <span class="kind">${esc(t('wz.kind.' + k))}</span></b><small>${esc(t('s2.' + k + '.d'))}</small></span></button>`).join('')}</div></div>
    ${curH}<div class="vers" role="radiogroup" aria-label="${esc(t('s2.t'))}">${rows}</div>
    <div class="ac-pg"><span>${esc(t('dt.page', { a: n(1), b: n(D.catalog.length), c: n(D.catalog.length) }))}</span><span>${n('1 / 1')}</span></div>
    ${W.kind === 'trial' ? `<div class="banner banner--info" role="note">${ic('info')}<div>${esc(t('s2.trialnote'))}</div></div>` : ''}</section>`;
}

/* ---- step 3 */
function p3(e){
  const v = ver(), all = v.features, k = W.features.length;
  return `${errBanner(e.features)}<section class="card wp"><h2>${esc(t('s3.t'))}</h2><p class="wp-d">${esc(t('s3.d', { v: v.name }))}</p>
    <label class="cbx cbx--all"><input type="checkbox" data-all ${k === all.length ? 'checked' : ''} ${k && k < all.length ? 'data-mixed' : ''}><i></i><span>${esc(t('s3.all', { a: n(k), b: n(all.length) }))}</span></label>
    <h3 class="wp-h3">${esc(t('s3.list'))}</h3><div class="feats ${e.features ? 'is-err' : ''}">${all.map(f => { const fc = D.featureCat[f], on = W.features.includes(f); return `<label class="cbx feat ${on ? 'is-sel' : ''}"><input type="checkbox" data-feat="${f}" ${on ? 'checked' : ''}><i></i><span class="ft-t"><b>${esc(LA.pick(fc.name))} <span class="mono">${fc.ver}</span></b><small>${esc(LA.pick(fc.desc))}</small></span><span class="ft-l">${esc(fc.limits.length ? t('s3.limits', { n: n(fc.limits.length) }) : t('s3.nolimit'))}</span></label>`; }).join('')}</div>
    <div class="ac-pg"><span>${esc(t('dt.page', { a: n(1), b: n(all.length), c: n(all.length) }))}</span><span>${n('1 / 1')}</span></div></section>`;
}

/* ---- step 4 */
function limitInput(f, l, bad){
  const v = valOf(f, l), id = `lm-${f}-${l.id}`;
  if(l.type === 'bool') return `<div class="seg2" role="radiogroup" aria-label="${esc(LA.pick(l.name))}">${[['1', 's4.yes'], ['0', 's4.no']].map(([x, k]) => `<button type="button" role="radio" aria-checked="${v === x}" data-lv="${LIM(f, l)}" data-v="${x}">${esc(t(k))}</button>`).join('')}</div>`;
  if(l.type === 'enum') return `<div class="seg2" role="radiogroup" aria-label="${esc(LA.pick(l.name))}">${l.opts.map((o, i) => `<button type="button" role="radio" aria-checked="${v === String(i)}" data-lv="${LIM(f, l)}" data-v="${i}">${esc(LA.pick(o))}</button>`).join('')}</div>`;
  return `<div class="field field--sm ${bad ? 'field--error' : ''}"><input id="${id}" dir="ltr" class="mono-in" inputmode="${l.type === 'text' ? 'text' : 'decimal'}" value="${esc(v)}" data-li="${LIM(f, l)}" ${bad ? 'aria-invalid="true"' : ''} aria-label="${esc(LA.pick(l.name))}">${l.unit ? `<span class="unit">${esc(LA.pick(l.unit))}</span>` : ''}</div>`;
}
function limitRow(f, l, e){
  const bad = e[LIM(f, l)], ch = changed(f, l), rng = l.type === 'int' ? t('s4.range.t', { a: n(l.min), b: n(l.max) }) : l.type === 'dec' ? t('s4.range.t', { a: l.min.toFixed(2), b: l.max.toFixed(2) }) : l.type === 'bool' ? t('s4.yesno') : l.type === 'enum' ? l.opts.map(o => LA.pick(o)).join(LA.L('، ', ', ')) : t('s4.max', { n: n(l.max) });
  return `<tr data-row="${LIM(f, l)}" class="${ch ? 'is-ch' : ''}"><th scope="row"><b>${esc(LA.pick(l.name))}</b>${ch ? ` <span class="tag-ch">${esc(t('s4.changed'))}</span>` : ''}</th><td class="mono" data-l="${esc(t('s4.id'))}">${esc(l.id)}</td><td data-l="${esc(t('s4.def'))}" class="${l.type === 'dec' || l.type === 'text' ? 'mono-b' : ''}">${esc(fmtVal(l, defStr(l)))}</td>
    <td class="lv" data-l="${esc(t('s4.final'))}">${limitInput(f, l, bad)}${bad ? `<p class="help help--error">${ic('alert')}<span>${esc(bad)}</span></p>` : ''}</td><td class="muted" data-l="${esc(t('s4.range'))}">${esc(rng)}</td><td>${ch ? LA.cap([{ icon: 'refresh', label: t('s4.reset'), attrs: `data-reset="${LIM(f, l)}"` }]) : ''}</td></tr>`;
}
function p4(e){
  const feats = selFeatures();
  return `${errBanner(e.sum)}<section class="card wp"><h2>${esc(t('s4.t'))}</h2><p class="wp-d">${esc(t('s4.d'))}</p>${feats.map(f => {
    const fc = D.featureCat[f], ch = fc.limits.filter(l => changed(f, l)).length, er = fc.limits.filter(l => e[LIM(f, l)]).length;
    return `<div class="lf"><h3>${esc(LA.pick(fc.name))} <span class="mono">${fc.ver}</span> ${er ? `<span class="tag-bad">${esc(t('s4.n.errors', { n: n(er) }))}</span>` : ch ? `<span class="tag-ch">${esc(t('s4.n.changes', { n: n(ch) }))}</span>` : fc.limits.length ? `<span class="tag-n">${esc(t('s4.nochange'))}</span>` : ''}</h3>
      ${fc.limits.length ? `<div class="cu-scroll"><table class="tbl lt"><thead><tr><th>${esc(t('s4.limit'))}</th><th>${esc(t('s4.id'))}</th><th>${esc(t('s4.def'))}</th><th>${esc(t('s4.final'))}</th><th>${esc(t('s4.range'))}</th><th></th></tr></thead><tbody>${fc.limits.map(l => limitRow(f, l, e)).join('')}</tbody></table></div>` : `<p class="lf-none">${esc(t('s4.none'))}</p>`}</div>`; }).join('')}</section>`;
}

/* ---- step 5 */
function devRow(d, i, e){
  const custom = d.from !== W.from || d.to !== W.to, past = dateOk(d.from) && normDate(d.from) < TODAY;
  const fld = (k, cls, v, err) => `<div class="field field--sm ${err ? 'field--error' : ''}"><input class="${cls}" ${cls ? 'dir="ltr"' : ''} value="${esc(v)}" data-dv="${i}.${k}" aria-label="${esc(t('s5.th.' + (k === 'name' ? 'name' : k)))}" ${err ? 'aria-invalid="true"' : ''}></div>${err ? `<p class="help help--error">${ic('alert')}<span>${esc(err)}</span></p>` : ''}`;
  return `<tr class="dv-row" data-i="${i}"><td>${fld('name', '', d.name, e['d' + i + 'n'])}</td><td class="mono">${esc(d.iid)}</td><td class="muted">${esc(t('s5.rid'))}</td><td>${LA.badge('defined')}</td>
    <td>${fld('from', 'mono-in', d.from, e['d' + i + 'f'])}${past && !e['d' + i + 'f'] ? `<p class="help help--warn">${esc(t('s5.w.past'))}</p>` : ''}</td><td>${fld('to', 'mono-in', d.to, e['d' + i + 't'])}${custom ? `<span class="kind kind--c">${esc(t('s5.custom'))}</span>` : ''}</td>
    <td><button class="btn btn--ghost btn--icon btn--sm" data-rmdev="${i}" aria-label="${esc(t('s5.remove'))}">${ic('x')}</button></td></tr>`;
}
function summary5(){
  const ds = W.devices, ok = ds.length && ds.every(d => dateOk(d.from) && dateOk(d.to) && normDate(d.to) > normDate(d.from));
  const mn = ok ? ds.map(d => normDate(d.from)).sort()[0] : '', mx = ok ? ds.map(d => normDate(d.to)).sort().slice(-1)[0] : '';
  return `<aside class="card s5sum" id="s5sum"><h3>${esc(t('s5.sum'))}</h3><dl><div><dt>${esc(t('s5.sum.cap'))}</dt><dd>${esc(t('s5.n.dev', { n: n(W.cap || 0) }))}</dd></div><div><dt>${esc(t('s5.sum.def'))}</dt><dd>${esc(t('s5.n.dev', { n: n(ds.length) }))}</dd></div><div><dt>${esc(t('s5.sum.custom'))}</dt><dd>${n(ds.filter(d => d.from !== W.from || d.to !== W.to).length)}</dd></div></dl>
    <div class="s5r"><span>${esc(t('s5.sum.range'))}</span>${ok ? `<b>${rng(mn, mx)}</b>` : `<b class="is-bad">${esc(t('s5.sum.bad'))}</b>`}</div><p>${esc(t('s5.sum.note'))}</p></aside>`;
}
function p5(e){
  return `${errBanner(e.sum)}<div class="s5"><div class="s5main"><section class="card wp"><h2>${esc(t('s5.t'))}</h2><p class="wp-d">${esc(t('s5.d'))}</p>
    <div class="s5g"><div class="fg"><label class="field-label" for="wzCap">${esc(t('s5.cap'))}</label><div class="field field--sm ${e.cap ? 'field--error' : ''}"><input id="wzCap" class="mono-in" dir="ltr" inputmode="numeric" value="${esc(String(W.cap))}"><span class="unit">${esc(t('s5.cap.u'))}</span></div>${e.cap ? `<p class="help help--error">${ic('alert')}<span>${esc(e.cap)}</span></p>` : `<p class="help">${esc(t('s5.cap.h'))}</p>`}</div>
      <div class="fg"><span class="field-label">${esc(t('s5.count'))}</span><div class="stepper"><button class="btn btn--icon" data-cnt="-1" aria-label="−" ${W.devices.length <= 1 ? 'disabled' : ''}>${ic('plus').replace('<path d="M12 5v14M5 12h14"/>', '<path d="M5 12h14"/>')}</button><output id="wzCnt">${n(W.devices.length)}</output><button class="btn btn--icon" data-cnt="1" aria-label="+">${ic('plus')}</button></div><p class="help">${esc(t('s5.count.h'))}</p></div>
      <div class="fg s5v"><span class="field-label">${esc(t('s5.valid'))}</span><div class="range"><div class="field field--sm ${e.range ? 'field--error' : ''}"><input id="wzFrom" class="mono-in" dir="ltr" value="${esc(W.from)}" aria-label="${esc(t('s5.th.from'))}"></div><span>${esc(t('s5.to'))}</span><div class="field field--sm ${e.range ? 'field--error' : ''}"><input id="wzTo" class="mono-in" dir="ltr" value="${esc(W.to)}" aria-label="${esc(t('s5.th.to'))}"></div></div>${e.range ? `<p class="help help--error">${ic('alert')}<span>${esc(e.range)}</span></p>` : `<p class="help">${esc(t(W.kind === 'trial' ? 's5.trial.h' : 's5.valid.h'))}</p>`}</div></div></section>
    <section class="card wp wp--flush"><h2 class="wp-h">${esc(t('s5.devices'))}</h2><div class="cu-scroll"><table class="tbl dvt"><thead><tr><th>${esc(t('s5.th.name'))}</th><th>${esc(t('s5.th.iid'))}</th><th>${esc(t('s5.th.rid'))}</th><th>${esc(t('s5.th.st'))}</th><th>${esc(t('s5.th.from'))}</th><th>${esc(t('s5.th.to'))}</th><th></th></tr></thead><tbody id="dvBody">${W.devices.map((d, i) => devRow(d, i, e)).join('')}</tbody></table></div>
    <div class="ac-pg"><span>${esc(t('dt.page', { a: n(1), b: n(W.devices.length), c: n(W.devices.length) }))}</span><span>${n('1 / 1')}</span></div></section></div>${summary5()}</div>`;
}

/* ---- step 6 */
function p6(){
  const c = cust(), v = ver(), bl = blockers(), ch = changedList(), fl = selFeatures();
  const noLim = fl.filter(f => !D.featureCat[f].limits.length).map(fname), others = fl.reduce((s, f) => s + D.featureCat[f].limits.filter(l => !changed(f, l)).length, 0);
  const cf = conflict(v), queued = cf && cf.type === 'queued' && W.kind === 'main';
  const dups = {}; W.devices.forEach(d => { const k = d.name.trim().toLowerCase(); dups[k] = (dups[k] || 0) + 1; });
  const blk = bl.length ? `<div class="banner banner--bad" role="alert"><div style="flex:1"><b>${esc(t(bl.length > 1 ? 's6.blockn' : 's6.block', { n: n(bl.length) }))}</b> <span>${esc(LA.L('مرحله ', 'Step ') + n(bl[0].s) + ' — ' + bl[0].msg)}</span> ${esc(t('s6.block.d'))}<div><button class="link" data-goto="${bl[0].s}">${esc(t('s6.fix', { n: n(bl[0].s) }))}</button></div></div>${ic('alert')}</div>` : '';
  const sec = (title, step, inner) => `<section class="card rv"><header><h3>${esc(title)}</h3><button class="link" data-goto="${step}">${esc(t('s6.edit', { n: n(step) }))}</button></header>${inner}</section>`;
  return `${blk}<section class="card wp"><p class="wp-d">${esc(t('s6.d'))}</p>
    <dl class="rv-g"><div><dt>${esc(t('s6.customer'))}</dt><dd>${esc(c.name)} · ${esc(LA.pick(D.types[c.type]))}</dd></div><div><dt>${esc(t('s6.version'))}</dt><dd>${esc(v.name)} <span class="kind">${esc(t('wz.kind.' + W.kind))}</span></dd></div>
      <div><dt>${esc(t('s6.profile'))}</dt><dd>${esc(v.profile)} · <span class="mono">${esc(v.host)}</span></dd></div><div><dt>${esc(t('wz.s3'))}</dt><dd>${esc(t('s6.feat.v', { a: n(fl.length), b: n(v.features.length), l: fl.map(fname).join(LA.L('، ', ', ')) }))}</dd></div>
      <div><dt>${esc(t('s6.cap'))}</dt><dd>${esc(t('s6.cap.v', { c: n(W.cap), d: n(W.devices.length) }))}</dd></div><div><dt>${esc(t('s6.valid'))}</dt><dd>${rng(W.from, W.to)}</dd></div></dl>
    ${queued ? `<div class="banner banner--info" role="note">${ic('clock')}<div>${esc(t('s6.queued', { a: cf.a.id, d: n(cf.a.to) }))}</div></div>` : ''}</section>
    ${sec(t('s6.changed'), 4, ch.length ? `<div class="cu-scroll"><table class="tbl"><thead><tr><th>${esc(t('s6.th.f'))}</th><th>${esc(t('s6.th.l'))}</th><th>${esc(t('s6.th.d'))}</th><th>${esc(t('s6.th.v'))}</th></tr></thead><tbody>${ch.map(x => `<tr class="is-ch"><td>${esc(fname(x.f))}</td><td>${esc(LA.pick(x.l.name))}</td><td>${esc(fmtVal(x.l, defStr(x.l)))}</td><td><b>${esc(fmtVal(x.l, valOf(x.f, x.l)))}</b></td></tr>`).join('')}</tbody></table></div>` : `<p class="rv-p">${esc(t('s6.nochange'))}</p>`)}
    ${ch.length || others ? `<p class="rv-p muted">${esc(t('s6.others', { n: n(others), f: noLim.join(LA.L('، ', ', ')) || '—' }))}</p>` : ''}
    ${sec(t('s6.devs'), 5, `<div class="cu-scroll"><table class="tbl"><thead><tr><th>${esc(t('s5.th.name'))}</th><th>${esc(t('s5.th.iid'))}</th><th>${esc(t('s6.valid'))}</th><th>${esc(t('s5.th.st'))}</th></tr></thead><tbody>${W.devices.map(d => `<tr class="${d.from !== W.from || d.to !== W.to ? 'is-ch' : ''}"><td>${esc(d.name)}${dups[d.name.trim().toLowerCase()] > 1 ? ` <span class="tag-bad">${esc(t('s6.dup'))}</span>` : ''}</td><td class="mono">${esc(d.iid)}</td><td>${rng(d.from, d.to)}</td><td>${LA.badge('defined')}${d.from !== W.from || d.to !== W.to ? ` <span class="kind kind--c">${esc(t('s5.custom'))}</span>` : ''}</td></tr>`).join('')}</tbody></table></div>`)}`;
}
function successPanel(){
  const c = cust();
  return `<section class="card wp ok"><div class="ok-ic">${ic('check', '', 2.4)}</div><h2>${esc(t('ok.t'))}</h2><p class="ok-m">${esc(t('ok.meta', { c: c.name, v: ver().name, d: n(W.devices.length), w: n('1405/07/25'), t: W.submittedAt }))}</p>
    ${LA.badge(W.status)}<p class="wp-d">${esc(t('ok.note'))}</p><div class="ok-a"><a class="btn btn--primary btn--lg" href="#/allocations/${W.id}">${esc(t('ok.view'))}</a><a class="btn btn--lg" href="#/customers/${c.id}">${esc(t('ok.back'))}</a></div></section>`;
}

/* ----------------------------------------------------------------- mount */
function mount(el, ctx){
  const sig = { signal: ctx.signal };
  let $body = () => $('#wzBody'), reErr = () => {};
  paintSaved();
  const go = (step, opts = {}) => {
    W.step = step; W.visited = Math.max(W.visited, step); repaint(); const w = $('#wz'); w && w.scrollIntoView({ block: 'start' }); $('#scroll').scrollTo({ top: 0, behavior: 'smooth' });
    if(!opts.silent){ touch(); save(); }
  };
  function repaint(partial){
    $('#wzBody').innerHTML = body(); $('#wzBar').innerHTML = bar(); const st = $('.stp-wrap'); st.outerHTML = stepper(); $('.wz-head').outerHTML = header(); paintSaved();
    const eb = $('#wzErr'); if(eb && !partial) eb.focus({ preventScroll: true });
    $('#wzBody').classList.remove('swap'); void $('#wzBody').offsetWidth; $('#wzBody').classList.add('swap');
  }
  function light(){ $('#wzBar').innerHTML = bar(); const st = $('.stp-wrap'); st.outerHTML = stepper(); }
  const next = () => {
    const e = validate(W.step); W.err[W.step] = e;
    if(Object.keys(e).length){ repaint(); return; }
    go(W.step + 1);
  };
  async function submit(){
    const bl = blockers(); if(bl.length){ repaint(); return; }
    W.busy = true; light(); $('.wz-head h1').insertAdjacentHTML('afterend', '');
    const sv = $('#wzSaved'); sv.className = 'wz-saved is-busy'; sv.innerHTML = `<span class="spinner"></span><span>${esc(t('wz.submitting'))}</span>`;
    await LA.wait(1500); if(!el.isConnected) return;
    if(LA.state.sim.conflict){
      LA.state.sim.conflict = false; W.busy = false; light(); paintSaved();
      const v = await LA.dialog({ title: t('cf.t'), icon: 'alert', tone: 'warn', alert: true, dismiss: 'back', cls: 'modal--wide',
        body: `<p>${esc(t('cf.d'))}</p><p class="cf-by">${esc(t('cf.by', { u: LA.pick(D.userById('u2').name), w: n('1405/07/25 14:26'), a: LA.ago(4) }))}</p><table class="tbl cf-t"><thead><tr><th>${esc(t('cf.item'))}</th><th>${esc(t('cf.mine'))}</th><th>${esc(t('cf.theirs'))}</th></tr></thead><tbody><tr><td>${esc(t('cf.cap'))}</td><td>${n(W.cap)}</td><td><b>${n(W.cap + 1)}</b></td></tr><tr><td>${esc(t('cf.thr'))}</td><td class="mono">${W.limits['face.match_threshold'] != null ? numOf(W.limits['face.match_threshold']).toFixed(2) : '0.80'}</td><td class="mono"><b>0.75</b></td></tr></tbody></table>`,
        actions: [{ label: t('cf.load'), value: 'load', kind: 'primary', icon: 'refresh' }, { label: t('cf.back'), value: 'back', kind: 'ghost' }] });
      if(v === 'load'){ W.cap += 1; W.limits['face.match_threshold'] = '0.75'; W.err = {}; W.dirty = true; save(); repaint(true); LA.toast(t('cf.loaded'), 'info'); }
      return;
    }
    finalize(); W.busy = false; W.done = true; W.submittedAt = clock(); W.step = 6; repaint(true);
  }
  function finalize(){
    const c = cust(), v = ver(), cf = conflict(v);
    W.status = W.kind === 'main' && cf && cf.type === 'queued' ? 'queued_trial' : 'pending_approval';
    const was = c.allocs.find(a => a.id === W.id), wasDraft = was && was.st === 'draft';
    upsertAlloc(); c.status = c.allocs.some(a => a.st === 'pending_approval') ? 'pending_approval' : W.status; c.mod = 0; c.allocs.find(a => a.id === W.id).st = W.status;
    D.drafts[W.id] = Object.assign(snapshot(), { status: W.status, creatorId: LA.state.userId, creator: LA.pick(LA.user().name), submittedAgo: 0 });
    const ex = D.allocations.find(a => a.id === W.id); if(ex) ex.st = W.status; else D.allocations.push({ id: W.id, cust: c.name, ver: v.name, st: W.status });
    D.overview.marketing.actions = D.overview.marketing.actions.filter(a => a.id !== W.id); D.recount();
    W.dirty = false; LA.guard = null; window.onbeforeunload = null; clearTimeout(saveTimer);
  }

  /* ---- events */
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-goto],[data-act],[data-cust],[data-ver],[data-kind],[data-reset],[data-lv],[data-cnt],[data-rmdev]'); if(!b || W.busy) return;
    if(b.dataset.goto){ const s = +b.dataset.goto; if(s <= W.visited){ if(s > W.step){ const e1 = validate(W.step); W.err[W.step] = e1; if(Object.keys(e1).length) return repaint(); } go(s); } return; }
    if(b.dataset.cust){ W.customer = b.dataset.cust; W.version = null; W.err[1] = {}; touch(1); return repaint(true); }
    if(b.dataset.ver){ W.version = b.dataset.ver; const vv = ver(); W.features = vv.features.filter(f => W.features.includes(f)).length ? W.features.filter(f => vv.features.includes(f)) : vv.features.slice(); if(!W.features.length) W.features = vv.features.slice(); W.err[2] = {}; touch(2); if(conflict(vv) && conflict(vv).type !== 'queued') W.err[2] = validate(2); return repaint(true); }
    if(b.dataset.kind){ W.kind = b.dataset.kind; if(!W.datesTouched){ W.from = W.kind === 'trial' ? '1405/07/26' : '1405/08/01'; W.to = W.kind === 'trial' ? '1405/08/25' : '1406/07/30'; W.devices.forEach(d => { d.from = W.from; d.to = W.to; }); } W.err[2] = {}; if(W.version && conflict(ver()) && conflict(ver()).type !== 'queued') W.err[2] = validate(2); touch(2); return repaint(true); }
    if(b.dataset.reset){ delete W.limits[b.dataset.reset]; touch(4); W.err[4] = validate(4); if(!Object.keys(W.err[4]).length) W.err[4] = {}; return repaint(true); }
    if(b.dataset.lv){ W.limits[b.dataset.lv] = b.dataset.v; touch(4); return repaint(true); }
    if(b.dataset.cnt){ const d = +b.dataset.cnt; if(d > 0) W.devices.push(dev(W.devices.length)); else W.devices.pop(); if(W.cap < W.devices.length) W.cap = W.devices.length; touch(5); W.err[5] = W.err[5] && Object.keys(W.err[5]).length ? validate(5) : {}; return repaint(true); }
    if(b.dataset.rmdev){ if(W.devices.length > 1){ W.devices.splice(+b.dataset.rmdev, 1); touch(5); W.err[5] = W.err[5] && Object.keys(W.err[5]).length ? validate(5) : {}; repaint(true); } return; }
    switch(b.dataset.act){
      case 'wz-next': return next();
      case 'wz-prev': return go(W.step - 1, { silent: !W.dirty });
      case 'wz-submit': return submit();
      case 'wz-save': return save(true);
      case 'wz-more': W.shown += 6; return repaint(true);
      case 'wz-exit': return leave(W.customer ? '#/customers/' + W.customer : '#/customers', true);
      case 'wz-quick': return quick();
    }
  }, sig);
  el.addEventListener('input', e => {
    const x = e.target;
    if(x.id === 'wzQ'){ W.q = x.value; W.shown = 6; const pos = x.selectionStart; $('#wzBody').innerHTML = body(); const q = $('#wzQ'); q.focus(); try{ q.setSelectionRange(pos, pos); }catch(_){} return; }
    if(x.dataset.li){ W.limits[x.dataset.li] = x.value; touch(4); const [f, id] = x.dataset.li.split('.'), l = D.featureCat[f].limits.find(z => z.id === id), er = limitErr(f, l), row = x.closest('tr'); row.classList.toggle('is-ch', changed(f, l)); liveRow(x, f, l, er); return; }
    if(x.id === 'wzCap'){ W.cap = parseInt(LA.normDigits(x.value), 10) || 0; touch(5); $('#s5sum').outerHTML = summary5(); return; }
    if(x.id === 'wzFrom' || x.id === 'wzTo'){ const old = { from: W.from, to: W.to }; const k = x.id === 'wzFrom' ? 'from' : 'to'; W[k] = x.value; W.datesTouched = true; W.devices.forEach(d => { if(d[k] === old[k]) d[k] = W[k]; }); touch(5); $$('#dvBody [data-dv$=".' + k + '"]').forEach((inp, i) => { if(W.devices[i][k] === W[k]) inp.value = W[k]; }); $('#s5sum').outerHTML = summary5(); return; }
    if(x.dataset.dv){ const [i, k] = x.dataset.dv.split('.'); W.devices[+i][k] = x.value; touch(5); $('#s5sum').outerHTML = summary5(); return; }
    if(x.dataset.feat){ const f = x.dataset.feat; W.features = x.checked ? ver().features.filter(z => z === f || W.features.includes(z)) : W.features.filter(z => z !== f); W.err[3] = {}; touch(3); const sel = x.closest('.feat'); sel.classList.toggle('is-sel', x.checked); const all = $('[data-all]'), k = W.features.length, tot = ver().features.length; all.checked = k === tot; all.indeterminate = k > 0 && k < tot; $('.cbx--all span').textContent = t('s3.all', { a: n(k), b: n(tot) }); $('.feats').classList.remove('is-err'); return; }
    if(x.dataset.all !== undefined){ W.features = x.checked ? ver().features.slice() : []; W.err[3] = {}; touch(3); return repaint(true); }
  }, sig);
  function liveRow(x, f, l, er){
    const row = x.closest('tr'), ch = changed(f, l); row.classList.toggle('is-ch', ch); x.closest('.field').classList.toggle('field--error', !!er);
    const th = $('th', row); th.innerHTML = `<b>${esc(LA.pick(l.name))}</b>${ch ? ` <span class="tag-ch">${esc(t('s4.changed'))}</span>` : ''}`;
    const lv = $('.lv', row); let h = $('.help--error', lv); if(er){ if(!h){ h = document.createElement('p'); h.className = 'help help--error'; lv.appendChild(h); } h.innerHTML = ic('alert') + '<span>' + esc(er) + '</span>'; } else if(h) h.remove();
    $('td:last-child', row).innerHTML = ch ? LA.cap([{ icon: 'refresh', label: t('s4.reset'), attrs: `data-reset="${LIM(f, l)}"` }]) : '';
    const fc = D.featureCat[f], k = fc.limits.filter(z => changed(f, z)).length, bad = fc.limits.filter(z => limitErr(f, z)).length, h3 = row.closest('.lf').querySelector('h3'), tg = $('.tag-ch,.tag-bad,.tag-n', h3);
    const html = bad ? `<span class="tag-bad">${esc(t('s4.n.errors', { n: n(bad) }))}</span>` : k ? `<span class="tag-ch">${esc(t('s4.n.changes', { n: n(k) }))}</span>` : `<span class="tag-n">${esc(t('s4.nochange'))}</span>`;
    if(tg) tg.outerHTML = html; else h3.insertAdjacentHTML('beforeend', html);
  }
  el.addEventListener('focusout', e => {
    const x = e.target;
    if(x.id === 'wzFrom' || x.id === 'wzTo' || (x.dataset && x.dataset.dv && /\.(from|to)$/.test(x.dataset.dv))){
      x.value = normDate(x.value); if(x.id === 'wzFrom') W.from = x.value; else if(x.id === 'wzTo') W.to = x.value; else { const [i, k] = x.dataset.dv.split('.'); W.devices[+i][k] = x.value; }
      if(W.err[5] && Object.keys(W.err[5]).length && !e.relatedTarget){ W.err[5] = validate(5); $('#wzBody').innerHTML = body(); light(); } else { const sm = $('#s5sum'); sm && (sm.outerHTML = summary5()); }
    }
    if(x.dataset && x.dataset.li){ const [f, id] = x.dataset.li.split('.'), l = D.featureCat[f].limits.find(z => z.id === id); if(l.type !== 'text'){ W.limits[x.dataset.li] = LA.normDigits(x.value).trim(); x.value = W.limits[x.dataset.li]; } liveRow(x, f, l, limitErr(f, l)); }
  }, sig);
  el.addEventListener('keydown', e => { const x = e.target; if(e.key === 'Enter' && (x.dataset.li || x.id === 'wzCap')) { e.preventDefault(); x.blur(); } }, sig);

  async function quick(){
    const v = await LA.dialog({ title: t('qc.title'), icon: 'userplus', enter: 'save', dismiss: 'cancel', focus: '#qcName', validate: (val, m) => { if(val !== 'save') return true; const nm = $('#qcName', m), ok = nm.value.trim(); $('#qcErr', m).hidden = !!ok; nm.closest('.field').classList.toggle('field--error', !ok); if(!ok) nm.focus(); return !!ok; },
      body: `<div class="fg"><label class="field-label" for="qcName">${esc(t('fm.name'))}</label><div class="field"><input id="qcName" autocomplete="off"></div><p class="help help--error" id="qcErr" hidden>${ic('alert')}<span>${esc(t('fm.err.req'))}</span></p></div>
        <div class="fg" style="margin-top:14px"><span class="field-label">${esc(t('fm.type'))}</span><div class="radios" role="radiogroup" id="qcType">${['private', 'gov', 'person'].map((k, i) => `<button type="button" class="radio" role="radio" data-qt="${k}" aria-checked="${i === 0}"><i></i>${esc(LA.pick(D.types[k]))}</button>`).join('')}</div></div>
        <div class="fg" style="margin-top:14px"><label class="field-label" for="qcPhone">${esc(t('fm.phone'))}</label><div class="field"><input id="qcPhone" dir="ltr" class="mono-in" inputmode="tel" placeholder="0912-345-6789"></div></div>`,
      onOpen: m => m.addEventListener('click', ev => { const r = ev.target.closest('[data-qt]'); if(r) $$('[data-qt]', m).forEach(z => z.setAttribute('aria-checked', z === r)); }),
      actions: [{ label: t('qc.save'), value: 'save', kind: 'primary' }, { label: t('fm.cancel'), value: 'cancel', kind: 'ghost' }] });
    if(v !== 'save') return;
    const m = $('.modal'), nm = $('#qcName', m).value.trim(), tp = ($('[data-qt][aria-checked="true"]', m) || {}).dataset.qt || 'private', ph = $('#qcPhone', m).value.trim();
    const id = 'C-' + (D.nextCustomerNo++); D.customers.unshift({ id, name: nm, type: tp, contact: nm, allocs: [], devices: 0, status: 'no_alloc', mod: 0, phone: ph, email: '', address: '', notes: '', by: LA.pick(LA.user().name), date: TODAY, kind: D.types[tp] });
    W.customer = id; W.q = ''; touch(1); repaint(true); LA.toast(t('cu.created', { n: nm }));
  }

  /* leaving: guard shows the exit dialog when there are changes since the last save */
  async function ask(target){
    const lbl = W.dirtyAt === 4 ? t('wx.step.l', { n: n(4), k: n(changedList().length) }) : t('wx.step', { n: n(W.dirtyAt || W.step) });
    const v = await LA.dialog({ title: t('wx.t'), icon: 'alert', tone: 'warn', alert: true, dismiss: 'stay', body: `<p>${esc(t('wx.d', { s: lbl, t: W.savedAt || clock(), a: W.id }))}</p>`,
      actions: [{ label: t('dlg.saveleave'), value: 'save', kind: 'primary' }, { label: t('dlg.leave'), value: 'leave', kind: 'danger' }, { label: t('dlg.stay'), value: 'stay', kind: 'ghost' }] });
    if(v === 'save'){ save(); LA.guard = null; LA.go(target.replace(/^#/, '')); }
    else if(v === 'leave'){ W.dirty = false; LA.guard = null; window.onbeforeunload = null; LA.go(target.replace(/^#/, '')); }
  }
  function leave(target, saveFirst){ if(saveFirst) save(); if(W.dirty) return ask(target); if(W.fresh && !W.customer && D.nextAllocNo === +W.id.slice(-4) + 1) D.nextAllocNo--; LA.guard = null; LA.go(target.replace(/^#/, '')); }
  LA.guard = { dirty: () => !!W && W.dirty && !W.busy && !W.done, ask };
  window.onbeforeunload = () => W && W.dirty ? '' : undefined;
  ctx.signal.addEventListener('abort', () => { clearTimeout(saveTimer); if(LA.guard && LA.guard.ask === ask) LA.guard = null; window.onbeforeunload = null; });
  if(W.fresh && W.customer && !W.savedAt) { /* from customer page: nothing saved until first change */ }
}
})();
