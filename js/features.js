/* Game Plan v0.3 features: jobs map, pay ladder, skills passport, graduate stories,
   Game Plan card and open-day screen mode. */
(function(){
'use strict';
const {D, COLOURS, ORDER, WINDOWS, short, panel, openStrand, esc, strandMix, state, courseName} = window.YR;
const {J, openJob, CODE, STAGE, fmtDate, isOpen, textOn, SKILL_LIST, LEVELS4, LEVEL_DESC, modsFor} = window.YR2;
const M = window.MAPS;
const $ = s => document.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LINES = [...ORDER, 'wider'];
const SITE = (window.SITE_URL || location.href).split('#')[0].split('?')[0];
const store = {
  get(k, d){ try{ const v = localStorage.getItem('gameplan.' + k); return v ? JSON.parse(v) : d; }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem('gameplan.' + k, JSON.stringify(v)); }catch(e){} }
};
const k = n => '£' + (n >= 1000 ? Math.round(n/1000) + 'k' : n);

/* =========================================================
   1. Jobs map
   ========================================================= */
let mapView = 'uk', mapSet = J;
const proj = (p, lat, lon) => [(lon - p.lon0) * p.cos * p.k, (p.lat1 - lat) * p.k];
const LOCAL_BOX = {lat0:53.18, lat1:53.92, lon0:-2.45, lon1:-0.75};
const LOCAL_TOWNS = [['Rotherham', 53.43, -1.36], ['Barnsley', 53.55, -1.48], ['Doncaster', 53.52, -1.13], ['Leeds', 53.80, -1.55], ['Manchester', 53.48, -2.24], ['Chesterfield', 53.24, -1.42], ['Huddersfield', 53.65, -1.78]];
/* Zoom: zoomVB is the visible part of the main jobs map (null = the whole area).
   Dots are re-grouped at each zoom level, so crowded areas separate as you zoom in. */
let zoomVB = null;
const MAXZOOM = 12;
function baseVB(view){
  const p = view === 'world' ? M.P.world : M.P.uk;
  if(view !== 'local') return [0, 0, p.w, p.h];
  const [x0, y0] = proj(p, LOCAL_BOX.lat1, LOCAL_BOX.lon0), [x1, y1] = proj(p, LOCAL_BOX.lat0, LOCAL_BOX.lon1); return [x0, y0, x1 - x0, y1 - y0];
}
function clampVB(v){
  const b = baseVB(mapView); let [x, y, w] = v;
  w = Math.min(b[2], Math.max(b[2] / MAXZOOM, w)); const h = w * b[3] / b[2];
  x = Math.min(b[0] + b[2] - w, Math.max(b[0], x)); y = Math.min(b[1] + b[3] - h, Math.max(b[1], y));
  return w >= b[2] - 0.01 ? null : [x, y, w, h];
}
function zoomAt(f, cx, cy){
  const v = zoomVB || baseVB(mapView);
  if(cx === undefined){ cx = v[0] + v[2] / 2; cy = v[1] + v[3] / 2; }
  zoomVB = clampVB([cx - (cx - v[0]) / f, cy - (cy - v[1]) / f, v[2] / f]); drawMap();
}
function panBy(fx, fy){ const v = zoomVB; if(!v) return; zoomVB = clampVB([v[0] + v[2] * fx, v[1] + v[3] * fy, v[2]]); drawMap(); }
function drawMap(boxSel, view, set, noteSel, mini){
  const box = $(boxSel || '#jmap'); if(!box || !M) return;
  view = view || mapView; set = set || mapSet;
  const p = view === 'world' ? M.P.world : M.P.uk;
  const main = !mini && !boxSel;
  let vb = baseVB(view);
  if(main && zoomVB) vb = zoomVB;
  const zoomed = main && !!zoomVB;
  const zoom = p.w / vb[2], svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', vb.map(v => v.toFixed(1)).join(' ')); svg.setAttribute('role', 'img'); svg.setAttribute('class', 'v-' + view);
  const inBoxPt = (j, g) => { if(view !== 'world' && j.r === 'world') return false; if(view !== 'local' && !zoomed) return true; const [x, y] = proj(p, g[0], g[1]); return x >= vb[0] && x <= vb[0] + vb[2] && y >= vb[1] && y <= vb[1] + vb[3]; };
  const pts = []; set.forEach(j => (j.gs || (j.g ? [j.g] : [])).forEach(g => { if(inBoxPt(j, g)) pts.push({j, g}); }));
  const inView = [...new Set(pts.map(q => q.j))];
  svg.setAttribute('aria-label', `Map showing ${inView.length} jobs`);
  let h = view === 'world' ? `<path class="land" d="${M.world}"/>` : M.uk.map(c => `<path class="land${c.id === '372' ? ' ie' : ''}" d="${c.d}" style="stroke-width:${(0.7/zoom).toFixed(2)}"/>`).join('');
  const cell = (view === 'world' ? 9 : 7) / zoom;
  const cl = {};
  pts.forEach(({j, g}) => { const [x, y] = proj(p, g[0], g[1]); const key = Math.round(x/cell) + ',' + Math.round(y/cell); const c = (cl[key] = cl[key] || {x, y, jobs:[]}); if(!c.jobs.includes(j)) c.jobs.push(j); });
  const groups = Object.values(cl).sort((a, b) => b.jobs.length - a.jobs.length);
  const [sx, sy] = proj(p, 53.38, -1.47);
  if(view === 'local') LOCAL_TOWNS.forEach(([n, la, lo]) => { const [x, y] = proj(p, la, lo); h += `<text class="town" x="${x}" y="${y - 9/zoom}" style="font-size:${(11/zoom).toFixed(2)}px">${n}</text>`; });
  h += `<g class="home"><circle class="ring" cx="${sx}" cy="${sy}" r="${6/zoom}" style="stroke-width:${2/zoom}"/><circle class="ring r2" cx="${sx}" cy="${sy}" r="${6/zoom}" style="stroke-width:${2/zoom}"/></g>`;
  let nums = '';
  groups.forEach((g, i) => {
    const counts = {}; g.jobs.forEach(j => counts[j.s] = (counts[j.s] || 0) + 1);
    const main = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
    const r = Math.min(view === 'world' ? 13 : 16, (view === 'world' ? 3 : 3.4) + Math.sqrt(g.jobs.length) * 2.2) / zoom * (view === 'local' ? 1.1 : 1);
    const place = (g.jobs[0].l || '').split(/[,(]/)[0];
    h += `<circle class="jdot" data-i="${i}" cx="${g.x.toFixed(2)}" cy="${g.y.toFixed(2)}" r="${r.toFixed(2)}" fill="${COLOURS[main]}" style="stroke-width:${(1.5/zoom).toFixed(2)}"${mini ? '' : ` tabindex="0" role="button" aria-label="${g.jobs.length} job${g.jobs.length > 1 ? 's' : ''} near ${esc(place)}"`}><title>${esc(place)}: ${g.jobs.length}</title></circle>`;
    if(g.jobs.length > 1 && r * zoom >= 7) nums += `<text class="dn" x="${g.x}" y="${g.y + 3.5/zoom}" style="font-size:${(10/zoom).toFixed(2)}px" aria-hidden="true">${g.jobs.length}</text>`;
  });
  if(!mini) h += `<g class="homelbl"><circle cx="${sx}" cy="${sy}" r="${5/zoom}" style="stroke-width:${2/zoom}"/><text x="${sx + 10/zoom}" y="${sy + 4/zoom}" style="font-size:${(13/zoom).toFixed(2)}px;stroke-width:${4/zoom}px">Sheffield Hallam</text></g>`;
  h += nums;
  svg.innerHTML = h; box.innerHTML = ''; box.appendChild(svg);
  if(mini) return;
  if(main){ box.classList.toggle('zoomed', zoomed); const zl = $('#jzoomlvl'); if(zl) zl.textContent = zoomed ? `Zoomed in ${Math.round(baseVB(view)[2] / vb[2] * 10) / 10}×` : ''; const zo = $('#jzoom'); if(zo){ zo.querySelector('[data-z=out]').disabled = !zoomed; zo.querySelector('[data-z=reset]').disabled = !zoomed; zo.querySelector('[data-z=in]').disabled = baseVB(view)[2] / vb[2] >= MAXZOOM - 0.01; } }
  const open = g => g.jobs.length === 1 ? openJob(g.jobs[0]) : openPlace(g.jobs, main ? g : null);
  svg.querySelectorAll('.jdot').forEach(c => { const g = groups[+c.dataset.i]; c.onclick = () => open(g); c.onkeydown = e => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); open(g); } }; });
  const noGeo = set.filter(j => !j.g && !j.gs).length;
  if($(noteSel || '#jmapnote')) $(noteSel || '#jmapnote').textContent = `${inView.length} roles ${zoomed ? 'in this part of the map' : 'on this map'}.` + (noGeo ? ` ${noGeo} more are remote or nationwide, so they have no single place on the map.` : '') + ' Larger dots mean more roles; numbers show how many. Roles based at more than one site appear at each one. Zoom in to separate crowded areas.';
}
function openPlace(jobs, g){
  const place = (jobs[0].l || '').split(/[,(]/)[0];
  const h = (g ? `<p><button class="btn" id="jzoomhere">Zoom the map in here</button></p>` : '') + `<ul class="roles">${jobs.map((j, i) => `<li><button data-pj="${i}"><span class="dot" style="background:${COLOURS[j.s]}"></span><span class="t">${esc(j.t)}<span class="lvl">${esc(STAGE[j.st] || '')}</span></span><span class="pay"></span><span class="m">${esc(j.e)}${isOpen(j) ? '' : ' · closed, example'}</span></button></li>`).join('')}</ul>`;
  panel('#672146', `${jobs.length} roles`, `Near ${place}`, h);
  document.querySelectorAll('[data-pj]').forEach(b => b.onclick = () => openJob(jobs[+b.dataset.pj]));
  const zh = $('#jzoomhere'); if(zh) zh.onclick = () => { const v = zoomVB || baseVB(mapView); zoomVB = clampVB([g.x - v[2] / 6, g.y - v[3] / 6, v[2] / 3]); drawMap(); const c = $('#pclose'); if(c) c.click(); $('#jmap').focus(); };
}
/* Pointer, wheel and keyboard zoom for the main jobs map */
function setupZoom(){
  const box = $('#jmap'); if(!box || $('#jzoom')) return;
  box.insertAdjacentHTML('beforebegin', `<div class="jzoom" id="jzoom" role="group" aria-label="Map zoom"><button data-z="in"><span aria-hidden="true">+</span> Zoom in</button><button data-z="out"><span aria-hidden="true">−</span> Zoom out</button><button data-z="reset">Show whole map</button><span id="jzoomlvl" aria-live="polite"></span></div>`);
  $('#jzoom').querySelectorAll('button').forEach(b => b.onclick = () => { const z = b.dataset.z; if(z === 'in') zoomAt(2); else if(z === 'out') zoomAt(0.5); else { zoomVB = null; drawMap(); } });
  box.tabIndex = 0; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Jobs map. Use plus and minus to zoom, and the arrow keys to move around when zoomed in.');
  box.addEventListener('keydown', e => {
    if(e.target !== box) return;
    const k = e.key, mv = {ArrowLeft:[-.2, 0], ArrowRight:[.2, 0], ArrowUp:[0, -.2], ArrowDown:[0, .2]}[k];
    if(k === '+' || k === '=') zoomAt(2); else if(k === '-' || k === '_') zoomAt(0.5); else if(k === '0') { zoomVB = null; drawMap(); } else if(mv && zoomVB) panBy(mv[0], mv[1]); else return;
    e.preventDefault();
  });
  const pts = new Map(); let start = null, moved = false;
  const svgPt = (svg, cx, cy) => { const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal; return [v.x + (cx - r.left) / r.width * v.width, v.y + (cy - r.top) / r.height * v.height]; };
  const live = v => { const svg = box.querySelector('svg'); if(svg && v) svg.setAttribute('viewBox', v.map(n => n.toFixed(2)).join(' ')); };
  box.addEventListener('pointerdown', e => {
    pts.set(e.pointerId, [e.clientX, e.clientY]); moved = false;
    const svg = box.querySelector('svg'); if(!svg) return;
    const v = zoomVB || baseVB(mapView), r = svg.getBoundingClientRect();
    const ps = [...pts.values()];
    start = {v, r, ps: ps.map(q => q.slice()), d: ps.length > 1 ? Math.hypot(ps[0][0] - ps[1][0], ps[0][1] - ps[1][1]) : 0};
  });
  box.addEventListener('pointermove', e => {
    if(!pts.has(e.pointerId) || !start) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    const ps = [...pts.values()], s0 = start, u = s0.v[2] / s0.r.width;
    if(ps.length > 1 && s0.ps.length > 1){
      const d = Math.hypot(ps[0][0] - ps[1][0], ps[0][1] - ps[1][1]), f = d / (s0.d || d);
      const mx = (s0.ps[0][0] + s0.ps[1][0]) / 2, my = (s0.ps[0][1] + s0.ps[1][1]) / 2;
      const cx = s0.v[0] + (mx - s0.r.left) * u, cy = s0.v[1] + (my - s0.r.top) * u;
      const nv = clampVB([cx - (cx - s0.v[0]) / f, cy - (cy - s0.v[1]) / f, s0.v[2] / f]) || baseVB(mapView);
      moved = true; start.pending = nv; live(nv);
    } else if(zoomVB){
      const dx = (ps[0][0] - s0.ps[0][0]) * u, dy = (ps[0][1] - s0.ps[0][1]) * u;
      if(Math.abs(dx) + Math.abs(dy) > 3 * u){ moved = true; const nv = clampVB([s0.v[0] - dx, s0.v[1] - dy, s0.v[2]]); start.pending = nv; live(nv); try{ box.setPointerCapture(e.pointerId); }catch(_){} }
    }
  });
  const end = e => {
    if(!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
    if(start && start.pending !== undefined && pts.size === 0){ zoomVB = start.pending && start.pending[2] < baseVB(mapView)[2] - 0.01 ? clampVB(start.pending) : null; drawMap(); }
    if(pts.size === 0) start = null;
  };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  box.addEventListener('click', e => { if(moved){ e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  box.addEventListener('dblclick', e => { const svg = box.querySelector('svg'); if(!svg) return; const [x, y] = svgPt(svg, e.clientX, e.clientY); zoomAt(2, x, y); });
  box.addEventListener('wheel', e => { if(!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); const svg = box.querySelector('svg'); if(!svg) return; const [x, y] = svgPt(svg, e.clientX, e.clientY); zoomAt(e.deltaY < 0 ? 1.25 : 0.8, x, y); }, {passive:false});
}
function setupMap(){
  if(!$('#jview')) return;
  const tk = $('#tickets'), wrap = $('#jmapwrap');
  $('#jview').innerHTML = `<button aria-pressed="true" data-v="list"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="4" rx="1"/><rect x="3" y="10" width="18" height="4" rx="1"/><rect x="3" y="16" width="18" height="4" rx="1"/></svg>Job list</button><button aria-pressed="false" data-v="map"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>Jobs map: UK and world</button>`;
  $('#jview').querySelectorAll('button').forEach(b => b.onclick = () => {
    $('#jview').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    const map = b.dataset.v === 'map'; wrap.hidden = !map; tk.hidden = map; $('#jmore').parentElement.hidden = map;
    if(map){ const r = window.YR2.F.region, nv = r === 'world' ? 'world' : r === 'local' ? 'local' : 'uk'; if(nv !== mapView) zoomVB = null; mapView = nv; syncMapBtns(); drawMap(); }
  });
  setupZoom();
  $('#jmapview').querySelectorAll('button').forEach(b => b.onclick = () => { mapView = b.dataset.m; zoomVB = null; syncMapBtns(); window.YR2.setRegion(mapView === 'local' ? 'local' : mapView === 'world' ? 'world' : 'uk'); drawMap(); });
  if(new URLSearchParams(location.search).get('view') === 'map') setTimeout(() => $('#jview button[data-v=map]').click(), 0);
}
function syncMapBtns(){ $('#jmapview').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mapView)); }

/* =========================================================
   2. Pay ladder
   ========================================================= */
function parsePay(p){
  if(!p || /hour|per day|daily|a day|session|per week|weekly|\$|US\$|€|unpaid/i.test(p)) return null;
  const v = [...p.matchAll(/£\s?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s?(k\b)?/gi)].map(m => parseFloat(m[1].replace(/,/g, '')) * (m[2] ? 1000 : 1)).filter(n => n >= 15000 && n <= 250000);
  return v.length ? [Math.min(...v), Math.max(...v)] : null;
}
const MINPAY = 5;
const randomLine = () => { const ok = LINES.filter(l => l !== 'wider' && payData(l).filter(x => x.n >= MINPAY && x.lo).length >= 3); const pool = ok.length ? ok : ORDER; return pool[Math.floor(Math.random() * pool.length)]; };
const med = a => { if(!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m-1] + s[m]) / 2; };
const TOPJOB = /\b(head of|director|chief|ceo|professor|principal|general manager|national lead)\b/i;
const STEPS = [['early', 'Starting out', 'Starting'], ['mid', 'Building experience', 'Building'], ['lead', 'Leading', 'Leading'], ['top', 'Most senior roles', 'Most senior']];
const LEADJOB = /\b(senior|lead|manager|coordinator lead)\b/i;
const stepOfJob = j => j.cs ? j.cs : (TOPJOB.test(j.t) && j.st !== 'early' && j.st !== 'student') ? 'top' : j.st === 'senior' ? 'lead' : (j.st === 'mid' && LEADJOB.test(j.t)) ? 'lead' : j.st;
const stepOfRole = r => r.lvl === 'entry' ? 'early' : r.lvl === 'early-career' ? 'mid' : r.lvl === 'senior' ? (TOPJOB.test(r.t) ? 'top' : 'lead') : '';
function payData(s){
  const lineJobs = J.filter(j => j.s === s && j.st !== 'student');
  return STEPS.map(([st, label, short]) => {
    const jobsHere = lineJobs.filter(j => stepOfJob(j) === st);
    const fromJobs = jobsHere.map(j => ({j, v: parsePay(j.p)})).filter(x => x.v && x.v[1] <= x.v[0] * 2.2);
    const fromRoles = D.roles.filter(r => r.strand === s && stepOfRole(r) === st && r.sal && r.sal.lo > 1000 && !/self.?employed|freelance|private/i.test(r.t) && !(r.sal.hi && r.sal.hi > r.sal.lo * 2.2)).map(r => [r.sal.lo, r.sal.hi || r.sal.lo]);
    const all = [...fromJobs.map(x => x.v), ...fromRoles];
    return {st, label, short, n: all.length, count: jobsHere.length, share: lineJobs.length ? jobsHere.length / lineJobs.length : 0, lo: med(all.map(x => x[0])), hi: med(all.map(x => x[1])), max: all.length ? Math.max(...all.map(x => x[1])) : null,
      ex: (fromJobs.length ? fromJobs.sort((a, b) => b.v[1] - a.v[1]).map(x => x.j) : jobsHere).slice(0, 3)};
  });
}
window.YR_PAY = {payData, STEPS, MINPAY, parsePay, k}; // shared with js/reports.js
let payLine = (() => { const l = new URLSearchParams(location.search).get('line'); return (l && D.strands[l]) ? l : (window.YR2.quizTops()[0] || randomLine()); })();
function renderPay(){
  const box = $('#payladder'); if(!box) return;
  $('#paylines').innerHTML = LINES.map(s => `<button aria-pressed="${s === payLine}" data-l="${s}" style="--c:${COLOURS[s]}${s === payLine ? ';color:' + window.YR2.textOn(s) : ''}"><span class="dot" style="background:${COLOURS[s]}"></span>${esc(D.strands[s].name)}</button>`).join('');
  $('#paylines').querySelectorAll('button').forEach(b => b.onclick = () => { payLine = b.dataset.l; renderPay(); });
  const d = payData(payLine), c = COLOURS[payLine];
  const top = Math.max(60000, ...d.filter(x => x.n >= MINPAY && x.hi).map(x => x.hi));
  box.style.setProperty('--c', c);
  box.innerHTML = d.map((x, i) => {
    const ok = x.n >= MINPAY && x.lo;
    const hPct = ok ? Math.max(14, Math.min(100, x.hi / top * 100)) : 12;
    const range = ok ? (Math.round(x.lo/1000) === Math.round(x.hi/1000) ? k(x.lo) : `${k(x.lo)}–${k(x.hi)}`) : 'Not enough data yet';
    return `<div class="step" style="--h:${hPct}%;--d:${i * 140}ms">
      <div class="col${ok ? '' : ' none'}"><span class="amt">${range}</span></div>
      <h3>${x.label}</h3>
      <p class="n">${ok ? `Typical range from ${x.n} adverts and role profiles${x.max && x.max > x.hi * 1.1 ? `, up to ${k(x.max)}` : ''}` : 'More adverts are added every week'}</p>
      <div class="avail" title="${x.count} adverts"><span style="width:${Math.max(3, Math.round(x.share * 100))}%"></span></div>
      <p class="n">${x.count} of the adverts on this line (${Math.round(x.share * 100)}%)</p>
      ${x.ex.length ? `<ul>${x.ex.map(j => `<li><button data-pj="${J.indexOf(j)}">${esc(j.t)}</button></li>`).join('')}</ul>` : ''}</div>`; }).join('');
  $('#paynote').textContent = 'Pay rises as you progress, but there are fewer jobs at each step up: most adverts are for starting-out and building-experience roles. Many senior adverts say "competitive" rather than giving a figure, so top pay is often higher than shown.';
  box.querySelectorAll('[data-pj]').forEach(b => b.onclick = () => openJob(J[+b.dataset.pj]));
  box.classList.remove('grow'); void box.offsetWidth; box.classList.add('grow');
}

/* =========================================================
   3. Skills passport (kept on the student's device and in their own file)
   ========================================================= */
const STAMPS = [
  ['Work and placements', ['Year 2 placement', 'Sandwich placement year', 'Internship', 'Part-time job in sport', 'Volunteering with a club or charity', 'Work shadowing']],
  ['Kit bag: qualifications', ['First aid certificate', 'Coaching award', 'Gym instructor (Level 2)', 'Personal trainer (Level 3)', 'ITMMiF (football pitch-side)', 'ISAK anthropometry', 'DBS check', 'Safeguarding course', 'Analysis software (e.g. Sportscode, Hudl)']],
  ['Leadership and beyond', ['Team or society committee', 'Course rep', 'Student ambassador', 'Helped on a research project', 'Conference or CPD event', 'Study abroad', 'Started a business or side project']]
];
const SKILLS = SKILL_LIST, LEVEL = LEVELS4;
const SEASONS = ['Foundation Year', 'Year 1', 'Year 2', 'Placement year', 'Final year'].flatMap(y => ['pre-season review', 'mid-season review', 'end-of-season review'].map(r => `${y} ${r}`));
let pp = store.get('passport', null) || {v:2, name:'', line:'', line2:'', stamps:{}, skills:{}, checkins:[]};
if((pp.v || 1) < 2){ const m = [0, 1, 3, 4], up = o => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, m[v] ?? v]));
  pp.skills = up(pp.skills); pp.checkins = (pp.checkins || []).map(c => ({...c, skills: up(c.skills), avg: c.skills && Object.keys(c.skills).length ? Object.values(up(c.skills)).reduce((a, b) => a + b, 0) / Object.keys(c.skills).length : 0})); pp.v = 2; }
