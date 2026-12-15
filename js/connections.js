/* =========================================================
   Make your connection: postgraduate routes as interchanges
   Loaded after data files, before app.js. Renders on the Next steps page.
   ========================================================= */
(function(){
const D = window.CAREERS_DATA, JD = window.JOBS_DATA;
const PG = D.pg, COURSES = PG.courses.filter(c => c.verified !== false);
const isSchool = c => /\/sport-and-physical-activity\//.test(c.url || '');
const byId = id => COURSES.find(c => c.id === id);
let COLOURS = {}, ORDER = [];
const DISCOUNT = (PG.schemes || []).find(s => /discount/.test(s.id));

/* How much each pathway relies on further study.
   'need' entries are professional-registration facts; the rest come from what adverts ask for. */
const NEED = {
  teach: "To teach in most state schools in England you need Qualified Teacher Status (QTS). A PGCE with QTS is the most common route; school-based and apprenticeship routes also exist. Coaching, school sport and further education roles do not always need it.",
  psych: "To become a registered sport and exercise psychologist you take a master's like Hallam's (accredited by the BPS and endorsed by CASES), then two to four years of supervised training before HCPC registration. Your first degree decides the training route: with a BPS-accredited psychology degree you can take the BPS route (QSEP Stage 2); with a sport and exercise science degree you take the CASES route (SEPAR), which asks you to show some core psychology knowledge. Welfare, safeguarding and player care roles usually do not need this.",
  clinical: "Physiotherapy, occupational therapy, dietetics and nursing all need a pre-registration course before you can register and practise. From 2027, registering as a clinical exercise physiologist will need an accredited master's in clinical exercise physiology. Many exercise referral and healthcare science support roles do not need further study. If injury and rehabilitation in sport is what interests you, a sports therapy master's is another option alongside physiotherapy."
};
const WHY = {
  research: "University lecturing and research roles usually ask for a PhD, or for you to be working towards one. Any of the master's courses can be a step towards research, through its research methods training and independent project. Technician and research assistant roles often ask for a degree or master's.",
  perf: "Many applied sport science and strength and conditioning roles ask for a master's, often alongside accreditation such as CASES or UKSCA. Internships and entry roles often do not.",
  therapy: "Sports therapists can practise with a degree accredited by The Society of Sports Therapists (SST), such as Hallam's BSc Sports Therapy. Graduates of other sport degrees can qualify through an SST-accredited sports therapy master's, a conversion course offered at some other universities. Physiotherapy is a separate profession and needs a pre-registration master's.",
  analysis: "Most analyst roles ask for a degree, a portfolio and software skills. A master's can help with data science and research-heavy roles."
};
/* Transparency: routes that sit outside Hallam, said plainly and briefly */
const BEYOND_HALLAM = {
  psych: "The supervised training after the master's (CASES SEPAR or BPS QSEP Stage 2, or a professional doctorate elsewhere) is completed while working, not as a Hallam course.",
  perf: "CASES Accreditation usually comes through CASES Supervised Experience (at least two years working with an accredited supervisor), and S&C coaches often add UKSCA accreditation. Sport nutritionists usually need a sport and exercise nutrition master's and SENr registration; that master's is offered at other universities, not Hallam.",
  analysis: "Hallam does not run a dedicated performance analysis or sports engineering master's; some other universities do. Many analysts progress through experience, a portfolio and software skills instead.",
  community: "Hallam does not run a dedicated physical activity and public health master's; some other universities do. MSc Public Health is the closest option here.",
  coach: "Hallam does not run a sport coaching master's. For most coaches, governing body coaching awards and experience are the main route.",
  teach: "Besides a university PGCE, you can train through school-based routes or a teacher degree apprenticeship.",
  clinical: "The accredited clinical exercise physiology master's needed for AHCS registration is offered at other universities; Hallam does not currently list one. The route for experienced practitioners without it closes on 31 December 2026.",
  therapy: "Pitch-side work usually also needs a sport-specific pre-hospital care award, such as RFU PHICIS or the FA's ITMMiF. Hallam does not run a sports therapy master's; SST-accredited conversion master's are offered at some other universities."
};
/* Professional qualifications: gained while working or alongside study, not university courses.
   Facts from the CASES careers guide (2026) and the professional bodies. */
const PROF = [
  {t:'CASES Supervised Experience, then CASES Accreditation', for:['perf','research','analysis','clinical'], what:'At least two years working with a CASES-accredited supervisor, open to anyone with a sport and exercise science degree. It leads to CASES Accreditation, which some employers (including the Premier League and the UK Sports Institute) ask for.', url:'https://www.cases.org.uk'},
  {t:'CASES Exercise Science Certified Practitioner', for:['clinical','community','fitness'], what:'A specialist award for people working in exercise referral, treatment or rehabilitation with clinical groups.', url:'https://www.cases.org.uk'},
  {t:'CASES SEPAR (Sport and Exercise Psychology Accreditation Route)', for:['psych'], what:'Two to four years of supervised practice after a sport and exercise psychology master\'s, leading to HCPC registration as a sport and exercise psychologist. CASES lists the fee as £4,295 (July 2026).', url:'https://www.cases.org.uk'},
  {t:'BPS Qualification in Sport and Exercise Psychology (Stage 2)', for:['psych'], what:'The BPS route to the same HCPC registration, for people with a BPS-accredited psychology degree plus a BPS-accredited master\'s. At least two years.', url:'https://bps.org.uk/node/874'},
  {t:'AHCS registration as a clinical exercise physiologist', for:['clinical'], what:'Through an accredited clinical exercise physiology master\'s (not currently at Hallam). The route for experienced practitioners closes on 31 December 2026.', url:'https://www.clinicalexercisephysiology.org.uk'},
  {t:'UKSCA Accredited Strength and Conditioning Coach', for:['perf','coach'], what:'Often expected for strength and conditioning jobs in the UK. Built through coaching experience and assessment.', url:'https://www.uksca.org.uk'},
  {t:'SENr (Sport and Exercise Nutrition register)', for:['perf'], what:'Increasingly expected for sport nutritionists, usually after a sport and exercise nutrition master\'s.', url:'https://www.senr.org.uk'},
  {t:'ISPAS performance analyst accreditation', for:['analysis'], what:'A professional accreditation route for performance analysts, alongside applied experience.', url:'https://ispas.com'},
  {t:'Fitness and exercise referral qualifications', for:['fitness','clinical','community'], what:'Level 2 gym instructing, Level 3 personal training and Level 3 exercise referral, with CIMSPA membership. Often gained alongside a degree.', url:'https://cimspa.co.uk'},
  {t:'Governing body coaching qualifications', for:['coach','develop','teach'], what:'Coaching awards from each sport\'s national governing body are the main route for most coaches.', url:''},
  {t:'Pre-hospital care in sport award', for:['therapy'], what:'Sport-specific awards such as RFU PHICIS or the FA\'s ITMMiF are usually needed for pitch-side work.', url:''},
  {t:'Higher education teaching fellowship', for:['research'], what:'Fellowship of the Higher Education Academy (Advance HE) or a teaching qualification such as a PGCHE, usually gained while working as a lecturer.', url:'https://www.advance-he.ac.uk'}
];
function stats(s){
  const J = (JD && JD.jobs || []).filter(j => j.s === s && j.ty !== 'volunteer' && j.st !== 'student');
  const n = J.filter(j => (j.ask || []).includes('Postgraduate study')).length;
  return {n, of: J.length, pct: J.length ? Math.round(100 * n / J.length) : 0};
}
function level(s){
  const st = stats(s);
  if(NEED[s]) return {k:'need', label:'Some roles need further study', short:'Some roles need further study', why: NEED[s], st};
  if(st.of >= 10 && st.pct >= 25) return {k:'often', label:'Further study often helps', short:'Further study often helps', why: WHY[s] || '', st};
  return {k:'stay', label:'Most people go straight into work', short:'Most go straight into work', why: WHY[s] || "Most roles on this pathway ask for a degree and experience rather than further study. A master's can still help you specialise, move up or change direction.", st};
}
const badges = c => (c.accreditation || []).map(a => /CASES/.test(a) ? 'CASES endorsed' : /British Psychological Society|BPS/.test(a) ? 'BPS accredited' : /IUSCA/.test(a) ? 'IUSCA accredited' : /NMC/.test(a) ? 'NMC approved' : /HCPC/.test(a) ? 'HCPC approved' : '').filter((x, i, a) => x && a.indexOf(x) === i);
const coursesFor = s => (D.strands[s] && D.strands[s].pg || []).map(byId).filter(Boolean).sort((a, b) => isSchool(b) - isSchool(a));
window.PGCONN = {level, stats, coursesFor, isSchool};

function render(){
  const box = document.getElementById('conn'); if(!box) return;
  ({COLOURS, ORDER} = window.YR);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const LINES = ORDER.slice();
  const qp = new URLSearchParams(location.search).get('line');
  let line = (qp && D.strands[qp] && qp !== 'wider') ? qp : '';
  let cmp = [];
  const draw = () => {
    const lv = line ? level(line) : null;
    const list = line ? coursesFor(line) : COURSES.slice().sort((a, b) => isSchool(b) - isSchool(a));
    const chips = `<div class="cn-pick"><label for="cnPick">Career pathway</label><select id="cnPick"><option value="">All pathways</option>${LINES.map(s => `<option value="${s}"${line === s ? ' selected' : ''}>${esc(D.strands[s].name)}</option>`).join('')}</select></div>`;
    const check = lv ? `<div class="cn-check cn-${lv.k}"><p class="cn-q">Do I need further study for ${esc(D.strands[line].name)}?</p><p class="cn-a">${esc(lv.label)}</p><p>${esc(lv.why)}</p>${BEYOND_HALLAM[line] ? `<p class="cn-beyond"><b>Beyond Hallam:</b> ${esc(BEYOND_HALLAM[line])}</p>` : ''}${lv.st.of ? `<p class="cn-data">${lv.st.n} of the ${lv.st.of} adverts we have found on this pathway asked for postgraduate study.</p>` : ''}</div>`
      : `<div class="cn-overview">${LINES.map(s => { const l = level(s); return `<button class="cn-ov cn-${l.k}" data-cl="${s}" style="--c:${COLOURS[s]}"><span class="dot" style="background:${COLOURS[s]}"></span><b>${esc(D.strands[s].short || D.strands[s].name)}</b><span>${esc(l.short)}</span></button>`; }).join('')}</div>`;
    box.innerHTML = `${chips}${check}
      <h2 class="cn-h">Connections${line ? ' from ' + esc(D.strands[line].name) : ''}</h2>
      ${line && NARROW.matches ? connMapNarrow(line, list, esc) : connMap(line, list, esc)}
      ${DISCOUNT ? `<div class="cn-disc"><b>Money off for Hallam graduates.</b> ${esc(DISCOUNT.summary)} It does not apply to PGCE or MPhil courses. <a href="${esc(DISCOUNT.url)}" target="_blank" rel="noopener">Check eligibility</a></div>` : ''}
      <div class="cn-disc cn-fund"><b>Paying for postgraduate study.</b> Home students can usually get a government Postgraduate Master's Loan towards fees and living costs. Some courses have their own funding instead, such as teacher training bursaries or the NHS Learning Support Fund. <a href="https://www.shu.ac.uk/study-here/postgraduate/loans" target="_blank" rel="noopener">Loans and funding at Hallam</a> · <a href="https://www.gov.uk/masters-loan" target="_blank" rel="noopener">Master's Loan on GOV.UK</a></div>
      ${profBlock(line, esc)}
      <h2 class="cn-h">All courses at a glance</h2>
      <div class="board cn-board"><div class="board-top"><span class="board-title">Postgraduate courses</span><span class="board-from">from Hallam${line ? ', ' + esc(D.strands[line].name) : ''}</span></div>
      <table class="cn-tab"><thead><tr><th scope="col">Course</th><th scope="col">Starts</th><th scope="col">Length</th><th scope="col">Can lead to</th><th scope="col"><span class="sr">Compare</span></th></tr></thead><tbody>
      ${list.map(c => `<tr class="${isSchool(c) ? 'own' : ''}"><td><button class="cn-open" data-cid="${c.id}">${esc(c.title)}</button>${isSchool(c) ? '<span class="cn-own">School of Sport and Physical Activity</span>' : '<span class="cn-else">Elsewhere at Hallam</span>'}${badges(c).map(b => `<span class="cn-badge">${b}</span>`).join('')}</td><td>${esc((c.startDates || [])[0] || '')}</td><td>${esc(c.length || '')}</td><td>${esc((c.leadsTo || []).slice(0, 3).join(', '))}</td><td><label class="cn-cmp"><input type="checkbox" data-cmp="${c.id}" ${cmp.includes(c.id) ? 'checked' : ''}> Compare</label></td></tr>`).join('')}
      </tbody></table></div>
      <div id="cnTicket"></div>
      ${compare(esc)}`;
    const pick = l => { line = l; cmp = []; draw(); history.replaceState(null, '', line ? '?line=' + line + '#conn' : location.pathname + '#conn'); };
    box.querySelectorAll('[data-cl]').forEach(b => b.onclick = e => { e.preventDefault(); pick(b.dataset.cl); const p = document.getElementById('cnPick'); if(p) p.focus(); });
    const fb = document.getElementById('cnFit'), wrap = box.querySelector('.cn-mapwrap');
    if(fb && wrap){ fb.parentElement.hidden = !(fitMap || wrap.scrollWidth > wrap.clientWidth + 4); fb.onclick = () => { fitMap = !fitMap; draw(); const n = document.getElementById('cnFit'); if(n) n.focus(); }; }
    const sel = document.getElementById('cnPick'); if(sel) sel.onchange = () => { pick(sel.value); document.getElementById('cnPick').focus(); };
    box.querySelectorAll('[data-cid]').forEach(b => b.onclick = () => ticket(b.dataset.cid, esc));
    box.querySelectorAll('[data-cmp]').forEach(b => b.onchange = () => { const id = b.dataset.cmp; cmp = b.checked ? [...cmp.filter(x => x !== id), id].slice(-2) : cmp.filter(x => x !== id); draw(); const el = document.getElementById('cnCompare'); if(el && cmp.length === 2) el.scrollIntoView({behavior:'smooth', block:'nearest'}); });
  };
  function profBlock(line, esc){
    const list = PROF.filter(p => !line || p.for.includes(line)); if(!list.length) return '';
    return `<h2 class="cn-h">Professional qualifications${line ? ' on this pathway' : ''}</h2><p class="cn-hint">These are not university courses. They are gained while working or alongside study, and some employers ask for them.</p>
      <div class="cn-prof">${list.map(p => `<div class="cn-pq"><b>${esc(p.t)}</b><p>${esc(p.what)}</p>${line ? '' : `<p class="cn-pq-lines">${p.for.map(s => `<span class="dot" style="background:${COLOURS[s]}"></span>${esc(D.strands[s].short || D.strands[s].name)}`).join(' ')}</p>`}${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">Find out more</a>` : ''}</div>`).join('')}</div>`;
  }
  function compare(esc){
    if(cmp.length < 2) return cmp.length ? '<p class="cn-hint">Tick one more course to compare them side by side.</p>' : '';
    const [a, b] = cmp.map(byId);
    const row = (t, f) => `<tr><th scope="row">${t}</th><td>${f(a)}</td><td>${f(b)}</td></tr>`;
    const li = x => x && x.length ? '<ul>' + x.map(i => `<li>${esc(i)}</li>`).join('') + '</ul>' : '<span class="muted">Not stated</span>';
    return `<div id="cnCompare"><h2 class="cn-h">Compare connections</h2><table class="cn-ctab"><thead><tr><th></th><th scope="col">${esc(a.title)}</th><th scope="col">${esc(b.title)}</th></tr></thead><tbody>
      ${row('Where', c => isSchool(c) ? 'School of Sport and Physical Activity' : 'Elsewhere at Hallam')}
      ${row('Length', c => esc(c.length || ''))}${row('Study mode', c => esc(c.mode || ''))}${row('Fees', c => c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">On the course page<span class="sr-only">, opens in a new tab</span></a>` : '')}
      ${row('Hallam graduate discount', c => DISCOUNT && (DISCOUNT.appliesTo || []).includes(c.id) ? 'Yes, if eligible' : 'Not listed for this course')}
      ${row('Entry', c => li(c.entryRequirements))}${row('Accreditation', c => li(c.accreditation))}${row('Can lead to', c => li(c.leadsTo))}
      </tbody></table></div>`;
  }
  function ticket(id, esc){
    const c = byId(id), el = document.getElementById('cnTicket'); if(!c) return;
    const li = x => x && x.length ? '<ul>' + x.map(i => `<li>${esc(typeof i === 'string' ? i : i.module + (i.why ? ': ' + i.why : ''))}</li>`).join('') + '</ul>' : '';
    const disc = DISCOUNT && (DISCOUNT.appliesTo || []).includes(c.id);
    el.innerHTML = `<div class="cn-ticket" tabindex="-1"><div class="cn-tk-head"><span>${isSchool(c) ? 'School of Sport and Physical Activity' : 'Elsewhere at Hallam'}</span><button class="linkbtn" id="cnClose">Close</button></div>
      <h3>${esc(c.title)}</h3><p class="cn-tk-meta">${esc(c.mode || '')} · ${esc(c.length || '')} · ${esc(c.campus || '')} · Starts ${esc((c.startDates || [])[0] || 'see course page')}</p>
      ${c.leadsTo && c.leadsTo.length ? `<h4>Can lead to</h4>${li(c.leadsTo)}` : ''}
      ${c.entryRequirements && c.entryRequirements.length ? `<h4>Entry requirements</h4>${li(c.entryRequirements)}` : ''}
      ${c.accreditation && c.accreditation.length ? `<h4>Accreditation</h4>${li(c.accreditation)}` : ''}
      ${c.helpfulElectives && c.helpfulElectives.length ? `<h4>Electives that relate well</h4>${li(c.helpfulElectives)}` : ''}
      ${c.url ? `<h4>Fees</h4><p>Current fees are on the <a href="${esc(c.url)}" target="_blank" rel="noopener">course page<span class="sr-only">, opens in a new tab</span></a>.${disc ? ' Hallam graduates may get £2,000 off a full-time course.' : ''}</p>` : ''}
      ${c.notes ? `<h4>Good to know</h4><p>${esc(c.notes)}</p>` : ''}
      <p><a class="btn" href="${esc(c.url)}" target="_blank" rel="noopener">See the course page</a></p><p class="cn-data">Checked on ${esc(PG.researchedOn || '')}. Always confirm details on the course page.</p></div>`;
    document.getElementById('cnClose').onclick = () => { el.innerHTML = ''; };
    el.querySelector('.cn-ticket').focus(); el.scrollIntoView({behavior:'smooth', block:'nearest'});
  }
  draw();
  if(NARROW.addEventListener) NARROW.addEventListener('change', () => { if(line) draw(); });
}

/* Phones: one pathway at the top, with its connecting courses listed down the page, so nothing scrolls sideways */
const NARROW = window.matchMedia('(max-width:700px)');
function connMapNarrow(line, list, esc){
  const own = list.filter(isSchool), other = list.filter(c => !isSchool(c));
  const W = 400, sx = 22, stopX = 56, rowH = 34; let y = 74;
  const cy = {}; own.forEach(c => { cy[c.id] = y; y += rowH; }); if(own.length && other.length) y += 30; const otherTop = y; other.forEach(c => { cy[c.id] = y; y += rowH; });
  const H = y + 4, col = COLOURS[line], l = level(line), sy = 22;
  let g = `<a href="${location.pathname}#conn" data-cl="" class="cn-termlink" aria-label="Show all pathways"><g class="cn-term"><circle cx="${sx}" cy="${sy}" r="11" fill="#fff" stroke="${col}" stroke-width="5"/>${l.k !== 'stay' ? `<circle cx="${sx}" cy="${sy}" r="4" fill="${col}"/>` : ''}<text x="${sx + 22}" y="${sy + 5}" class="cn-tl" fill="${col}">${esc(D.strands[line].name)}</text></g></a>`;
  if(own.length) g += `<text x="${stopX + 22}" y="${74 - 18}" class="cn-grp">School of Sport and Physical Activity</text>`;
  if(other.length) g += `<text x="${stopX + 22}" y="${otherTop - 18}" class="cn-grp">Elsewhere at Hallam</text>`;
  list.forEach(c => { const yy = cy[c.id];
    g = `<path d="M${sx},${sy + 12} L${sx},${yy - 14} Q${sx},${yy} ${sx + 14},${yy} L${stopX - 12},${yy}" class="cn-ln${isSchool(c) ? '' : ' else'}" stroke="${col}" stroke-width="4"/>` + g;
    g += `<g class="cn-stop${isSchool(c) ? ' own' : ''}"><rect x="${stopX - 12}" y="${yy - 9}" width="24" height="18" rx="6"/><text x="${stopX + 20}" y="${yy + 5}">${esc(c.title)}</text></g>`; });
  return `<div class="cn-mapwrap"><svg class="cn-map cn-map-narrow" viewBox="0 0 ${W} ${H}" role="group" aria-label="Connections from ${esc(D.strands[line].name)} to postgraduate courses at Hallam">${g}</svg></div>
    <p class="cn-key"><span class="cn-k1"></span> School of Sport and Physical Activity course <span class="cn-k2"></span> Elsewhere at Hallam <span class="cn-k3"></span> Filled centre: further study needed or often asked for</p>`;
}

/* A small route map: pathways (interchange) on the left, connecting courses on the right */
function connMap(line, list, esc){
  const lines = line ? [line] : ORDER.slice();
  const own = list.filter(isSchool), other = list.filter(c => !isSchool(c));
  const rowH = 34, top = 78;
  const cy = {}; let y = top;
  own.forEach(c => { cy[c.id] = y; y += rowH; }); if(own.length && other.length) y += 34; const otherTop = y; other.forEach(c => { cy[c.id] = y; y += rowH; });
  const H = Math.max(y, top + lines.length * rowH) + 10;
  const lx = 300, cx = 640;
  const ly = {}; const span = (H - top - 20); lines.forEach((s, i) => ly[s] = lines.length === 1 ? (top + (H - top) / 2 - 20) : top + i * (span / Math.max(1, lines.length - 1)));
  let g = `<text x="${lx}" y="22" text-anchor="end" class="col-h">Your career pathway</text><text x="${cx + 18}" y="22" class="col-h">Postgraduate course</text>`;
  if(own.length) g += `<text x="${cx + 18}" y="${top - 18}" class="cn-grp">School of Sport and Physical Activity</text>`;
  if(other.length) g += `<text x="${cx + 18}" y="${otherTop - 18}" class="cn-grp">Elsewhere at Hallam</text>`;
  lines.forEach(s => (D.strands[s].pg || []).forEach(id => { if(cy[id] === undefined) return; const y1 = ly[s], y2 = cy[id], mx = (lx + cx) / 2;
    g += `<path d="M${lx + 12},${y1} C${mx},${y1} ${mx},${y2} ${cx - 10},${y2}" class="cn-ln${byId(id) && isSchool(byId(id)) ? '' : ' else'}" stroke="${COLOURS[s]}" stroke-width="${line ? 5 : 3}"/>`; }));
  lines.forEach(s => { const l = level(s);
    const nm = D.strands[s].short || D.strands[s].name, to = line ? '' : s;
    g += `<a href="${to ? '?line=' + to : location.pathname}#conn" data-cl="${to}" class="cn-termlink" aria-label="${line ? 'Show all pathways' : 'Show connections for ' + esc(D.strands[s].name)}"><g class="cn-term"><rect x="${lx - 20 - nm.length * 8.6}" y="${ly[s] - 15}" width="${nm.length * 8.6 + 36}" height="30" fill="transparent"/><circle cx="${lx}" cy="${ly[s]}" r="11" fill="#fff" stroke="${COLOURS[s]}" stroke-width="5"/>${l.k !== 'stay' ? `<circle cx="${lx}" cy="${ly[s]}" r="4" fill="${COLOURS[s]}"/>` : ''}<text x="${lx - 20}" y="${ly[s] + 5}" text-anchor="end" class="cn-tl" fill="${COLOURS[s]}">${esc(nm)}</text></g></a>`; });
  list.forEach(c => { const y = cy[c.id];
    g += `<g class="cn-stop${isSchool(c) ? ' own' : ''}"><rect x="${cx - 12}" y="${y - 9}" width="24" height="18" rx="6"/><text x="${cx + 20}" y="${y + 5}">${esc(c.title)}</text></g>`; });
  return `<div class="cn-mapwrap${fitMap ? ' fit' : ''}" tabindex="0" role="region" aria-label="Connections map (scrolls sideways)"><svg class="cn-map" viewBox="0 0 1100 ${H}" role="group" aria-label="Connections from ${line ? esc(D.strands[line].name) : 'each career pathway'} to postgraduate courses at Hallam">${g}</svg></div>
    <p class="cn-fitp" hidden><button class="linkbtn" id="cnFit" aria-pressed="${fitMap}">${fitMap ? 'Show the map full size' : 'Fit the map to the screen'}</button></p>
    <p class="cn-key"><span class="cn-k1"></span> School of Sport and Physical Activity course <span class="cn-k2"></span> Elsewhere at Hallam <span class="cn-k3"></span> Filled centre: further study needed or often asked for</p>`;
}
let fitMap = NARROW.matches; // phones start with the whole map on screen; pinch to zoom
document.addEventListener('DOMContentLoaded', render);
})();
