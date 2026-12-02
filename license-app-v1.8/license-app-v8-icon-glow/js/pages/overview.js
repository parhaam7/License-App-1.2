/* ==========================================================================
   S02 — Overview (manager · operations · marketing) with loading + empty states.
   ========================================================================== */
(function(){
'use strict';
const D = LA.data, esc = LA.esc, ic = LA.icon, t = LA.t;
const TONE = { bad:'bad', warn:'warn', attn:'attn', info:'info', ok:'ok', accent:'accent', neutral:'neutral' };

function time(x){ return x.t != null ? LA.agoFull(x.t) : x.date ? LA.pick(x.date) : ''; }

function skeleton(){
  return `<div class="ph-head"><div><span class="sk" style="width:150px;height:30px"></span><span class="sk" style="width:340px;height:14px;margin-top:12px"></span></div></div>
    <div class="stats">${[0, 1, 2, 3, 4].map(() => `<div class="stat stat--sk"><span class="sk" style="width:38px;height:38px;border-radius:12px"></span><span class="sk" style="width:60px;height:34px;margin-top:20px"></span><span class="sk" style="width:120px;height:13px;margin-top:10px"></span></div>`).join('')}</div>
    <div class="ov-cols"><div class="card"><div class="card-h"><span class="sk" style="width:160px;height:18px"></span></div>${[0, 1, 2, 3].map(() => `<div class="act-row" style="animation:none"><span class="sk" style="width:40px;height:40px;border-radius:50%"></span><div class="act-main" style="gap:8px;display:grid"><span class="sk" style="width:60%;height:14px"></span><span class="sk" style="width:80%;height:11px"></span></div><span class="sk" style="width:110px;height:26px;border-radius:13px"></span></div>`).join('')}</div>
    <div class="card"><div class="card-h"><span class="sk" style="width:120px;height:18px"></span></div>${[0, 1, 2, 3].map(() => `<div class="log-row" style="animation:none"><span class="sk" style="width:30px;height:30px;border-radius:50%"></span><div style="display:grid;gap:8px;flex:1"><span class="sk" style="height:13px"></span><span class="sk" style="width:50%;height:11px"></span></div></div>`).join('')}</div></div>`;
}

function content(){
  const u = LA.user(), role = u.role, d = D.overview[role], empty = LA.state.sim.empty;
  const stats = d.stats.map(s => empty && (s.tone === 'warn' || s.tone === 'bad') ? Object.assign({}, s, { n: 0 }) : s);
  const actions = empty ? [] : d.actions;
  const statHTML = stats.map((s, i) => { const label = LA.pick(s.l); return `<a class="stat lit" href="#${s.to}" style="--i:${i}" aria-label="${esc(label)}: ${LA.n(s.n)}">
      <span class="stat-top"><span class="stat-ic tone-${TONE[s.tone]}">${ic(s.ic)}</span><span class="stat-go">${ic('chevr', 'flip-rtl')}</span></span>
      <span class="stat-num" data-count="${s.n}">${LA.n(s.n)}</span><span class="stat-lbl">${esc(label)}</span></a>`; }).join('');

  const rows = actions.map((a, i) => `<div class="act-row" style="--i:${i}">
      <span class="act-ic tone-${TONE[a.tone]}">${ic(a.ic)}</span>
      <div class="act-main"><div class="act-title"><b>${esc(LA.pick(a.pre))}</b> ${a.cid ? `<a class="link" href="#/customers/${a.cid}"><bdi>${esc(a.cust)}</bdi></a>` : `<bdi>${esc(a.cust)}</bdi>`}${a.id ? ` ${LA.id(a.id)}` : ''}</div>
        <div class="act-meta">${esc(LA.pick(a.meta))}${time(a) ? ' · ' + esc(time(a)) : ''}</div></div>
      ${a.badge ? LA.badge(a.badge) : ''}
      ${LA.cap([{ icon: 'eye', label: LA.pick(a.cta), href: '#' + a.to }], 'act-cta')}</div>`).join('');

  const body = actions.length ? `<div class="act-list">${rows}</div><p class="card-foot">${esc(t('ov.limit'))}</p>`
    : `<div class="empty-state ov-empty"><div class="es-ic tone-ok">${ic('checkc')}</div><b>${esc(t('ov.empty'))}</b><p>${esc(t('ov.empty.sub'))}</p></div>`;

  const log = d.activity.map((a, i) => `<li class="log-row" style="--i:${i}"><span class="log-ic tone-${TONE[a.tone || 'neutral']}">${ic(a.ic)}</span>
      <div><p>${esc(LA.pick({ fa:a.fa, en:a.en }))}</p><small>${esc(LA.pick(a.by))} · ${esc(time(a))}</small></div></li>`).join('');

  return `<div class="ph-head"><div><h1>${esc(t('ov.title'))}</h1><p class="sub">${esc(t('ov.hello', { n: LA.pick(u.name) }))}</p></div><time class="date-chip">${esc(LA.today())}</time></div>
    <section class="stats" aria-label="${esc(t('ov.title'))}">${statHTML}</section>
    <div class="ov-cols">
      <section class="card ov-actions" aria-labelledby="ovh1"><header class="card-h"><h2 id="ovh1">${esc(t('ov.mine'))} <span class="card-n">(${LA.n(actions.length)})</span></h2><a class="link" href="#${d.primary.to}">${esc(LA.pick(d.primary.l))}</a></header>${body}</section>
      <aside class="card ov-log" aria-labelledby="ovh2"><header class="card-h"><h2 id="ovh2">${esc(t('ov.activity'))}</h2></header><ul class="log-list">${log}</ul>
        ${LA.role() !== 'marketing' ? `<a class="link log-all" href="#/activity">${esc(t('ov.activity.all'))}</a>` : `<a class="link log-all" href="#/allocations">${esc(LA.pick(d.primary.l))}</a>`}</aside>
    </div>`;
}

function countUp(root){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  LA.$$('.stat-num[data-count]', root).forEach((el, i) => {
    const to = +el.dataset.count; if(!to) return; const dur = 900, t0 = performance.now() + 120 + i * 70; el.textContent = LA.n(0);
    const step = now => { const p = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - Math.pow(1 - p, 4); el.textContent = LA.n(Math.round(to * e)); if(p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

LA.pages.overview = {
  render(){
    const key = 'seen.' + LA.state.userId, load = LA.state.forceLoading || !LA.session.get(key, false);
    this.loading = load; LA.state.forceLoading = false; LA.session.set(key, true);
    return load ? skeleton() : content();
  },
  mount(el){
    if(this.loading){
      const tok = this.tok = {}; setTimeout(() => {
        if(this.tok !== tok || !el.isConnected) return;
        el.classList.remove('enter'); el.innerHTML = content(); void el.offsetWidth;
        Array.from(el.children).forEach((c, i) => c.style.setProperty('--i', i)); el.classList.add('enter'); countUp(el);
      }, 900);
    } else countUp(el);
  }
};

/* ---------- placeholder for pages that arrive in later sections ---------- */
LA.pages.placeholder = {
  render(ctx){
    const key = ctx.name, role = LA.role(), allowed = D.canSee(role, key) || key === 'settings', label = key === 'settings' ? t('nav.settings') : t('nav.' + key);
    const item = D.nav.flatMap(g => g.items).find(i => i.k === key), icon = key === 'settings' ? 'sliders' : item ? item.ic : 'info';
    return `<div class="ph"><div class="card ph-card rise"><div class="ph-ic">${ic(allowed ? icon : 'lock')}</div>
      <h1>${esc(label)}</h1>
      <p>${esc(allowed ? t('ph.title') : t('ph.noaccess', { r: t('role.' + role) }))}</p>
      ${allowed ? `<p style="font-size:13px">${esc(t('ph.sub'))}</p>` : ''}
      <div class="ph-meta"><span class="badge">${esc(t('ph.route'))}: <span class="mono">${esc('#' + ctx.path)}</span></span><span class="badge badge--accent">${esc(t('role.' + role))}</span></div>
      <a class="btn btn--primary" href="#/overview">${ic('chevl', 'flip-rtl')}${esc(t('ph.back'))}</a></div></div>`;
  }
};
})();
