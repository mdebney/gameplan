/* Your Route — interactive elective and career map
   All content comes from data/data.js (window.CAREERS_DATA). Edit the data, not this file, to change content. */
(function(){
'use strict';
const D = window.CAREERS_DATA;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SVGNS = 'http://www.w3.org/2000/svg';

/* ---------- configuration ---------- */
const COLOURS = {perf:'#ac145a', analysis:'#1f5fa8', clinical:'#00847a', therapy:'#d4166f', community:'#2f7d25',
  teach:'#c77d00', coach:'#c24e17', psych:'#7a4fb0', business:'#672146', fitness:'#2a9fd6', research:'#5b6770', wider:'#8c7a5b', develop:'#8a6d00', commercial:'#b0306a'};
const ORDER = ['business','commercial','develop','community','teach','coach','psych','analysis','research','perf','fitness','therapy','clinical'];
const WINDOWS = [['L5','Year 2 elective','Semester 2'],['L6S1','Final year elective','Semester 1'],['L6S2','Final year elective','Semester 2']];
const SHORT = {
  'Testing and Analysis in Sport and Physical Activity':'Testing and Analysis',
  'Analysis of Sport and Games':'Analysis of Sport and Games',
  'Event Management for Sport and Physical Activity':'Event Management',
  'Exercise Prescription for the Prevention of Disease':'Exercise Prescription: Prevention of Disease',
  'Sports Club Development':'Sports Club Development',
  'Alternative Physical Activities':'Alternative Physical Activities',
  'Physical Literacy for Sport and Physical Activity':'Physical Literacy',
  'Study Abroad (all of Semester 2, 60 credits)':'Study Abroad (all of Semester 2)',
  'Programming and Prescription of Training in Sport and Physical Activity':'Programming and Prescription of Training',
  'Economics and Finance of Sport':'Economics and Finance of Sport',
  'Exercise Prescription for Long Term Conditions':'Exercise Prescription: Long Term Conditions',
  'Major Sport Events':'Major Sport Events',
  'Performance Analysis of Sport':'Performance Analysis of Sport',
  'Approaches to Talent Development':'Talent Development',
  'Teaching as a Profession':'Teaching as a Profession',
  'Nutrition for Sport and Physical Activity':'Nutrition',
  'Coach Education and Development':'Coach Education',
  'Psychology of Sport and Exercise':'Psychology of Sport and Exercise',
  'Entrepreneurship and Innovation for Sport and Physical Activity':'Entrepreneurship and Innovation',
  'Sport Data Analytics':'Sport Data Analytics',
  'Sport Injury':'Sport Injury',
  'Sport and the Media':'Sport and the Media'
};
const short = m => SHORT[m] || m;
const LEVELS = {entry:'Starting out','early-career':'Building experience',senior:'Leading','needs-postgrad':'Needs further study'};
const ROLE = Object.fromEntries(D.roles.map(r => [r.id, r]));

/* ---------- state ---------- */
const store = {
  get(k, d){ try{ const v = localStorage.getItem('yourroute.'+k); return v ? JSON.parse(v) : d; }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem('yourroute.'+k, JSON.stringify(v)); }catch(e){} }
};
let course = store.get('course', 'SES'); if(!D.courses[course]) course = 'SES';
let route = store.get('route', {L5:'', L6S1:'', L6S2:''});
const excluded = m => D.courses[course].excluded.includes(m);
const mainStop = (sid, w) => (D.strands[sid].routes[course][w] || [])[0];
const goodFits = (sid, w) => { const g = window.GOODFIT && window.GOODFIT[sid] && window.GOODFIT[sid][course] && window.GOODFIT[sid][course][w]; return (g && g.length) ? g : (D.strands[sid].routes[course][w] || []).slice(0, 3); };

/* ---------- course picker ---------- */
function renderCourses(){
  if(!$('.courses')) return;
  const box = $('.courses');
  box.querySelectorAll('button').forEach(b => b.remove());
  Object.entries(D.courses).forEach(([id, c]) => {
    const b = document.createElement('button');
    b.textContent = c.name.replace('BSc (Hons) ','');
    b.setAttribute('aria-pressed', id === course);
    b.onclick = () => { course = id; store.set('course', id);
      for(const w in route) if(route[w] && excluded(route[w])) route[w] = '';
      store.set('route', route); renderCourses(); renderMap(false); renderSlots(); renderResults(); };
    box.appendChild(b);
  });
}

/* ---------- route map ---------- */
const X = {O:110, L5:400, L6S1:690, L6S2:975, T:1170};
const TOP = 108, LG = 7.5;
function el(tag, attrs, parent){ const e = document.createElementNS(SVGNS, tag); for(const k in attrs) e.setAttribute(k, attrs[k]); if(parent) parent.appendChild(e); return e; }
function wrap(text, max){ const words = text.split(' '); const lines = ['']; words.forEach(w => { const cur = lines[lines.length-1]; if((cur + ' ' + w).trim().length > max && cur) lines.push(w); else lines[lines.length-1] = (cur + ' ' + w).trim(); }); return lines; }
function bez(x1,y1,x2,y2){ const dx = (x2-x1)*0.5; return `C${x1+dx},${y1} ${x2-dx},${y2} ${x2},${y2}`; }

function layout(){
  const lines = ORDER.slice();
  const path = {}; lines.forEach(s => path[s] = WINDOWS.map(([w]) => mainStop(s, w)));
  let tOrder = lines.slice(), cols = {};
  for(let it = 0; it < 3; it++){
    const tIdx = Object.fromEntries(tOrder.map((s,i) => [s,i]));
    WINDOWS.forEach(([w], wi) => {
      const mods = D.electives[w].filter(m => !/Study Abroad/.test(m));
      const score = m => { const ls = lines.filter(s => path[s][wi] === m); return ls.length ? ls.reduce((a,s) => a + tIdx[s], 0)/ls.length : 100 + mods.indexOf(m); };
      cols[w] = mods.slice().sort((a,b) => score(a) - score(b));
    });
    const last = cols.L6S2;
    tOrder = tOrder.slice().sort((a,b) => (last.indexOf(path[a][2]) - last.indexOf(path[b][2])) || (ORDER.indexOf(a) - ORDER.indexOf(b)));
  }
  return {lines, path, cols, tOrder};
}

function renderMap(animate){
  if(!$('#map')) return;
  const svg = $('#map'); svg.innerHTML = ''; svg.classList.remove('focus');
  const {lines, path, cols, tOrder} = layout();
  const n = tOrder.length + 1; // + any-degree terminus
  const termGap = 50, extra = 64, height = TOP + n*termGap + 30 + extra;
  svg.setAttribute("viewBox", `0 0 1560 ${height}`);
  const bottom = height - 40 - extra;

  // column headers
  const heads = [['O','Your course','Core modules'],...WINDOWS.map(([w,a,b]) => [w,a,b]),['T','Where it leads','Career pathways']];
  heads.forEach(([k,a,b]) => { const x = X[k]; const g = el('g', {}, svg);
    el('text', {x, y:38, 'text-anchor': k==='T' ? 'start' : 'middle', class:'col-h'}, g).textContent = a;
    el('text', {x, y:56, 'text-anchor': k==='T' ? 'start' : 'middle', class:'col-sub'}, g).textContent = b;
    if(k!=='O' && k!=='T') if(k!=='L5') el('line', {x1:x, x2:x, y1:72, y2:bottom, class:'col-rule'}, g);
  });

  // terminus positions
  const ty = {}; tOrder.forEach((s,i) => ty[s] = TOP + 20 + i*termGap); const yAny = bottom + 46; ty.wider = yAny;

  // station positions
  const st = {};
  WINDOWS.forEach(([w], wi) => {
    const mods = cols[w], span = bottom - TOP - 30, gap = span / mods.length;
    mods.forEach((m, i) => {
      const thru = tOrder.filter(s => path[s][wi] === m);
      st[w+'|'+m] = {x:X[w], y:TOP + 30 + gap*(i+0.5), thru, w, m};
    });
  });
  const off = (stn, s) => { const i = stn.thru.indexOf(s), k = stn.thru.length; return stn.y + (i - (k-1)/2)*LG; };

  // origin fan
  const oy0 = ty[tOrder[0]] + 10, oy1 = bottom - 10;
  const oy = {}; [...tOrder,'wider'].forEach((s,i,a) => oy[s] = (oy0+oy1)/2 + (i - (a.length-1)/2)*LG*1.8);

  const gAb = el('g', {}, svg), gLines = el('g', {}, svg), gStn = el('g', {}, svg), gTerm = el('g', {}, svg);

  // lines
  tOrder.forEach(s => {
    let x = X.O + 22, y = oy[s], d = `M${x},${y}`;
    WINDOWS.forEach(([w], wi) => {
      const stn = st[w+'|'+path[s][wi]];
      if(!stn){ return; }
      const yy = off(stn, s);
      d += bez(x, y, stn.x - 14, yy) + `L${stn.x + 14},${yy}`; x = stn.x + 14; y = yy;
    });
    d += bez(x, y, X.T - 11, ty[s]);
    const p = el('path', {d, id:'ln-'+s, class:'line', stroke:COLOURS[s], 'stroke-width':6, 'data-s':s}, gLines);
    p.addEventListener('mouseenter', () => focusOn({lines:[s]}));
    p.addEventListener('mouseleave', clearFocus);
    p.addEventListener('click', () => { pin({lines:[s]}); openStrand(s); });
  });
  // any-degree line
  el('path', {d:`M${X.O+22},${oy.wider}` + bez(X.O+22, oy.wider, X.O+130, yAny) + `L${X.T-11},${yAny}`, class:'line any', stroke:COLOURS.wider, 'stroke-width':5, 'data-s':'wider'}, gLines);
  const anyLbl = el('text', {x:(X.L5 + X.L6S2)/2 + 40, y:yAny - 12, 'text-anchor':'middle', class:'anylbl'}, gLines);
  anyLbl.textContent = "Careers open to any degree: graduate schemes, armed forces, police and more. They don't depend on your electives.";
  // study abroad: an alternative to the Year 2 elective semester, not a stop on any line
  const ab = el('g', {class:'abroad', tabindex:0, role:'button', 'aria-label':'Or: study abroad for the semester (Year 2, semester 2)'}, svg);
  gAb.appendChild(ab);
  el('rect', {x:X.L5-34, y:oy0-34, width:68, height:oy1-oy0+52, rx:34}, ab);
  el('text', {x:X.L5, y:oy0-44, 'text-anchor':'middle'}, ab).textContent = 'Or: study abroad for the semester';
  bind(ab, openAbroad);

  // origin
  const og = el('g', {class:'origin', tabindex:0, role:'button'}, svg);
  el('rect', {x:X.O-22, y:oy0-34, width:44, height:oy1-oy0+68, rx:22}, og);
  const label = D.courses[course].name.replace('BSc (Hons) ','');
  const cy = (oy0+oy1)/2;
  wrap(label, 22).forEach((ln, i, a) => { const x = X.O + (i - (a.length-1)/2)*17; const t = el('text', {x, y:cy, 'text-anchor':'middle', 'dominant-baseline':'central', transform:`rotate(-90 ${x} ${cy})`}, og); t.textContent = ln + (i < a.length-1 ? ' ' : ''); });
  og.setAttribute('aria-label', `${label}: your course core modules`);
  bind(og, openOrigin);

  // stations
  Object.values(st).forEach(stn => {
    const k = stn.thru.length, h = Math.max(0, k-1)*LG + 14, ex = excluded(stn.m), mine = route[stn.w] === stn.m;
    const g = el('g', {class:'stn' + (ex ? ' ex' : '') + (mine ? ' mine' : ''), tabindex:0, role:'button', 'data-k':stn.w+'|'+stn.m,
      'aria-label': short(stn.m) + (ex ? ', already covered in your core modules' : '') + (k ? `, on ${k} career pathway${k>1?'s':''}` : '')}, gStn);
    el('rect', {x:stn.x-14, y:stn.y-h/2, width:28, height:h, rx:7}, g);
    const lines_ = wrap(short(stn.m), 24);
    lines_.forEach((ln, i) => { const t = el('text', {x:stn.x, y:stn.y - h/2 - 8 - (lines_.length-1-i)*15, 'text-anchor':'middle', 'paint-order':'stroke', stroke:'#fdfbfc', 'stroke-width':5, 'stroke-linejoin':'round'}, g); t.textContent = ln + (i < lines_.length-1 ? ' ' : ''); });
    g.addEventListener('mouseenter', () => focusOn({lines:stn.thru, stations:[stn.w+'|'+stn.m]}));
    g.addEventListener('mouseleave', clearFocus);
    bind(g, () => { pin({lines:stn.thru, stations:[stn.w+'|'+stn.m], label: short(stn.m)}); openStation(stn.m, stn.w); });
  });

  // termini
  [...tOrder, 'wider'].forEach(s => {
    const S = D.strands[s], y = ty[s];
    const sub = `${S.roles.length} careers` + (window.PGCONN && S.pg.length ? ` · ${window.PGCONN.level(s).short.toLowerCase()}` : '');
    const g = el('g', {class:'term', tabindex:0, role:'button', 'data-s':s, 'aria-label': `${S.name} ${sub}`}, gTerm);
    el('circle', {cx:X.T, cy:y, r:10, fill:'#fff', stroke:COLOURS[s], 'stroke-width':5}, g);
    el('text', {x:X.T + 20, y:y + 1, fill:COLOURS[s] === '#5b6770' ? '#4a535a' : COLOURS[s]}, g).textContent = S.name + ' ';
    el('text', {x:X.T + 20, y:y + 19, class:'n'}, g).textContent = sub;
    g.addEventListener('mouseenter', () => focusOn({lines:[s]}));
    g.addEventListener('mouseleave', clearFocus);
    bind(g, () => { pin({lines:[s]}); openStrand(s); });
  });

  // my route overlay
  if(route.L5 || route.L6S1 || route.L6S2){
    let pts = [[X.O + 22, (oy0+oy1)/2]];
    WINDOWS.forEach(([w]) => { if(route[w] && st[w+'|'+route[w]]) pts.push([X[w], st[w+'|'+route[w]].y]); });
    let d = `M${pts[0][0]},${pts[0][1]}`; for(let i=1;i<pts.length;i++) d += bez(pts[i-1][0], pts[i-1][1], pts[i][0], pts[i][1]);
    el('path', {d, class:'myroute'}, svg);
  }

  // trains running along each line
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const gT = el('g', {'aria-hidden':'true'}, svg);
    tOrder.forEach((s, i) => { const p = svg.querySelector('#ln-'+s); const L = p.getTotalLength(); const dur = (L/85).toFixed(1);
      for(let k = 0; k < 2; k++){
        const g = el('g', {class:'train', 'data-s':s}, gT);
        el('rect', {x:-11, y:-5, width:22, height:10, rx:5, fill:'#fff', stroke:COLOURS[s], 'stroke-width':3}, g);
        const am = el('animateMotion', {dur:dur+'s', repeatCount:'indefinite', rotate:'auto', begin:(-(i*1.7 + k*dur/2)).toFixed(1)+'s'}, g);
        const mp = document.createElementNS(SVGNS, 'mpath'); mp.setAttribute('href', '#ln-'+s); am.appendChild(mp);
      }
    });
  }

  if(animate && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    svg.querySelectorAll('.line:not(.any)').forEach((p, i) => { const L = p.getTotalLength(); p.style.setProperty('--len', L); p.style.animationDelay = (i*70)+'ms'; });
    svg.classList.add('drawing'); setTimeout(() => svg.classList.remove('drawing'), 2600);
  }
  window._stations = st; window._path = path;
  if(typeof pinned !== 'undefined' && pinned) setTimeout(() => focusOn(pinned), 0);
}
function bind(g, fn){ g.addEventListener('click', fn); g.addEventListener('keydown', e => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); fn(); } }); g.addEventListener('focus', () => g.dispatchEvent(new Event('mouseenter'))); g.addEventListener('blur', clearFocus); }
function focusOn({lines = [], stations = []}){
  const svg = $('#map'); if(!svg) return; svg.classList.add('focus');
  svg.querySelectorAll('.line,.train').forEach(p => p.classList.toggle('on', lines.includes(p.dataset.s)));
  svg.querySelectorAll('.term').forEach(t => t.classList.toggle('on', lines.includes(t.dataset.s)));
  const keys = new Set(stations);
  lines.forEach(s => WINDOWS.forEach(([w], wi) => keys.add(w + '|' + window._path[s][wi])));
  svg.querySelectorAll('.stn').forEach(g => g.classList.toggle('on', keys.has(g.dataset.k)));
}
let pinned = null;
function clearFocus(){ if(pinned){ focusOn(pinned); return; } const svg = $('#map'); if(!svg) return; svg.classList.remove('focus'); svg.querySelectorAll('.on').forEach(e => e.classList.remove('on')); }
function pin(sel){
  pinned = sel && (sel.lines.length || (sel.stations || []).length) ? sel : null;
  const bar = $('#mappin'); if(!bar) return;
  if(pinned){ focusOn(pinned);
    const name = sel.label || (sel.lines.length === 1 ? D.strands[sel.lines[0]].name : sel.lines.length + ' lines');
    bar.innerHTML = `<span class="dot" style="background:${sel.lines.length === 1 ? COLOURS[sel.lines[0]] : '#672146'}"></span><span>Showing <b>${esc(name)}</b> on the map</span><button class="btn small ghost" id="mapunpin">Show all lines</button>`;
    bar.hidden = false; $('#mapunpin').onclick = () => pin(null);
  } else { bar.hidden = true; const svg = $('#map'); svg.classList.remove('focus'); svg.querySelectorAll('.on').forEach(e => e.classList.remove('on')); }
}