if(!pp.line){ const qt = window.YR2.quizTops(); if(qt[0]) pp.line = qt[0]; if(qt[1] && !pp.line2) pp.line2 = qt[1]; }
const savePP = () => store.set('passport', pp);
function lineProfile(s){
  const jobs = J.filter(j => j.s === s && j.sk), cnt = {}; jobs.forEach(j => j.sk.forEach(k => cnt[k] = (cnt[k] || 0) + 1));
  const mx = Math.max(1, ...Object.values(cnt));
  return {n: jobs.length, pct: Object.fromEntries(SKILLS.map(k => [k, jobs.length ? (cnt[k] || 0) / jobs.length : 0])), norm: Object.fromEntries(SKILLS.map(k => [k, (cnt[k] || 0) / mx]))};
}
function radarSVG(series){
  const N = SKILLS.length, R = 150, cx = 260, cy = 215, ang = i => -Math.PI/2 + i * 2*Math.PI/N;
  const pt = (i, v) => [cx + Math.cos(ang(i)) * R * v, cy + Math.sin(ang(i)) * R * v];
  let g = '';
  [1/3, 2/3, 1].forEach((v, k) => g += `<polygon class="rg" points="${SKILLS.map((_, i) => pt(i, v).join(',')).join(' ')}"/>`);
  SKILLS.forEach((s, i) => { const [x, y] = pt(i, 1); g += `<line class="ra" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/>`;
    const [lx, ly] = pt(i, 1.12), anchor = Math.abs(lx - cx) < 12 ? 'middle' : lx > cx ? 'start' : 'end';
    const words = s.split(' '), lines = []; words.forEach(w => { const l = lines[lines.length-1]; if(l && (l + ' ' + w).length <= 14) lines[lines.length-1] = l + ' ' + w; else lines.push(w); });
    g += `<text class="rl" x="${lx}" y="${ly - (lines.length - 1) * 6}" text-anchor="${anchor}">${lines.map((l, k) => `<tspan x="${lx}" dy="${k ? 12 : 0}">${esc(l)}</tspan>`).join('')}</text>`; });
  series.forEach(sr => { g += `<polygon class="rp ${sr.cls || ''}" style="--c:${sr.c}${sr.dash ? ';stroke:' + sr.c + ';stroke-dasharray:' + sr.dash : ''}" points="${SKILLS.map((s, i) => pt(i, Math.max(0.02, sr.v[s] || 0)).join(',')).join(' ')}"/>`; });
  return `<svg viewBox="0 0 520 440" class="radar" role="img" aria-label="Radar chart comparing your skills with your chosen career pathways">${g}</svg>`;
}
function renderPassport(){
  const box = $('#passport'); if(!box) return;
  const want = '', demand = '';
  const nStamps = Object.keys(pp.stamps).length;
  const lineSel = `<select id="ppline"><option value="">Choose a career pathway</option>${LINES.map(s => `<option value="${s}" ${pp.line === s ? 'selected' : ''}>${esc(D.strands[s].name)}</option>`).join('')}</select>`;
  // radar: the student's ratings against the skills profile of up to two career pathways (from real adverts)
  const mine = Object.fromEntries(SKILLS.map(s => [s, pp.skills[s] !== undefined ? (pp.skills[s] + 1) / 5 : 0]));
  const REV = [['#3d2a35','7 4'],['#8a7280','2 4'],['#b38a00','10 4 2 4'],['#1f5fa8','4 3']];
  if(!Array.isArray(window.ppShow)) window.ppShow = pp.checkins.length ? [pp.checkins.length - 1] : [];
  window.ppShow = window.ppShow.filter(i => i < pp.checkins.length).slice(-4);
  const shown = window.ppShow.map((i, k) => ({i, c: pp.checkins[i], col: REV[k][0], dash: REV[k][1]}));
  const revName = c => (c.label ? c.label[0].toUpperCase() + c.label.slice(1) : 'Review') + ' (' + fmtDate(c.d) + ')';
  const lines = [pp.line, pp.line2].filter((s, i, a) => s && a.indexOf(s) === i);
  const profs = Object.fromEntries(lines.map(s => [s, lineProfile(s)]));
  const series = lines.map(s => ({c: COLOURS[s], v: profs[s].norm, cls:'line'}));
  series.push({c:'#672146', v: mine, cls:'me'});
  shown.forEach(r => { const sk = r.c.skills || {}; series.push({c: r.col, dash: r.dash, v: Object.fromEntries(SKILLS.map(s => [s, sk[s] !== undefined ? (sk[s] + 1) / 5 : 0])), cls:'prev'}); });
  const rated = Object.keys(pp.skills).length;
  const key = `<ul class="rkey"><li><span class="sw me"></span>You now</li>${shown.map(r => `<li><span class="sw prev" style="border-color:${r.col}"></span>${esc(revName(r.c))}</li>`).join('')}${lines.map(s => `<li><span class="sw" style="--c:${COLOURS[s]}"></span>${esc(D.strands[s].name)}: what adverts ask for</li>`).join('')}</ul>`;
  // which lines your current skills already suit
  let best = '';
  if(rated >= 4){
    const sc = LINES.filter(s => s !== 'wider').map(s => { const p = lineProfile(s); const tot = SKILLS.reduce((a, k) => a + p.norm[k], 0) || 1; return [s, SKILLS.reduce((a, k) => a + Math.min(mine[k], p.norm[k]), 0) / tot]; }).sort((a, b) => b[1] - a[1]).slice(0, 3);
    best = `<h3>Your skills already suit</h3><ol class="best">${sc.map(([s, v]) => `<li style="--c:${COLOURS[s]}"><b>${esc(D.strands[s].name)}</b><span>${Math.round(v * 100)}% match</span><a href="jobs.html?line=${s}">See jobs</a></li>`).join('')}</ol>`;
  }
  // action plan: biggest gaps between what the chosen line asks for and the student's ratings
  let plan = '';
  if(pp.line){
    const p = profs[pp.line]; const gaps = SKILLS.map(s => [s, p.norm[s] - mine[s]]).filter(x => x[1] > 0.2).sort((a, b) => b[1] - a[1]).slice(0, 3);
    if(gaps.length) plan = `<h3>Your action plan for ${esc(D.strands[pp.line].name)}</h3><ol class="plan">${gaps.map(([s]) => { const mods = modsFor(s); return `<li><b>${esc(s)}</b> appears in ${Math.round(p.pct[s] * 100)}% of adverts on this line${pp.skills[s] === undefined ? ' and you haven\'t rated it yet' : `, and you rated yourself ${pp.skills[s] + 1}/5 (${LEVEL[pp.skills[s]]})`}. ${mods.length ? `Electives that build it: ${mods.slice(0, 3).map(m => esc(short(m))).join(', ')}.` : 'Build it through placements, volunteering and your project.'}</li>`; }).join('')}</ol>`;
  }
  const lineSel2 = `<select id="ppline2"><option value="">None</option>${LINES.map(s => `<option value="${s}" ${pp.line2 === s ? 'selected' : ''}>${esc(D.strands[s].name)}</option>`).join('')}</select>`;
  const radar = `<div class="radarwrap">${radarSVG(series)}${key}${rated < 3 ? '<p class="pp-note">Rate your skills below and your shape appears here.</p>' : ''}</div>`;
  const leads = `<h3>What your passport leads to</h3><ul class="leads">
    <li><b>A clear picture.</b> Your radar shows how your skills compare with what employers on your chosen lines ask for.</li>
    <li><b>An action plan.</b> It points you to the electives, experiences and qualifications that close the gaps.</li>
    <li><b>Evidence for applications.</b> Your stamps and check-ins give you real examples for CVs, placement and job applications, interviews and personal tutor meetings.</li>
    <li><b>Progress over time.</b> Save a season review at the start, middle and end of each year (pre-season, mid-season and end of season) to see your shape grow from Year 1 to graduation.</li></ul>`;
  box.innerHTML = `
  <div class="pp-book">
    <div class="pp-cover">
      <img src="img/sspa-white.png" alt="Sheffield Hallam University, School of Sport and Physical Activity" width="220" height="56">
      <p class="pp-title">Skills passport</p>
      <label class="pp-field">Your name (stays on your device)<input id="ppname" value="${esc(pp.name)}" autocomplete="off"></label>
      <label class="pp-field">Career pathway you're aiming for${lineSel}</label>
      <label class="pp-field">Also interested in${lineSel2}</label>
      <p class="pp-count"><b>${nStamps}</b> stamp${nStamps === 1 ? '' : 's'} collected</p>
    </div>
    <div class="pp-pages">
      <h2 class="sr-only">Your passport pages</h2>
      ${STAMPS.map(([g, items]) => `<h3>${g}</h3><div class="stamps">${items.map((it, i) => { const on = pp.stamps[it]; const rot = ((it.length * 37) % 15) - 7;
        return `<button class="stamp${on ? ' on' : ''}" aria-pressed="${!!on}" data-st="${esc(it)}" style="--rot:${rot}deg"><span class="ring"><span class="lbl">${esc(it)}</span>${on ? `<span class="date">${esc(fmtDate(on))}</span>` : ''}</span></button>`; }).join('')}</div>`).join('')}
      <h3>Your skills shape</h3>${radar}${pp.checkins.length ? `<div class="revpick"><h4>Compare with your season reviews</h4><p class="gfnote">Tick up to four reviews to show them on the chart as outlines.</p><ul class="checkins">${pp.checkins.map((c, i) => ({c, i})).reverse().map(({c, i}) => `<li><label><input type="checkbox" data-rv="${i}" ${window.ppShow.includes(i) ? 'checked' : ''}> <b>${esc(revName(c))}</b></label> ${c.stamps} stamps · skills average ${(c.avg + 1).toFixed(1)} out of 5${c.line ? ` · aiming for ${esc(D.strands[c.line] ? D.strands[c.line].name : c.line)}` : ''} <button class="linkbtn" data-rvdel="${i}" aria-label="Delete ${esc(revName(c))}">Delete</button></li>`).join('')}</ul></div>` : ''}${best}${plan}
      <h3>Rate your skills right now</h3>
      <ol class="lvkey">${LEVEL.map((l, i) => `<li><b>${i + 1} ${l}</b><span>${LEVEL_DESC[i]}</span></li>`).join('')}</ol>
      <div class="skills">${SKILLS.map(sk => `<div class="sk"><span>${esc(sk)}</span><div class="lv" role="group" aria-label="${esc(sk)}">${LEVEL.map((l, i) => `<button aria-pressed="${pp.skills[sk] === i}" data-sk="${esc(sk)}" data-lv="${i}" title="${i + 1}: ${l}. ${LEVEL_DESC[i]}"><b>${i + 1}</b><span class="w"> ${l}</span></button>`).join('')}</div></div>`).join('')}</div>
      <div class="pp-actions">
        <label class="seasonsel">This check-in is my<select id="ppseason">${SEASONS.map(x => `<option>${x}</option>`).join('')}</select></label>
        <button class="btn" id="ppcheck">Save my season review</button>
        <button class="btn ghost" id="ppdown">Download my passport file</button>
        <label class="btn ghost" for="ppup">Open a passport file</label><input type="file" id="ppup" accept=".json,application/json" hidden>
        <button class="linkbtn" id="ppclear">Clear my passport from this device</button>
      </div>
      <p class="ppmsg" role="status" aria-live="polite">${window.ppMsg ? esc(window.ppMsg) : ''}</p>
      <div class="pp-note"><b>Where is my passport kept?</b> Only in this web browser on this device. It saves automatically as you go, and nothing is sent to Sheffield Hallam or anyone else. It will be lost if you clear your browser data, use a shared or private-browsing computer, or switch device. To keep it safe, use <b>Download my passport file</b> now and then, and <b>Open a passport file</b> to carry on from any device.</div>
      <p class="pp-crq">At each season review, also update your <a href="https://unihub.shu.ac.uk/students/workflows/detail/182" target="_blank" rel="noopener">Career Readiness Questionnaire on UniHub</a>. Unlike this passport, it is shared with the University, so Employability Advisers can send you advice that fits where you are.</p>
      ${leads}
      <p><button class="btn ghost" id="ppprint">Print or save as PDF</button></p>
      
      
    </div>
  </div>`;
  $('#ppname').oninput = e => { pp.name = e.target.value.slice(0, 40); savePP(); };
  $('#ppline').onchange = e => { pp.line = e.target.value; savePP(); renderPassport(); };
  $('#ppline2').onchange = e => { pp.line2 = e.target.value; savePP(); renderPassport(); };
  $('#ppprint').onclick = () => print();
  $('#ppclear').onclick = () => { if(!$('#ppclear').dataset.sure){ $('#ppclear').dataset.sure = 1; $('#ppclear').textContent = 'Tap again to clear. Download your file first if you want to keep it.'; return; } try{ localStorage.removeItem('gameplan.passport'); }catch(e){} pp = {v:2, name:'', line:'', line2:'', stamps:{}, skills:{}, checkins:[]}; renderPassport(); alertBox('Your passport has been cleared from this device.'); };
  box.querySelectorAll('.stamp').forEach(b => b.onclick = () => { const it = b.dataset.st; if(pp.stamps[it]) delete pp.stamps[it]; else pp.stamps[it] = new Date().toISOString().slice(0, 10); savePP(); renderPassport();
    const nb = box.querySelector(`.stamp[data-st="${CSS.escape(it)}"]`); if(nb && pp.stamps[it] && !reduce) nb.classList.add('thud'); if(nb) nb.focus(); });
  box.querySelectorAll('[data-sk]').forEach(b => b.onclick = () => { pp.skills[b.dataset.sk] = +b.dataset.lv; savePP(); renderPassport(); });
  $('#ppcheck').onclick = () => { const vals = SKILLS.map(s => pp.skills[s]).filter(v => v !== undefined);
    pp.checkins.push({label: $('#ppseason').value, d: new Date().toISOString().slice(0, 10), stamps: Object.keys(pp.stamps).length, avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0, line: pp.line, skills: {...pp.skills}}); savePP();
    const n = pp.checkins.length; window.ppShow = n > 1 ? [n - 2] : []; window.ppMsg = `Saved your ${$('#ppseason').value} in this browser. Your previous review is now shown on the chart. Download your passport file to keep a copy.`; renderPassport(); window.ppMsg = ''; };
  box.querySelectorAll('[data-rv]').forEach(b => b.onchange = () => { const i = +b.dataset.rv; window.ppShow = b.checked ? [...window.ppShow, i].slice(-4) : window.ppShow.filter(x => x !== i); renderPassport(); });
  box.querySelectorAll('[data-rvdel]').forEach(b => b.onclick = () => { if(!b.dataset.sure){ b.dataset.sure = 1; b.textContent = 'Tap again to delete'; return; } const i = +b.dataset.rvdel; pp.checkins.splice(i, 1); window.ppShow = window.ppShow.filter(x => x !== i).map(x => x > i ? x - 1 : x); savePP(); renderPassport(); });
  $('#ppdown').onclick = () => { const blob = new Blob([JSON.stringify(pp, null, 1)], {type:'application/json'}); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `game-plan-passport-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  $('#ppup').onchange = e => { const f = e.target.files[0]; if(!f) return; const r = new FileReader(); r.onload = () => { try{ const d = JSON.parse(r.result); if(!d || typeof d.stamps !== 'object') throw 0; pp = {v: d.v || 1, name:String(d.name || '').slice(0, 40), line: LINES.includes(d.line) ? d.line : '', line2: LINES.includes(d.line2) ? d.line2 : '', stamps:d.stamps || {}, skills:d.skills || {}, checkins:Array.isArray(d.checkins) ? d.checkins : []}; savePP(); renderPassport(); }catch(err){ alertBox('That file is not a Game Plan passport. Choose the .json file you downloaded from this page.'); } }; r.readAsText(f); };
}
function alertBox(msg){ const n = document.createElement('div'); n.className = 'toast'; n.textContent = msg; document.body.appendChild(n); setTimeout(() => n.remove(), 4200); }

/* =========================================================
   4. Graduate stories
   ========================================================= */
function lineName(k){ try{ return (D.strands[k] && D.strands[k].name) || ''; }catch(e){ return ''; } }
function renderStories(){
  const box = $('#stories'); if(!box) return;
  const S = (window.STORIES || []).filter(s => s.consent);
  if(!S.length){
    const EX = [
      {line:'perf', role:'Job title now', employer:'Employer', course:'Sport and Exercise Science', route:['Year 2: Testing and Analysis', 'Placement with a local club', 'Final year: Programming and Prescription of Training', 'First job: graduate sport scientist']},
      {line:'clinical', role:'Job title now', employer:'Employer', course:'Sport, Exercise and Health', route:['Year 2: Exercise Prescription for the Prevention of Disease', 'Volunteering on a health project', 'MSc at Hallam', 'First job: exercise referral officer']},
      {line:'business', role:'Job title now', employer:'Employer', course:'Sport Business Management', route:['Year 2: Event Management', 'Sandwich placement year', 'Final year: Major Sport Events', 'First job: events coordinator']}
    ];
    box.innerHTML = `<p class="st-intro">Real stories from Hallam sport graduates are on their way. Here's how they'll look: each one follows a graduate's route from their course and electives to where they work now.</p>
      <div class="st-rail">${EX.map((s, i) => `<button class="st-card example" data-ex="${i}" style="--c:${COLOURS[s.line]}"><span class="st-badge">Example layout</span><span class="st-q">"A short quote about their time at Hallam and their advice to new students."</span><span class="st-who"><b>${esc(s.role)}</b>${esc(s.employer)}</span><span class="st-c">${esc(s.course)}, graduated 20XX · ${esc(lineName(s.line))}</span><span class="st-route">${s.route.map(r => `<span>${esc(r)}</span>`).join('')}</span></button>`).join('')}</div>
      <p class="st-note">These are illustrations of the layout, not real graduates. Real stories are published only with the graduate's consent. Graduates choose whether to show their name and photo.${window.STORY_FORM_URL ? ` <a href="${esc(window.STORY_FORM_URL)}" target="_blank" rel="noopener">Hallam graduate? Share your route</a>` : ''}</p>`;
    box.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { const s = EX[+b.dataset.ex];
      panel(COLOURS[s.line], 'Example layout, not a real graduate', s.role, `<p><b>${esc(s.course)}</b>, graduated 20XX. Career pathway: ${esc(lineName(s.line))}</p><p class="st-big">"A short quote about their time at Hallam and their advice to new students."</p><h3>Now</h3><p>${esc(s.role)}, ${esc(s.employer)}</p><h3>Their route (modules as they were at the time)</h3><ol class="stops" style="--c:${COLOURS[s.line]}">${s.route.map(r => `<li>${esc(r)}</li>`).join('')}</ol><h3>Their advice</h3><p>What they wish they'd known in their first year.</p><div class="note">This shows how graduate stories will look. Real stories will be added with graduates' consent.</div>`); });
    return;
  }
  box.innerHTML = `<div class="st-rail">${S.map((s, i) => `<button class="st-card" data-i="${i}" style="--c:${COLOURS[s.line] || '#672146'}">${s.photo && s.showPhoto ? `<img class="st-ph" src="${esc(s.photo)}" alt="" loading="lazy">` : ''}<span class="st-q">“${esc(s.quote)}”</span><span class="st-who"><b>${s.name && s.showName ? esc(s.name) + ', ' : ''}${esc(s.role)}</b>${esc(s.employer)}</span><span class="st-c">${esc(s.course)}${s.year ? ', graduated ' + esc(s.year) : ''} · ${esc(lineName(s.line))}</span></button>`).join('')}</div>`;
  box.querySelectorAll('.st-card').forEach(b => b.onclick = () => { const s = S[+b.dataset.i];
    panel(COLOURS[s.line] || '#672146', `${s.course} graduate${s.year ? ', ' + s.year : ''}`, (s.name && s.showName ? s.name + ', ' : '') + s.role, `${s.photo && s.showPhoto ? `<img class="st-photo" src="${esc(s.photo)}" alt="">` : ''}<p>Career pathway: ${esc(lineName(s.line))}</p><p class="st-big">“${esc(s.quote)}”</p><h3>Now</h3><p>${esc(s.role)}, ${esc(s.employer)}${s.location ? ', ' + esc(s.location) : ''}</p>${s.electives ? `<h3>Electives they chose${s.year ? ' (graduated ' + esc(s.year) + ')' : ''}</h3><ul class="plain">${s.electives.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}${s.route ? `<h3>Their route</h3><ol class="plain">${s.route.map(e => `<li>${esc(e)}</li>`).join('')}</ol>` : ''}${s.tip ? `<h3>Their advice</h3><p>${esc(s.tip)}</p>` : ''}`); });
}

/* =========================================================
   5. Game Plan card
   ========================================================= */
const logo = new Image(); logo.src = 'img/sspa-white.png';
function pickDestination(s){
  const pool = J.filter(j => j.s === s && j.t.length < 46 && (j.st === 'early' || j.st === 'mid'));
  const pref = pool.filter(j => j.r === 'local').concat(pool.filter(j => j.r === 'uk'));
  return pref[Math.floor(Math.random() * Math.min(pref.length, 12))] || pool[0];
}
let cardState = null;
function card(line){
  const st = state();
  const s = line || window.YR2.quizTop() || strandMix()[0] || 'perf';
  const sig = D.strands[s].routes ? (D.strands[s].routes[st.course] || {}) : {};
  const stops = WINDOWS.map(([w, a]) => ({w, a, m: st.route[w] || (sig[w] || [])[0] || ''}));
  cardState = {s, stops, dest: pickDestination(s), name: pp.name || ''};
  const dlg = $('#cardDlg');
  dlg.querySelector('#cardName').value = cardState.name;
  dlg.querySelector('#cardLine').innerHTML = LINES.map(x => `<option value="${x}" ${x === s ? 'selected' : ''}>${esc(D.strands[x].name)}</option>`).join('');
  dlg.hidden = false; document.body.classList.add('noscroll'); dlg.querySelector('#cardClose').focus();
  drawCard();
}
function wrapText(ctx, text, max){ const words = text.split(' '), lines = ['']; words.forEach(w => { const t = (lines[lines.length-1] + ' ' + w).trim(); if(ctx.measureText(t).width > max && lines[lines.length-1]) lines.push(w); else lines[lines.length-1] = t; }); return lines; }
async function drawCard(){
  try{ await document.fonts.ready; }catch(e){}
  const cv = $('#cardCanvas'), ctx = cv.getContext('2d'), W = 1080, H = 1350, {s, stops, dest, name} = cardState, c = COLOURS[s];
  cv.width = W; cv.height = H;
  const F = (wt, px) => `${wt} ${px}px Archivo, "Arial Narrow", Arial, sans-serif`;
  try{ ctx.fontStretch = 'expanded'; }catch(e){}
  ctx.fillStyle = '#672146'; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W*.85, H*.95, 10, W*.85, H*.95, W*.9); g.addColorStop(0, 'rgba(227,28,121,.55)'); g.addColorStop(1, 'rgba(227,28,121,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // pitch markings, faint
  ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 4; ctx.strokeRect(60, 60, W-120, H-120); ctx.beginPath(); ctx.arc(W/2, H-60, 170, Math.PI, 0); ctx.stroke();
  if(logo.complete && logo.naturalWidth) ctx.drawImage(logo, 80, 86, 380, 380 * logo.naturalHeight / logo.naturalWidth);
  ctx.fillStyle = '#fff'; ctx.font = F(900, 128); ctx.textBaseline = 'alphabetic';
  ctx.fillText('MY GAME', 80, 330); ctx.fillText('PLAN', 80, 450);
  ctx.font = F(700, 42); ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.fillText(name ? name : courseName(), 80, 520);
  if(name){ ctx.font = F(500, 32); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillText(courseName(), 80, 566); }
  // career pathway badge
  ctx.fillStyle = c; const by = 620; ctx.beginPath(); ctx.roundRect(80, by, W - 160, 96, 48); ctx.fill();
  ctx.fillStyle = textOn(s); ctx.font = F(800, 44); ctx.fillText(D.strands[s].name, 120, by + 62);
  // route with stations
  const ry = 800, x0 = 140, x1 = W - 140; ctx.strokeStyle = c; ctx.lineWidth = 16; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, ry); ctx.lineTo(x1, ry); ctx.stroke();
  const xs = [x0, x0 + (x1 - x0)/3, x0 + 2*(x1 - x0)/3, x1];
  const labels = [['Year 1', 'Core modules'], ...stops.map((st, i) => [['Year 2', 'Year 3 (S1)', 'Year 3 (S2)'][i], st.m ? short(st.m) : 'Your choice'])];
  xs.forEach((x, i) => { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2b0f1f'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, ry, 22, 0, 7); ctx.fill(); ctx.stroke();
    ctx.textAlign = i === 0 ? 'left' : i === 3 ? 'right' : 'center'; const tx = i === 0 ? x - 22 : i === 3 ? x + 22 : x;
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = F(600, 24); ctx.fillText(labels[i][0], tx, ry + 66);
    ctx.fillStyle = '#fff'; ctx.font = F(700, 28); let ls = wrapText(ctx, labels[i][1], 210), lh = 34; if(ls.length > 3){ ctx.font = F(700, 23); ls = wrapText(ctx, labels[i][1], 210); lh = 28; } if(ls.length > 4){ ls = ls.slice(0, 4); ls[3] = ls[3].replace(/\s*\S*$/, '') + '…'; } ls.forEach((ln, k) => ctx.fillText(ln, tx, ry + 104 + k*lh)); });
  ctx.textAlign = 'left';
  // destination ticket
  if(dest){ const ty = 1010; ctx.fillStyle = '#fdf1e4'; ctx.beginPath(); ctx.roundRect(80, ty, W - 160, 200, 22); ctx.fill();
    ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(80, ty, 26, 200, [22, 0, 0, 22]); ctx.fill();
    ctx.fillStyle = '#5a4452'; ctx.font = F(600, 26); ctx.fillText('A real destination we found', 136, ty + 48);
    ctx.fillStyle = '#2b0f1f'; ctx.font = F(800, 44); const tl = wrapText(ctx, dest.t, W - 260); tl.slice(0, 2).forEach((ln, k) => ctx.fillText(ln, 136, ty + 100 + k*48));
    ctx.fillStyle = '#5a4452'; ctx.font = F(500, 28); ctx.fillText((dest.e + (dest.l ? ', ' + dest.l.split(/[,(]/)[0] : '')).slice(0, 60), 136, ty + (tl.length > 1 ? 182 : 150)); }
  ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.font = F(600, 28); ctx.fillText('Plan yours: ' + SITE.replace(/^https?:\/\//, '').replace(/\/$/, '').slice(0, 52), 80, H - 80);
}
function setupCard(){
  const dlg = $('#cardDlg'); if(!dlg) return;
  dlg.querySelector('#cardName').oninput = e => { cardState.name = e.target.value.slice(0, 32); pp.name = cardState.name; savePP(); drawCard(); };
  dlg.querySelector('#cardLine').onchange = e => { cardState.s = e.target.value; cardState.dest = pickDestination(cardState.s); drawCard(); };
  dlg.querySelector('#cardShuffle').onclick = () => { cardState.dest = pickDestination(cardState.s); drawCard(); };
  const close = () => { dlg.hidden = true; document.body.classList.remove('noscroll'); };
  dlg.querySelector('#cardClose').onclick = close; dlg.addEventListener('click', e => { if(e.target === dlg) close(); });
  document.addEventListener('keydown', e => { if(e.key === 'Escape' && !dlg.hidden) close(); });
  const blob = () => new Promise(r => $('#cardCanvas').toBlob(r, 'image/png'));
  dlg.querySelector('#cardSave').onclick = async () => { const b = await blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-game-plan.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  const sh = dlg.querySelector('#cardShare');
  if(navigator.canShare){ sh.hidden = false; sh.onclick = async () => { try{ const f = new File([await blob()], 'my-game-plan.png', {type:'image/png'}); if(navigator.canShare({files:[f]})) await navigator.share({files:[f], title:'My Game Plan', text:'My route into a sport career at Sheffield Hallam'}); else dlg.querySelector('#cardSave').click(); }catch(e){} }; }
  document.querySelectorAll('[data-card]').forEach(b => b.onclick = () => card(b.dataset.card === 'mix' ? strandMix()[0] : ''));
}

/* =========================================================
   6. Open-day screen mode
   ========================================================= */
function qrSVG(text){
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(); let d = '';
  for(let r = 0; r < n; r++) for(let c = 0; c < n; c++) if(q.isDark(r, c)) d += `M${c},${r}h1v1h-1z`;
  return `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="QR code linking to ${esc(text)}"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#2b0f1f"/></svg>`;
}
let spot = null;
function enterScreen(){
  document.body.classList.add('screen');
  $('#screenSide').innerHTML = `<img src="img/sspa-white.png" alt="Sheffield Hallam University, School of Sport and Physical Activity" class="sc-logo"><p class="sc-big">Where could sport take you?</p><div class="sc-qr">${qrSVG(SITE)}</div><p class="sc-scan">Scan to make your own Game Plan</p><div class="sc-spot" id="scSpot" aria-live="off"></div><button class="btn ghost-light small" id="scExit">Exit screen mode</button>`;
  $('#scExit').onclick = exitScreen;
  try{ if(document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); }catch(e){}
  let i = 0; const lines = ORDER.slice();
  const show = () => { const s = lines[i++ % lines.length], n = J.filter(j => j.s === s).length, loc = J.filter(j => j.s === s && j.r === 'local').length;
    $('#scSpot').innerHTML = `<span class="sc-line" style="background:${COLOURS[s]};color:${textOn(s)}">${esc(D.strands[s].name)}</span><span>${n} real jobs found${loc ? `, ${loc} in Sheffield and South Yorkshire` : ''}</span>`; };
  show(); spot = setInterval(show, 6000);
  dispatchEvent(new Event('resize'));
  scrollTo(0, 0);
}
function exitScreen(){ document.body.classList.remove('screen'); clearInterval(spot); try{ if(document.fullscreenElement) document.exitFullscreen(); }catch(e){} dispatchEvent(new Event('resize')); }
document.addEventListener('keydown', e => { if(e.key === 'Escape' && document.body.classList.contains('screen')) exitScreen(); });

/* =========================================================
   7. Navigation: mobile menu, current-section highlight, back to top
   ========================================================= */
(function(){
  const btn = $('#menubtn'), nav = $('#mainnav');
  btn.onclick = () => { const o = nav.classList.toggle('open'); btn.setAttribute('aria-expanded', o); btn.textContent = o ? 'Close menu' : 'Menu'; };
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); btn.setAttribute('aria-expanded', false); btn.textContent = 'Menu'; }));
  const links = [], secs = [];
  const spy = new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting){ links.forEach(a => { const on = a.getAttribute('href') === '#' + e.target.id; a.classList.toggle('on', on); if(on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); } }), {rootMargin:'-45% 0px -50% 0px'});
  secs.forEach(s => spy.observe(s));
  const tt = $('#totop'); addEventListener('scroll', () => tt.classList.toggle('show', scrollY > innerHeight * 1.2), {passive:true});
  tt.onclick = () => scrollTo({top:0, behavior: reduce ? 'auto' : 'smooth'});
})();

