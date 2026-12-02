/* ==========================================================================
   Sample data (all fictional — mirrors the design's sample records).
   Later sections extend LA.data with customers, allocations, devices, etc.
   ========================================================================== */
(function(){
'use strict';
const D = LA.data;

/* ---------- users / demo accounts ---------- */
D.users = {
  's.ahmadi@example.local': { id:'u1', pw:'Manager#1405',    role:'manager',    name:{ fa:'سارا احمدی',  en:'Sara Ahmadi'  } },
  'r.karimi@example.local': { id:'u2', pw:'Operations#1405', role:'operations', name:{ fa:'رضا کریمی',  en:'Reza Karimi'  } },
  'n.mousavi@example.local':{ id:'u3', pw:'Marketing#1405',  role:'marketing',  name:{ fa:'نگار موسوی', en:'Negar Mousavi'} },
  'a.hosseini@example.local':{ id:'u4', pw:'Temp#1405',      role:'operations', name:{ fa:'امیر حسینی', en:'Amir Hosseini'}, temp:true },
  'old.user@example.local': { id:'u5', pw:'Disabled#1405',   role:'marketing',  name:{ fa:'کاربر قدیمی', en:'Former user' }, disabled:true }
};
D.userById = id => { for(const [email, u] of Object.entries(D.users)) if(u.id === id) return Object.assign({ email }, u); return null; };
D.userByLogin = s => {
  const k = String(s || '').trim().toLowerCase(); if(!k) return null;
  for(const [email, u] of Object.entries(D.users)) if(email === k || email.split('@')[0] === k) return Object.assign({ email }, u);
  return null;
};
D.roleDemoUser = { manager:'u1', operations:'u2', marketing:'u3' };
D.roleName = r => LA.t('role.' + r);

/* ---------- navigation (order is the spec's order) ---------- */
D.nav = [
  { g:'daily', items:[
    { k:'overview',    ic:'home',      roles:['manager','operations','marketing'] },
    { k:'customers',   ic:'users',     roles:['manager','operations','marketing'] },
    { k:'allocations', ic:'filecheck', roles:['manager','operations','marketing'] },
    { k:'review',      ic:'clipcheck', roles:['manager'] },
    { k:'installs',    ic:'list',      roles:['manager','operations'] },
    { k:'devices',     ic:'monitor',   roles:['manager','operations'] } ] },
  { g:'base', items:[
    { k:'products',    ic:'layers',    roles:['manager','operations'] },
    { k:'features',    ic:'box',       roles:['manager','operations'] },
    { k:'profiles',    ic:'shield',    roles:['manager','operations'] },
    { k:'handover',    ic:'send',      roles:['manager','operations'] } ] },
  { g:'admin', items:[
    { k:'users',       ic:'user',      roles:['manager'] },
    { k:'activity',    ic:'activity',  roles:['manager','operations'] } ] }
];
/* sidebar badges: tone red = failed installs, amber = awaiting review, orange = needs changes */
D.badges = {
  manager:    { review:{ n:6, tone:'warn' }, installs:{ n:2, tone:'bad' } },
  operations: { installs:{ n:2, tone:'bad' } },
  marketing:  { allocations:{ n:2, tone:'attn' } }
};
D.searchPlaceholder = { manager:{ fa:'جست‌وجو در همه رکوردها', en:'Search all records' }, operations:{ fa:'جست‌وجو در مشتری، تخصیص، دستگاه…', en:'Search customers, allocations, devices…' }, marketing:{ fa:'جست‌وجو در مشتری و تخصیص', en:'Search customers and allocations' } };
D.canSee = (role, key) => D.nav.some(g => g.items.some(i => i.k === key && i.roles.includes(role)));

/* ---------- status registry (labels match the design's Badge values) ---------- */
const S = (fa, en, tone) => ({ fa, en, tone });
D.status = {
  draft: S('پیش‌نویس','Draft','neutral'), pending_approval: S('منتظر تأیید مدیر','Awaiting manager approval','warn'),
  queued_trial: S('در صف تا پایان آزمایشی','Queued until trial ends','info'), changes_requested: S('نیازمند اصلاح','Changes requested','attn'),
  approved: S('تأییدشده','Approved','info'), ready_to_install: S('آماده نصب','Ready to install','accent'),
  partially_active: S('فعال؛ نصب ناقص','Active; partially installed','info'), active: S('فعال','Active','ok'),
  active_needs_action: S('فعال؛ نیازمند اقدام','Active; action needed','attn'), install_failed: S('نصب ناموفق','Installation failed','bad'),
  expired: S('منقضی','Expired','neutral'), reissue_required: S('نیازمند صدور مجدد','Reissue required','bad'),
  ready_for_pickup: S('آماده دریافت توسط ابزار نصب','Ready for installer pickup','accent'), awaiting_sync: S('منتظر همگام‌سازی','Awaiting sync','info'),
  failed: S('ناموفق','Failed','bad'), registered: S('ثبت‌شده','Registered','ok'),
  ready_assign: S('آماده تخصیص','Ready to assign','ok'), awaiting_handover: S('منتظر تحویل امنیتی','Awaiting security handover','warn')
};
LA.badge = key => { const s = D.status[key]; if(!s) return ''; return `<span class="badge badge--${s.tone === 'neutral' ? 'n' : s.tone}">${LA.esc(LA.pick(s))}</span>`; };

/* ---------- records (index used by search; extended by later sections) ---------- */
D.customers = [
  { id:'C-101', name:'مرکز کنترل پارس', kind:{ fa:'سازمان', en:'Organization' } },
  { id:'C-102', name:'سازمان حمل‌ونقل شهری', kind:{ fa:'سازمان', en:'Organization' } },
  { id:'C-103', name:'فروشگاه‌های زنجیره‌ای آفتاب', kind:{ fa:'سازمان', en:'Organization' } },
  { id:'C-104', name:'پایانه مسافربری غرب', kind:{ fa:'سازمان', en:'Organization' } },
  { id:'C-105', name:'شرکت پخش نیک‌رو', kind:{ fa:'سازمان', en:'Organization' } },
  { id:'C-106', name:'شرکت فن‌آوران البرز', kind:{ fa:'سازمان', en:'Organization' } },
  { id:'C-107', name:'هتل آسمان', kind:{ fa:'سازمان', en:'Organization' } },
  { id:'C-108', name:'شرکت داده‌پرداز نوین', kind:{ fa:'سازمان', en:'Organization' } },
  { id:'C-109', name:'مجتمع تجاری ارغوان', kind:{ fa:'سازمان', en:'Organization' } },
  { id:'C-110', name:'کامران شریفی', kind:{ fa:'شخص حقیقی', en:'Individual' } },
  { id:'C-111', name:'بیمارستان مهرگان', kind:{ fa:'سازمان', en:'Organization' } },
  { id:'C-112', name:'مرکز داده آرین', kind:{ fa:'سازمان', en:'Organization' } }
];
const V421 = 'سامانه نظارت تصویری 4.2.1';
D.allocations = [
  { id:'ALC-1405-0012', cust:'مرکز کنترل پارس', ver:V421, st:'active_needs_action' },
  { id:'ALC-1405-0013', cust:'فروشگاه‌های زنجیره‌ای آفتاب', ver:V421, st:'changes_requested' },
  { id:'ALC-1405-0014', cust:'سازمان حمل‌ونقل شهری', ver:V421, st:'pending_approval' },
  { id:'ALC-1405-0015', cust:'شرکت داده‌پرداز نوین', ver:V421, st:'draft' },
  { id:'ALC-1405-0017', cust:'مجتمع تجاری ارغوان', ver:V421, st:'draft' },
  { id:'ALC-1405-0018', cust:'شرکت پخش نیک‌رو', ver:V421, st:'pending_approval' },
  { id:'ALC-1405-0019', cust:'پایانه مسافربری غرب', ver:V421, st:'pending_approval' },
  { id:'ALC-1405-0020', cust:'شرکت فن‌آوران البرز', ver:V421, st:'pending_approval' },
  { id:'ALC-1405-0021', cust:'هتل آسمان', ver:V421, st:'changes_requested' },
  { id:'ALC-1405-0022', cust:'بیمارستان مهرگان', ver:V421, st:'ready_to_install' }
];
D.versions = [
  { id:'4.2.1', name:'سامانه نظارت تصویری 4.2.1', sub:{ fa:'پروفایل نظارت مرکزی · ۴ قابلیت', en:'Central monitoring profile · 4 features' }, st:'ready_assign' },
  { id:'4.3.0', name:'سامانه نظارت تصویری 4.3.0', sub:{ fa:'پروفایل آزمایشی · ۵ قابلیت', en:'Trial profile · 5 features' }, st:'awaiting_handover' }
];
D.profiles = [
  { id:'P-01', name:'پروفایل نظارت مرکزی', host:'license.example.local', st:'registered' },
  { id:'P-02', name:'پروفایل آزمایشی', host:'trial.example.local', st:'registered' }
];
D.features = [
  { id:'F-01', name:'تحلیل ویدیو', key:'video_analytics' }, { id:'F-02', name:'جست‌وجوی چهره', key:'face_search' },
  { id:'F-03', name:'پلاک‌خوانی', key:'plate_reader' },    { id:'F-04', name:'خروجی گزارش', key:'report_export' }
];
D.devices = [
  { id:'dev_8F36', name:{ fa:'دستگاه ۶ مرکز کنترل پارس', en:'Device 6 · مرکز کنترل پارس' }, st:'reissue_required' },
  { id:'dev_8F35', name:{ fa:'دستگاه ۵ مرکز کنترل پارس', en:'Device 5 · مرکز کنترل پارس' }, st:'install_failed' },
  { id:'dev_8F34', name:{ fa:'دستگاه ۴ مرکز کنترل پارس', en:'Device 4 · مرکز کنترل پارس' }, st:'installing' },
  { id:'dev_8F31', name:{ fa:'دستگاه ۱ مرکز داده آرین',   en:'Device 1 · مرکز داده آرین'   }, st:'install_failed' }
];
D.installs = [
  { id:'INS-1405-0347', title:{ fa:'دستگاه ۴ · مرکز کنترل پارس · نصب اولیه', en:'Device 4 · مرکز کنترل پارس · Initial install' }, st:'awaiting_sync' },
  { id:'INS-1405-0348', title:{ fa:'دستگاه ۵ · مرکز کنترل پارس · نصب اولیه', en:'Device 5 · مرکز کنترل پارس · Initial install' }, st:'failed' },
  { id:'INS-1404-0233', title:{ fa:'دستگاه ۱ · مرکز داده آرین · نصب اولیه',   en:'Device 1 · مرکز داده آرین · Initial install' }, st:'failed' }
];

/* search model: kind → { group label, icon, route base, who may search it, rows } */
D.searchKinds = [
  { k:'allocation', ic:'filecheck', base:'allocations', roles:['manager','operations','marketing'], g:{ fa:'تخصیص', en:'Allocations' },
    rows: () => D.allocations.map(a => ({ id:a.id, title:a.id, mono:true, sub:`${a.cust} · ${a.ver}`, st:a.st, to:'/allocations/' + a.id })) },
  { k:'install', ic:'list', base:'installs', roles:['manager','operations'], g:{ fa:'درخواست نصب', en:'Install requests' },
    rows: () => D.installs.map(i => ({ id:i.id, title:i.id, mono:true, sub:LA.pick(i.title), st:i.st, to:'/installs/' + i.id })) },
  { k:'customer', ic:'users', base:'customers', roles:['manager','operations','marketing'], g:{ fa:'مشتری', en:'Customers' },
    rows: () => D.customers.map(c => ({ id:c.id, title:c.name, sub:LA.pick(c.kind), to:'/customers/' + c.id })) },
  { k:'version', ic:'layers', base:'products', roles:['manager','operations'], g:{ fa:'نسخه محصول', en:'Product versions' },
    rows: () => D.versions.map(v => ({ id:v.id, title:v.name, sub:LA.pick(v.sub), st:v.st, to:'/products/' + v.id })) },
  { k:'profile', ic:'shield', base:'profiles', roles:['manager','operations'], g:{ fa:'پروفایل امنیتی', en:'Security profiles' },
    rows: () => D.profiles.map(p => ({ id:p.id, title:p.name, sub:p.host, subMono:true, st:p.st, to:'/profiles/' + p.id })) },
  { k:'feature', ic:'box', base:'features', roles:['manager','operations'], g:{ fa:'قابلیت', en:'Features' },
    rows: () => D.features.map(f => ({ id:f.id, title:f.name, sub:f.key, subMono:true, to:'/features/' + f.id })) },
  { k:'device', ic:'monitor', base:'devices', roles:['manager','operations'], g:{ fa:'دستگاه', en:'Devices' },
    rows: () => D.devices.map(d => ({ id:d.id, title:d.id, mono:true, sub:LA.pick(d.name), st:d.st, to:'/devices/' + d.id })) }
];
D.recentSearches = [
  { kind:'customer', ic:'users', text:'مرکز کنترل پارس', tag:{ fa:'مشتری', en:'Customer' } },
  { kind:'allocation', ic:'filecheck', text:'ALC-1405-0012', mono:true, tag:{ fa:'تخصیص', en:'Allocation' } },
  { kind:'device', ic:'monitor', text:'dev_8F36', mono:true, tag:{ fa:'دستگاه', en:'Device' } }
];

/* ---------- notifications ---------- */
D.notifTemplates = {
  manager: [
    { ic:'ban',   fa:'دستگاه ۶ مرکز کنترل پارس نیازمند صدور مجدد شد.', en:'Device 6 of مرکز کنترل پارس requires reissue.', ref:'dev_8F36', t:180, to:'/devices/dev_8F36', u:1 },
    { ic:'send',  fa:'تخصیص سازمان حمل‌ونقل شهری برای تأیید ارسال شد.', en:'The allocation for سازمان حمل‌ونقل شهری was submitted for approval.', ref:'ALC-1405-0014', t:2880, to:'/review/ALC-1405-0014', u:1 },
    { ic:'send',  fa:'تخصیص مرکز کنترل پارس برای تأیید ارسال شد.', en:'The allocation for مرکز کنترل پارس was submitted for approval.', ref:'ALC-1405-0012', t:60*24*52, to:'/review/ALC-1405-0012' }
  ],
  operations: [
    { ic:'ban',   fa:'دستگاه ۶ مرکز کنترل پارس نیازمند صدور مجدد شد.', en:'Device 6 of مرکز کنترل پارس requires reissue.', ref:'dev_8F36', t:180, to:'/devices/dev_8F36', u:1 },
    { ic:'xc',    fa:'نصب دستگاه ۵ مرکز کنترل پارس ناموفق شد.', en:'Installation of device 5 (مرکز کنترل پارس) failed.', ref:'dev_8F35', t:1500, to:'/devices/dev_8F35', u:1 },
    { ic:'checkc',fa:'تخصیص مرکز کنترل پارس تأیید شد.', en:'The allocation for مرکز کنترل پارس was approved.', ref:'ALC-1405-0012', t:60*24*51, to:'/allocations/ALC-1405-0012' }
  ],
  marketing: []
};
D.notifTotals = { manager:14, operations:9, marketing:0 };
/* older filler items so "show next 3" has something real to reveal */
D.notifFiller = [
  { ic:'checkc', fa:'تخصیص هتل آسمان تأیید شد.', en:'The allocation for هتل آسمان was approved.', ref:'ALC-1405-0021' },
  { ic:'send', fa:'درخواست افزودن دستگاه برای تأیید ارسال شد.', en:'A request to add a device was submitted for approval.', ref:'ALC-1405-0012' },
  { ic:'xc', fa:'نصب دستگاه ۱ مرکز داده آرین ناموفق شد.', en:'Installation of device 1 (مرکز داده آرین) failed.', ref:'dev_8F31' },
  { ic:'checkc', fa:'درخواست صدور مجدد تأیید شد.', en:'The reissue request was approved.', ref:'dev_8F36' },
  { ic:'send', fa:'تخصیص بیمارستان مهرگان برای تأیید ارسال شد.', en:'The allocation for بیمارستان مهرگان was submitted for approval.', ref:'ALC-1405-0022' },
  { ic:'ban', fa:'دستگاه ۲ مرکز کنترل پارس منقضی شد.', en:'Device 2 of مرکز کنترل پارس expired.', ref:'dev_8F32' }
];

/* ---------- Overview content per role ---------- */
const N = (fa, en) => ({ fa, en });
D.overview = {
  manager: {
    stats: [
      { ic:'pencil',  tone:'neutral', n:3,  l:N('تخصیص‌های پیش‌نویس','Draft allocations'),            to:'/allocations?status=draft' },
      { ic:'clock',   tone:'warn',    n:6,  l:N('منتظر تأیید مدیر','Awaiting manager approval'),        to:'/review' },
      { ic:'download',tone:'info',    n:2,  l:N('درخواست‌های آماده نصب','Requests ready to install'),   to:'/installs?status=ready_for_pickup' },
      { ic:'xc',      tone:'bad',     n:2,  l:N('نصب‌های ناموفق','Failed installations'),               to:'/installs?status=failed' },
      { ic:'checkc',  tone:'ok',      n:42, l:N('دستگاه‌های فعال','Active devices'),                   to:'/devices?status=active' } ],
    primary: { to:'/review', l:N('رفتن به بررسی و تأیید','Go to Review & approval') },
    actions: [
      { ic:'ban', tone:'bad', pre:N('بررسی صدور مجدد — دستگاه ۶ ·','Review reissue — device 6 ·'), cust:'مرکز کنترل پارس', cid:'C-101', id:'dev_8F36', meta:N('شناسه واقعی تغییر کرده · درخواست: رضا کریمی','Real ID changed · Requested by Reza Karimi'), t:2, badge:'pending_approval', cta:N('بررسی','Review'), to:'/review/REQ-0031' },
      { ic:'plus', tone:'warn', pre:N('بررسی افزودن دستگاه ·','Review add device ·'), cust:'مرکز کنترل پارس', cid:'C-101', id:'ALC-1405-0012', meta:N('دستگاه ۷ · ظرفیت ۶ ← ۷ · ثبت: رضا کریمی','Device 7 · capacity 6 → 7 · Filed by Reza Karimi'), t:5, badge:'pending_approval', cta:N('بررسی','Review'), to:'/review/REQ-0030' },
      { ic:'clipcheck', tone:'warn', pre:N('بررسی تخصیص جدید ·','Review new allocation ·'), cust:'سازمان حمل‌ونقل شهری', cid:'C-102', id:'ALC-1405-0014', meta:N('۸ دستگاه · ارسال: نگار موسوی · ۲ روز در انتظار','8 devices · Submitted by Negar Mousavi · waiting 2 days'), badge:'pending_approval', cta:N('بررسی','Review'), to:'/review/ALC-1405-0014' },
      { ic:'clipcheck', tone:'warn', pre:N('بررسی تخصیص جدید ·','Review new allocation ·'), cust:'پایانه مسافربری غرب', cid:'C-104', id:'ALC-1405-0019', meta:N('۴ دستگاه · ارسال: نگار موسوی · ۱ روز در انتظار','4 devices · Submitted by Negar Mousavi · waiting 1 day'), badge:'pending_approval', cta:N('بررسی','Review'), to:'/review/ALC-1405-0019' },
      { ic:'clipcheck', tone:'warn', pre:N('بررسی تخصیص جدید ·','Review new allocation ·'), cust:'شرکت پخش نیک‌رو', cid:'C-105', id:'ALC-1405-0018', meta:N('۳ دستگاه · ارسال: رضا کریمی · ۵ ساعت در انتظار','3 devices · Submitted by Reza Karimi · waiting 5 hours'), badge:'pending_approval', cta:N('بررسی','Review'), to:'/review/ALC-1405-0018' },
      { ic:'clipcheck', tone:'warn', pre:N('بررسی تخصیص جدید ·','Review new allocation ·'), cust:'شرکت فن‌آوران البرز', cid:'C-106', id:'ALC-1405-0020', meta:N('۲ دستگاه · ارسال: نگار موسوی · ۱ ساعت در انتظار','2 devices · Submitted by Negar Mousavi · waiting 1 hour'), badge:'pending_approval', cta:N('بررسی','Review'), to:'/review/ALC-1405-0020' } ],
    activity: [
      { ic:'send', fa:'درخواست صدور مجدد دستگاه ۶ مرکز کنترل پارس برای تأیید ارسال شد', en:'A reissue request for device 6 of مرکز کنترل پارس was submitted for approval', by:N('رضا کریمی','Reza Karimi'), t:2 },
      { ic:'send', fa:'درخواست افزودن دستگاه ۷ به ALC-1405-0012 برای تأیید ارسال شد', en:'A request to add device 7 to ALC-1405-0012 was submitted for approval', by:N('رضا کریمی','Reza Karimi'), t:5 },
      { ic:'send', fa:'تخصیص ALC-1405-0020 برای تأیید ارسال شد', en:'Allocation ALC-1405-0020 was submitted for approval', by:N('نگار موسوی','Negar Mousavi'), t:60 },
      { ic:'ban', fa:'دستگاه ۶ مرکز کنترل پارس نیازمند صدور مجدد شد', en:'Device 6 of مرکز کنترل پارس now requires reissue', by:N('سامانه','System'), t:180, tone:'bad' },
      { ic:'xc', fa:'نصب دستگاه ۵ مرکز کنترل پارس ناموفق شد', en:'Installation of device 5 (مرکز کنترل پارس) failed', by:N('ابزار نصب','Installer'), t:1500, tone:'bad' } ]
  },
  operations: {
    stats: [
      { ic:'pencil',  tone:'neutral', n:3,  l:N('تخصیص‌های پیش‌نویس','Draft allocations'),          to:'/allocations?status=draft' },
      { ic:'clock',   tone:'warn',    n:4,  l:N('منتظر تأیید مدیر','Awaiting manager approval'),      to:'/allocations?status=pending_approval' },
      { ic:'download',tone:'info',    n:2,  l:N('درخواست‌های آماده نصب','Requests ready to install'), to:'/installs?status=ready_for_pickup' },
      { ic:'xc',      tone:'bad',     n:2,  l:N('نصب‌های ناموفق','Failed installations'),             to:'/installs?status=failed' },
      { ic:'checkc',  tone:'ok',      n:42, l:N('دستگاه‌های فعال','Active devices'),                 to:'/devices?status=active' } ],
    primary: { to:'/installs', l:N('رفتن به صف نصب','Go to Install queue') },
    actions: [
      { ic:'xc', tone:'bad', pre:N('نصب ناموفق — دستگاه ۵ ·','Failed install — device 5 ·'), cust:'مرکز کنترل پارس', cid:'C-101', id:'INS-1405-0348', meta:N('۲ تلاش · آخرین خطا INS-E101','2 attempts · last error INS-E101'), t:1500, badge:'failed', cta:N('تلاش مجدد','Retry'), to:'/installs/INS-1405-0348' },
      { ic:'ban', tone:'bad', pre:N('نیازمند صدور مجدد — دستگاه ۶ ·','Reissue required — device 6 ·'), cust:'مرکز کنترل پارس', cid:'C-101', id:'dev_8F36', meta:N('شناسه واقعی گزارش‌شده با ثبت‌شده فرق دارد','The reported real ID differs from the registered one'), t:180, badge:'reissue_required', cta:N('درخواست صدور مجدد','Request reissue'), to:'/devices/dev_8F36' },
      { ic:'clock', tone:'info', pre:N('منتظر همگام‌سازی — دستگاه ۴ ·','Awaiting sync — device 4 ·'), cust:'مرکز کنترل پارس', cid:'C-101', id:'INS-1405-0347', meta:N('نتیجه نصب آفلاین هنوز به سامانه نرسیده است','The offline install result has not reached the system yet'), badge:'awaiting_sync', cta:N('مشاهده','View'), to:'/installs/INS-1405-0347' },
      { ic:'download', tone:'accent', pre:N('آماده دریافت توسط ابزار نصب ·','Ready for installer pickup ·'), cust:'بیمارستان مهرگان', cid:'C-111', id:'ALC-1405-0022', meta:N('۲ درخواست نصب اولیه','2 initial install requests'), t:1500, badge:'ready_for_pickup', cta:N('مشاهده صف','View queue'), to:'/installs?alloc=ALC-1405-0022' },
      { ic:'send', tone:'warn', pre:N('تحویل امنیتی ناقص — سامانه نظارت تصویری ·','Incomplete security handover — video monitoring ·'), cust:'پروفایل آزمایشی', cid:null, id:'4.3.0', meta:N('۳ قلم تحویل‌نشده · نسخه هنوز قابل تخصیص نیست','3 items undelivered · version cannot be allocated yet'), badge:'awaiting_handover', cta:N('تحویل اطلاعات امنیتی','Security handover'), to:'/handover' },
      { ic:'xc', tone:'bad', pre:N('نصب ناموفق — دستگاه ۱ ·','Failed install — device 1 ·'), cust:'مرکز داده آرین', cid:'C-112', id:'INS-1404-0233', meta:N('۳ تلاش · آخرین خطا INS-E101 · ۱۴۰۵/۰۵/۲۲','3 attempts · last error INS-E101 · 2026-08-13'), badge:'failed', cta:N('تلاش مجدد','Retry'), to:'/installs/INS-1404-0233' } ],
    activity: [
      { ic:'ban', fa:'دستگاه ۶ مرکز کنترل پارس نیازمند صدور مجدد شد', en:'Device 6 of مرکز کنترل پارس now requires reissue', by:N('سامانه','System'), t:180, tone:'bad' },
      { ic:'xc', fa:'نصب دستگاه ۵ مرکز کنترل پارس ناموفق شد (تلاش ۲)', en:'Installation of device 5 (مرکز کنترل پارس) failed (attempt 2)', by:N('ابزار نصب','Installer'), t:1500, tone:'bad' },
      { ic:'download', fa:'۲ درخواست نصب برای بیمارستان مهرگان ایجاد شد', en:'2 install requests were created for بیمارستان مهرگان', by:N('سامانه','System'), t:1500 },
      { ic:'checkc', fa:'نصب مجدد دستگاه ۲ مرکز کنترل پارس موفق شد', en:'Reinstall of device 2 (مرکز کنترل پارس) succeeded', by:N('رضا کریمی','Reza Karimi'), t:4320, tone:'ok' },
      { ic:'layers', fa:'نسخه سامانه نظارت تصویری 4.3.0 ثبت شد', en:'Version video monitoring 4.3.0 was registered', by:N('رضا کریمی','Reza Karimi'), date:N('۱۴۰۵/۰۷/۱۵','2026-10-07') } ]
  },
  marketing: {
    stats: [
      { ic:'pencil',  tone:'neutral', n:3,  l:N('تخصیص‌های پیش‌نویس','Draft allocations'),     to:'/allocations?status=draft' },
      { ic:'clock',   tone:'warn',    n:4,  l:N('منتظر تأیید مدیر','Awaiting manager approval'), to:'/allocations?status=pending_approval' },
      { ic:'alert',   tone:'attn',    n:2,  l:N('نیازمند اصلاح','Changes requested'),            to:'/allocations?status=changes_requested' },
      { ic:'checkc',  tone:'ok',      n:42, l:N('دستگاه‌های فعال','Active devices'),            to:'/allocations?status=active' } ],
    primary: { to:'/allocations', l:N('رفتن به تخصیص‌ها','Go to Allocations') },
    actions: [
      { ic:'alert', tone:'attn', pre:N('اصلاح و ارسال مجدد ·','Revise and resubmit ·'), cust:'فروشگاه‌های زنجیره‌ای آفتاب', cid:'C-103', id:'ALC-1405-0013', meta:N('توضیح مدیر: «تعداد دوربین با قرارداد هم‌خوانی ندارد؛ لطفاً به ۸ کاهش دهید.»','Manager note: “The camera count does not match the contract; please reduce it to 8.”'), badge:'changes_requested', cta:N('اصلاح','Revise'), to:'/allocations/ALC-1405-0013' },
      { ic:'alert', tone:'attn', pre:N('اصلاح و ارسال مجدد ·','Revise and resubmit ·'), cust:'هتل آسمان', cid:'C-107', id:'ALC-1405-0021', meta:N('توضیح مدیر: «بازه اعتبار با قرارداد یکسان نیست.»','Manager note: “The validity period does not match the contract.”'), t:2880, badge:'changes_requested', cta:N('اصلاح','Revise'), to:'/allocations/ALC-1405-0021' },
      { ic:'pencil', tone:'neutral', pre:N('ادامه پیش‌نویس ·','Continue draft ·'), cust:'شرکت داده‌پرداز نوین', cid:'C-108', id:'ALC-1405-0015', meta:N('رهاشده در مرحله ۴ (تنظیم محدودیت‌ها)','Left at step 4 (set limits)'), t:1500, badge:'draft', cta:N('ادامه','Continue'), to:'/allocations/ALC-1405-0015/edit' },
      { ic:'pencil', tone:'neutral', pre:N('ادامه پیش‌نویس ·','Continue draft ·'), cust:'مجتمع تجاری ارغوان', cid:'C-109', id:'ALC-1405-0017', meta:N('مرحله ۲ (انتخاب نسخه محصول) · ۱۴۰۵/۰۷/۱۰','Step 2 (choose product version) · 2026-10-02'), badge:'draft', cta:N('ادامه','Continue'), to:'/allocations/ALC-1405-0017/edit' },
      { ic:'userplus', tone:'info', pre:N('مشتری بدون تخصیص ·','Customer without allocation ·'), cust:'کامران شریفی', cid:'C-110', id:null, meta:N('شخص حقیقی · ایجاد: ۵ روز پیش','Individual · created 5 days ago'), badge:null, cta:N('ایجاد تخصیص','Create allocation'), to:'/allocations/new?customer=C-110' } ],
    activity: [
      { ic:'send', fa:'تخصیص ALC-1405-0020 برای تأیید ارسال شد', en:'Allocation ALC-1405-0020 was submitted for approval', by:N('نگار موسوی','Negar Mousavi'), t:60 },
      { ic:'send', fa:'تخصیص ALC-1405-0014 برای تأیید ارسال شد', en:'Allocation ALC-1405-0014 was submitted for approval', by:N('نگار موسوی','Negar Mousavi'), t:2880 },
      { ic:'alert', fa:'تخصیص ALC-1405-0013 برای اصلاح بازگردانده شد', en:'Allocation ALC-1405-0013 was returned for changes', by:N('سارا احمدی','Sara Ahmadi'), t:5760, tone:'attn' },
      { ic:'userplus', fa:'مشتری کامران شریفی ایجاد شد', en:'Customer کامران شریفی was created', by:N('نگار موسوی','Negar Mousavi'), t:7200 },
      { ic:'userplus', fa:'مشتری شرکت داده‌پرداز نوین ایجاد شد', en:'Customer شرکت داده‌پرداز نوین was created', by:N('نگار موسوی','Negar Mousavi'), date:N('۱۴۰۵/۰۷/۱۸','2026-10-10') } ]
  }
};
})();