/* ---------- formatting helpers ---------- */
function pay(r){
  const s = r.sal; if(!s || !s.lo) return '';
  const hourly = /hour/i.test(s.basis) || s.lo < 200;
  const f = v => hourly ? '£' + v.toFixed(2) : (v >= 1000 ? '£' + (Math.round(v/100)/10).toString().replace(/\.0$/,'') + 'k' : '£' + v);
  return (s.hi && s.hi !== s.lo ? f(s.lo) + '–' + f(s.hi) : f(s.lo)) + (hourly ? ' an hour' : '');
}
const roleRow = (r, extra='') => `<li><button data-role="${r.id}"><span class="dot" style="background:${COLOURS[r.strand]}"></span><span class="t">${esc(r.t)}<span class="lvl">${esc(LEVELS[r.lvl] || r.lvl)}</span></span><span class="pay">${esc(pay(r))}</span><span class="m">${extra || esc(D.strands[r.strand].name)}</span></button></li>`;
function wireRoles(root){ root.querySelectorAll('[data-role]').forEach(b => b.onclick = () => openRole(b.dataset.role)); }

/* ---------- side panel ---------- */
const stack = [];
function panel(colour, kicker, title, html, push = true){
  if(push) stack.push([colour, kicker, title, html]);
  $('#phead').style.background = colour;
  $('#phtop').innerHTML = (stack.length > 1 ? '<button class="back" id="pback">Back</button>' : '') + `<div class="kicker">${esc(kicker)}</div><h2 id="ptitle">${esc(title)}</h2>`;
  $('#pbody').innerHTML = html; $('#pbody').scrollTop = 0;
  const p = $('#panel'); p.classList.add('open'); p.setAttribute('aria-hidden', 'false'); $('#scrim').classList.add('open');
  if($('#pback')) $('#pback').onclick = () => { stack.pop(); const prev = stack[stack.length-1]; panel(prev[0], prev[1], prev[2], prev[3], false); };
  wireRoles($('#pbody'));
  $('#pbody').querySelectorAll('[data-strand]').forEach(b => b.onclick = () => openStrand(b.dataset.strand));
  $('#pbody').querySelectorAll('[data-stn]').forEach(b => b.onclick = () => { const [w, m] = b.dataset.stn.split('|'); openStation(m, w); });
  $('#pbody').querySelectorAll('[data-add]').forEach(b => b.onclick = () => { const [w, m] = b.dataset.add.split('|'); route[w] = m; store.set('route', route); renderSlots(); renderResults(); renderMap(false); b.textContent = 'Added to your route'; b.disabled = true; });
  $('#pclose').focus();
}
function closePanel(){ const p = $('#panel'); p.classList.remove('open'); p.setAttribute('aria-hidden', 'true'); $('#scrim').classList.remove('open'); stack.length = 0; }
$('#pclose').onclick = closePanel; $('#scrim').onclick = closePanel;
document.addEventListener('keydown', e => { if(e.key === 'Escape') closePanel(); });

