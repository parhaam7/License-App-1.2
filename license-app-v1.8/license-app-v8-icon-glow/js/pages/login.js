/* ==========================================================================
   S01 — Sign-in. States: ready · loading · invalid · account-disabled · network-error ·
   sso-redirect · temp-password (first sign-in) → Overview.
   ========================================================================== */
(function(){
'use strict';
const D = LA.data, $ = LA.$, esc = LA.esc, ic = LA.icon, t = LA.t;
const L = LA.login = { mode:'login', banner:null, loading:false, sso:false, errs:{}, user:'', pass:'', np:'', rp:'', tempUser:null, touchedRepeat:false, show:{} };

const reset = () => Object.assign(L, { mode:'login', banner:null, loading:false, sso:false, errs:{}, user:'', pass:'', np:'', rp:'', tempUser:null, touchedRepeat:false, show:{} });

LA.login.mount = () => {
  reset();
  $('#app').innerHTML = `<div class="auth" id="auth">
    <div class="auth-tools rise" style="--i:0">
      <button class="btn glass" data-lg="lang" aria-label="${esc(t('acct.lang'))}">${ic('globe')}<span>${LA.L('English', 'فارسی')}</span></button>
      <button class="btn btn--icon glass" data-lg="theme" aria-label="${esc(t('acct.theme'))}"><span class="theme-ico">${ic('moon', 'i-moon')}${ic('sun', 'i-sun')}</span></button>
    </div>
    <main class="auth-wrap">
      <div class="auth-brand rise" style="--i:1"><span class="logo">${LA.logo()}</span><span>${esc(t('app.name'))}</span></div>
      <section class="auth-card card rise" style="--i:2" id="authcard" aria-live="polite"><div class="auth-inner" id="authinner"></div></section>
      <aside class="demo rise" style="--i:3" id="demo"></aside>
    </main></div>`;
  paint(); paintDemo();
  setTimeout(() => { const u = $('#lg-user'); if(u && !matchMedia('(pointer:coarse)').matches) u.focus({ preventScroll: true }); }, 500);
};

/* ---------- views ---------- */
function banner(){
  const b = L.banner; if(!b) return '';
  const tone = b.kind === 'net' ? 'warn' : 'bad', icn = b.kind === 'net' ? 'wifioff' : b.kind === 'disabled' ? 'lock' : 'alert';
  return `<div class="banner banner--${tone}" role="alert">${ic(icn)}<div><b>${esc(t('login.err.' + b.kind + '.t'))}</b> <span>${esc(t('login.err.' + b.kind))}</span>${b.kind === 'net' ? `<div><button class="link" data-lg="retry" type="button">${esc(t('login.retry'))}</button></div>` : ''}</div></div>`;
}
function pwField(id, label, key, extra = ''){
  const shown = L.show[id], err = extra.includes('err');
  return `<div class="fg"><label class="field-label" for="${id}">${esc(label)}</label>
    <div class="field ${err ? 'field--error' : ''}" ${L.loading || L.sso ? 'aria-disabled="true"' : ''}>
      <input id="${id}" type="${shown ? 'text' : 'password'}" dir="ltr" autocomplete="${id === 'lg-pass' ? 'current-password' : 'new-password'}" value="${esc(L[key])}" ${err ? 'aria-invalid="true"' : ''} ${L.loading || L.sso ? 'disabled' : ''} data-in="${key}">
      <button class="btn btn--ghost btn--icon" type="button" data-lg="eye" data-for="${id}" aria-label="${esc(t(shown ? 'pw.hide' : 'pw.show'))}" aria-pressed="${!!shown}">${ic(shown ? 'eyeoff' : 'eye')}</button>
    </div>`;
}
function loginView(){
  const busy = L.loading || L.sso, e = L.errs;
  return `<h1 class="auth-h">${esc(t('login.title'))}</h1><p class="auth-sub">${esc(t('login.sub'))}</p>
    ${banner()}
    <button class="btn btn--primary btn--lg btn--block ${L.sso ? 'busy' : ''}" type="button" data-lg="sso" ${L.loading ? 'disabled' : ''} ${L.sso ? 'aria-busy="true"' : ''}>${L.sso ? '<span class="spinner"></span>' + esc(t('login.sso.go')) : ic('shieldcheck') + esc(t('login.sso'))}</button>
    <div class="divider"><span>${esc(t('login.or'))}</span></div>
    <form id="lgform" novalidate class="auth-form">
      <div class="fg"><label class="field-label" for="lg-user">${esc(t('login.user'))}</label>
        <div class="field ${e.user ? 'field--error' : ''}" ${busy ? 'aria-disabled="true"' : ''}><input id="lg-user" type="text" dir="ltr" autocomplete="username" spellcheck="false" placeholder="name@example.local" value="${esc(L.user)}" data-in="user" ${e.user ? 'aria-invalid="true" aria-describedby="e-user"' : ''} ${busy ? 'disabled' : ''}></div>
        ${e.user ? `<p class="help help--error" id="e-user">${ic('alert')}<span>${esc(t('login.req'))}</span></p>` : ''}</div>
      ${pwField('lg-pass', t('login.pass'), 'pass', e.pass ? 'err' : '')}
        ${e.pass === 'req' ? `<p class="help help--error">${ic('alert')}<span>${esc(t('login.req'))}</span></p>` : e.pass === 'cleared' ? `<p class="help help--error">${ic('alert')}<span>${esc(t('login.pass.cleared'))}</span></p>` : `<p class="help">${esc(t('login.pass.help'))}</p>`}</div>
      <button class="btn btn--lg btn--block" type="submit" ${busy ? 'disabled' : ''}>${L.loading ? '<span class="spinner"></span>' + esc(t('login.loading')) : esc(t('login.submit'))}</button>
    </form>
    <div class="auth-rule"></div><p class="auth-note">${esc(t('login.note'))}</p>`;
}
function rules(){
  const n = L.np, ok1 = n.length >= 12, ok2 = n.length > 0 && n !== (L.tempUser ? L.tempUser.pw : '');
  const r = (ok, txt, id) => `<li class="rule ${ok ? 'ok' : ''}" id="${id}">${ic(ok ? 'checkc' : 'circle')}<span>${esc(txt)}</span></li>`;
  return r(ok1, t('temp.r.len'), 'r1') + r(ok2, t('temp.r.diff'), 'r2');
}
function tempView(){
  const busy = L.loading, mismatch = L.touchedRepeat && L.rp !== L.np;
  return `<button class="link back" type="button" data-lg="back">${ic('chevl', 'flip-rtl')}${esc(t('temp.back'))}</button>
    <h1 class="auth-h">${esc(t('temp.title'))}</h1><p class="auth-sub">${esc(t('temp.sub', { u: '' }))}<span class="mono">${esc(L.tempUser.email)}</span></p>
    <div class="banner banner--info" role="note">${ic('info')}<div>${esc(t('temp.note'))}</div></div>
    <form id="tpform" novalidate class="auth-form">
      ${pwField('tp-new', t('temp.new'), 'np', '')}<ul class="rules" id="rules">${rules()}</ul></div>
      ${pwField('tp-rep', t('temp.repeat'), 'rp', mismatch ? 'err' : '')}<p class="help help--error" id="mm" ${mismatch ? '' : 'hidden'}>${ic('alert')}<span>${esc(t('temp.mismatch'))}</span></p></div>
      <button class="btn btn--primary btn--lg btn--block" type="submit" ${busy ? 'disabled' : ''}>${busy ? '<span class="spinner"></span>' + esc(t('login.loading')) : esc(t('temp.save'))}</button>
    </form>`;
}

function paint(focus){
  const card = $('#authcard'), inner = $('#authinner'); if(!card) return;
  const h0 = card.offsetHeight; card.style.height = h0 + 'px';
  inner.classList.remove('swap'); inner.innerHTML = L.mode === 'temp' ? tempView() : loginView(); void inner.offsetWidth; inner.classList.add('swap');
  const h1 = inner.offsetHeight + 2 * parseFloat(getComputedStyle(card).paddingTop || 0);
  requestAnimationFrame(() => { card.style.height = h1 + 'px'; });
  clearTimeout(paint.tm); paint.tm = setTimeout(() => { card.style.height = ''; }, 560);
  if(focus){ const f = $(focus); if(f) f.focus({ preventScroll: true }); }
}
function paintDemo(){
  const d = $('#demo'); if(!d) return;
  const chips = [['s.ahmadi@example.local', 'role.manager', 'shieldcheck'], ['r.karimi@example.local', 'role.operations', 'list'], ['n.mousavi@example.local', 'role.marketing', 'users']];
  const extra = [['a.hosseini@example.local', LA.L('اولین ورود (رمز موقت)', 'First sign-in (temporary password)'), 'key'], ['old.user@example.local', LA.L('حساب غیرفعال', 'Disabled account'), 'lock']];
  const chip = (em, label, icn) => `<button class="demo-chip lit" type="button" data-lg="fill" data-em="${em}">${ic(icn)}<span><b>${esc(label)}</b><small class="mono">${esc(em)}</small></span></button>`;
  d.innerHTML = `<div class="demo-h"><b>${esc(t('login.demo'))}</b><span>${esc(t('login.demo.hint'))}</span></div><div class="demo-grid">
    ${chips.map(c => chip(c[0], t(c[1]), c[2])).join('')}${extra.map(c => chip(c[0], c[1], c[2])).join('')}
    <button class="demo-chip lit" type="button" data-lg="net" aria-pressed="${LA.state.sim.network}">${ic('wifioff')}<span><b>${esc(t('login.demo.net'))}</b><small>${LA.state.sim.network ? LA.L('فعال — ورود بعدی ناموفق می‌شود', 'Armed — next sign-in fails') : LA.L('برای شبیه‌سازی بزنید', 'Tap to simulate')}</small></span></button></div>`;
}

/* ---------- flows ---------- */
function signIn(user){
  LA.state.userId = user.id; LA.session.set('user', user.id); LA.state.forceLoading = true;
  const a = $('#auth'); if(a) a.classList.add('leaving');
  setTimeout(() => LA.go('/overview'), 380);
}
async function submitLocal(){
  if(L.loading || L.sso) return;
  const e = {}; if(!L.user.trim()) e.user = true; if(!L.pass) e.pass = 'req';
  L.errs = e; L.banner = null;
  if(e.user || e.pass){ paint(e.user ? '#lg-user' : '#lg-pass'); return; }
  L.loading = true; paint(); await LA.wait(1100); L.loading = false;
  if(LA.state.sim.network){ LA.state.sim.network = false; L.banner = { kind:'net' }; paint(); paintDemo(); return; }
  const u = D.userByLogin(L.user);
  if(!u || u.pw !== L.pass){ L.banner = { kind:'invalid' }; L.pass = ''; L.errs = { pass:'cleared' }; paint('#lg-pass'); shake(); return; }
  if(u.disabled){ L.banner = { kind:'disabled' }; L.errs = {}; paint(); shake(); return; }
  L.errs = {};
  if(u.temp){ L.mode = 'temp'; L.tempUser = u; L.np = ''; L.rp = ''; L.touchedRepeat = false; paint('#tp-new'); return; }
  signIn(u);
}
async function submitTemp(){
  if(L.loading) return;
  const ok = L.np.length >= 12 && L.np !== L.tempUser.pw && L.rp === L.np;
  if(!ok){ L.touchedRepeat = true; paint(L.np.length < 12 || L.np === L.tempUser.pw ? '#tp-new' : '#tp-rep'); return; }
  L.loading = true; paint(); await LA.wait(1000);
  D.users[L.tempUser.email].pw = L.np; delete D.users[L.tempUser.email].temp; LA.toast(t('temp.done'));
  signIn(D.userById(L.tempUser.id));
}
function shake(){ const c = $('#authcard'); if(!c) return; c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); }
async function sso(){
  if(L.loading || L.sso) return; L.sso = true; L.banner = null; L.errs = {}; paint(); await LA.wait(1700);
  if(!$('#auth')) return; signIn(D.userById(D.roleDemoUser.manager));
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-lg]'); if(!el || !$('#auth')) return; const a = el.dataset.lg;
  if(a === 'sso') sso();
  else if(a === 'lang') LA.setLang(LA.state.lang === 'fa' ? 'en' : 'fa');
  else if(a === 'theme') LA.setTheme(LA.state.theme === 'dark' ? 'light' : 'dark');
  else if(a === 'retry') submitLocal();
  else if(a === 'back'){ reset(); paint('#lg-user'); }
  else if(a === 'eye'){ const id = el.dataset.for, inp = $('#' + id); L.show[id] = !L.show[id]; const s = inp.selectionStart; inp.type = L.show[id] ? 'text' : 'password'; el.innerHTML = ic(L.show[id] ? 'eyeoff' : 'eye'); el.setAttribute('aria-pressed', !!L.show[id]); el.setAttribute('aria-label', t(L.show[id] ? 'pw.hide' : 'pw.show')); inp.focus(); try{ inp.setSelectionRange(s, s); }catch(_){} }
  else if(a === 'fill'){
    const u = D.users[el.dataset.em]; if(L.mode !== 'login'){ reset(); }
    L.banner = null; L.errs = {}; L.user = el.dataset.em; L.pass = u.pw; paint('#lg-pass'); $('#auth').scrollIntoView?.({ block: 'nearest' });
  }
  else if(a === 'net'){ LA.state.sim.network = !LA.state.sim.network; paintDemo(); }
});
document.addEventListener('input', e => {
  const inp = e.target.closest('[data-in]'); if(!inp || !$('#auth')) return; const k = inp.dataset.in; L[k] = inp.value;
  if(k === 'user' && L.errs.user){ L.errs.user = false; inp.closest('.field').classList.remove('field--error'); const h = $('#e-user'); if(h) h.remove(); inp.removeAttribute('aria-invalid'); }
  if(k === 'pass' && L.errs.pass){ L.errs.pass = false; inp.closest('.field').classList.remove('field--error'); inp.removeAttribute('aria-invalid'); const h = inp.closest('.fg').querySelector('.help--error'); if(h){ h.className = 'help'; h.innerHTML = esc(t('login.pass.help')); } }
  if(k === 'np' || k === 'rp'){
    $('#rules').innerHTML = rules();
    if(L.touchedRepeat || k === 'rp'){ L.touchedRepeat = true; const mm = L.rp !== L.np; $('#mm').hidden = !mm; $('#tp-rep').closest('.field').classList.toggle('field--error', mm); }
  }
});
document.addEventListener('submit', e => {
  if(!$('#auth')) return; e.preventDefault();
  if(e.target.id === 'lgform') submitLocal(); else if(e.target.id === 'tpform') submitTemp();
});
})();
