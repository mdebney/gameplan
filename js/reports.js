/* Game Plan: course pathway reports (reports.html).
   One printable summary per course, built at page load from data/data.js and data/jobs.js,
   so it is always as current as the latest job update. ?course=SES opens a course directly. */
(function(){
'use strict';
const box = document.getElementById('report');
if(!box || !window.YR || !window.YR2 || !window.YR_PAY) return;
const {D, COLOURS, ORDER, esc} = window.YR;
const {J, textOn, fmtDate} = window.YR2;
const {payData, MINPAY, k} = window.YR_PAY;
const LINES = [...ORDER, 'wider'].filter(s => D.strands[s]);
const COURSES = Object.keys(D.courses);
const WIN = [['L5', 'Year 2'], ['L6S1', 'Year 3, semester 1'], ['L6S2', 'Year 3, semester 2']];
const ASKS = ['Professional registration', 'Postgraduate study', 'Sport-related degree', 'Award or certificate'];
const PGLIST = Array.isArray(D.pg.courses) ? D.pg.courses : Object.values(D.pg.courses || {});
const pgFits = (id, c) => { const x = PGLIST.find(p => p.id === id); return !!x && (!x.bestFromUG || x.bestFromUG.includes(c)); };
/* Core modules on this course that relate to a pathway, from each career role's own core-module links */
const coreFor = (s, c) => [...new Set(D.roles.filter(r => r.strand === s).flatMap(r => (r.core || []).filter(x => x.c === c).map(x => x.m)))].sort((a, b) => a.localeCompare(b));
const pgTitle = id => { const list = Array.isArray(D.pg.courses) ? D.pg.courses : Object.values(D.pg.courses || {}); const c = list.find(x => x.id === id); return c ? c.title : ''; };
const range = x => x.n >= MINPAY && x.lo ? (Math.round(x.lo / 1000) === Math.round(x.hi / 1000) ? k(x.lo) : `${k(x.lo)}–${k(x.hi)}`) : '';
const firstDate = J.reduce((m, j) => j.f && (!m || j.f < m) ? j.f : m, '');
const updated = (window.JOBS_DATA || {}).updated || '';

let course = (() => { const c = new URLSearchParams(location.search).get('course'); return COURSES.includes(c) ? c : COURSES[0]; })();

function lineInfo(s){
  const all = J.filter(j => j.s === s);
  const pay = payData(s);
  const asks = ASKS.map(a => ({a, n: all.filter(j => (j.ask || []).includes(a)).length})).filter(x => x.n).sort((a, b) => b.n - a.n);
  // example adverts: complete records first, Sheffield area first, then newest
  const ex = all.filter(j => j.du).concat(all.filter(j => !j.du)).slice().sort((a, b) => (a.r === 'local' ? 0 : 1) - (b.r === 'local' ? 0 : 1) || (b.f || '').localeCompare(a.f || '')).slice(0, 3);
  return {s, all, pay, asks, ex};
}

function render(){
  const C = D.courses[course], excluded = new Set(C.excluded || []);
  const lines = LINES.map(lineInfo); // route map order, never ranked
  document.querySelectorAll('#rpcourses button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === course));
  const url = new URL(location.href); url.searchParams.set('course', course); history.replaceState(null, '', url);

  box.innerHTML = `
  <article class="rp-doc">
    <header class="rp-head">
      <p class="rp-kicker">Game Plan · Course pathway report</p>
      <h2>${esc(C.name)}</h2>
      <p class="rp-meta">${[C.ucas ? `UCAS ${esc(C.ucas)}` : '', ...(C.accreditation || []).map(esc)].filter(Boolean).join(' · ')}</p>
      <div class="rp-made"><p><b>Made for ${esc(C.name.replace('BSc (Hons) ', ''))}.</b> The electives, core modules and postgraduate options in this report are the ones for this course. Pay and example adverts come from jobs across the sector, so they are the same in every course report.</p>${excluded.size ? `<p>Not an elective on this course, because it is already covered in the core modules: ${[...excluded].map(esc).join('; ')}.</p>` : ''}</div>
      <p class="rp-meta">Built from ${J.length} job adverts recorded since ${fmtDate(firstDate)}${updated ? `, last updated ${fmtDate(updated)}` : ''}. Pay comes from adverts across the sector, not the salaries of Hallam graduates.</p>
    </header>

    <section class="rp-sum" aria-labelledby="rpsumh">
      <h3 id="rpsumh">At a glance</h3>
      <div class="rp-tablewrap" tabindex="0" role="region" aria-label="At a glance table (scrolls sideways on small screens)">
      <table>
        <thead><tr><th scope="col">Career pathway</th><th scope="col">Adverts recorded</th><th scope="col">Starting out</th><th scope="col">Building experience</th><th scope="col">Leading</th></tr></thead>
        <tbody>${lines.map(l => `<tr><th scope="row"><span class="dot" style="background:${COLOURS[l.s] || '#888'}" aria-hidden="true"></span><a href="#rp-${l.s}">${esc(D.strands[l.s].name)}</a></th><td>${l.all.length}</td>${l.pay.slice(0, 3).map(x => `<td>${range(x) || '<span class="rp-na">–</span>'}</td>`).join('')}</tr>`).join('')}</tbody>
      </table></div>
      <p class="rp-foot">Pay is the typical advertised range (needs ${MINPAY} or more adverts or role profiles). A dash means there isn't enough data yet. Advert counts show how many adverts we have recorded so far, not how much each career is hiring.</p>
    </section>

    ${lines.map(l => {
      const S = D.strands[l.s], R = (S.routes || {})[course] || {};
      const wins = WIN.map(([w, label]) => ({label, mods: (R[w] || []).filter(m => !excluded.has(m))})).filter(x => x.mods.length);
      const pg = (S.pg || []).filter(id => pgFits(id, course)).map(pgTitle).filter(Boolean);
      const core = coreFor(l.s, course);
      return `<section class="rp-line" id="rp-${l.s}" style="--c:${COLOURS[l.s] || '#888'}" aria-labelledby="rph-${l.s}">
        <h3 id="rph-${l.s}">${esc(S.name)}</h3>
        <p class="rp-blurb">${esc(S.blurb || '')}</p>
        <div class="rp-cols">
          <div>
            <h4>Electives that help</h4>
            ${wins.length ? `<dl class="rp-mods">${wins.map(w => `<dt>${w.label}</dt><dd>${w.mods.map(esc).join('; ')}</dd>`).join('')}</dl>` : '<p class="rp-na">Open to any degree: your electives don\'t limit these careers.</p>'}
            ${core.length ? `<h4>Core modules that help</h4><ul class="rp-list">${core.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}
            ${pg.length ? `<h4>Postgraduate options at Hallam</h4><ul class="rp-list">${pg.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` :(S.pg || []).length ? `<h4>Postgraduate options at Hallam</h4><p class="rp-na">None of the Hallam postgraduate courses on this pathway is listed as a typical next step from this course. That doesn't rule them out: check the entry requirements in <a href="next-steps.html?line=${l.s}#conn">Postgraduate study</a>.</p>` : ''}
          </div>
          <div>
            <h4>Pay as you progress</h4>
            <ol class="rp-pay">${l.pay.map(x => `<li><span>${x.label}</span><b>${range(x) || '<span class="rp-na">Not enough data yet</span>'}</b></li>`).join('')}</ol>
            ${l.asks.length ? `<h4>What adverts ask for</h4><p class="rp-asks">${l.asks.map(a => `${esc(a.a)} <b>${Math.round(a.n / l.all.length * 100)}%</b>`).join(' · ')}</p>` : ''}
          </div>
          <div>
            <h4>Example adverts</h4>
            ${l.ex.length ? `<ul class="rp-jobs">${l.ex.map(j => `<li><a href="${esc(j.u || 'jobs.html')}" rel="noopener">${esc(j.t)}</a><span>${esc(j.e || '')}${j.l ? `, ${esc(j.l)}` : ''}</span>${j.p ? `<span>${esc(j.p)}</span>` : ''}${j.f ? `<span>Recorded ${fmtDate(j.f)}</span>` : ''}</li>`).join('')}</ul>` : '<p class="rp-na">No adverts recorded on this pathway yet.</p>'}
            <p class="rp-more"><a href="jobs.html">${l.all.length} adverts recorded on this pathway</a></p>
          </div>
        </div>
      </section>`; }).join('')}
  </article>`;
}

const chips = document.getElementById('rpcourses');
chips.innerHTML = COURSES.map(c => `<button type="button" data-c="${c}" aria-pressed="false">${esc(D.courses[c].name.replace('BSc (Hons) ', ''))}</button>`).join('');
chips.querySelectorAll('button').forEach(b => b.onclick = () => { course = b.dataset.c; render(); });
document.getElementById('rpprint').onclick = () => window.print();
render();
})();
