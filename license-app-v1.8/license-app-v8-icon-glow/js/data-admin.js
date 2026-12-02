/* ==========================================================================
   Sections 7–9 data: products/versions, features (latin names), security profiles, handover items,
   users, activity feed, calendar helpers.  All keys / certificates are generated samples, never real.
   ========================================================================== */
(function(){
'use strict';
const D = LA.data, l = LA.L, DAY = 1440;
const S = (fa, en, tone) => ({ fa, en, tone });
Object.assign(D.status, {
  archived: S('بایگانی‌شده', 'Archived', 'neutral'), delivered: S('تحویل‌شده', 'Delivered', 'ok'), undelivered: S('تحویل‌نشده', 'Not delivered', 'warn'),
  active_user: S('فعال', 'Active', 'ok'), inactive_user: S('غیرفعال', 'Inactive', 'neutral'), ok_ev: S('موفق', 'Succeeded', 'ok'), fail_ev: S('ناموفق', 'Failed', 'bad')
});
const hash = s => { let h = 11; for(const c of String(s)) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h; };
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
D.b64 = (seed, len) => { let h = hash(seed), o = ''; for(let i = 0; i < len; i++){ h = (h * 1664525 + 1013904223) >>> 0; o += B64[h >>> 26]; } return o; };   /* sample text only */

/* ---------------------------------------------------------------- products */
D.prodList = [{ id: 'video_surveillance', name: 'سامانه نظارت تصویری' }, { id: 'smart_vehicle_management', name: 'مدیریت هوشمند خودرو' }];
D.vers = [
  { id: 'ver_NZ430', cat: 'V-430', prod: 'video_surveillance', ver: '4.3.0', prof: 'prf_5T0A', feats: ['plate', 'face', 'count', 'fire', 'report'], st: 'awaiting_handover', date: '1405/07/15', by: 'رضا کریمی', based: '4.2.1', desc: 'نسخه با طبقه‌بندی مدل خودرو برای ورودی پارکینگ‌ها.' },
  { id: 'ver_NZ421', cat: 'V-421', prod: 'video_surveillance', ver: '4.2.1', prof: 'prf_1N4M', feats: ['plate', 'face', 'count', 'fire'], st: 'ready_assign', date: '1404/10/20', by: 'رضا کریمی', based: null, desc: '' },
  { id: 'ver_NZ420', cat: 'V-420', prod: 'video_surveillance', ver: '4.2.0', prof: 'prf_1N4M', feats: ['plate', 'face', 'count'], st: 'archived', date: '1404/10/18', by: 'رضا کریمی', based: null, desc: '' },
  { id: 'ver_SV280', cat: 'A-280', prod: 'smart_vehicle_management', ver: '2.8.0', prof: 'prf_7B2C', feats: ['plate', 'count', 'traffic'], st: 'ready_assign', date: '1404/08/02', by: 'رضا کریمی', based: null, desc: '' }
];
D.verById = id => D.vers.find(v => v.id === id);
D.prodName = id => D.prodList.find(p => p.id === id).name;
D.verName = v => D.prodName(v.prod) + ' ' + v.ver;
D.verCustomers = v => { const c = new Set(); D.customers.forEach(x => x.allocs.forEach(a => { const cv = D.catalog.find(k => k.id === v.cat); if(cv && cv.p === a.p && v.st === 'ready_assign') c.add(x.id); })); return v.id === 'ver_NZ421' ? 16 : v.st === 'ready_assign' ? c.size : 0; };

/* ---------------------------------------------------------------- features */
Object.assign(D.featureCat.plate, { latin: 'license_plate_recognition', date: '1404/03/05', by: 'رضا کریمی' }); Object.assign(D.featureCat.face, { latin: 'face_recognition', date: '1404/03/06', by: 'رضا کریمی' });
Object.assign(D.featureCat.count, { latin: 'object_counting', date: '1404/03/06', by: 'رضا کریمی' }); Object.assign(D.featureCat.fire, { latin: 'fire_detection', date: '1404/03/07', by: 'رضا کریمی' });
Object.assign(D.featureCat.traffic, { latin: 'vehicle_traffic_log', date: '1404/05/12', by: 'رضا کریمی' }); Object.assign(D.featureCat.report, { latin: 'report_builder', date: '1405/07/10', by: 'رضا کریمی' });
D.featsUsedBy = f => D.vers.filter(v => v.feats.includes(f));

/* ---------------------------------------------------------------- profiles */
D.profs = [
  { id: 'prf_1N4M', name: 'پروفایل نظارت مرکزی', latin: 'central_surveillance', ver: '1.0.0', host: 'license.example.local', bound: 'video_surveillance', boundAt: '1404/10/18 · 4.2.0', by: 'رضا کریمی', date: '1404/10/15 · 10:20', st: 'registered' },
  { id: 'prf_5T0A', name: 'پروفایل آزمایشی', latin: 'staging', ver: '1.0.0', host: 'staging-license.example.local', bound: null, by: 'رضا کریمی', date: '1405/07/14 · 11:05', st: 'registered' },
  { id: 'prf_7B2C', name: 'پروفایل شعب', latin: 'branches', ver: '1.0.0', host: 'branch-license.example.local', bound: 'smart_vehicle_management', boundAt: '1404/08/02 · 2.8.0', by: 'رضا کریمی', date: '1404/07/30 · 09:10', st: 'registered' }
];
D.profById = id => D.profs.find(p => p.id === id);
D.profVersions = p => D.vers.filter(v => v.prof === p.id);

/* -------------------------------------------------------- handover items */
D.hand = [];
D.profs.forEach(p => [['profile_pub', 'کلید عمومی پروفایل', 'Profile public key'], ['profile_cert', 'گواهی ارتباط امن', 'Secure-connection certificate'], ['profile_priv', 'کلید خصوصی پروفایل', 'Profile private key']].forEach(([t, fa, en]) => D.hand.push({ id: 'h_' + p.id + '_' + t, type: t, ref: p.id, st: p.id === 'prf_5T0A' ? 'undelivered' : 'delivered', at: p.id === 'prf_5T0A' ? null : 20 * DAY, by: p.id === 'prf_5T0A' ? null : 'رضا کریمی', notes: [] })));
Object.keys(D.featureCat).forEach(f => D.hand.push({ id: 'h_f_' + f, type: 'feature_priv', ref: f, st: 'delivered', at: 30 * DAY, by: 'رضا کریمی', notes: [] }));
D.handItems = vId => { const v = D.verById(vId); return D.hand.filter(h => (h.type.startsWith('profile') && h.ref === v.prof) || (h.type === 'feature_priv' && v.feats.includes(h.ref))); };
D.handProgress = vId => { const it = D.handItems(vId); return { done: it.filter(x => x.st === 'delivered').length, total: it.length, left: it.filter(x => x.st !== 'delivered') }; };
D.syncVersionState = () => { D.vers.forEach(v => { if(v.st === 'archived') return; const p = D.handProgress(v.id); v.st = p.done === p.total ? 'ready_assign' : 'awaiting_handover'; const c = D.catalog.find(k => k.id === v.cat); if(c){ c.st = v.st; c.pending = p.total - p.done; } }); };
D.syncVersionState();
D.profDelivered = p => D.hand.filter(h => h.ref === p.id).every(h => h.st === 'delivered');

/* ------------------------------------------------------------------- users */
D.userMeta = { 'u1': { last: 'امروز ۰۸:۱۵', lastEn: 'Today 08:15', created: '1404/01/10', sso: true }, 'u2': { last: 'امروز ۰۸:۴۰', lastEn: 'Today 08:40', created: '1404/01/12', sso: true }, 'u3': { last: 'امروز ۰۹:۰۵', lastEn: 'Today 09:05', created: '1404/02/03', sso: true }, 'u5': { last: '1405/05/02', lastEn: '2026-07-24', created: '1404/03/20', sso: false } };
D.userList = () => Object.entries(D.users).filter(([e, u]) => u.id !== 'u4' || u.listed).map(([email, u]) => Object.assign({ email }, u, { meta: D.userMeta[u.id] || { last: '—', lastEn: '—', created: '1405/07/25', sso: false }, active: !u.disabled }));
D.userNo = 6;
D.tempPw = () => 'Tmp-' + D.b64('pw' + D.userNo + Date.now(), 8).replace(/[+/]/g, 'x') + '9!';

/* ------------------------------------------------------------ activity feed */
const U = { u1: 'سارا احمدی', u2: 'رضا کریمی', u3: 'نگار موسوی' }, R = { u1: 'manager', u2: 'operations', u3: 'marketing' };
const E = (t, u, fa, en, rt, title, res, mgr) => ({ t, u, fa, en, rt, title, res: res || 'ok', mgr: !!mgr });
D.seedEvents = [
  E(2, 'u2', 'درخواست صدور مجدد', 'Reissue request', 'device', 'مرکز کنترل پارس · دستگاه ۶'), E(5, 'u2', 'درخواست افزودن دستگاه', 'Add-device request', 'allocation', 'ALC-1405-0012 · دستگاه ۷'),
  E(60, 'u3', 'ارسال تخصیص برای تأیید', 'Allocation submitted for approval', 'allocation', 'ALC-1405-0020'), E(180, null, 'دستگاه نیازمند صدور مجدد شد', 'Device now requires reissue', 'device', 'مرکز کنترل پارس · دستگاه ۶', 'fail'),
  E(1500, null, 'نصب ناموفق شد', 'Installation failed', 'install', 'INS-1405-0348', 'fail'), E(1520, 'u1', 'تأیید تخصیص', 'Allocation approved', 'allocation', 'ALC-1405-0022', 'ok', true),
  E(1530, 'u1', 'تعیین کد رمزگشایی دسته', 'Decrypt-code batch set', 'install', 'BCH-1405-0018', 'ok', true), E(1560, 'u2', 'ثبت تحویل کلید خصوصی', 'Private key handover recorded', 'feature', 'گزارش‌ساز 2.0.0'),
  E(2900, 'u3', 'ارسال تخصیص برای تأیید', 'Allocation submitted for approval', 'allocation', 'ALC-1405-0014'), E(5800, 'u1', 'بازگرداندن تخصیص برای اصلاح', 'Allocation returned for changes', 'allocation', 'ALC-1405-0013', 'ok', true),
  E(7300, 'u3', 'ایجاد مشتری', 'Customer created', 'customer', 'کامران شریفی'), E(8600, 'u1', 'تغییر نقش کاربر', 'User role changed', 'user', 'n.mousavi@example.local', 'ok', true),
  E(9000, 'u2', 'نمایش کلید خصوصی', 'Private key viewed', 'profile', 'پروفایل آزمایشی'), E(10000, 'u2', 'ایجاد پروفایل امنیتی', 'Security profile created', 'profile', 'پروفایل آزمایشی'),
  E(12000, 'u1', 'نمایش کد رمزگشایی', 'Decrypt code viewed', 'install', 'BCH-1405-0011', 'ok', true), E(15000, 'u2', 'ثبت نسخه محصول', 'Product version registered', 'version', 'سامانه نظارت تصویری 4.3.0'),
  E(17000, 'u3', 'ایجاد مشتری', 'Customer created', 'customer', 'شرکت داده‌پرداز نوین'), E(20000, 'u2', 'نصب مجدد موفق', 'Reinstall succeeded', 'install', 'INS-1405-0351'), E(24000, 'u1', 'فعال‌سازی کاربر', 'User activated', 'user', 'n.mousavi@example.local', 'ok', true),
  E(26000, 'u2', 'ایجاد قابلیت', 'Feature created', 'feature', 'گزارش‌ساز 2.0.0'), E(28000, 'u1', 'خروجی گزارش فعالیت‌ها', 'Activity log exported', 'system', 'CSV', 'ok', true), E(31000, 'u3', 'ایجاد تخصیص', 'Allocation created', 'allocation', 'ALC-1405-0017'),
  E(33000, 'u2', 'تلاش مجدد نصب', 'Install retried', 'install', 'INS-1404-0233', 'fail'), E(36000, 'u1', 'تأیید افزودن دستگاه', 'Add-device approved', 'allocation', 'ALC-1405-0010', 'ok', true)
];
let evNo = 4821; D.seedEvents.forEach((e, i) => { e.id = 'EVT-1405-' + (evNo - i); });
const RT = { allocation: l('تخصیص', 'Allocation'), device: l('دستگاه', 'Device'), install: l('درخواست نصب', 'Install request'), customer: l('مشتری', 'Customer'), user: l('کاربر', 'User'), profile: l('پروفایل امنیتی', 'Security profile'), feature: l('قابلیت', 'Feature'), version: l('نسخه محصول', 'Product version'), system: l('سامانه', 'System') };
D.rtLabel = k => LA.pick(RT[k] || RT.system);
D.events = () => {
  const dyn = D.audit.map((a, i) => ({ id: 'EVT-1405-' + (4900 + D.audit.length - i), t: a.t, u: Object.keys(U).find(k => U[k] === a.by || LA.pick(D.userById(k).name) === a.by) || null, fa: a.fa, en: a.en, rt: a.rt || (a.aid ? (a.aid.startsWith('ALC') ? 'allocation' : 'system') : 'system'), title: a.title || a.aid || '', res: a.res || (a.tone === 'bad' ? 'fail' : 'ok'), mgr: !!a.mgr, by: a.by, secret: !!a.secret }));
  return dyn.concat(D.seedEvents).map(e => Object.assign({ role: e.u ? R[e.u] : null, name: e.u ? LA.pick(D.userById(e.u).name) : (e.by || l('سامانه', 'System')) }, e));
};

/* ---------------------------------------------------------------- calendar */
LA.cal = () => LA.prefs.get('cal', null) || (LA.isRTL() ? 'jalali' : 'gregorian');
function j2g(jy, jm, jd){ jy += 1595; let days = -355668 + 365 * jy + Math.floor(jy / 33) * 8 + Math.floor(((jy % 33) + 3) / 4) + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186); let gy = 400 * Math.floor(days / 146097); days %= 146097; if(days > 36524){ gy += 100 * Math.floor(--days / 36524); days %= 36524; if(days >= 365) days++; } gy += 4 * Math.floor(days / 1461); days %= 1461; if(days > 365){ gy += Math.floor((days - 1) / 365); days = (days - 1) % 365; } let gd = days + 1; const sal = [0, 31, (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; let gm = 0; while(gm < 13 && gd > sal[gm]){ gd -= sal[gm]; gm++; } return [gy, gm, gd]; }
LA.fmtJ = (s, withTime) => { const m = /^(\d{4})\/(\d{2})\/(\d{2})(.*)$/.exec(String(s)); if(!m) return LA.n(s); if(LA.cal() === 'jalali') return LA.n(s); const [y, mo, d] = j2g(+m[1], +m[2], +m[3]); return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}${m[4] || ''}`; };
LA.stamp = min => { const now = 14 * 60 + 40, tot = now - (min % DAY), day = Math.floor(min / DAY) + (tot < 0 ? 1 : 0), tt = ((tot % DAY) + DAY) % DAY, hm = String(Math.floor(tt / 60)).padStart(2, '0') + ':' + String(tt % 60).padStart(2, '0'); return day === 0 ? l('امروز · ', 'Today · ') + LA.n(hm) : LA.dateBack(day) + ' · ' + LA.n(hm); };
})();