/* =========================================================
   9. Elective guide
   ========================================================= */
function renderGuide(){
  const box = $('#eguide'); if(!box || !window.MODULES) return;
  const st = state(), ex = D.courses[st.course].excluded;
  box.innerHTML = WINDOWS.map(([w, a, b]) => `<div class="egcol"><h3>${a}<small>${b}</small></h3>${D.electives[w].map(m => {
    const MI = window.MODULES.m[m] || {}; const careers = D.roles.filter(r => r.els.some(e => e.m === m)).length;
    const lines = ORDER.filter(s => (D.strands[s].routes[st.course][w] || [])[0] === m);
    const off = ex.includes(m);
    return `<details class="egm${off ? ' off' : ''}"><summary><span class="egt">${esc(short(m))}</span><span class="egdots">${lines.map(s => `<i style="background:${COLOURS[s]}" title="${esc(D.strands[s].name)}"></i>`).join('')}</span>${off ? '<span class="egoff">Already in your course</span>' : ''}</summary>
      <div class="egbody"><p>${esc(MI.aim || '')}</p>${MI.t && MI.t.length ? `<p class="egtopics">${MI.t.map(esc).join(' · ')}</p>` : ''}<p class="mfacts"><span>${MI.cr || 20} credits</span><span>${esc(MI.a || '')}</span><span>Supports ${careers} careers</span></p>
      <p><button class="btn small" data-egm="${w}|${esc(m)}">Full details, skills and careers</button></p></div></details>`; }).join('')}</div>`).join('');
  box.querySelectorAll('[data-egm]').forEach(b => b.onclick = () => { const [w, m] = b.dataset.egm.split('|'); window.YR.openStation(m, w); });
}