const strandChip = s => `<button class="chip" data-strand="${s}"><span class="dot" style="background:${COLOURS[s]}"></span>${esc(D.strands[s].name)}</button>`;
const stnChip = (w, m) => `<button class="chip" data-stn="${w}|${esc(m)}">${esc(short(m))}${excluded(m) ? ' (already in your course)' : ''}</button>`;

function openStrand(s){
  const S = D.strands[s], c = COLOURS[s], R = S.routes[course] || {};
  const rs = S.roles.map(id => ROLE[id]).filter(Boolean);
  let h = `<p>${esc(S.blurb)}</p>`;
  if(s !== 'wider'){
    h += `<h3>Electives that relate well, on ${esc(D.courses[course].name.replace('BSc (Hons) ',''))}</h3><p class="gfnote">These relate well to this pathway, but they are suggestions, not requirements. Choose what interests you most: many students reach these careers through other modules too. The map draws one example route.</p><ol class="stops" style="--c:${c}">`;
    WINDOWS.forEach(([w, a, b]) => { const gf = goodFits(s, w);
      h += `<li><span class="w">${a}, ${b.toLowerCase()}</span>${gf.length ? `<div class="chips">${gf.map(m => `<button class="chip" data-stn="${w}|${esc(m)}">${esc(short(m))}</button>`).join('')}</div>` : '<span class="empty">Any elective</span>'}</li>`; });
    if(false) WINDOWS.forEach(([w, a, b]) => { const [main, ...alt] = R[w] || [];
      h += `<li><span class="w">${a}, ${b.toLowerCase()}</span>${main ? `<button class="chip" data-stn="${w}|${esc(main)}">${esc(short(main))}</button>` : '<span class="empty">Any elective</span>'}${alt.length ? `<div class="alt">Also good: ${alt.slice(0,2).map(m => esc(short(m))).join(', ')}</div>` : ''}</li>`; });
    h += `<li><span class="w">After graduating</span>${rs.filter(r => r.lvl === 'entry').length} starting-out roles below</li></ol>`;
    // links with other strands
    const mine = new Set(WINDOWS.map(([w]) => w + '|' + mainStop(s, w)));
    const links = ORDER.filter(o => o !== s).map(o => ({o, shared: WINDOWS.map(([w]) => w + '|' + mainStop(o, w)).filter(k => mine.has(k))})).filter(x => x.shared.length).sort((a,b) => b.shared.length - a.shared.length);
    if(links.length){ h += `<h3>Where this line meets others</h3><p>These career pathways share stops with this one, so you can keep both open or combine them.</p><ul class="plain">` +
      links.map(x => `<li>${strandChip(x.o)} shares ${x.shared.map(k => '<b>' + esc(short(k.split('|')[1])) + '</b>').join(' and ')}</li>`).join('') + '</ul>'; }
  } else {
    h += `<div class="note">These routes don't depend on your electives. What matters is fitness, experience, leadership and how you present your degree.</div>`;
  }
  const BY = window.BEYOND && window.BEYOND[s];
  if(BY && BY.length){
    const L = [['course','On your course'],['hallam','Elsewhere at Hallam'],['outside','Outside the University']];
    h += `<h3>Beyond your modules</h3><p class="gfnote">Ways to build towards this pathway alongside your electives. Check details and costs with the provider.</p>` + L.map(([k, t]) => { const it = BY.filter(x => x.layer === k); return it.length ? `<h4 class="bylayer">${t}</h4><ul class="plain by">${it.map(x => `<li><b>${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>` : esc(x.title)}</b> ${esc(x.text)}</li>`).join('')}</ul>` : ''; }).join('');
  }
  // ladder
  const cols = [['entry','Starting out'],['early-career','Building experience'],['senior','Leading']];
  h += `<h3>Where it leads</h3><div class="ladder" style="--c:${c}">` + cols.map(([k, t]) => `<div class="rung"><h4>${t}</h4>${rs.filter(r => r.lvl === k).map(r => `<button data-role="${r.id}">${esc(r.t)}</button>`).join('') || '<span class="empty">None listed yet</span>'}</div>`).join('') + '</div>';
  const pgR = rs.filter(r => r.lvl === 'needs-postgrad');
  if(pgR.length) h += `<h3>Careers that need further study</h3><div class="chips">` + pgR.map(r => `<button class="chip" data-role="${r.id}">${esc(r.t)}</button>`).join('') + '</div>';
  if(S.pg.length){ const L = window.PGCONN ? window.PGCONN.level(s) : null; h += `<h3>Make your connection</h3>${L ? `<p><b>${esc(L.label)}.</b> ${esc(L.why)}</p>` : ''}<p><a href="next-steps.html?line=${s}#conn">See all connections from this pathway</a></p><ul class="plain">` + (window.PGCONN ? window.PGCONN.coursesFor(s) : S.pg.map(id => D.pg.courses.find(p => p.id === id)).filter(Boolean)).map(p => `<li><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.title)}</a> <small>(${esc(p.length || p.mode || '')})</small></li>`).join('') + '</ul>'; }
  // experience
  const cnt = {}; rs.forEach(r => r.exp.forEach(e => { const k = e.trim(); cnt[k] = (cnt[k] || 0) + 1; }));
  const top = Object.entries(cnt).sort((a,b) => b[1] - a[1]).slice(0, 6);
  if(top.length) h += `<h3>Experience employers on this line look for</h3><ul class="plain">` + top.map(([k]) => `<li>${esc(k)}</li>`).join('') + '</ul>';
  panel(c, 'Career pathway', S.name, h);
}

function moduleInfo(m){
  const MI = window.MODULES && window.MODULES.m[m]; if(!MI) return '';
  let h = MI.video ? `<div class="video"><iframe src="${esc(MI.video)}" title="Module leader video: ${esc(m)}" allowfullscreen loading="lazy"></iframe></div>` : '';
  if(MI.videoFull) h += `<p><a class="btn" href="${esc(MI.videoFull)}" target="_blank" rel="noopener">Watch the full module video (Hallam login needed)<span class="sr-only">, opens in a new tab</span></a></p>`;
  h += `<h3>About this module</h3><p>${esc(MI.aim)}</p><p class="mfacts"><span>${MI.cr || 20} credits</span><span>Assessed by ${esc(MI.a.toLowerCase())}</span></p>`;
  if(MI.t.length) h += `<h3>You'll study topics such as</h3><ul class="plain">${MI.t.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  if(window.YR2){ const sk = Object.entries(window.YR2.SKILL_MOD).filter(([, ms]) => ms.includes(m)).map(([s]) => s); if(sk.length) h += `<h3>Skills it builds</h3><div class="chips">${sk.map(s => `<span class="chip" style="cursor:default">${esc(s)}</span>`).join('')}</div>`; }
  h += `<p class="sources">Summary based on the Sheffield Hallam course page (2027 entry). Content can change, so check the <a href="${esc(window.MODULES.source)}" target="_blank" rel="noopener">course page</a>. ${MI.video ? '' : 'A short taster video from the module leader is coming.'}</p>`;
  return h;
}
function openStation(m, w){
  const lvl = WINDOWS.find(x => x[0] === w), ex = excluded(m);
  const onLines = ORDER.filter(s => goodFits(s, w).includes(m));
  const alsoLines = ORDER.filter(s => !onLines.includes(s) && (D.strands[s].routes[course][w] || []).includes(m));
  const roles = D.roles.map(r => ({r, e: r.els.find(e => e.m === m)})).filter(x => x.e).sort((a,b) => b.e.s - a.e.s || a.r.t.localeCompare(b.r.t));
  let h = ex ? `<div class="note"><b>You're covered.</b> This topic is already part of the core modules on ${esc(D.courses[course].name)}, so you don't need to choose it as an elective.</div>` : '';
  h += moduleInfo(m);
  if(onLines.length) h += `<h3>Relates well to these career pathways</h3><div class="chips">${onLines.map(strandChip).join('')}</div>`;
  if(alsoLines.length) h += `<h3>Also useful for</h3><div class="chips">${alsoLines.map(strandChip).join('')}</div>`;
  if(roles.length){ h += `<h3>Careers this module can relate to (${roles.length})</h3><ul class="roles">` + roles.slice(0, 14).map(({r, e}) => roleRow(r, (e.s === 2 ? '<b>Closely related.</b> ' : '') + esc(e.why))).join('') + '</ul>'; }
  if(!ex && !/Study Abroad/.test(m)) h += `<p style="margin-top:20px"><button class="btn" data-add="${w}|${esc(m)}">${route[w] === m ? 'In your route' : 'Add to my route'}</button></p>`;
  panel(ex ? '#8a7480' : '#672146', `${lvl[1]}, ${lvl[2].toLowerCase()}`, m, h);
}

