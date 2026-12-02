/* Orchestrates auth ⇄ shell, page transitions, per-page event scopes and the unsaved-changes guard. */
(function(){
'use strict';
const $ = LA.$, D = LA.data;
let token = 0, view = null, lastHash = location.hash;

LA.render = async (force) => {
  const my = ++token; LA.applyPrefs();
  const r = LA.route(), signed = LA.state.userId && LA.user();
  if(!signed){
    LA.guard = null;
    if(r.path !== '/login'){ location.replace('#/login'); return; }
    if(view !== 'auth' || force){ LA.shell.unmount(); LA.login.mount(); view = 'auth'; lastHash = location.hash; }
    return;
  }
  /* unsaved-changes guard: restore the previous hash and let the page ask */
  if(!force && LA.guard && LA.guard.dirty() && location.hash !== lastHash){
    const target = location.hash; history.replaceState(null, '', lastHash); LA.guard.ask(target); return;
  }
  if(r.path === '/login' || r.path === '/'){ location.replace('#/overview'); return; }
  if(view !== 'shell'){ $('#app').innerHTML = ''; LA.shell.mount(); view = 'shell'; force = false; }
  else if(force) LA.shell.build();
  LA.shell.update();

  const page = $('#page'), scroller = $('#scroll'), name = r.name;
  const impl = LA.pages[name] && (D.canSee(LA.role(), name) || name === 'settings') ? LA.pages[name] : LA.pages.placeholder;
  const label = name === 'settings' ? LA.t('nav.settings') : LA.t('nav.' + name);
  document.title = `${label} · ${LA.t('app.name')}`;
  if(page.firstElementChild && !force){ page.classList.add('leave'); await LA.wait(150); if(my !== token) return; }
  if(page._ac) page._ac.abort(); page._ac = new AbortController();
  const ctx = Object.assign({}, r, { force: !!force, signal: page._ac.signal });
  lastHash = location.hash;
  page.className = 'page'; page.innerHTML = impl.render(ctx);
  Array.from(page.children).forEach((c, i) => c.style.setProperty('--i', i));
  void page.offsetWidth; page.classList.add('enter'); if(!force) scroller.scrollTop = 0; LA.shell.bar();
  if(impl.mount) impl.mount(page, ctx);
  if(!force) page.focus({ preventScroll: true });
};
/* keep lastHash in step with in-place query updates (history.replaceState) */
const rs = history.replaceState.bind(history); history.replaceState = function(a, b, u){ rs(a, b, u); if(typeof u === 'string' && u.startsWith('#')) lastHash = u; };

window.addEventListener('DOMContentLoaded', () => { LA.applyPrefs(); LA.render(); });
if(document.readyState !== 'loading'){ LA.applyPrefs(); LA.render(); }
})();