/* =========================================================
   8. Homepage teasers
   ========================================================= */
function renderTeasers(){
  if(!$('#tzMap')) return;
  drawMap('#tzMap', 'uk', J, null, true);
  const s = window.YR2.quizTops()[0] || randomLine(), d = payData(s), ok = x => x.n >= MINPAY && x.lo;
  const top = Math.max(60000, ...d.filter(ok).map(x => x.hi));
  $('#tzPay').innerHTML = `<span class="mini-ladder" style="--c:${COLOURS[s]};--ct:${window.YR2.textOn(s)}">${d.map(x => ok(x) ? `<span class="ml" style="--h:${Math.max(14, x.hi / top * 100)}%"><em>${k(x.hi)}</em><small>${esc(x.short)}</small></span>` : `<span class="ml tbc" style="--h:14%"><em>More soon</em><small>${esc(x.short)}</small></span>`).join('')}</span>`;
  $('#tzPayCap').textContent = `${D.strands[s].name}: pay from starting out to the most senior roles`;
  const latest = J.filter(j => j.f).sort((a, b) => b.f < a.f ? -1 : 1);
  const pick = [...latest.filter(j => j.r === 'local'), ...latest.filter(j => j.r !== 'local')].slice(0, 3);
  $('#tzNew').innerHTML = `<ul>${pick.map(j => `<li><button data-pj="${J.indexOf(j)}"><span class="dot" style="background:${COLOURS[j.s]}"></span><span><b>${esc(j.t)}</b><small>${esc(j.e)}${j.r === 'local' ? ' · Sheffield area' : ''}</small></span></button></li>`).join('')}</ul>`;
  $('#tzNew').querySelectorAll('[data-pj]').forEach(b => b.onclick = () => openJob(J[+b.dataset.pj]));
}