function openAbroad(){
  let h = `<p>Instead of taking a Year 2 elective, you can spend the whole of Year 2 semester 2 studying at a partner university abroad (60 credits).</p>
  <h3>How it fits your route</h3><p>Study abroad isn't a stop on one career pathway. It keeps every line open, because you choose your final-year electives as normal when you come back, and it strengthens all of them.</p>
  <h3>What it builds</h3><ul class="plain">
    <li><b>Cultural awareness and inclusion:</b> understanding how sport, health and education work in another culture, and working with people from different backgrounds</li>
    <li><b>Languages:</b> everyday and professional language skills, even if you study in English</li>
    <li><b>Communication:</b> explaining yourself clearly to people who don't share your first language or your assumptions</li>
    <li><b>Networking and relationships:</b> contacts in another country's universities, clubs and organisations</li>
    <li><b>Independence, adaptability and resilience:</b> managing money, study and life somewhere new</li>
    <li><b>Problem solving:</b> handling the unexpected without your usual support around you</li>
    <li><b>A global perspective:</b> comparing approaches to coaching, performance, health and business across countries</li>
  </ul>
  <h3>Why employers value it</h3><p>Many adverts ask for communication, cultural awareness, inclusion and the ability to adapt. A semester abroad gives you strong, real examples for applications and interviews, and it's a big advantage if you'd like to work abroad. See the worldwide jobs on the jobs map.</p>
  <p>Add a <b>Study abroad</b> stamp to your skills passport if you go.</p>
  <div class="note">Check with your course leader how study abroad fits with your Year 2 placement and which partner universities suit your course.</div>`;
  panel('#672146', 'Year 2, semester 2', 'Study abroad', h);
}
function openOrigin(){
  const C = D.courses[course];
  const names = {L4:'Year 1 (Level 4)', L5:'Year 2 (Level 5)', L6:'Final year (Level 6)'};
  let h = `<p>UCAS ${esc(C.ucas)}. Your core modules run through every career pathway. Your independent project, placements and volunteering let you specialise further.</p>`;
  Object.entries(C.core).forEach(([k, ms]) => { h += `<h3>${names[k]}</h3><ul class="plain">${ms.map(m => `<li>${esc(m)}</li>`).join('')}</ul>`; });
  if(C.awards.length) h += `<h3>Qualifications you can gain</h3><ul class="plain">${C.awards.map(a => `<li>${esc(a)}</li>`).join('')}</ul>`;
  if(C.accreditation.length) h += `<h3>Accreditation</h3><ul class="plain">${C.accreditation.map(a => `<li>${esc(a)}</li>`).join('')}</ul>`;
  h += `<div class="note">Every route includes work experience: a ${course === 'ST' ? '250-hour clinical placement' : '200-hour placement in Year 2'}, plus the option of a sandwich placement year or studying abroad.</div>`;
  panel('#672146', 'Your course', C.name, h);
}

