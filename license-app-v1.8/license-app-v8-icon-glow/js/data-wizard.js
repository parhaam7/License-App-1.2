/* ==========================================================================
   Section 3 data — product catalog (versions, security profiles, features, limit templates) and drafts.
   ========================================================================== */
(function(){
'use strict';
const D = LA.data;
const L = (fa, en) => ({ fa, en });

/* feature catalog: limits come from each feature's template; the final value is frozen in the allocation snapshot */
D.featureCat = {
  plate:   { name: L('تشخیص پلاک خودرو', 'License plate recognition'), ver: '1.2.0', desc: L('خواندن پلاک خودروها از تصویر دوربین', 'Reads vehicle plates from camera images'), limits: [
    { id: 'max_cameras', type: 'int', name: L('حداکثر تعداد دوربین', 'Maximum cameras'), unit: L('دوربین', 'cameras'), def: 8, min: 1, max: 256 },
    { id: 'plate_type', type: 'enum', name: L('نوع پلاک', 'Plate type'), opts: [L('ملی', 'National'), L('منطقه آزاد', 'Free zone'), L('هر دو', 'Both')], def: 0 } ] },
  face:    { name: L('شناسایی چهره', 'Face recognition'), ver: '1.0.0', desc: L('تطبیق چهره با فهرست چهره‌های ثبت‌شده', 'Matches faces against the registered list'), limits: [
    { id: 'max_faces', type: 'int', name: L('حداکثر چهره ثبت‌شده', 'Maximum registered faces'), unit: L('چهره', 'faces'), def: 5000, min: 100, max: 100000 },
    { id: 'match_threshold', type: 'dec', name: L('آستانه تطبیق', 'Match threshold'), def: 0.8, min: 0.5, max: 0.99 } ] },
  count:   { name: L('شمارش اشیا', 'Object counting'), ver: '1.0.0', desc: L('شمارش ورود و خروج در منطقه تعریف‌شده', 'Counts entries and exits in a defined zone'), limits: [
    { id: 'hourly_report', type: 'bool', name: L('گزارش ساعتی', 'Hourly report'), def: true },
    { id: 'zone_label', type: 'text', name: L('برچسب منطقه', 'Zone label'), def: 'ورودی اصلی', max: 40 } ] },
  fire:    { name: L('تشخیص آتش‌سوزی', 'Fire detection'), ver: '1.0.0', desc: L('تشخیص شعله و دود در تصویر', 'Detects flames and smoke in the image'), limits: [] },
  traffic: { name: L('ثبت تردد', 'Traffic logging'), ver: '1.1.0', desc: L('ثبت ورود و خروج خودروها', 'Logs vehicles entering and leaving'), limits: [
    { id: 'retention_days', type: 'int', name: L('مدت نگهداری گزارش', 'Log retention'), unit: L('روز', 'days'), def: 90, min: 7, max: 365 } ] },
  report:  { name: L('گزارش‌ساز', 'Report builder'), ver: '2.0.0', desc: L('ساخت گزارش‌های سفارشی', 'Builds custom reports'), limits: [] }
};
D.catalog = [
  { id: 'V-421', p: 'V', name: 'سامانه نظارت تصویری 4.2.1', profile: 'پروفایل نظارت مرکزی', host: 'license.example.local', features: ['plate', 'face', 'count', 'fire'], st: 'ready_assign' },
  { id: 'A-280', p: 'A', name: 'مدیریت هوشمند خودرو 2.8.0', profile: 'پروفایل شعب', host: 'branch.example.local', features: ['plate', 'count', 'traffic'], st: 'ready_assign' },
  { id: 'V-430', p: 'V', name: 'سامانه نظارت تصویری 4.3.0', profile: 'پروفایل آزمایشی', host: 'trial.example.local', features: ['plate', 'face', 'count', 'fire', 'report'], st: 'awaiting_handover', pending: 3 }
];
D.catalogById = id => D.catalog.find(v => v.id === id);
/* the version matching an allocation product key (the product keys are V = video 4.2.1, A = vehicles 2.8.0) */
D.versionOfProduct = p => D.catalog.find(v => v.p === p && v.st === 'ready_assign');
if(!D.versions.find(v => v.id === '2.8.0')) D.versions.push({ id: '2.8.0', name: 'مدیریت هوشمند خودرو 2.8.0', sub: { fa: 'پروفایل شعب · ۳ قابلیت', en: 'Branch profile · 3 features' }, st: 'ready_assign' });

/* draft / allocation numbering. 0023 is the next free number after the sample data */
D.nextAllocNo = 23;
D.newAllocId = () => 'ALC-1405-' + String(D.nextAllocNo++).padStart(4, '0');
D.drafts = D.drafts || {};

/* build a complete wizard state for an existing allocation (resume / revise) */
D.draftFromAlloc = (cust, a) => {
  const v = D.versionOfProduct(a.p), sel = v.features.slice(), limits = {};
  const n = Math.max(a.tot, 1);
  return { id: a.id, kind: a.k, customer: cust.id, version: a.id === 'ALC-1405-0017' ? null : v.id, features: a.id === 'ALC-1405-0017' ? [] : sel, limits, cap: Math.max(a.tot, 3), count: a.tot, from: a.from === '1405/07/01' && a.st !== 'active' ? '1405/08/01' : a.from, to: a.to,
    devices: Array.from({ length: a.tot }, (_, i) => ({ name: 'دستگاه ' + (i + 1), iid: 'dev_' + a.id.slice(-2) + (40 + i + 1).toString(16).toUpperCase().padStart(2, '0'), from: a.from, to: a.to })),
    step: a.st === 'draft' ? (a.id === 'ALC-1405-0015' ? 4 : a.id === 'ALC-1405-0017' ? 2 : 6) : 6, visited: a.st === 'draft' ? (a.id === 'ALC-1405-0017' ? 2 : a.id === 'ALC-1405-0015' ? 4 : 6) : 6,
    status: a.st, note: a.st === 'changes_requested' ? (a.id === 'ALC-1405-0013' ? 'تعداد دوربین با قرارداد هم‌خوانی ندارد؛ لطفاً به ۸ کاهش دهید.' : 'بازه اعتبار با قرارداد یکسان نیست.') : '' };
};
})();