/* =========================================================
   10. Glossary: tap a term for a plain-English explanation
   ========================================================= */
const G = window.GLOSSARY || {};
const GKEYS = Object.keys(G).sort((a, b) => b.length - a.length);
const GRX = GKEYS.length ? new RegExp('(^|[^A-Za-z])(' + GKEYS.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![A-Za-z])', 'i') : null;
function glossify(root){
  if(!GRX || !root) return; const used = new Set();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: n => n.parentElement.closest('button,a,.gl,svg,select,option,label,h1,input,script,style,.board,.chip,.lvl') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
  const nodes = []; while(walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(n => {
    const m = n.nodeValue.match(GRX); if(!m) return;
    const term = m[2], key = GKEYS.find(k => k.toLowerCase() === term.toLowerCase()); if(!key || used.has(key.toLowerCase().replace(/s$/, ''))) return;
    used.add(key.toLowerCase().replace(/s$/, ''));
    const i = m.index + m[1].length, after = n.splitText(i); after.nodeValue = after.nodeValue.slice(term.length);
    const b = document.createElement('button'); b.className = 'gl'; b.type = 'button'; b.textContent = term; b.dataset.g = key; b.setAttribute('aria-expanded', 'false');
    n.parentNode.insertBefore(b, after);
  });
}
const tip = document.createElement('div'); tip.className = 'gtip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true; document.body.appendChild(tip);
let tipFor = null;
document.addEventListener('click', e => {
  const b = e.target.closest('.gl');
  if(b){ e.preventDefault(); e.stopPropagation(); if(tipFor === b){ tip.hidden = true; tipFor = null; b.setAttribute('aria-expanded', 'false'); return; }
    tip.innerHTML = `<b>${esc(b.dataset.g)}</b>${esc(G[b.dataset.g])}`; tip.hidden = false; tipFor = b; b.setAttribute('aria-expanded', 'true');
    const r = b.getBoundingClientRect(), w = Math.min(320, innerWidth - 24); tip.style.width = w + 'px';
    tip.style.left = Math.max(12, Math.min(r.left, innerWidth - w - 12)) + 'px'; tip.style.top = (r.bottom + 8) + 'px';
    if(r.bottom + tip.offsetHeight + 16 > innerHeight) tip.style.top = (r.top - tip.offsetHeight - 8) + 'px'; return; }
  if(!e.target.closest('.gtip') && tipFor){ tip.hidden = true; tipFor.setAttribute('aria-expanded', 'false'); tipFor = null; }
}, true);
document.addEventListener('keydown', e => { if(e.key === 'Escape' && tipFor){ tip.hidden = true; tipFor.focus(); tipFor = null; } });
addEventListener('scroll', () => { if(tipFor){ tip.hidden = true; tipFor = null; } }, {passive:true});
document.querySelectorAll('.sec-head p, .lede, .maphint, .disclaim, .band > p, .why span, .st-intro').forEach(glossify);
const pb = document.getElementById('pbody'); if(pb) new MutationObserver(() => glossify(pb)).observe(pb, {childList:true});

/* =========================================================
   go
   ========================================================= */
setupMap(); renderPay(); renderPassport(); renderStories(); setupCard(); renderTeasers(); renderGuide();
document.querySelectorAll('.courses').forEach(c => c.addEventListener('click', () => setTimeout(renderGuide, 0)));
const sb = $('#screenBtn'); if(sb) sb.onclick = enterScreen;
if(/[?&]screen\b/.test(location.search) && $('#screenSide')) enterScreen();
window.YR3 = {syncView: r => { const nv = r === 'local' ? 'local' : r === 'world' ? 'world' : 'uk'; if(nv !== mapView) zoomVB = null; mapView = nv; if($('#jmapview')) syncMapBtns(); }, card, mapDots: set => { mapSet = set; if($('#jmapwrap') && !$('#jmapwrap').hidden) drawMap(); }};
if($('#tickets')) window.YR3.mapDots(window.YR2.filtered());
// pay ladder grows when scrolled into view
if(!reduce && $('#payladder')){ const io = new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting){ io.disconnect(); renderPay(); } }), {threshold:.3}); io.observe($('#payladder')); }
})();
