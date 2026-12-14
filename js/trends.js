/* Game Plan: "How the sector is changing" — trends drawn from every dated job record.
   Switch it with data-show on <section id="trends"> in jobs.html:
     "preview" shows it now, with an early-data note
     "auto"    stays hidden until there are MIN_WEEKS weeks of records, then appears by itself
     "off"     hides it */
(function(){
'use strict';
const box = document.getElementById('trends');
if(!box || !window.YR2) return;
const {D, esc, ORDER} = window.YR;
const J = window.YR2.J;
const MIN_WEEKS = 12, MINPAY = 5; // same pay rule as the Pay page
const mode = box.dataset.show || 'auto';

const NS = 'http://www.w3.org/2000/svg';
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const day = s => new Date(s + 'T12:00:00Z');
const iso = d => d.toISOString().slice(0, 10);
const weekOf = s => { const d = day(s), w = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - w); return iso(d); };
const monthOf = s => s.slice(0, 7);
const wkLabel = w => { const d = day(w); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`; };
const moLabel = m => `${MON[+m.slice(5) - 1]} ${m.slice(2, 4)}`;
const k = n => '£' + Math.round(n / 1000) + 'k';
const med = a => { if(!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m-1] + s[m]) / 2; };
function parsePay(p){ // same rule as the Pay page: annual salaries only
  if(!p || /hour|per day|daily|a day|session|per week|weekly|\$|US\$|€|unpaid/i.test(p)) return null;
  const v = [...p.matchAll(/£\s?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s?(k\b)?/gi)].map(m => parseFloat(m[1].replace(/,/g, '')) * (m[2] ? 1000 : 1)).filter(n => n >= 15000 && n <= 250000);
  return v.length && Math.max(...v) <= Math.min(...v) * 2.2 ? (Math.min(...v) + Math.max(...v)) / 2 : null;
}

const all = J.filter(j => j.f);
if(!all.length) return;
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
// Trends start when the regular twice-weekly job searches began. Before that the dataset was being set up:
// large one-off sweeps that found far more adverts per week than the regular searches will, which would skew the charts.
const TREND_START = '2026-12-14';
const lastFound = all.reduce((m, j) => j.f > m ? j.f : m, all[0].f);
// Leave out adverts found during set-up, and adverts that had already closed before trends start
// (older examples gathered selectively, for example a look back at pre-season football recruitment).
// Both stay on the site as dated examples; they are just not counted here.
const jobs = all.filter(j => j.f >= TREND_START && !(isDate(j.c) && j.c < TREND_START));
const older = all.length - jobs.length;
if(!jobs.length){ box.hidden = true; return; }
const firstFound = TREND_START;
// The month an advert counts in: its closing date when we have one (the advert was open then),
// otherwise the date we found it. A closing date after our latest records counts as the date found.
const when = j => isDate(j.c) && j.c <= lastFound ? j.c : j.f;
// every week from the first record to the latest, so quiet weeks show as gaps, not missing bars
const first = weekOf(firstFound);
const last = weekOf(lastFound);
const weeks = []; for(let d = day(first); iso(d) <= last; d.setUTCDate(d.getUTCDate() + 7)) weeks.push(iso(d));
// every month from the first record to the latest
const months = []; { const m0 = monthOf(firstFound), m1 = monthOf(lastFound);
  for(let y = +m0.slice(0, 4), mo = +m0.slice(5); `${y}-${String(mo).padStart(2, '0')}` <= m1; mo === 12 ? (y++, mo = 1) : mo++) months.push(`${y}-${String(mo).padStart(2, '0')}`); }
if(mode === 'off' || (mode === 'auto' && weeks.length < MIN_WEEKS)){ box.hidden = true; return; }

/* ---------- shared tooltip ---------- */
const tip = document.createElement('div'); tip.className = 'tr-tip'; tip.setAttribute('role', 'status'); tip.hidden = true; document.body.appendChild(tip);
function bindTip(svg){
  const show = (el, x, y) => { tip.textContent = el.dataset.tip; tip.hidden = false; const r = tip.getBoundingClientRect(); tip.style.left = Math.min(innerWidth - r.width - 8, Math.max(8, x - r.width / 2)) + 'px'; tip.style.top = (y - r.height - 12 + scrollY) + 'px'; };
  svg.addEventListener('pointermove', e => { const el = e.target.closest('[data-tip]'); if(el) show(el, e.clientX, e.clientY); else tip.hidden = true; });
  svg.addEventListener('pointerleave', () => tip.hidden = true);
}
const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for(const a in attrs) n.setAttribute(a, attrs[a]); if(parent) parent.appendChild(n); return n; };
const nice = v => { const p = Math.pow(10, Math.floor(Math.log10(v || 1))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
const table = (caption, head, rows) => `<details class="tr-table"><summary>Show as a table</summary><table><caption class="sr-only">${caption}</caption><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></details>`;

/* ---------- column chart (one series) ---------- */
function columns(host, labels, vals, tipFor, label){
  const W = Math.round(Math.max(300, Math.min(640, host.clientWidth || 640))), H = 220, L = 34, R = 8, T = 12, B = 28, n = labels.length;
  const max = nice(Math.max(...vals, 1)), bw = (W - L - R) / n, gap = Math.min(10, bw * .3);
  const svg = el('svg', {viewBox:`0 0 ${W} ${H}`, class:'tr-svg', role:'img', 'aria-label': label}, host);
  [0, .5, 1].forEach(f => { const y = T + (H - T - B) * (1 - f); el('line', {x1:L, x2:W - R, y1:y, y2:y, class:'tr-grid'}, svg); el('text', {x:L - 6, y:y + 4, class:'tr-ax', 'text-anchor':'end'}, svg).textContent = Math.round(max * f); });
  const every = Math.ceil(n / 8);
  vals.forEach((v, i) => {
    const x = L + i * bw + gap / 2, h = (H - T - B) * v / max, y = H - B - h, w = Math.max(2, bw - gap), r = Math.min(4, w / 2, h);
    // hit area taller than the mark
    el('rect', {x:L + i * bw, y:T, width:bw, height:H - T - B, fill:'transparent', 'data-tip': tipFor(i)}, svg);
    if(v) el('path', {d:`M${x},${H - B}V${y + r}q0,-${r} ${r},-${r}h${w - 2 * r}q${r},0 ${r},${r}V${H - B}Z`, class:'tr-bar', 'data-tip': tipFor(i)}, svg);
    if(i % every === 0) el('text', {x:x + w / 2, y:H - 8, class:'tr-ax', 'text-anchor':'middle'}, svg).textContent = labels[i];
  });
  el('line', {x1:L, x2:W - R, y1:H - B, y2:H - B, class:'tr-base'}, svg);
  bindTip(svg);
}

/* ---------- small multiple: one measure month by month ---------- */
function mini(host, title, pts, fmt, yMax, note){
  // pts: [{m, v, n}] with v null when too few adverts
  const W = 280, H = 150, L = 40, R = 14, T = 14, B = 26;
  const fig = document.createElement('figure'); fig.className = 'tr-mini'; host.appendChild(fig);
  const ok = pts.filter(p => p.v != null);
  fig.innerHTML = `<figcaption><b>${esc(title)}</b>${ok.length ? `<span>${fmt(ok[ok.length - 1].v)} in ${moLabel(ok[ok.length - 1].m)}</span>` : `<span>Not enough adverts yet</span>`}</figcaption>`;
  const svg = el('svg', {viewBox:`0 0 ${W} ${H}`, class:'tr-svg', role:'img', 'aria-label': `${title}: ` + (ok.map(p => `${moLabel(p.m)} ${fmt(p.v)}`).join(', ') || 'not enough adverts yet')}, fig);
  const n = pts.length, x = i => n === 1 ? (L + W - R) / 2 : L + (W - L - R) * i / (n - 1), y = v => T + (H - T - B) * (1 - v / yMax);
  [0, .5, 1].forEach(f => { el('line', {x1:L, x2:W - R, y1:y(yMax * f), y2:y(yMax * f), class:'tr-grid'}, svg); el('text', {x:L - 6, y:y(yMax * f) + 4, class:'tr-ax', 'text-anchor':'end'}, svg).textContent = fmt(yMax * f); });
  pts.forEach((p, i) => { if(n <= 6 || i % Math.ceil(n / 6) === 0) el('text', {x:x(i), y:H - 8, class:'tr-ax', 'text-anchor':'middle'}, svg).textContent = moLabel(p.m); });
  // line only through months with enough adverts; a gap stays a gap
  let d = ''; pts.forEach((p, i) => { if(p.v == null){ d += ' '; return; } d += (d && !d.endsWith(' ') ? 'L' : 'M') + x(i) + ',' + y(p.v); });
  d.split(' ').filter(Boolean).forEach(seg => el('path', {d:seg, class:'tr-line'}, svg));
  pts.forEach((p, i) => { if(p.v == null) return; el('circle', {cx:x(i), cy:y(p.v), r:14, fill:'transparent', 'data-tip': `${moLabel(p.m)}: ${fmt(p.v)} (${p.n} adverts)`}, svg); el('circle', {cx:x(i), cy:y(p.v), r:4.5, class:'tr-dot', 'data-tip': `${moLabel(p.m)}: ${fmt(p.v)} (${p.n} adverts)`}, svg); });
  if(note) fig.insertAdjacentHTML('beforeend', `<p class="tr-note">${note}</p>`);
  bindTip(svg);
}

/* ---------- data ---------- */
const perWeek = weeks.map(w => jobs.filter(j => weekOf(j.f) === w).length);
const lastWeek = weeks[weeks.length - 1];
const local = jobs.filter(j => j.r === 'local').length;
const strands = [...ORDER, 'wider'].filter(s => D.strands[s]).map(s => ({s, name:D.strands[s].name, n:jobs.filter(j => j.s === s).length, w:jobs.filter(j => j.s === s && weekOf(j.f) === lastWeek).length})).filter(x => x.n); // route map order, never ranked
const STEPS = [['early', 'Starting out'], ['mid', 'Building experience'], ['lead', 'Leading'], ['top', 'Most senior roles']];
const pay = STEPS.map(([st, label]) => ({label, pts:months.map(m => { const v = jobs.filter(j => j.cs === st && monthOf(when(j)) === m).map(j => parsePay(j.p)).filter(Boolean); return {m, v:v.length >= MINPAY ? med(v) : null, n:v.length}; })}));
const payMax = nice(Math.max(30000, ...pay.flatMap(p => p.pts.map(x => x.v || 0))));
const ASKS = [['Professional registration', 'Professional registration'], ['Postgraduate study', 'A postgraduate qualification'], ['Sport-related degree', 'A sport-related degree'], ['Award or certificate', 'An award or certificate']];
const asks = ASKS.map(([key, label]) => ({label, pts:months.map(m => { const here = jobs.filter(j => monthOf(when(j)) === m); return {m, v:here.length >= 10 ? here.filter(j => (j.ask || []).includes(key)).length / here.length : null, n:here.length}; })}));
const pct = v => Math.round(v * 100) + '%';

/* ---------- render ---------- */
const early = weeks.length < MIN_WEEKS;
box.innerHTML = `
  <div class="sec-head"><h2 id="trendsh">How the sector is changing</h2>
  <p>Every advert we record is kept and dated, so over time these charts can show how advertised pay moves and what employers ask for. Advert counts reflect how much we have searched as well as the sector itself, so they are not a measure of how much each career is hiring.</p>
  ${older ? `<p class="tr-sub">These charts start from the week of ${wkLabel(first)} ${day(first).getUTCFullYear()}, when regular twice-weekly searches began. The ${older} adverts gathered while the site was being set up, or that had already closed by then, stay on the site as examples but are not counted here.</p>` : ''}</div>
  ${early ? `<p class="tr-early" role="note"><b>Early preview.</b> Records started on ${wkLabel(first)} ${day(first).getUTCFullYear()}, so there ${weeks.length > 1 ? 'are' : 'is'} only ${weeks.length} week${weeks.length > 1 ? 's' : ''} of data. Trends become meaningful after about ${MIN_WEEKS} weeks.</p>` : ''}
  <div class="tr-stats">
    <p><b>${jobs.length}</b><span>adverts recorded since regular searches began</span></p>
    <p><b>${weeks.length}</b><span>week${weeks.length > 1 ? 's' : ''} of records</span></p>
    <p><b>${perWeek[perWeek.length - 1]}</b><span>found in the week of ${wkLabel(lastWeek)}</span></p>
    <p><b>${Math.round(local / jobs.length * 100)}%</b><span>in Sheffield and South Yorkshire</span></p>
  </div>
  <div class="tr-grid2">
    <figure class="tr-fig"><figcaption><b>Adverts recorded each week</b><span>Week starting</span></figcaption><div id="trWeeks"></div>
      ${table('Adverts recorded each week', ['Week starting', 'Adverts'], weeks.map((w, i) => [wkLabel(w), perWeek[i]]))}</figure>
    <figure class="tr-fig"><figcaption><b>Adverts by career pathway</b><span>All weeks · this week</span></figcaption>
      <ol class="tr-hbars">${strands.map(x => `<li><span class="tr-name">${esc(x.name)}</span><span class="tr-track"><i style="width:${(x.n / strands[0].n * 100).toFixed(1)}%"></i></span><span class="tr-n">${x.n}${x.w ? ` <small>+${x.w}</small>` : ''}</span></li>`).join('')}</ol></figure>
  </div>
  <h3 class="tr-h">Typical advertised pay at each career step, month by month</h3>
  <p class="tr-sub">Middle of the advertised salary range, for adverts that give an annual salary. Each advert counts in the month it closed, or the month we found it if it gives no closing date. A month needs at least ${MINPAY} such adverts to show.</p>
  <div class="tr-minis" id="trPay"></div>
  ${table('Typical advertised pay by career step and month', ['Career step', ...months.map(moLabel)], pay.map(p => [p.label, ...p.pts.map(x => x.v ? `${k(x.v)} (${x.n})` : '–')]))}
  <h3 class="tr-h">What adverts ask for, month by month</h3>
  <p class="tr-sub">Share of adverts open that month that ask for each, counted by closing date (or the date found if there is none). A month needs at least 10 adverts to show.</p>
  <div class="tr-minis" id="trAsk"></div>
  ${table('Share of adverts asking for each requirement by month', ['Requirement', ...months.map(moLabel)], asks.map(a => [a.label, ...a.pts.map(x => x.v != null ? pct(x.v) : '–')]))}
`;
columns(box.querySelector('#trWeeks'), weeks.map(wkLabel), perWeek, i => `Week of ${wkLabel(weeks[i])}: ${perWeek[i]} adverts`, 'Adverts recorded each week: ' + weeks.map((w, i) => `${wkLabel(w)} ${perWeek[i]}`).join(', '));
pay.forEach(p => mini(box.querySelector('#trPay'), p.label, p.pts, k, payMax));
asks.forEach(a => mini(box.querySelector('#trAsk'), a.label, a.pts, pct, 1));
})();
