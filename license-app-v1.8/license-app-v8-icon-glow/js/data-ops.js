/* ==========================================================================
   Sections 4–6 domain model: allocations (rich), devices, install requests, batches,
   change requests, manager review queue, activity events, counters, and all mutations.
   One source of truth so approving / retrying / reinstalling updates every page.
   ========================================================================== */
(function(){
'use strict';
const D = LA.data, DAY = 1440, L = (fa, en) => ({ fa, en });
const S = (fa, en, tone) => ({ fa, en, tone });
Object.assign(D.status, {
  succeeded: S('موفق', 'Succeeded', 'ok'), picked_up: S('دریافت‌شده توسط ابزار نصب', 'Picked up by installer', 'info'), blocked_reissue: S('مسدود؛ نیازمند صدور مجدد', 'Blocked; reissue required', 'bad'),
  req_expired: S('منقضی', 'Expired', 'neutral'), returned: S('بازگردانده‌شده', 'Returned', 'attn'), cancelled: S('لغوشده', 'Cancelled', 'neutral')
});
const pad = (n, w = 4) => String(n).padStart(w, '0');
const hash = s => { let h = 7; for(const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const mid = s => { const h = hash(s).toString(16).padStart(8, '0'); return 'MID-' + h.slice(0, 4) + '…' + h.slice(4, 8); };
D.fakeCode = id => String(100000 + hash('code' + id) % 900000);   /* sample value only; never a real secret */
D.insNo = 354; D.bchNo = 19; D.reqNo = 32;
D.audit = [];                                                      /* activity-log feed for the (later) activity section */
const X = D._X = {};                                               /* extras per allocation */
const ex = id => X[id] || (X[id] = { rounds: [], crs: [], events: [], limits: {}, snap: 1 });

ex('ALC-1405-0012').limits = { 'plate.max_cameras': '16', 'face.match_threshold': '0.75' }; ex('ALC-1405-0014').limits = { 'plate.max_cameras': '32', 'face.max_faces': '10000' };
/* ---------------------------------------------------------------- lookup */
D.allocRaw = id => { for(const c of D.customers) for(const a of c.allocs) if(a.id === id) return { c, a }; return null; };
D.allAllocIds = () => D.customers.flatMap(c => c.allocs.map(a => a.id));
D.alloc = id => {
  const r = D.allocRaw(id); if(!r) return null; const { c, a } = r, x = ex(id), dr = D.drafts[id] || {};
  const v = D.catalog.find(v => v.p === a.p && v.st === 'ready_assign');
  return { id, c, a, x, v, p: a.p, k: a.k, st: a.st, name: v ? v.name : D.productLabel(a.p), creator: dr.creator || c.by, created: c.date, mod: c.mod };
};
D.limitsOf = id => ex(id).limits;
/* feature + limit rows of an allocation snapshot */
D.snapshot = id => {
  const al = D.alloc(id), dr = D.drafts[id], feats = dr && dr.features && dr.features.length ? dr.features : al.v.features, lim = Object.assign({}, dr ? dr.limits : {}, ex(id).limits);
  return feats.map(f => ({ f, cat: D.featureCat[f], limits: D.featureCat[f].limits.map(l => { const raw = lim[f + '.' + l.id]; const val = raw == null ? (l.type === 'bool' ? (l.def ? '1' : '0') : l.type === 'dec' ? l.def.toFixed(2) : String(l.def)) : String(raw); const def = l.type === 'bool' ? (l.def ? '1' : '0') : l.type === 'dec' ? l.def.toFixed(2) : String(l.def); return { l, val, def, ch: l.type === 'dec' || l.type === 'int' ? parseFloat(val) !== parseFloat(def) : val !== def }; }) }));
};

/* -------------------------------------------------------------- activity */
D.log = (aid, ic, fa, en, by, tone, extra) => {
  const e = Object.assign({ ic, fa, en, by: by || LA.pick(LA.user().name), t: 0, tone }, extra || {});
  if(aid) ex(aid).events.unshift(e); D.audit.unshift(Object.assign({ aid }, e)); return e;
};

/* --------------------------------------------------------------- devices */
let devBuilt = false; const DEVS = {};
const uniq = (() => { const seen = new Set(); return id => { let u = id, k = 0; while(seen.has(u)) u = id.slice(0, 8) + (k++); seen.add(u); return u; }; })();
function buildDevs(){
  if(devBuilt) return; devBuilt = true;
  const SEEN = new Set();
  D.customers.forEach(c => c.allocs.forEach(a => {
    const dr = D.drafts[a.id];
    if(dr && dr.devices && dr.devices.length){ DEVS[a.id] = dr.devices.map((d, i) => ({ iid: d.iid, no: i + 1, name: d.name, aid: a.id, cid: c.id, st: a.st === 'ready_to_install' ? 'ready' : 'defined', rid: null, from: d.from, to: d.to, n: 0, last: null })); return; }
    const list = D.customerDevices(c).filter(d => d.alloc === a.id);
    DEVS[a.id] = list.map(d => ({ iid: uniq(d.id || 'dev_' + hash(a.id).toString(16).toUpperCase().slice(-2) + pad(d.no, 2)), no: d.no, name: LA.L('دستگاه ', 'Device ') + LA.n(d.no), aid: a.id, cid: c.id, st: d.st, rid: d.st === 'active' || d.st === 'reissue_required' ? mid(a.id + d.no) : null, rep: null, from: a.from, to: a.to, n: d.st === 'active' ? 1 : 0, last: d.st === 'active' ? 30 * DAY * d.no : null }));
  }));
  const pars = DEVS['ALC-1405-0012'];
  pars[5].rid = 'MID-5d77…c3e8'; pars[5].rep = 'MID-aa31…7e02'; pars[5].from = '1405/07/01'; pars[5].to = '1406/06/31'; pars[5].n = 1; pars[1].n = 2;
  [['MID-7c2e…a91f'], ['MID-19ab…44d0'], ['MID-e04f…0b12']].forEach((m, i) => pars[i].rid = m[0]);
  const koh = DEVS['ALC-1405-0010']; if(koh && koh[2]){ koh[2].iid = 'dev_3K13'; koh[2].st = 'installing'; }
  const meh = DEVS['ALC-1405-0022']; if(meh){ meh[0].iid = 'dev_9B11'; meh[1].iid = 'dev_9B12'; }
  /* the other drafts-in-progress keep their wizard names */
}
D.devsOf = aid => { buildDevs(); if(!DEVS[aid]){ const dr = D.drafts[aid], r = D.allocRaw(aid); if(r){ const n = dr && dr.devices ? dr.devices : []; DEVS[aid] = n.map((d, i) => ({ iid: d.iid, no: i + 1, name: d.name, aid, cid: r.c.id, st: r.a.st === 'ready_to_install' ? 'ready' : 'defined', rid: null, from: d.from, to: d.to, n: 0, last: null })); } else DEVS[aid] = []; } return DEVS[aid]; };
D.allDevs = () => { buildDevs(); return D.allAllocIds().flatMap(id => D.devsOf(id)).filter(d => d.st !== 'defined' || true); };
D.dev = iid => D.allDevs().find(d => d.iid === iid);

/* ------------------------------------------------------ requests / batches */
let reqBuilt = false; const REQS = [], BATCHES = {};
const addBatch = (id, aid, kind, by, ago, how, views) => (BATCHES[id] = { id, aid, kind, by, at: ago, how, views: views || 0, reqs: [] });
const addReq = o => { const r = Object.assign({ attempts: [], last: 0, err: null, kind: 'initial' }, o); REQS.push(r); if(BATCHES[r.bid]) BATCHES[r.bid].reqs.push(r.id); return r; };
const att = (n, st, rid, extra) => Object.assign({ n, start: '1405/07/24 · 16:30', end: st === 'succeeded' || st === 'failed' ? '1405/07/24 · 16:40' : null, sync: st === 'awaiting_sync' ? 'wait' : 'sync', err: null, rid: rid || null, act: st === 'succeeded' ? 'used' : st === 'ready_for_pickup' ? 'ready' : st === 'picked_up' || st === 'awaiting_sync' ? 'got' : 'expired' }, extra || {});
function buildReqs(){
  if(reqBuilt) return; reqBuilt = true; buildDevs();
  let auto = 300, bn = 2; const mgr = LA.pick(D.userById('u1').name);
  D.customers.forEach(c => c.allocs.forEach(a => {
    if(['draft', 'pending_approval', 'changes_requested', 'queued_trial'].includes(a.st) || a.id === 'ALC-1405-0012') return;
    const ds = D.devsOf(a.id); if(!ds.length) return; const bid = 'BCH-1405-' + pad(bn++);
    addBatch(bid, a.id, 'initial', mgr, 40 * DAY, 'auto', 1);
    ds.forEach((d, di) => { const id = d.iid === 'dev_3K13' ? 'INS-1405-0349' : a.id === 'ALC-1405-0022' ? 'INS-1405-' + pad(352 + di) : 'INS-1405-' + pad(auto++); const stMap = { active: 'succeeded', installing: 'picked_up', install_failed: 'failed', ready: 'ready_for_pickup', expired: 'succeeded', reissue_required: 'succeeded' };
      const st = stMap[d.st] || 'succeeded'; addReq({ id, bid, did: d.iid, aid: a.id, cid: c.id, st, last: c.mod + d.no * 7, err: st === 'failed' ? 'INS-E101' : null, attempts: [att(1, st, d.rid, st === 'failed' ? { err: 'INS-E101' } : {})] }); });
  }));
  /* hand-built Pars set (matches the design: 8 requests, 3 batches) */
  const A = 'ALC-1405-0012', pd = D.devsOf(A); addBatch('BCH-1405-0011', A, 'initial', mgr, 55 * DAY, 'auto', 2); addBatch('BCH-1405-0015', A, 'reinstall', 'auto', 5 * DAY, 'auto', 0); addBatch('BCH-1405-0016', A, 'reinstall', 'auto', 3 * DAY, 'auto', 1);
  const P = (i, ids, st, last, atts, err) => addReq({ id: 'INS-1405-' + pad(ids), bid: 'BCH-1405-0011', did: pd[i].iid, aid: A, cid: 'C-101', st, last, err: err || null, attempts: atts });
  P(0, 343, 'succeeded', 55 * DAY, [att(1, 'succeeded', pd[0].rid)]); P(1, 344, 'succeeded', 53 * DAY, [att(1, 'succeeded', pd[1].rid)]); P(2, 345, 'succeeded', 53 * DAY, [att(1, 'succeeded', pd[2].rid)]);
  P(3, 347, 'awaiting_sync', 300, [att(1, 'awaiting_sync', null, { start: '1405/07/25 · 08:55', end: null })]);
  P(4, 348, 'failed', 1500, [att(2, 'failed', null, { err: 'INS-E101' }), att(1, 'failed', null, { err: 'INS-E204', start: '1405/06/04 · 10:15', end: '1405/06/04 · 10:20' })], 'INS-E101');
  P(5, 346, 'succeeded', 23 * DAY, [att(1, 'succeeded', 'MID-5d77…c3e8', { start: '1405/07/02 · 11:00', end: '1405/07/02 · 11:00' })]);
  addReq({ id: 'INS-1405-0350', bid: 'BCH-1405-0015', did: pd[5].iid, aid: A, cid: 'C-101', st: 'blocked_reissue', kind: 'reinstall', last: 180, err: 'INS-E309', attempts: [att(1, 'blocked_reissue', 'MID-aa31…7e02', { err: 'INS-E309', start: '1405/07/25 · 11:20', end: '1405/07/25 · 11:30' })] });
  addReq({ id: 'INS-1405-0351', bid: 'BCH-1405-0016', did: pd[1].iid, aid: A, cid: 'C-101', st: 'succeeded', kind: 'reinstall', last: 3 * DAY, attempts: [att(1, 'succeeded', pd[1].rid, { start: '1405/07/22 · 10:00', end: '1405/07/22 · 10:05' })] });
}
D.reqs = () => { buildReqs(); return REQS; };
D.req = id => D.reqs().find(r => r.id === id);
D.batch = id => { buildReqs(); return BATCHES[id]; };
D.batchesOf = aid => { buildReqs(); return Object.values(BATCHES).filter(b => b.aid === aid).sort((a, b) => b.id.localeCompare(a.id)); };

/* --------------------------------------------------- change requests / queue */
const CR = D.crs = [];                                   /* {id, type:'add'|'reissue'|'mod'|'trial', aid, st:'pending'|'approved'|'returned'|'cancelled', by, at, data} */
const newCrId = () => 'REQ-' + pad(D.reqNo++);
function seedCR(){
  CR.push({ id: 'REQ-0030', type: 'add', aid: 'ALC-1405-0012', st: 'pending', by: 'u2', at: 5, data: { name: 'دستگاه ۷', from: '1405/08/01', to: '1406/05/31', cap0: 6, cap1: 7 } });
  CR.push({ id: 'REQ-0031', type: 'reissue', aid: 'ALC-1405-0012', st: 'pending', by: 'u2', at: 2, data: { iid: 'dev_8F36', note: 'مادربرد دستگاه ۶ در محل مشتری تعویض شده است؛ تأییدیه تعویض از مشتری دریافت شد.' } });
}
seedCR();
D.crsOf = aid => CR.filter(x => x.aid === aid);
D.openCR = aid => CR.find(x => x.aid === aid && x.st === 'pending' && (x.type === 'mod' || x.type === 'trial'));
D.addCR = o => { const r = Object.assign({ id: newCrId(), st: 'pending', at: 0, by: LA.state.userId }, o); CR.push(r); D.recount(); return r; };

/* the manager's queue: pending allocations + pending change requests */
D.queue = () => {
  const out = [];
  D.customers.forEach(c => c.allocs.forEach(a => { if(a.st === 'pending_approval' || a.st === 'queued_trial'){ const dr = D.drafts[a.id] || {}; out.push({ id: a.id, type: 'new', aid: a.id, cust: c, at: dr.submittedAgo != null ? dr.submittedAgo : (a.id === 'ALC-1405-0014' ? 2 * DAY : a.id === 'ALC-1405-0019' ? DAY : a.id === 'ALC-1405-0018' ? 300 : a.id === 'ALC-1405-0020' ? 60 : c.mod), by: dr.creatorId || (a.id === 'ALC-1405-0018' ? 'u2' : 'u3'), queued: a.st === 'queued_trial' }); } }));
  CR.filter(x => x.st === 'pending').forEach(x => { const r = D.allocRaw(x.aid); out.push({ id: x.id, type: x.type, aid: x.aid, cust: r.c, at: x.at, by: x.by, cr: x }); });
  const seen = (LA.session.get('seen', []) || []);
  out.forEach(q => { q.seen = seen.includes(q.id); q.flag = (LA.session.get('flag', []) || []).includes(q.id); });
  return out.sort((a, b) => b.at - a.at);
};
D.markSeen = id => { const s = LA.session.get('seen', []) || []; if(!s.includes(id)) LA.session.set('seen', s.concat(id)); };
D.toggleFlag = id => { const s = LA.session.get('flag', []) || []; LA.session.set('flag', s.includes(id) ? s.filter(x => x !== id) : s.concat(id)); };

/* ------------------------------------------------------------- counters */
D.recount = () => {
  const al = D.allAllocIds().map(D.alloc), q = D.queue(), reqs = D.reqs(), devs = D.allDevs();
  const n = (f) => al.filter(f).length, drafts = n(a => a.st === 'draft'), pend = n(a => a.st === 'pending_approval'), chg = n(a => a.st === 'changes_requested');
  const ready = reqs.filter(r => r.st === 'ready_for_pickup').length, failed = reqs.filter(r => r.st === 'failed').length, active = devs.filter(d => d.st === 'active').length;
  const set = (role, vals) => vals.forEach((v, i) => { if(D.overview[role].stats[i]) D.overview[role].stats[i].n = v; });
  set('manager', [drafts, q.length, ready, failed, active]); set('operations', [drafts, pend, ready, failed, active]); set('marketing', [drafts, pend, chg, active]);
  D.badges.manager = { review: { n: q.length, tone: 'warn' }, installs: { n: failed, tone: 'bad' } }; D.badges.operations = { installs: { n: failed, tone: 'bad' } }; D.badges.marketing = { allocations: { n: chg, tone: 'attn' } };
  ['manager', 'operations', 'marketing'].forEach(r => { Object.keys(D.badges[r]).forEach(k => { if(!D.badges[r][k].n) delete D.badges[r][k]; }); });
  const TL = { new: L('بررسی تخصیص جدید ·', 'Review new allocation ·'), add: L('بررسی افزودن دستگاه ·', 'Review add device ·'), reissue: L('بررسی صدور مجدد —', 'Review reissue —'), mod: L('بررسی اصلاح/تمدید ·', 'Review modification / renewal ·'), trial: L('بررسی تمدید آزمایشی ·', 'Review trial renewal ·') };
  const ic = { new: ['clipcheck', 'warn'], add: ['plus', 'warn'], reissue: ['ban', 'bad'], mod: ['refresh', 'warn'], trial: ['clock', 'warn'] };
  D.overview.manager.actions = q.slice(0, 8).map(x => ({ ic: ic[x.type][0], tone: ic[x.type][1], pre: TL[x.type], cust: x.cust.name, cid: x.cust.id, id: x.type === 'reissue' ? x.cr.data.iid : x.aid,
    meta: x.type === 'new' ? L(`${D.devsOf(x.aid).length} دستگاه · ارسال: ${LA.pick(D.userById(x.by).name)} · ${LA.ago(x.at)}`, `${D.devsOf(x.aid).length} devices · Submitted by ${LA.pick(D.userById(x.by).name)} · ${LA.ago(x.at)}`) : L(`${x.type === 'add' ? 'دستگاه ۷ · ظرفیت ۶ ← ۷' : x.type === 'reissue' ? 'شناسه واقعی تغییر کرده' : 'درخواست تغییر'} · ثبت: ${LA.pick(D.userById(x.by).name)} · ${LA.ago(x.at)}`, `${x.type === 'add' ? 'Device 7 · capacity 6 → 7' : x.type === 'reissue' ? 'Real ID changed' : 'Change request'} · Filed by ${LA.pick(D.userById(x.by).name)} · ${LA.ago(x.at)}`),
    badge: 'pending_approval', cta: L('بررسی', 'Review'), to: '/review/' + x.id }));
  const nameOf = x => LA.pick(D.userById(x.by).name);
};

/* ------------------------------------------------------------- mutations */
const me = () => LA.pick(LA.user().name);
const jDate = '1405/07/25';
D.newBatch = (aid, kind, code, how) => { const id = 'BCH-1405-' + pad(D.bchNo++); buildReqs(); const b = addBatch(id, aid, kind, me(), 0, how, 0); b.code = code; return b; };
D.newReq = (b, d, kind, st) => { const r = addReq({ id: 'INS-1405-' + pad(D.insNo++), bid: b.id, did: d.iid, aid: d.aid, cid: d.cid, st: st || 'ready_for_pickup', kind, last: 0, attempts: [att(1, st || 'ready_for_pickup', null, { start: jDate + ' · ' + new Date().toTimeString().slice(0, 5), end: null })] }); return r; };

D.approve = (item, code, how) => {
  const r = D.allocRaw(item.aid), a = r.a, c = r.c, who = me(); let batch, reqs = [];
  if(item.type === 'new'){
    const ds = D.devsOf(a.id), b = D.newBatch(a.id, 'initial', code, how); batch = b;
    ds.forEach(d => { d.st = 'ready'; reqs.push(D.newReq(b, d, 'initial')); });
    a.st = 'ready_to_install'; a.tot = ds.length; c.status = 'ready_to_install'; c.devices = c.allocs.reduce((s, x) => s + x.tot, 0); c.mod = 0;
    const x = ex(a.id); x.rounds.unshift({ n: x.rounds.length + 1, st: 'approved', sent: LA.pick(D.userById(item.by).name) + ' · ' + jDate, dec: who + ' · ' + jDate, batch: b.id, how });
    D.log(a.id, 'checkc', `تخصیص ${a.id} تأیید شد`, `Allocation ${a.id} was approved`, who, 'ok'); D.log(a.id, 'download', `${ds.length} درخواست نصب اولیه ایجاد شد؛ تخصیص «آماده نصب» شد`, `${ds.length} initial install requests were created; allocation is now “Ready to install”`, LA.L('سامانه', 'System'));
  } else if(item.type === 'add'){
    const cr = item.cr, ds = D.devsOf(a.id), nd = { iid: 'dev_' + a.id.slice(-2) + (60 + ds.length).toString(16).toUpperCase(), no: ds.length + 1, name: cr.data.name, aid: a.id, cid: c.id, st: 'ready', rid: null, from: cr.data.from, to: cr.data.to, n: 0, last: null };
    ds.push(nd); a.tot = ds.length; c.devices = c.allocs.reduce((s, x) => s + x.tot, 0); const b = D.newBatch(a.id, 'add', code, how); batch = b; reqs.push(D.newReq(b, nd, 'initial')); cr.st = 'approved'; cr.decided = who;
    D.log(a.id, 'checkc', `افزودن ${nd.name} به ${a.id} تأیید شد`, `Adding ${nd.name} to ${a.id} was approved`, who, 'ok');
  } else if(item.type === 'reissue'){
    const d = D.dev(item.cr.data.iid), b = D.newBatch(a.id, 'reissue', code, how); batch = b; d.st = 'ready'; d.rid = d.rep || d.rid; d.rep = null; reqs.push(D.newReq(b, d, 'reissue')); item.cr.st = 'approved'; item.cr.decided = who;
    const old = D.reqs().find(q => q.did === d.iid && q.st === 'blocked_reissue'); if(old) old.st = 'req_expired';
    if(a.st === 'active_needs_action' && !D.devsOf(a.id).some(x => ['install_failed', 'reissue_required'].includes(x.st))) a.st = 'partially_active';
    D.log(a.id, 'checkc', `صدور مجدد ${d.name} تأیید شد؛ درخواست نصب ساخته شد`, `Reissue of ${d.name} was approved; an install request was created`, who, 'ok');
  } else {   /* modification / trial renewal: new snapshot, every device reinstalls */
    const cr = item.cr, ds = D.devsOf(a.id), b = D.newBatch(a.id, item.type === 'trial' ? 'renewal' : 'mod', code, how); batch = b;
    ds.forEach(d => { d.from = cr.data.from; d.to = cr.data.to; d.st = d.st === 'expired' || d.st === 'active' ? 'ready' : d.st; reqs.push(D.newReq(b, d, item.type === 'trial' ? 'renewal' : 'mod')); });
    a.from = cr.data.from; a.to = cr.data.to; if(a.st === 'expired') a.st = 'ready_to_install'; Object.assign(ex(a.id).limits, cr.data.limits || {}); ex(a.id).snap++; cr.st = 'approved'; cr.decided = who;
    D.log(a.id, 'checkc', item.type === 'trial' ? `تمدید آزمایشی ${a.id} تأیید شد` : `اصلاح/تمدید ${a.id} تأیید شد (Snapshot نسخه ${ex(a.id).snap})`, item.type === 'trial' ? `Trial renewal of ${a.id} was approved` : `Modification / renewal of ${a.id} approved (snapshot v${ex(a.id).snap})`, who, 'ok');
  }
  batch.code = code; batch.how = how; D.audit.unshift({ aid: a.id, ic: 'key', fa: 'کد رمزگشایی دسته ' + batch.id + ' تعیین شد (' + (how === 'auto' ? 'تولید خودکار' : 'تعیین دستی') + ')؛ مقدار ثبت نمی‌شود', en: 'Decrypt code of batch ' + batch.id + ' was set (' + (how === 'auto' ? 'auto-generated' : 'manual') + '); value is not recorded', by: who, t: 0 });
  D.recount(); return { batch, reqs };
};
D.returnItem = (item, comment, parts) => {
  const r = D.allocRaw(item.aid), who = me();
  if(item.type === 'new'){ r.a.st = 'changes_requested'; r.c.status = 'changes_requested'; r.c.mod = 0; const dr = D.drafts[r.a.id]; if(dr){ dr.status = 'changes_requested'; dr.note = comment; } ex(r.a.id).rounds.unshift({ n: ex(r.a.id).rounds.length + 1, st: 'changes_requested', sent: LA.pick(D.userById(item.by).name) + ' · ' + jDate, ret: who + ' · ' + jDate, comment, parts }); D.log(r.a.id, 'alert', `تخصیص ${r.a.id} برای اصلاح بازگردانده شد`, `Allocation ${r.a.id} was returned for changes`, who, 'attn'); D.overview.marketing.actions.unshift({ ic: 'alert', tone: 'attn', pre: L('اصلاح و ارسال مجدد ·', 'Revise and resubmit ·'), cust: r.c.name, cid: r.c.id, id: r.a.id, meta: L('توضیح مدیر: «' + comment + '»', 'Manager note: “' + comment + '”'), badge: 'changes_requested', cta: L('اصلاح', 'Revise'), to: '/allocations/' + r.a.id }); }
  else { item.cr.st = 'returned'; item.cr.comment = comment; D.log(r.a.id, 'alert', `درخواست ${item.cr.id} بازگردانده شد`, `Request ${item.cr.id} was returned`, who, 'attn'); }
  D.recount();
};
D.retryReq = id => { const q = D.req(id), d = D.dev(q.did); const n = q.attempts.length + 1; q.attempts.unshift(att(n, 'ready_for_pickup', null, { start: jDate + ' · ' + new Date().toTimeString().slice(0, 5), end: null })); q.st = 'ready_for_pickup'; q.err = null; q.last = 0; if(d) d.st = 'ready'; D.log(q.aid, 'refresh', `تلاش ${n} برای ${q.id} ایجاد شد`, `Attempt ${n} was created for ${q.id}`, me()); D.recount(); return q; };
D.reinstall = (iid, reason) => { const d = D.dev(iid), b = D.newBatch(d.aid, 'reinstall', D.fakeCode('b' + D.bchNo), 'auto'); d.st = 'ready'; const q = D.newReq(b, d, 'reinstall'); D.log(d.aid, 'refresh', `درخواست نصب مجدد ${d.name} ایجاد شد`, `A reinstall request was created for ${d.name}`, me()); D.recount(); return q; };
D.reissueRequest = (iid, note) => { const d = D.dev(iid); const r = D.addCR({ type: 'reissue', aid: d.aid, data: { iid, note } }); D.log(d.aid, 'send', `درخواست صدور مجدد ${d.name} برای تأیید ارسال شد`, `A reissue request for ${d.name} was submitted for approval`, me()); return r; };
D.reissuePending = iid => CR.find(x => x.type === 'reissue' && x.st === 'pending' && x.data.iid === iid);
/* ------------------------------------------------ installer lifecycle (prototype aid)
   The real installer tool picks requests up and syncs the result. In this prototype a manager / operations
   user can advance requests by hand: ready → picked up → installing → succeeded (device becomes active). */
const ADV = { ready_for_pickup: 'picked_up', picked_up: 'installing', installing: 'succeeded', awaiting_sync: 'succeeded' };
D.canAdvance = q => !!ADV[q.st];
D.advanceReq = id => {
  const q = D.req(id); if(!q || !ADV[q.st]) return null; const d = D.dev(q.did), r = D.allocRaw(q.aid), a = r.a, hm = new Date().toTimeString().slice(0, 5), from = q.st, to = ADV[from], at = q.attempts[0];
  q.st = to; q.last = 0; q.err = null;
  if(at){ if(to === 'picked_up'){ at.act = 'got'; at.start = jDate + ' · ' + hm; at.sync = 'sync'; } if(to === 'succeeded'){ at.act = 'used'; at.end = jDate + ' · ' + hm; at.sync = 'sync'; at.err = null; at.rid = (d && (d.rid || mid(d.iid))) || null; } }
  if(d){ if(to === 'succeeded'){ d.st = 'active'; d.rid = d.rid || mid(d.iid); d.rep = null; } else d.st = 'installing'; }
  const sib = D.devsOf(a.id), bad = sib.some(x => ['install_failed', 'reissue_required'].includes(x.st)), act = sib.filter(x => x.st === 'active').length;
  if(['ready_to_install', 'partially_active', 'active', 'active_needs_action'].includes(a.st)){
    const nst = bad ? 'active_needs_action' : act === sib.length ? 'active' : act > 0 ? 'partially_active' : 'ready_to_install';
    if(nst !== a.st){ a.st = nst; }
  }
  if(to === 'succeeded') D.log(a.id, 'checkc', `نصب ${d ? d.name : q.did} موفق شد (${q.id})`, `Install of ${d ? d.name : q.did} succeeded (${q.id})`, LA.L('ابزار نصب', 'Installer'), 'ok');
  else D.log(a.id, 'download', `${q.id}: ${LA.pick(D.status[to])}`, `${q.id}: ${LA.pick(D.status[to])}`, LA.L('ابزار نصب', 'Installer'));
  D.recount(); return q;
};
D.advanceAll = () => { let n = 0; D.reqs().slice().forEach(q => { if(ADV[q.st]){ D.advanceReq(q.id); n++; } }); return n; };

D.recount();
})();