function openRole(id){
  const r = ROLE[id]; if(!r) return; const c = COLOURS[r.strand];
  let h = `<p>${esc(r.sum)}</p>`;
  if(!r.ver) h += `<div class="note warn">Some details for this role couldn't be checked against a current advert. Treat them as a guide.</div>`;
  if(r.sal && r.sal.lo){ const max = 70000, hourly = /hour/i.test(r.sal.basis) || r.sal.lo < 200;
    h += `<h3>Pay</h3><p><b>${esc(pay(r))}</b> <small>${esc(r.sal.basis)}</small></p>`;
    if(!hourly) h += `<div class="paybar" style="--c:${c}"><span style="left:${Math.min(100, r.sal.lo/max*100)}%;width:${Math.max(2, Math.min(100, (r.sal.hi || r.sal.lo)/max*100) - r.sal.lo/max*100)}%"></span></div><div class="payscale"><span>£0</span><span>£35k</span><span>£70k+</span></div>`;
    if(r.sal.note) h += `<p><small>${esc(r.sal.note)}</small></p>`;
    if(r.sal.src) h += `<p class="sources">Source: <a href="${esc(r.sal.src)}" target="_blank" rel="noopener">${esc(r.sal.src)}</a></p>`;
  }
  if(r.emp.length) h += `<h3>Who employs them</h3><ul class="plain">${r.emp.slice(0,6).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  if(r.ess.length) h += `<h3>What you'll need</h3><ul class="plain">${r.ess.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  if(r.des.length) h += `<h3>What helps you stand out</h3><ul class="plain">${r.des.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  if(r.els.length){ h += `<h3>Electives that help</h3><ul class="plain">` + r.els.slice().sort((a,b) => b.s - a.s).map(e => {
      const w = WINDOWS.find(([k]) => D.electives[k].includes(e.m)); const inRoute = w && route[w[0]] === e.m;
      return `<li>${w ? stnChip(w[0], e.m) : esc(e.m)} ${e.s === 2 ? '<b>Strong link.</b>' : ''} ${inRoute ? '<b>In your route.</b>' : ''} <small>${esc(e.why)}</small></li>`; }).join('') + '</ul>'; }
  const core = r.core.filter(x => x.c === course);
  if(core.length) h += `<h3>Your core modules that help</h3><ul class="plain">${core.map(x => `<li><b>${esc(x.m)}</b> <small>${esc(x.why)}</small></li>`).join('')}</ul>`;
  if(r.exp.length) h += `<h3>Experience to get now</h3><ul class="plain">${r.exp.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  if(r.study.length) h += `<h3>Further study</h3><ul class="plain">${r.study.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const link = x => ROLE[x] ? `<button class="chip" data-role="${x}">${esc(ROLE[x].t)}</button>` : `<span class="chip" style="cursor:default">${esc(x)}</span>`;
  if(r.from.length || r.to.length){ h += `<h3>Career path</h3>`;
    if(r.from.length) h += `<p><small>Often comes after</small></p><div class="chips">${r.from.map(link).join('')}</div>`;
    if(r.to.length) h += `<p style="margin-top:10px"><small>Can lead to</small></p><div class="chips">${r.to.map(link).join('')}</div>`; }
  if(r.ads.length) h += `<h3>Real adverts we found</h3><ul class="adverts">${r.ads.map(a => `<li>${a.url ? `<a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.title)}</a>` : esc(a.title)}<br><small>${esc([a.employer, a.location, a.salary, a.seen && ('seen ' + a.seen)].filter(Boolean).join(', '))}</small></li>`).join('')}</ul><p class="sources">Adverts close and links can expire.</p>`;
  if(r.src.length) h += `<h3>Sources</h3><ul class="plain sources">${r.src.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title || s.url)}</a></li>`).join('')}</ul>`;
  h += `<p style="margin-top:18px">${strandChip(r.strand)}</p>`;
  panel(c, `${D.strands[r.strand].name}, ${(LEVELS[r.lvl] || '').toLowerCase()}`, r.t, h);
}

/* ---------- route builder ---------- */
function renderSlots(){
  if(!$('#slots')) return;
  const box = $('#slots'); box.innerHTML = '';
  WINDOWS.forEach(([w, a, b], i) => {
    const d = document.createElement('div'); d.className = 'slot'; d.style.setProperty('left', '');
    const id = 'sel-' + w;
    d.innerHTML = `<label for="${id}">Stop ${i+1}: ${a}<small>${b}</small></label><select id="${id}"><option value="">Choose an elective</option>${D.electives[w].filter(m => !/Study Abroad/.test(m)).map(m => `<option value="${esc(m)}" ${excluded(m) ? 'disabled' : ''} ${route[w] === m ? 'selected' : ''}>${esc(short(m))}${excluded(m) ? ' (already in your course)' : ''}</option>`).join('')}</select>`;
    d.querySelector('select').onchange = e => { route[w] = e.target.value; store.set('route', route); renderResults(); renderMap(false); };
    box.appendChild(d);
  });
}
function renderResults(){
  if(!$('#mix')) return;
  const chosen = WINDOWS.map(([w]) => route[w]).filter(Boolean);
  const mix = $('#mix'), key = $('#mixkey'), list = $('#matches');
  if(!chosen.length){ mix.innerHTML = ''; key.innerHTML = '<li class="empty">Choose at least one elective to see your mix.</li>'; list.innerHTML = '<li class="empty" style="padding:12px 0">Your matches will appear here.</li>'; return; }
  const scored = D.roles.map(r => { let s = 0; r.els.forEach(e => { if(chosen.includes(e.m)) s += e.s; });
    if(s && r.core.some(x => x.c === course)) s += 0.5; if(s && r.courses.includes(course)) s += (r.coursesPartial && r.coursesPartial[course]) ? 0.25 : 0.5; return {r, s}; }).filter(x => x.s > 0);
  const per = {}; scored.forEach(({r, s}) => per[r.strand] = (per[r.strand] || 0) + s);
  const tot = Object.values(per).reduce((a,b) => a + b, 0);
  const rows = Object.entries(per).sort((a,b) => b[1] - a[1]);
  mix.innerHTML = rows.map(([s, v]) => `<span style="width:${v/tot*100}%;background:${COLOURS[s]}" title="${esc(D.strands[s].name)}"></span>`).join('');
  key.innerHTML = rows.slice(0, 8).map(([s, v]) => `<li><span class="dot" style="background:${COLOURS[s]}"></span><button data-strand="${s}">${esc(D.strands[s].name)}</button><b>${Math.round(v/tot*100)}%</b></li>`).join('');
  key.querySelectorAll('[data-strand]').forEach(b => b.onclick = () => openStrand(b.dataset.strand));
  const lvlRank = {entry:0, 'early-career':1, 'needs-postgrad':2, senior:3};
  scored.sort((a,b) => b.s - a.s || lvlRank[a.r.lvl] - lvlRank[b.r.lvl]);
  list.innerHTML = scored.slice(0, 12).map(({r}) => roleRow(r, esc(D.strands[r.strand].name) + ' · links to ' + r.els.filter(e => chosen.includes(e.m)).map(e => esc(short(e.m))).join(', ') + (r.coursesPartial && r.coursesPartial[course] ? ' · Usually asks for a sport science degree: your course covers some sport science, and relevant electives and experience help' : ''))).join('');
  wireRoles(list);
}

/* ---------- postgraduate ---------- */
function renderPG(){
  if(!$('#pglist')) return;
  const box = $('#pglist');
  box.innerHTML = D.pg.courses.filter(p => p.verified !== false).map(p => `<li><a href="${esc(p.url)}" target="_blank" rel="noopener" style="display:block;padding:12px 4px;text-decoration:none;color:inherit"><span class="t" style="font-weight:700;color:var(--crimson)">${esc(p.title)}</span> <small>${esc(p.length || '')}</small><br><small style="color:var(--ink-2)">Leads to: ${esc((p.leadsTo || []).slice(0,4).join(', '))}</small></a></li>`).join('');
}

/* ---------- search ---------- */
const q = $('#q'), qres = $('#qres');
q.addEventListener('input', () => {
  const v = q.value.trim().toLowerCase(); if(v.length < 2){ qres.hidden = true; return; }
  const hits = D.roles.filter(r => (r.t + ' ' + r.alt.join(' ')).toLowerCase().includes(v)).slice(0, 10);
  qres.innerHTML = hits.length ? hits.map(r => `<li><button data-role="${r.id}"><span class="dot" style="background:${COLOURS[r.strand]}"></span>${esc(r.t)}</button></li>`).join('') : '<li style="padding:10px">No careers match. Try a broader word, like "coach" or "NHS".</li>';
  qres.hidden = false; qres.querySelectorAll('[data-role]').forEach(b => b.onclick = () => { qres.hidden = true; q.value = ''; openRole(b.dataset.role); });
});
document.addEventListener('click', e => { if(!e.target.closest('.search')) qres.hidden = true; });

/* ---------- go ---------- */
renderCourses(); renderMap(true); renderSlots(); renderResults(); renderPG();
{ const tp = $('#trainPause'); if(tp){ if(matchMedia('(prefers-reduced-motion: reduce)').matches) tp.parentElement.hidden = true; let off = false; tp.onclick = () => { off = !off; const svg = $('#map'); off ? svg.pauseAnimations() : svg.unpauseAnimations(); tp.textContent = off ? 'Start the moving trains' : 'Pause the moving trains'; tp.setAttribute('aria-pressed', off); }; } }
// arriving from another page with a career pathway to show, e.g. map.html?line=coach
{ const ln = new URLSearchParams(location.search).get('line'); if(ln && D.strands[ln] && $('#map')){ setTimeout(() => { pin({lines:[ln]}); const t = $('#mappin'); scrollTo({top: t.getBoundingClientRect().top + scrollY - 84}); }, 50); } }
function strandMix(){
  const chosen = WINDOWS.map(([w]) => route[w]).filter(Boolean); const per = {};
  D.roles.forEach(r => { let s = 0; r.els.forEach(e => { if(chosen.includes(e.m)) s += e.s; }); if(s) per[r.strand] = (per[r.strand] || 0) + s; });
  return Object.entries(per).sort((a,b) => b[1] - a[1]).map(x => x[0]);
}
window.YR = {openStation, moduleInfo, excluded, route: () => route, D, COLOURS, ORDER, WINDOWS, short, panel, openStrand, openRole, focusOn, clearFocus, pin, esc, strandMix, state: () => ({course, route}), courseName: () => D.courses[course].name.replace('BSc (Hons) ','')};
})();
/* Phones: show the whole route map on screen; pinch to zoom in */
(function(){ const b = document.getElementById('mapFit'), w = document.querySelector('.mapwrap'); if(!b || !w) return;
  b.onclick = () => { const on = !w.classList.contains('fit'); w.classList.toggle('fit', on); b.setAttribute('aria-pressed', on); b.textContent = on ? 'go back to the full-size map' : 'fit the whole map on screen'; };
})();
