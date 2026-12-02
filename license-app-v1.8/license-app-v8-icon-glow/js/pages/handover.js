/* Section 7 (cont.) — Security handover */
(function(){
'use strict';
const D = LA.data, $ = LA.$, $$ = LA.$$, esc = LA.esc, ic = LA.icon, n = LA.n, l = LA.L, K = LA.kit;
const H = LA.pages.handover = {};
H.crumbs = () => [{ l: LA.t('nav.handover') }];
let flash = null;
const TYPES = ['all', 'profile_pub', 'profile_cert', 'profile_priv', 'feature_priv'];
const tl = t => t === 'all' ? l('همه', 'All') : K.htype({ type: t });
const sl = s => s === 'all' ? l('همه', 'All') : LA.pick(D.status[s]);
const secretVal = h => h.type === 'feature_priv' ? 'FKEY-' + K.b64(h.id, 48) : '-----BEGIN PRIVATE KEY----- ' + K.b64(h.id, 64) + ' -----END PRIVATE KEY-----';
const publicVal = h => h.type === 'profile_pub' ? 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE' + K.b64(h.ref + 'pub', 40) : '-----BEGIN CERTIFICATE----- ' + K.b64(h.ref + 'crt', 48) + ' -----END CERTIFICATE-----';
const vsOf = h => D.vers.filter(v => v.st !== 'archived' && D.handItems(v.id).includes(h));
const SIZE = 8;

H.render = () => `<div class="ho">${K.head(LA.t('nav.handover'), l('کلیدهای خصوصی و گواهی‌ها باید یک‌بار به تیم نصب تحویل شوند. تا تحویل همه اقلام یک نسخه، آن نسخه قابل تخصیص نیست.', 'Private keys and certificates must be handed over once to the install team. Until every item of a version is delivered, that version cannot be allocated.'))}<div id="hoFlash"></div><div id="hoCards"></div><div id="hoMatrix"></div><div class="cu-tools" id="hoTools"></div><div class="fb-active" id="hoAct"></div><div id="hoRes"></div></div>`;
H.mount = (el, ctx) => {
  let s = Object.assign({ q: '', ver: 'all', type: 'all', st: 'all', page: 1 }, { q: ctx.query.q || '', ver: ctx.query.version || 'all', type: ctx.query.type || 'all', st: ctx.query.st || 'all', page: +ctx.query.page || 1 });
  let dr = null, rev = null;   /* open drawer, reveal state */
  const stopRev = () => { if(rev){ clearInterval(rev.t); rev = null; } };
  const flashHtml = () => flash ? `<div class="banner banner--${flash.tone} kit-flash" role="status">${ic(flash.tone === 'ok' ? 'checkc' : 'info')}<div>${esc(flash.text)}</div><button class="btn btn--ghost btn--icon btn--sm" data-fx aria-label="${esc(LA.t('common.close'))}">${ic('x')}</button></div>` : '';
  const cards = () => { const vs = D.vers.filter(v => v.st !== 'archived'); return `<div class="kit-grid" style="margin-bottom:18px">${vs.map(v => { const p = D.handProgress(v.id), ok = p.done === p.total; return `<section class="card kit-card ${s.ver === v.id ? 'is-on' : ''}"><h3>${esc(D.verName(v))}</h3><p>${LA.badge(v.st)}</p><div class="kit-meter ${ok ? '' : 'warn'}"><i style="width:${p.total ? p.done / p.total * 100 : 0}%"></i></div><p class="muted">${esc(l(`${n(p.done)} از ${n(p.total)} قلم تحویل‌شده`, `${p.done} of ${p.total} items delivered`))}</p>${LA.cap([{ icon: 'sliders', label: s.ver === v.id ? l('نمایش همه اقلام', 'Show all items') : l('فقط اقلام این نسخه', 'Only this version’s items'), attrs: `data-fv="${s.ver === v.id ? 'all' : v.id}" aria-pressed="${s.ver === v.id}"` }])}</section>`; }).join('')}</div>`; };
  const matrix = () => `<section class="card ac-card" style="margin-bottom:18px"><header class="ac-h"><h2>${esc(l('ماتریس محرمانگی', 'Confidentiality matrix'))}</h2></header><div class="cu-scroll"><table class="tbl"><thead><tr><th>${esc(l('قلم', 'Item'))}</th><th>${esc(l('محرمانگی', 'Confidentiality'))}</th><th>${esc(l('نمایش مقدار', 'Value display'))}</th><th>${esc(l('ثبت در گزارش', 'Audit'))}</th></tr></thead><tbody>${['profile_pub', 'profile_cert', 'profile_priv', 'feature_priv'].map(t => { const priv = t.endsWith('priv'); return `<tr><td>${esc(K.htype({ type: t }))}</td><td>${priv ? `<span class="badge badge--bad">${esc(l('خصوصی', 'Private'))}</span>` : `<span class="badge badge--ok">${esc(l('عمومی', 'Public'))}</span>`}</td><td>${esc(priv ? l('پنهان؛ نمایش ۳۰ ثانیه‌ای با ثبت', 'Masked; 30-second reveal, recorded') : l('همیشه قابل نمایش', 'Always visible'))}</td><td>${esc(priv ? l('نمایش و تحویل ثبت می‌شود', 'Reveal and delivery recorded') : l('فقط تحویل ثبت می‌شود', 'Only delivery recorded'))}</td></tr>`; }).join('')}</tbody></table></div></section>`;
  const filtered = () => { const q = s.q.trim().toLowerCase(); return D.hand.filter(h => (s.type === 'all' || h.type === s.type) && (s.st === 'all' || h.st === s.st) && (s.ver === 'all' || D.handItems(s.ver).includes(h)) && (!q || (K.hname(h) + ' ' + K.hlatin(h) + ' ' + K.htype(h)).toLowerCase().includes(q))); };
  const ALL = { v: 'all', label: l('همه', 'All') };
  const groups = () => [{ k: 'type', label: l('نوع', 'Type'), value: s.type, options: TYPES.map(v => ({ v, label: tl(v), n: D.hand.filter(h => v === 'all' || h.type === v).length })) },
    { k: 'st', label: l('وضعیت', 'Status'), value: s.st, options: ['all', 'undelivered', 'delivered'].map(v => ({ v, label: sl(v), n: D.hand.filter(h => v === 'all' || h.st === v).length })) },
    { k: 'ver', label: l('نسخه محصول', 'Product version'), value: s.ver, options: [ALL].concat(D.vers.filter(v => v.st !== 'archived').map(v => ({ v: v.id, label: D.verName(v) }))) }];
  const tools = () => LA.fb.tools($('#hoTools'), { id: 'hoQ', ph: l('نام یا نام لاتین پروفایل/قابلیت', 'Profile/feature name or Latin name'), q: s.q, groups: groups() });
  const table = () => {
    const all = filtered(), pages = Math.max(1, Math.ceil(all.length / SIZE)); s.page = Math.min(s.page, pages); const rows = all.slice((s.page - 1) * SIZE, s.page * SIZE);
    $('#hoRes').innerHTML = all.length ? `<div class="card cu-tablewrap anim"><div class="cu-scroll"><table class="tbl cu-table"><caption class="sr-only">${esc(l('اقلام تحویل امنیتی', 'Security handover items'))}</caption><thead><tr><th>${esc(l('قلم', 'Item'))}</th><th>${esc(l('منبع', 'Source'))}</th><th>${esc(l('نسخه‌های محصول', 'Product versions'))}</th><th>${esc(l('وضعیت', 'Status'))}</th><th>${esc(l('تحویل', 'Delivery'))}</th><th></th></tr></thead><tbody>${rows.map(h => `<tr class="cu-row" data-hid="${h.id}"><td><b>${esc(K.htype(h))}</b></td><td>${esc(K.hname(h))}<br><span class="mono muted">${esc(K.hlatin(h))}</span></td><td>${vsOf(h).map(v => esc(D.verName(v))).join('<br>') || '—'}</td><td>${LA.badge(h.st)}</td><td class="mod">${h.st === 'delivered' ? `<bdi>${esc(h.by)}</bdi> · ` + esc(LA.ago(h.at)) : '—'}</td><td class="col-act">${LA.cap([{ icon: h.st === 'delivered' ? 'eye' : 'send', label: h.st === 'delivered' ? l('جزئیات', 'Details') : l('تحویل', 'Hand over'), attrs: `data-open="${h.id}"`, cls: h.st === 'delivered' ? '' : 'is-accent' }])}</td></tr>`).join('')}</tbody></table></div>${K.pg(s.page, all.length, SIZE, ['قلم', 'items'])}</div>` : K.empty('search', LA.t('cu.nores.t'), '', `<button class="btn" data-clear>${esc(LA.t('f.clear.long'))}</button>`);
    LA.setQuery('/handover', { q: s.q, version: s.ver, type: s.type, st: s.st, page: s.page > 1 ? s.page : '' });
  };
  const head = () => { $('#hoFlash').innerHTML = flashHtml(); $('#hoCards').innerHTML = cards(); tools(); $('#hoAct').innerHTML = LA.fb.active(groups()); };
  const paintAll = () => { head(); table(); };
  $('#hoMatrix').innerHTML = matrix(); paintAll();
  LA.fb.bind(el, { groups, set: (k, v) => { s[k] = v; s.page = 1; paintAll(); }, clear: () => { s.type = s.st = s.ver = 'all'; s.page = 1; paintAll(); } }, ctx.signal);

  /* ---------- drawer ---------- */
  const drawerHtml = (h) => {
    const priv = K.hpriv(h), shown = rev && rev.id === h.id;
    return `<header class="dh"><h2>${esc(K.htype(h))}<br><small class="muted">${esc(K.hname(h))}</small></h2><button class="btn btn--ghost btn--icon" data-dclose aria-label="${esc(LA.t('common.close'))}">${ic('x')}</button></header>
    <div class="db"><p>${LA.badge(h.st)}</p><dl class="kvgrid">${K.kv(l('نام لاتین', 'Latin name'), `<span class="mono">${esc(K.hlatin(h))}</span>`)}${K.kv(l('نسخه‌های محصول', 'Product versions'), vsOf(h).map(v => esc(D.verName(v))).join('<br>') || '—')}${h.st === 'delivered' ? K.kv(l('تحویل‌دهنده', 'Delivered by'), `<bdi>${esc(h.by)}</bdi> · ` + esc(LA.ago(h.at))) : ''}</dl>
    <h3 class="side-h" style="margin-top:14px">${esc(priv ? l('مقدار خصوصی', 'Private value') : l('مقدار عمومی', 'Public value'))}</h3>
    ${priv ? `<div class="kit-secret ${shown ? '' : 'off'}"><span class="v">${shown ? esc(secretVal(h)) : '••••••••••••••••••••••••••••••••'}</span></div><p class="help" id="revInfo">${shown ? esc(l(`پنهان‌شدن خودکار تا ${n(rev.left)} ثانیه دیگر`, `Hides automatically in ${rev.left} s`)) : esc(l('نمایش مقدار خصوصی در گزارش فعالیت‌ها ثبت می‌شود.', 'Revealing the private value is recorded in the activity log.'))}</p>
    <div class="cc-tools">${LA.cap([{ icon: shown ? 'eyeoff' : 'eye', label: shown ? l('پنهان‌کردن', 'Hide') : l('نمایش ۳۰ ثانیه‌ای', 'Reveal for 30 s'), attrs: `data-rev="${h.id}"` }, { icon: 'copy', label: l('کپی', 'Copy'), attrs: `data-cp="${h.id}" ${shown ? '' : 'disabled'}` }])}</div>`
      : `<div class="kit-secret"><span class="v">${esc(publicVal(h))}</span><button class="btn btn--sm btn--icon" data-cppub="${h.id}" aria-label="${esc(l('کپی', 'Copy'))}">${ic('copy')}</button></div>`}
    <h3 class="side-h" style="margin-top:18px">${esc(l('یادداشت‌ها', 'Notes'))}</h3>${h.notes.length ? `<ul class="kit-tl">${h.notes.map(x => `<li><b><bdi>${esc(x.by)}</bdi></b> · <span class="muted">${esc(LA.ago(x.t))}</span><br>${esc(x.text)}</li>`).join('')}</ul>` : `<p class="muted">${esc(l('یادداشتی ثبت نشده است.', 'No notes yet.'))}</p>`}</div>
    <footer class="df">${h.st !== 'delivered' ? `<button class="btn btn--primary" data-deliver="${h.id}">${ic('check')}${esc(l('ثبت تحویل', 'Mark delivered'))}</button>` : ''}${LA.cap([{ icon: 'pencil', label: l('افزودن یادداشت', 'Add note'), attrs: `data-note="${h.id}"` }], 'capsule--lg')}</footer>`;
  };
  const openDrawer = id => {
    stopRev(); const h = D.hand.find(x => x.id === id); if(!h) return;
    dr = K.drawer({ render: () => drawerHtml(D.hand.find(x => x.id === id)), onClose: () => { stopRev(); dr = null; },
      onClick: async (e, api) => {
        const h = D.hand.find(x => x.id === id), b = e.target.closest('[data-rev],[data-cp],[data-cppub],[data-deliver],[data-note]'); if(!b) return;
        if(b.dataset.rev){
          if(rev){ stopRev(); return api.paint(); }
          rev = { id, left: 30, t: setInterval(() => { if(!rev) return; rev.left--; if(rev.left <= 0){ stopRev(); if(dr) dr.paint(); LA.toast(l('مقدار خصوصی پنهان شد', 'Private value hidden'), 'info'); } else { const i = $('#revInfo', api.el); if(i) i.textContent = l(`پنهان‌شدن خودکار تا ${n(rev.left)} ثانیه دیگر`, `Hides automatically in ${rev.left} s`); } }, 1000) };
          K.ev(`نمایش ${K.htype(h)} (${K.hname(h)})`, `${K.htype(h)} (${K.hname(h)}) revealed`, h.type === 'feature_priv' ? 'feature' : 'profile', K.hname(h), { secret: true, ic: 'eye' }); return api.paint();
        }
        if(b.dataset.cp){ if(!rev) return; return K.copy(secretVal(h), l('کپی شد؛ وضعیت تحویل تغییر نکرد', 'Copied; delivery status unchanged')); }
        if(b.dataset.cppub) return K.copy(publicVal(h), l('کپی شد', 'Copied'));
        if(b.dataset.note) return noteDlg(h, api);
        if(b.dataset.deliver){
          const r = await LA.dialog({ title: l('ثبت تحویل؟', 'Mark as delivered?'), icon: 'send', tone: 'warn', cls: 'modal--wide', dismiss: 'no', focus: '#dvNote', enter: undefined,
            body: `<p>${esc(l('این کار برگشت‌پذیر نیست. پس از ثبت، وضعیت قلم «تحویل‌شده» می‌شود و نسخه‌هایی که همه اقلامشان تحویل شده باشد «آماده تخصیص» می‌شوند. کپی‌کردن مقدار به‌تنهایی وضعیت را تغییر نمی‌دهد.', 'This cannot be undone. The item becomes “Delivered” and versions whose items are all delivered become “Ready to assign”. Copying the value alone does not change the status.'))}</p><div class="fg" style="margin-top:12px"><label class="field-label" for="dvNote">${esc(l('یادداشت (اختیاری)', 'Note (optional)'))}</label><div class="field"><textarea id="dvNote" rows="2"></textarea></div></div>`,
            actions: [{ label: l('ثبت تحویل', 'Mark delivered'), value: 'ok', kind: 'primary' }, { label: l('انصراف', 'Cancel'), value: 'no', kind: 'ghost' }] });
          if(r !== 'ok') return; const note = ($('#dvNote') || {}).value;
          const before = new Set(D.vers.filter(v => v.st === 'ready_assign').map(v => v.id));
          h.st = 'delivered'; h.at = 0; h.by = K.me(); if(note && note.trim()) h.notes.unshift({ by: K.me(), t: 0, text: note.trim() }); D.syncVersionState(); stopRev();
          const nowReady = D.vers.filter(v => v.st === 'ready_assign' && !before.has(v.id));
          K.ev(`ثبت تحویل ${K.htype(h)} (${K.hname(h)})`, `${K.htype(h)} (${K.hname(h)}) marked delivered`, h.type === 'feature_priv' ? 'feature' : 'profile', K.hname(h), { ic: 'send' });
          flash = nowReady.length ? { tone: 'ok', text: l(`همه اقلام ${nowReady.map(D.verName).join('، ')} تحویل شد؛ نسخه اکنون «آماده تخصیص» است.`, `All items of ${nowReady.map(D.verName).join(', ')} are delivered; the version is now “Ready to assign”.`) } : { tone: 'info', text: l('تحویل ثبت شد.', 'Delivery recorded.') };
          api.paint(); paintAll();
        }
      } });
  };
  const noteDlg = async (h, api) => {
    const r = await LA.dialog({ title: l('افزودن یادداشت', 'Add note'), icon: 'pencil', dismiss: 'no', focus: '#ntT', body: `<div class="fg"><label class="field-label" for="ntT">${esc(l('متن یادداشت', 'Note'))}</label><div class="field"><textarea id="ntT" rows="3"></textarea></div><div class="help help--error" id="ntE" hidden>${ic('alert')}<span>${esc(l('متن یادداشت را وارد کنید.', 'Enter the note text.'))}</span></div></div>`,
      validate: (v, m) => { if(v !== 'ok') return true; const ok = $('#ntT', m).value.trim().length > 0; $('#ntE', m).hidden = ok; return ok; }, actions: [{ label: l('ثبت یادداشت', 'Save note'), value: 'ok', kind: 'primary' }, { label: l('انصراف', 'Cancel'), value: 'no', kind: 'ghost' }] });
    if(r !== 'ok') return; const t = ($('#ntT') || { value: '' }).value.trim(); if(!t) return; h.notes.unshift({ by: K.me(), t: 0, text: t }); api.paint(); LA.toast(l('یادداشت ثبت شد', 'Note saved'));
  };
  ctx.signal.addEventListener('abort', () => { stopRev(); if(dr) dr.close(); });

  /* ---------- events ---------- */
  el.addEventListener('input', LA.debounce(e => { if(e.target.id !== 'hoQ') return; s.q = e.target.value; s.page = 1; table(); }, 180), { signal: ctx.signal });
  el.addEventListener('click', e => {
    if(e.target.closest('[data-fx]')){ flash = null; return $('#hoFlash').innerHTML = ''; }
    const b = e.target.closest('[data-fv],[data-clear],[data-pg],[data-open]');
    if(!b){ const r = e.target.closest('.cu-row[data-hid]'); if(r && !e.target.closest('a,button')) openDrawer(r.dataset.hid); return; }
    if(b.dataset.open) return openDrawer(b.dataset.open);
    if(b.dataset.pg){ if(!b.disabled){ s.page = +b.dataset.pg; table(); } return; }
    if(b.dataset.fv){ s.ver = b.dataset.fv; s.page = 1; return paintAll(); }
    if('clear' in b.dataset){ s = { q: '', ver: 'all', type: 'all', st: 'all', page: 1 }; return paintAll(); }
  }, { signal: ctx.signal });
};
})();
