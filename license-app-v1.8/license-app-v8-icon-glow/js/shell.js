/* ==========================================================================
   App shell: sidebar, topbar, account/role menus, notifications, global search.
   ========================================================================== */
(function(){
'use strict';
const D = LA.data, $ = LA.$, $$ = LA.$$, esc = LA.esc, ic = LA.icon, t = LA.t;
const SH = LA.shell = {};

LA.user = () => D.userById(LA.state.userId);
LA.role = () => (LA.user() || {}).role;

/* date N days before "today" (1405/07/25 · 2026-10-17) */
LA.dateBack = days => {
  if(LA.cal() === 'jalali'){
    let y = 1405, m = 7, d = 25;
    for(let i = 0; i < days; i++){ d--; if(d < 1){ m--; if(m < 1){ m = 12; y--; } d = m <= 6 ? 31 : m <= 11 ? 30 : 29; } }
    return LA.n(`${y}/${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}`);
  }
  const dt = new Date(Date.UTC(2026, 9, 17 - days)); return dt.toISOString().slice(0, 10);
};
LA.agoFull = min => min >= 7 * 1440 ? LA.dateBack(Math.round(min / 1440)) : LA.ago(min);

/* ------------------------------------------------------------------ mount */
SH.mounted = false;
SH.mount = () => {
  const app = $('#app'); app.innerHTML = `
  <div class="shell" id="shell" data-collapsed="${LA.state.collapsed}" data-drawer="false">
    <div class="scrim" data-act="drawer-close"></div>
    <aside class="sidebar glass glass--panel" id="sidebar"></aside>
    <div class="main">
      <div class="edge" aria-hidden="true"></div>
      <header class="topbar" id="topbar"></header>
      <div class="scroll" id="scroll"><div class="page" id="page" tabindex="-1"></div></div>
    </div>
  </div>`;
  SH.mounted = true; SH.build();
};
SH.unmount = () => { SH.mounted = false; closeAll(); };

/* builds the role-dependent chrome (called on mount, role switch, language switch) */
SH.build = () => {
  const u = LA.user(), role = u.role, name = LA.pick(u.name), badges = D.badges[role] || {};
  const nav = D.nav.map(g => {
    const items = g.items.filter(i => i.roles.includes(role)); if(!items.length) return '';
    return `<div class="nav-group" role="group" aria-label="${esc(t('group.' + g.g))}"><div class="nav-label">${esc(t('group.' + g.g))}</div>` + items.map(i => {
      const b = badges[i.k], label = t('nav.' + i.k);
      return `<a class="nav-item" href="#/${i.k}" data-k="${i.k}" data-tip="${esc(label)}" data-tip-side="end" ${b ? `aria-label="${esc(label)}، ${LA.n(b.n)}"` : ''}>${ic(i.ic)}<span class="nav-txt">${esc(label)}</span>${b ? `<span class="count ${b.tone === 'warn' ? 'count--warn' : b.tone === 'attn' ? 'count--attn' : ''}">${LA.n(b.n)}</span>` : ''}</a>`;
    }).join('') + '</div>';
  }).join('');
  $('#sidebar').innerHTML = `
    <button class="sb-org" data-act="role-menu" aria-haspopup="menu" aria-label="${esc(t('sb.switch'))}">
      <span class="logo">${LA.logo()}</span>
      <span class="sb-org-txt"><b>${esc(t('app.name'))}</b><small>${esc(t('sb.sub', { r: t('role.' + role) }))}</small></span>
      <span class="sb-swap">${ic('swap')}</span>
    </button>
    <nav class="sb-nav" id="sbnav" aria-label="${esc(t('sb.main'))}"><span class="nav-ind" id="navind"></span>${nav}</nav>
    <div class="sb-foot">
      <button class="sb-user" data-act="acct-menu" aria-haspopup="menu" data-tip="${esc(name)}" data-tip-side="end">
        <span class="avatar">${esc(LA.initials(name))}</span>
        <span class="sb-user-txt"><b>${esc(name)}</b><small>${esc(t('role.' + role))}</small></span>
      </button>
      <button class="btn btn--ghost btn--icon sb-collapse" data-act="collapse" aria-label="${esc(t(LA.state.collapsed ? 'sb.expand' : 'sb.collapse'))}" data-tip="${esc(t(LA.state.collapsed ? 'sb.expand' : 'sb.collapse'))}">${ic('panel')}</button>
    </div>`;
  const ph = LA.pick(D.searchPlaceholder[role]);
  $('#topbar').innerHTML = `
    <div class="tb-start"><button class="btn btn--icon menu-btn glass" data-act="drawer-open" aria-label="${esc(t('sb.menu'))}" style="--h:var(--top-h)">${ic('panel')}</button>
    <nav class="crumbs" id="crumbs" aria-label="breadcrumb"></nav></div>
    <button class="search-pill glass lit" data-act="search" aria-label="${esc(ph)}" aria-keyshortcuts="Control+K Meta+K">${ic('search')}<span class="sp-txt">${esc(ph)}</span><kbd>${LA.kbd()}</kbd></button>
    <div class="tb-end"><button class="cap role-pill glass lit" data-act="role-menu" data-role="${role}" aria-haspopup="menu">${ic('shield')}<span>${esc(t('role.label', { r: t('role.' + role) }))}</span></button>
    <div class="cap cap-group glass">
      <span class="bell-wrap" id="bellwrap"><button class="btn btn--icon" data-act="notif" aria-haspopup="dialog" id="bellbtn">${ic('bell')}</button></span>
      <button class="btn btn--icon" data-act="theme" aria-label="${esc(t('acct.theme'))}"><span class="theme-ico">${ic('moon', 'i-moon')}${ic('sun', 'i-sun')}</span></button>
    </div></div>`;
  SH.bell(); SH.update(); SH.bar();
};

/* header: page title only after the page heading has scrolled away; header frame == content frame */
SH.bar = () => { const sc = $('#scroll'), tb = $('#topbar'); if(!sc || !tb) return; tb.classList.toggle('at-top', sc.scrollTop < 48); document.documentElement.style.setProperty('--sbw', (sc.offsetWidth - sc.clientWidth) + 'px'); if(!sc._bar){ sc._bar = 1; sc.addEventListener('scroll', SH.bar, { passive: true }); } };
window.addEventListener('resize', () => SH.bar());

/* route-dependent bits: active nav item, breadcrumb, indicator */
SH.update = () => {
  const r = LA.route(); let key = r.name || 'overview';
  $$('.nav-item').forEach(a => { if(a.dataset.k === key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const label = key === 'settings' ? t('nav.settings') : t('nav.' + key);
  const second = r.seg[1], pg = LA.pages[key]; let html = '';
  const cr = pg && pg.crumbs && D.canSee(LA.role(), key) ? pg.crumbs(r) : null;
  if(cr){
    html = cr.map((c, i) => (i ? ic('chevr', 'c-sep flip-rtl') : '') + (i === cr.length - 1 ? `<span aria-current="page" class="c-in ${c.mono ? 'mono' : ''}">${esc(c.l)}</span>` : `<a href="${c.h}" class="${c.mono ? 'mono' : ''}">${esc(c.l)}</a>`)).join('');
  } else if(second){
    const sec = second === 'new' ? t('crumb.new') : second;
    html = `<a href="#/${key}" class="c-in">${esc(label)}</a>${ic('chevr', 'c-sep flip-rtl')}<span aria-current="page" class="c-in ${second === 'new' ? '' : 'mono'}">${esc(sec)}</span>`;
  } else html = `<span aria-current="page" class="c-in">${esc(label)}</span>`;
  $('#crumbs').innerHTML = html;
  SH.indicator();
};
SH.indicator = (track) => {
  const ind = $('#navind'), cur = $('.nav-item[aria-current="page"]'); if(!ind) return;
  if(!cur){ ind.classList.remove('on'); return; }
  const place = () => { ind.style.height = cur.offsetHeight + 'px'; ind.style.transform = `translateY(${cur.offsetTop}px)`; };
  if(!ind.classList.contains('on')){ ind.style.transition = 'none'; place(); ind.offsetHeight; ind.style.transition = ''; ind.classList.add('on'); }
  else if(track){ ind.style.transition = 'none'; const t0 = performance.now(); const loop = () => { place(); if(performance.now() - t0 < track) requestAnimationFrame(loop); else ind.style.transition = ''; }; loop(); }
  else place();
};
window.addEventListener('resize', () => SH.indicator());

/* ---------------------------------------------------------- notifications */
const notifState = {};
function notifs(){
  const u = LA.user(), key = u.id; if(notifState[key]) return notifState[key];
  const tpl = D.notifTemplates[u.role] || [], total = D.notifTotals[u.role] || 0, items = tpl.map((x, i) => Object.assign({ id: 'n' + i, unread: !!x.u }, x));
  for(let i = items.length; i < total; i++){ const f = D.notifFiller[(i - tpl.length) % D.notifFiller.length]; items.push(Object.assign({ id:'n' + i, unread:false, t:60 * 24 * (55 + (i - tpl.length) * 3 + 2) }, f, { to: f.ref.startsWith('dev') ? '/devices/' + f.ref : '/allocations/' + f.ref })); }
  return notifState[key] = { items, shown: 3, total };
}
SH.bell = () => {
  const n = notifs(), c = n.items.filter(x => x.unread).length, w = $('#bellwrap'); if(!w) return;
  const old = $('.count', w); if(old) old.remove();
  if(c) w.insertAdjacentHTML('beforeend', `<span class="count" aria-hidden="true">${LA.n(c)}</span>`);
  $('#bellbtn').setAttribute('aria-label', t('notif.title') + (c ? ' — ' + t('notif.unread', { n: c }) : ''));
};
function notifHTML(){
  const n = notifs(), c = n.items.filter(x => x.unread).length, list = n.items.slice(0, n.shown);
  if(!n.total) return `<div class="notif-head"><h3>${esc(t('notif.title'))}</h3></div><div class="empty-state"><div class="es-ic">${ic('bell')}</div><b>${esc(t('notif.empty'))}</b><p>${esc(t('notif.empty.sub'))}</p></div>`;
  const rest = Math.min(3, n.total - n.shown);
  return `<div class="notif-head"><h3>${esc(t('notif.title'))}</h3><span class="nh-sub">${c ? esc(t('notif.unread', { n: c })) : ''}</span>
      ${c ? `<button class="btn btn--sm" data-act="notif-readall" data-autofocus>${esc(t('notif.markall'))}</button>` : ''}</div>
    <div class="notif-list" role="list">${list.map((x, i) => `<button class="notif-item lit" role="listitem" data-act="notif-open" data-id="${x.id}" data-unread="${x.unread}" style="--i:${i >= 3 ? i - 3 : i}">
        <span class="notif-ic">${ic(x.ic)}</span><span><span class="nt">${esc(LA.pick({ fa:x.fa, en:x.en }))}</span><span class="nm"><span>${esc(LA.agoFull(x.t))}</span><span>·</span><span class="mono">${esc(x.ref)}</span></span></span></button>`).join('')}</div>
    <div class="notif-foot"><span>${esc(t('notif.showing', { a: list.length, b: n.total }))}</span>${rest > 0 ? `<button class="btn btn--sm btn--ghost" data-act="notif-more">${esc(t('notif.more', { n: rest }))}</button>` : ''}</div>`;
}
function openNotif(anchor){
  if(LA.pop.isOpenFor(anchor)) return LA.pop.close();
  LA.pop.open({ anchor, align:'end', cls:'notif', role:'dialog', html:notifHTML(), focus:false });
}
function refreshNotif(keepScroll){
  const c = LA.pop.cur; if(!c || !c.el.classList.contains('notif')) return;
  const sc = $('.notif-list', c.el), top = sc ? sc.scrollTop : 0; c.el.innerHTML = notifHTML();
  const ns = $('.notif-list', c.el); if(ns && keepScroll) ns.scrollTop = top;
}

/* ------------------------------------------------------------------ menus */
function swHTML(on){ return `<span class="sw" data-on="${on}"><i></i></span>`; }
function acctMenu(anchor){
  if(LA.pop.isOpenFor(anchor)) return LA.pop.close();
  const u = LA.user(), name = LA.pick(u.name), s = LA.state;
  LA.pop.open({ anchor, side: s.collapsed ? 'end' : 'top', align:'start', cls:'acct', html: `
    <div class="menu-head"><span class="avatar">${esc(LA.initials(name))}</span><span><b>${esc(name)}</b><small class="mono" style="direction:ltr;display:block">${esc(u.email)}</small><small>${esc(t('acct.role', { r: t('role.' + u.role) }))}</small></span></div>
    <div class="menu-sep"></div>
    <a class="menu-item" role="menuitem" href="#/settings" data-act="pop-close">${ic('sliders')}<span class="mi-txt">${esc(t('acct.settings'))}</span></a>
    <div class="menu-sec">${esc(t('acct.lang'))}</div>
    <div class="seg" data-i="${s.lang === 'fa' ? 0 : 1}" role="group"><span class="seg-thumb"></span>
      <button data-act="lang" data-v="fa" aria-pressed="${s.lang === 'fa'}">فارسی</button><button data-act="lang" data-v="en" aria-pressed="${s.lang === 'en'}">English</button></div>
    <button class="menu-item" role="menuitemcheckbox" aria-checked="${s.solid}" data-act="solid">${ic('layers')}<span class="mi-txt">${esc(t('acct.solid'))}</span>${swHTML(s.solid)}</button>
    <div class="menu-sep"></div>
    <button class="menu-item menu-item--danger" role="menuitem" data-act="signout">${ic('logout', 'flip-rtl')}<span class="mi-txt">${esc(t('acct.signout'))}</span></button>`
  });
}
function roleMenu(anchor){
  if(LA.pop.isOpenFor(anchor)) return LA.pop.close();
  const cur = LA.role(), sim = LA.state.sim;
  LA.pop.open({ anchor, align: anchor.classList.contains('sb-org') ? 'start' : 'end', cls:'rolemenu', html: `
    <div class="menu-sec">${esc(t('role.menu.title'))}</div>
    ${['manager', 'operations', 'marketing'].map(r => { const u = D.userById(D.roleDemoUser[r]); return `<button class="menu-item" role="menuitemradio" aria-checked="${r === cur}" data-act="role" data-v="${r}">${ic(r === 'manager' ? 'shieldcheck' : r === 'operations' ? 'list' : 'users')}<span class="mi-txt">${esc(t('role.' + r))}<span class="mi-sub">${esc(LA.pick(u.name))}</span></span>${r === cur ? ic('check', 'mi-end') : ''}</button>`; }).join('')}
    <div class="menu-sep"></div><div class="menu-sec">${esc(t('acct.demo'))}</div>
    <button class="menu-item" role="menuitem" data-act="demo-loading">${ic('refresh')}<span class="mi-txt">${esc(t('demo.loading'))}</span></button>
    <button class="menu-item" role="menuitemcheckbox" aria-checked="${sim.empty}" data-act="demo-empty">${ic('inbox')}<span class="mi-txt">${esc(t('demo.empty'))}</span>${swHTML(sim.empty)}</button>
    <button class="menu-item" role="menuitemcheckbox" aria-checked="${!!sim.noCustomers}" data-act="demo-nocust">${ic('users')}<span class="mi-txt">${esc(t('demo.nocust'))}</span>${swHTML(!!sim.noCustomers)}</button>
    <button class="menu-item" role="menuitemcheckbox" aria-checked="${!!sim.conflict}" data-act="demo-conflict">${ic('refresh')}<span class="mi-txt">${esc(t('demo.conflict'))}</span>${swHTML(!!sim.conflict)}</button>
    <button class="menu-item" role="menuitemcheckbox" aria-checked="${sim.network}" data-act="demo-network">${ic('wifioff')}<span class="mi-txt">${esc(t('demo.network'))}</span>${swHTML(sim.network)}</button>`
  });
}
function closeAll(){ LA.pop.close(true); if(SP.open) SP.close(true); }

/* ----------------------------------------------------- global search (⌘K) */
const SP = SH.search = { open:false, q:'', sel:0, flat:[], expanded:{}, timer:0, loading:false };
const norm = s => String(s || '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/ي/g, 'ی').replace(/ك/g, 'ک').toLowerCase();
const recentKey = () => 'recent.' + LA.state.userId;
const recents = () => LA.prefs.get(recentKey(), null) || D.recentSearches.filter(r => D.searchKinds.find(k => k.k === r.kind).roles.includes(LA.role()));
function searchResults(q){
  const role = LA.role(), nq = norm(q), groups = [];
  D.searchKinds.forEach(k => {
    if(!k.roles.includes(role)) return;
    const rows = k.rows().filter(r => norm(`${r.id} ${r.title} ${r.sub || ''}`).includes(nq)); if(rows.length) groups.push({ k, rows });
  });
  return groups;
}
SP.openPalette = () => {
  if(SP.open) return; LA.pop.close(true);
  SP.open = true; SP.q = ''; SP.sel = 0; SP.expanded = {}; SP.prev = document.activeElement;
  const sc = document.createElement('div'); sc.className = 'scrim-layer'; sc.dataset.act = 'search-close';
  const p = document.createElement('div'); p.className = 'palette'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-label', t('search.ph.key'));
  p.innerHTML = `<div class="pal-in">${ic('search')}<input id="palq" type="text" autocomplete="off" spellcheck="false" placeholder="${esc(t('search.field'))}" aria-label="${esc(t('search.ph.key'))}" role="combobox" aria-expanded="true" aria-controls="palbody"><kbd>Esc</kbd></div>
    <div class="pal-body" id="palbody" role="listbox"></div>
    <div class="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> ${esc(t('search.hint.nav'))}</span><span><kbd>Enter</kbd> ${esc(t('search.hint.open'))}</span><span><kbd>Esc</kbd> ${esc(t('search.hint.close'))}</span><span class="pf-end" id="palcount"></span></div>`;
  layer().appendChild(sc); layer().appendChild(p); SP.el = p; SP.scrim = sc;
  const inp = $('#palq'); inp.focus();
  inp.addEventListener('input', () => { SP.q = inp.value; SP.sel = 0; SP.expanded = {}; clearTimeout(SP.timer); if(!SP.q.trim()){ SP.loading = false; paint(); return; } SP.loading = true; paint(); SP.timer = setTimeout(() => { SP.loading = false; paint(); }, 340); });
  inp.addEventListener('keydown', e => {
    if(e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); if(!SP.flat.length) return; SP.sel = (SP.sel + (e.key === 'ArrowDown' ? 1 : -1) + SP.flat.length) % SP.flat.length; mark(true); }
    else if(e.key === 'Enter'){ e.preventDefault(); const it = SP.flat[SP.sel]; if(it) choose(it); }
    else if(e.key === 'Escape'){ e.preventDefault(); SP.close(); }
  });
  p.addEventListener('keydown', e => { if(e.key === 'Tab'){ e.preventDefault(); inp.focus(); } });
  paint();
};
function layer(){ return $('#layer'); }
SP.close = silent => {
  if(!SP.open) return; SP.open = false; clearTimeout(SP.timer);
  const p = SP.el, s = SP.scrim; p.classList.add('out'); s.classList.add('out'); setTimeout(() => { p.remove(); s.remove(); }, 230);
  if(!silent && SP.prev && SP.prev.focus) SP.prev.focus({ preventScroll: true });
};
function rowHTML(it, i, q){
  return `<div class="pal-row" role="option" id="po${i}" data-idx="${i}" aria-selected="${i === SP.sel}" style="--i:${Math.min(i, 8)}"><span class="pal-ic">${ic(it.ic)}</span>
    <span class="pal-t"><b class="${it.mono ? 'mono' : ''}">${LA.mark(it.title, q)}</b>${it.sub ? `<small class="${it.subMono ? 'mono' : ''}">${LA.mark(it.sub, q)}</small>` : ''}</span>${it.st ? LA.badge(it.st) : ''}</div>`;
}
function paint(){
  const body = $('#palbody'), cnt = $('#palcount'); if(!body) return; const q = SP.q.trim(); SP.flat = [];
  if(!q){
    const rec = recents();
    body.innerHTML = rec.length ? `<div class="pal-grp">${esc(t('search.recent'))}<button class="btn btn--sm btn--ghost" data-act="search-clear">${esc(t('search.clear'))}</button></div>` +
      rec.map((r, i) => { SP.flat.push({ type:'recent', text:r.text }); return `<div class="pal-row" role="option" data-idx="${i}" aria-selected="${i === SP.sel}" style="--i:${i}"><span class="pal-ic">${ic('history')}</span><span class="pal-t"><b class="${r.mono ? 'mono' : ''}">${esc(r.text)}</b></span><span class="badge">${esc(LA.pick(r.tag))}</span></div>`; }).join('') + `<div class="pal-note">${esc(t('search.recent.note'))}</div>` : `<div class="pal-note">${esc(t('search.recent.note'))}</div>`;
    cnt.textContent = ''; return;
  }
  if(SP.loading){ body.innerHTML = `<div class="pal-grp">${esc(t('search.loading'))}</div><div class="pal-skel">` + [0, 1, 2, 3, 4].map(() => `<div class="pal-row"><span class="pal-ic sk"></span><span class="pal-t"><span class="sk" style="width:46%;height:13px"></span><span class="sk" style="width:72%;height:11px;margin-top:6px"></span></span></div>`).join('') + '</div>'; cnt.textContent = ''; return; }
  const groups = searchResults(q);
  if(!groups.length){ body.innerHTML = `<div class="pal-empty">${ic('search')}<b>${esc(t('search.none', { q }))}</b><span>${esc(t('search.none.sub'))}</span></div>`; cnt.textContent = ''; return; }
  let html = '', total = 0;
  groups.forEach(g => {
    total += g.rows.length; const open = SP.expanded[g.k.k], rows = open ? g.rows : g.rows.slice(0, 3);
    html += `<div class="pal-grp">${esc(LA.pick(g.k.g))} <span class="g-n">${LA.n(g.rows.length)}</span></div>`;
    rows.forEach(r => { const it = Object.assign({ ic:g.k.ic, type:'rec' }, r); const i = SP.flat.push(it) - 1; html += rowHTML(it, i, q); });
    if(!open && g.rows.length > 3) html += `<button class="btn btn--sm btn--ghost btn--accent-text" style="margin:2px 12px 4px" data-act="search-more" data-k="${g.k.k}">${esc(t('search.more', { n: g.rows.length - 3, g: LA.pick(g.k.g) }))}</button>`;
  });
  body.innerHTML = html; SP.sel = Math.min(SP.sel, SP.flat.length - 1);
  mark(); cnt.textContent = t('search.count', { n: total, k: groups.length });
}
function mark(scroll){
  $$('#palbody .pal-row[data-idx]').forEach(r => { const on = +r.dataset.idx === SP.sel; r.setAttribute('aria-selected', on); if(on && scroll) r.scrollIntoView({ block:'nearest' }); });
  const inp = $('#palq'); const cur = $('#palbody .pal-row[aria-selected="true"]'); if(inp && cur && cur.id) inp.setAttribute('aria-activedescendant', cur.id);
}
function choose(it){
  if(it.type === 'recent'){ const inp = $('#palq'); inp.value = it.text; SP.q = it.text; SP.sel = 0; SP.loading = true; paint(); clearTimeout(SP.timer); SP.timer = setTimeout(() => { SP.loading = false; paint(); }, 300); inp.focus(); return; }
  const q = SP.q.trim(); if(q){ const base = recents().filter(r => r.text !== it.title); base.unshift({ kind:'x', ic:it.ic, text:it.title, mono:!!it.mono, tag:{ fa:LA.pick(D.searchKinds.find(k => k.rows().some(r => r.to === it.to)).g), en:LA.pick(D.searchKinds.find(k => k.rows().some(r => r.to === it.to)).g) } }); LA.prefs.set(recentKey(), base.slice(0, 3)); }
  SP.close(true); LA.go(it.to);
}

/* -------------------------------------------------------------- actions */
SH.setCollapsed = c => {
  LA.state.collapsed = c; LA.prefs.set('collapsed', c); const sh = $('#shell'); sh.dataset.collapsed = c; sh.dataset.userExpanded = String(!c);
  const b = $('.sb-collapse'); b.setAttribute('aria-label', t(c ? 'sb.expand' : 'sb.collapse')); b.dataset.tip = t(c ? 'sb.expand' : 'sb.collapse');
  SH.indicator(620);
};
SH.switchRole = r => {
  const id = D.roleDemoUser[r]; if(id === LA.state.userId){ LA.pop.close(); return; }
  LA.pop.close(true); LA.state.userId = id; LA.session.set('user', id);
  LA.vt(() => { SH.build(); const k = LA.route().name; if(k && !D.canSee(r, k) && k !== 'settings') LA.go('/overview'); else LA.render(true); });
  LA.toast(t('role.switched', { r: t('role.' + r) }), 'info');
};
SH.signOut = () => { LA.pop.close(true); LA.state.userId = null; LA.session.del('user'); Object.keys(notifState).forEach(k => delete notifState[k]); LA.go('/login'); };

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if(!el) return; const a = el.dataset.act;
  switch(a){
    case 'collapse': SH.setCollapsed(!LA.state.collapsed); break;
    case 'drawer-open': { const sh = $('#shell'); sh.dataset.drawer = 'true'; break; }
    case 'drawer-close': $('#shell').dataset.drawer = 'false'; break;
    case 'theme': { const nxt = LA.state.theme === 'dark' ? 'light' : 'dark'; LA.setTheme(nxt); break; }
    case 'search': SP.openPalette(); break;
    case 'search-close': SP.close(); break;
    case 'search-clear': LA.prefs.set(recentKey(), []); SP.sel = 0; paint(); break;
    case 'search-more': SP.expanded[el.dataset.k] = true; paint(); break;
    case 'notif': openNotif(el); break;
    case 'notif-readall': notifs().items.forEach(x => x.unread = false); SH.bell(); refreshNotif(true); LA.toast(t('notif.read')); break;
    case 'notif-more': { const n = notifs(); n.shown = Math.min(n.total, n.shown + 3); refreshNotif(true); const l = $('.pop .notif-list'); if(l) setTimeout(() => l.scrollTo({ top: l.scrollHeight, behavior: 'smooth' }), 60); break; }
    case 'notif-open': { const n = notifs().items.find(x => x.id === el.dataset.id); if(n){ n.unread = false; SH.bell(); LA.pop.close(true); LA.go(n.to); } break; }
    case 'acct-menu': acctMenu(el); break;
    case 'role-menu': roleMenu(el); break;
    case 'role': SH.switchRole(el.dataset.v); break;
    case 'lang': LA.setLang(el.dataset.v); break;
    case 'solid': { LA.state.solid = !LA.state.solid; LA.prefs.set('solid', LA.state.solid); LA.applyPrefs(); el.setAttribute('aria-checked', LA.state.solid); $('.sw', el).dataset.on = LA.state.solid; break; }
    case 'signout': SH.signOut(); break;
    case 'pop-close': LA.pop.close(true); break;
    case 'demo-loading': LA.pop.close(true); LA.state.forceLoading = true; if(LA.route().name === 'overview') LA.render(true); else LA.go('/overview'); break;
    case 'demo-empty': { LA.state.sim.empty = !LA.state.sim.empty; el.setAttribute('aria-checked', LA.state.sim.empty); $('.sw', el).dataset.on = LA.state.sim.empty; if(LA.route().name === 'overview') setTimeout(() => LA.render(true), 220); break; }
    case 'demo-nocust': { LA.state.sim.noCustomers = !LA.state.sim.noCustomers; el.setAttribute('aria-checked', LA.state.sim.noCustomers); $('.sw', el).dataset.on = LA.state.sim.noCustomers; if(LA.route().name === 'customers' && !LA.route().seg[1]) setTimeout(() => LA.render(true), 220); break; }
    case 'demo-conflict': { LA.state.sim.conflict = !LA.state.sim.conflict; el.setAttribute('aria-checked', LA.state.sim.conflict); $('.sw', el).dataset.on = LA.state.sim.conflict; break; }
    case 'demo-network': { LA.state.sim.network = !LA.state.sim.network; el.setAttribute('aria-checked', LA.state.sim.network); $('.sw', el).dataset.on = LA.state.sim.network; break; }
  }
});
document.addEventListener('click', e => {
  const row = e.target.closest('.pal-row[data-idx]'); if(row && SP.open){ const it = SP.flat[+row.dataset.idx]; if(it) choose(it); }
  if(e.target.closest('.nav-item') && $('#shell')) $('#shell').dataset.drawer = 'false';
});
document.addEventListener('mousemove', e => { const row = e.target.closest && e.target.closest('.pal-row[data-idx]'); if(row && SP.open && +row.dataset.idx !== SP.sel){ SP.sel = +row.dataset.idx; mark(); } });
document.addEventListener('keydown', e => {
  if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && LA.user() && SH.mounted){ e.preventDefault(); SP.open ? SP.close() : SP.openPalette(); }
  else if(e.key === 'Escape' && $('#shell') && $('#shell').dataset.drawer === 'true') $('#shell').dataset.drawer = 'false';
});
})();
