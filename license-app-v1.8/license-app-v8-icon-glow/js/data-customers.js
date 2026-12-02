/* ==========================================================================
   Section 2 data — 29 customers (S03). Replaces the small Section-1 list but keeps ids C-101…C-112
   so links from Overview / search keep working.
   ========================================================================== */
(function(){
'use strict';
const D = LA.data, DAY = 1440;
const S = (fa, en, tone) => ({ fa, en, tone });
Object.assign(D.status, {
  no_alloc: S('بدون تخصیص', 'No allocation', 'neutral'),
  defined: S('تعریف‌شده', 'Defined', 'neutral'), ready: S('آماده نصب', 'Ready to install', 'accent'), installing: S('در حال نصب', 'Installing', 'info')
});
LA.add('fa', { 'dev.active':'فعال' }); LA.add('en', { 'dev.active':'Active' });

D.types = {
  private: { fa:'شرکت خصوصی', en:'Private company' },
  gov:     { fa:'سازمان دولتی', en:'Government' },
  person:  { fa:'شخص حقیقی', en:'Individual' }
};
D.products = {
  V: { full:'سامانه نظارت تصویری 4.2.1', short:'نظارت تصویری 4.2.1' },
  A: { full:'مدیریت هوشمند خودرو 2.8.0', short:'خودرو 2.8.0' }
};
const NIL = null;
/* alloc tuple: [product, kind, status, activeDevices, totalDevices, from, to, id?] */
const A = (p, k, st, act, tot, from, to, id) => ({ p, k, st, act, tot, from: from || '1405/07/01', to: to || '1406/06/30', id });
const act = (p, act, tot, id, from, to) => A(p, 'main', 'active', act, tot, from || '1405/06/01', to || '1406/05/31', id);

/* name, type, contact, allocs[], devices, status, extra{fa,en}, modified (minutes), id */
const rows = [
 ['شرکت فن‌آوران البرز','private','پرویز اکبری',[A('V','main','pending_approval',0,2,0,0,'ALC-1405-0020')],2,'pending_approval',NIL,60,'C-106'],
 ['مرکز کنترل پارس','private','حسین فراهانی',[A('V','main','active_needs_action',3,6,'1405/06/01','1406/05/31','ALC-1405-0012'), A('A','main','active',2,2,'1404/12/15','1405/12/14','ALC-1404-0187')],8,'active_needs_action',{fa:'+۱ فعال',en:'+1 active'},180,'C-101'],
 ['شرکت پخش نیک‌رو','private','سمیه نادری',[A('A','main','pending_approval',0,3,0,0,'ALC-1405-0018')],3,'pending_approval',NIL,300,'C-105'],
 ['بیمارستان مهرگان','private','الهام کاظمی',[A('V','main','ready_to_install',0,2,0,0,'ALC-1405-0022')],2,'ready_to_install',NIL,1500,'C-111'],
 ['شرکت داده‌پرداز نوین','private','علی نیک‌نام',[A('A','main','draft',0,0,0,0,'ALC-1405-0015')],0,'draft',NIL,1560,'C-108'],
 ['پایانه مسافربری غرب','gov','بهروز امینی',[A('V','main','pending_approval',0,4,0,0,'ALC-1405-0019')],4,'pending_approval',NIL,1620,'C-104'],
 ['سازمان حمل‌ونقل شهری','gov','مریم صالحی',[A('V','main','pending_approval',0,8,0,0,'ALC-1405-0014')],8,'pending_approval',NIL,2900,'C-102'],
 ['هتل آسمان','private','نسرین جلالی',[A('V','main','changes_requested',0,3,'1405/08/01','1406/07/30','ALC-1405-0021'), A('V','trial','active',1,1,'1405/07/01','1405/07/30','ALC-1405-0025')],4,'changes_requested',{fa:'+۱ آزمایشی فعال',en:'+1 active trial'},2950,'C-107'],
 ['فروشگاه‌های زنجیره‌ای آفتاب','private','لیلا قاسمی',[A('V','main','changes_requested',0,4,0,0,'ALC-1405-0013')],4,'changes_requested',NIL,5800,'C-103'],
 ['کامران شریفی','person','کامران شریفی',[],0,'no_alloc',NIL,7300,'C-110'],
 ['انبار مرکزی سپهر','private','فرهاد مرادی',[A('V','main','draft',0,2,0,0,'ALC-1405-0016')],2,'draft',NIL,7400,'C-113'],
 ['مجتمع تجاری ارغوان','private','زهره کریمیان',[A('V','main','draft',0,0,0,0,'ALC-1405-0017')],0,'draft',NIL,15*DAY,'C-109'],
 ['شرکت ساختمانی کوهسار','private','رامین توکلی',[A('A','main','partially_active',1,3,'1405/06/10','1406/06/09','ALC-1405-0010')],3,'partially_active',NIL,17*DAY,'C-114'],
 ['دانشکده فنی نوآوران','gov','شیوا رحمانی',[act('V',3,3,'ALC-1405-0009')],3,'active',NIL,20*DAY,'C-115'],
 ['شرکت لجستیک تندرو','private','کیوان سلامی',[act('A',4,4,'ALC-1405-0008'), A('V','trial','expired',0,2,'1405/05/01','1405/05/31','ALC-1405-0007')],6,'active',{fa:'+۱ آزمایشی منقضی',en:'+1 expired trial'},23*DAY,'C-116'],
 ['مرکز خرید نگین','private','آزاده فرجی',[act('V',4,4,'ALC-1405-0006')],4,'active',NIL,28*DAY,'C-117'],
 ['شهرک صنعتی سپیدار','gov','حمید شاکری',[act('V',2,2,'ALC-1405-0005')],2,'active',NIL,31*DAY,'C-118'],
 ['مهدی رستمی','person','مهدی رستمی',[act('A',1,1,'ALC-1405-0004')],1,'active',NIL,36*DAY,'C-119'],
 ['شرکت امنیت‌گستر ایمن','private','ناصر یزدانی',[act('V',3,3,'ALC-1405-0003')],3,'active',NIL,38*DAY,'C-120'],
 ['کارخانه نورد آریا','private','جواد حیدری',[act('V',4,4,'ALC-1405-0002')],4,'active',NIL,41*DAY,'C-121'],
 ['مجتمع اداری آفرینش','private','پریسا ملکی',[act('A',2,2,'ALC-1405-0001')],2,'active',NIL,44*DAY,'C-122'],
 ['سازمان پارک‌های شهری','gov','اکبر صادقی',[act('V',3,3,'ALC-1404-0201')],3,'active',NIL,46*DAY,'C-123'],
 ['شرکت آب‌رسان شمال','private','یوسف نوری',[act('V',2,2,'ALC-1404-0199')],2,'active',NIL,51*DAY,'C-124'],
 ['پارکینگ طبقاتی مرکزی','gov','رضا افشار',[],0,'no_alloc',NIL,53*DAY,'C-125'],
 ['انبار سرد پویا','private','مینا شفیعی',[A('A','main','expired',0,1,'1404/06/01','1405/05/31','ALC-1404-0150')],1,'expired',NIL,55*DAY,'C-126'],
 ['مرکز داده آرین','private','سعید طاهری',[A('V','main','install_failed',0,1,'1404/09/01','1405/08/30','ALC-1404-0233')],1,'install_failed',NIL,60*DAY,'C-112'],
 ['کارگاه صنعتی دماوند','private','بهنام اسدی',[act('A',2,2,'ALC-1404-0120')],2,'active',NIL,66*DAY,'C-127'],
 ['شرکت مهندسی آرمان','private','سارا جعفری',[act('V',4,4,'ALC-1404-0098')],4,'active',NIL,72*DAY,'C-128'],
 ['داروخانه شبانه‌روزی نور','person','دکتر مصطفی نوری',[act('V',1,1,'ALC-1404-0077')],1,'active',NIL,80*DAY,'C-129']
];
const extraInfo = {
  'C-101': { phone:'021-88001234', email:'', address:'تهران، خیابان ولیعصر، پلاک ۱۲۰', notes:'قرارداد پشتیبانی سالانه', by:'رضا کریمی', date:'1405/05/28' },
  'C-110': { phone:'0912-345-6789', email:'', address:'', notes:'', by:'نگار موسوی', date:'1405/07/20' },
  'C-107': { phone:'', email:'', address:'', notes:'', by:'نگار موسوی', date:'1405/06/20' }
};
const makers = ['نگار موسوی', 'رضا کریمی'];
D.customers = rows.map((r, i) => {
  const [name, type, contact, al, dev, st, extra, mod, id] = r, info = extraInfo[id] || {};
  const c = { id, name, type, contact, allocs: al.map(a => Object.assign({}, a)), devices: dev, status: st, extra, mod,
    phone: info.phone != null ? info.phone : '021-' + (88000000 + (i * 7919) % 999999), email: info.email != null ? info.email : (i % 3 === 0 ? 'info@' + id.toLowerCase().replace('-', '') + '.example.local' : ''),
    address: info.address || '', notes: info.notes || '', by: info.by || makers[i % 2], date: info.date || '1405/0' + (3 + i % 4) + '/1' + (i % 9) };
  c.kind = D.types[type];
  return c;
});
D.customerById = id => D.customers.find(c => c.id === id);
D.nextCustomerNo = 130;
D.productLabel = (p, short) => D.products[p][short ? 'short' : 'full'];
/* summary text for the "allocations" cell */
D.allocSummary = c => {
  const n = c.allocs.length; if(!n) return null;
  const names = c.allocs.map(a => D.productLabel(a.p, n > 1) + (a.k === 'trial' ? LA.L(' آزمایشی', ' trial') : ''));
  return { n, text: names.join(' · ') };
};

/* devices for a customer: explicit for Pars (matches the design: 5 active, 1 installing, 1 failed, 1 reissue) */
D.customerDevices = c => {
  const out = [];
  c.allocs.forEach(a => {
    let n = a.tot, k = 0; if(c.id === 'C-101' && a.id === 'ALC-1405-0012'){
      ['active', 'active', 'active', 'installing', 'install_failed', 'reissue_required'].forEach((st, j) => out.push({ no: j + 1, alloc: a.id, st, id: ['dev_8F31', 'dev_8F32', 'dev_8F33', 'dev_8F34', 'dev_8F35', 'dev_8F36'][j] }));
      return;
    }
    for(let j = 1; j <= n; j++){
      const st = a.st === 'expired' ? 'expired' : a.st === 'install_failed' ? 'install_failed' : j <= a.act ? 'active' : a.st === 'ready_to_install' ? 'ready' : a.st === 'partially_active' ? 'installing' : 'defined';
      out.push({ no: j, alloc: a.id, st, id: st === 'defined' ? null : 'dev_' + (a.id.slice(-4) + j * 17).toString(16).toUpperCase().slice(-4) });
    }
  });
  return out;
};
D.customerEvents = c => {
  const ev = [{ ic:'userplus', fa:`مشتری ${c.name} ایجاد شد`, en:`Customer ${c.name} was created`, by:c.by, date:c.date }];
  c.allocs.forEach(a => {
    ev.push({ ic:'filecheck', fa:`تخصیص ${a.id} ایجاد شد`, en:`Allocation ${a.id} was created`, by:c.by, date:c.date });
    if(a.st !== 'draft') ev.push({ ic:'send', fa:`تخصیص ${a.id} برای تأیید ارسال شد`, en:`Allocation ${a.id} was submitted for approval`, by:c.by, t:c.mod });
    if(a.st === 'changes_requested') ev.push({ ic:'alert', fa:`تخصیص ${a.id} برای اصلاح بازگردانده شد`, en:`Allocation ${a.id} was returned for changes`, by:'سارا احمدی', t:c.mod, tone:'attn' });
  });
  return ev.reverse();
};
})();
