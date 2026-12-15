/* Your Route v0.2: departures board, quiz and real-jobs tickets.
   Jobs come from data/jobs.js (window.JOBS_DATA), built from the weekly job finds. */
(function(){
'use strict';
const {D, COLOURS, ORDER, panel, openStrand, focusOn, clearFocus, esc} = window.YR;
const J = (window.JOBS_DATA || {jobs: []}).jobs;
const $ = s => document.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const today = new Date().toISOString().slice(0, 10);
const CODE = {perf:'S&C', analysis:'DATA', clinical:'CLINIC', therapy:'REHAB', community:'ACTIVE', teach:'PE', coach:'COACH', psych:'MIND', business:'BIZ', fitness:'FIT', research:'LAB', wider:'ANY', develop:'CLUB', commercial:'MEDIA'};
const STAGE = {student:'Student', early:'Starting out', mid:'Building', senior:'Leading'};
const REGION = {local:'Sheffield & South Yorkshire', uk:'UK', world:'Outside the UK'};
/* Skills shared by job adverts and the skills passport. Module links are a draft for module leaders to check. */
const SKILL_MOD = {
  'Communication': ['Sport and the Media', 'Coach Education and Development', 'Teaching as a Profession', 'Study Abroad (all of Semester 2, 60 credits)'],
  'Teamwork': [],
  'Working one-to-one with people': ['Exercise Prescription for the Prevention of Disease', 'Exercise Prescription for Long Term Conditions', 'Psychology of Sport and Exercise', 'Sport Injury', 'Nutrition for Sport and Physical Activity'],
  'Coaching and teaching': ['Physical Literacy for Sport and Physical Activity', 'Approaches to Talent Development', 'Teaching as a Profession', 'Coach Education and Development', 'Alternative Physical Activities'],
  'Practical testing': ['Testing and Analysis in Sport and Physical Activity', 'Programming and Prescription of Training in Sport and Physical Activity', 'Exercise Prescription for the Prevention of Disease', 'Sport Injury', 'Nutrition for Sport and Physical Activity'],
  'Data and analysis': ['Analysis of Sport and Games', 'Testing and Analysis in Sport and Physical Activity', 'Performance Analysis of Sport', 'Sport Data Analytics'],
  'Research and evidence': ['Testing and Analysis in Sport and Physical Activity', 'Exercise Prescription for Long Term Conditions'],
  'Planning and organising': ['Event Management for Sport and Physical Activity', 'Major Sport Events', 'Sports Club Development'],
  'Leadership': ['Sports Club Development', 'Coach Education and Development', 'Major Sport Events'],
  'Digital and tech': ['Sport Data Analytics', 'Sport and the Media', 'Performance Analysis of Sport'],
  'Problem solving': ['Entrepreneurship and Innovation for Sport and Physical Activity', 'Programming and Prescription of Training in Sport and Physical Activity', 'Study Abroad (all of Semester 2, 60 credits)'],
  'Commercial awareness': ['Event Management for Sport and Physical Activity', 'Economics and Finance of Sport', 'Entrepreneurship and Innovation for Sport and Physical Activity', 'Sport and the Media', 'Sports Club Development'],
  'Safeguarding and wellbeing': ['Psychology of Sport and Exercise', 'Physical Literacy for Sport and Physical Activity', 'Exercise Prescription for Long Term Conditions', 'Approaches to Talent Development'],
  'Networking and relationships': ['Sports Club Development', 'Major Sport Events', 'Study Abroad (all of Semester 2, 60 credits)'],
  'Cultural awareness and inclusion': ['Study Abroad (all of Semester 2, 60 credits)', 'Alternative Physical Activities', 'Physical Literacy for Sport and Physical Activity', 'Exercise Prescription for Long Term Conditions']
};
const SKILL_LIST = Object.keys(SKILL_MOD);
/* Self-rating scale: 1 to 5, each with a word and a plain description (based on novice-to-expert stages). Stored as index 0 to 4. */
const LEVELS4 = ['Beginner', 'Developing', 'Capable', 'Confident', 'Expert'];
const LEVEL_DESC = ["I haven't done this yet, or only with a lot of help", "I've tried it with support and I'm improving", "I can do it on my own in familiar situations", "I do it well, even in new or pressured situations", "I could teach, coach or lead others in it"];
function myRatings(){ try{ const p = JSON.parse(localStorage.getItem('gameplan.passport') || 'null'); if(!p || !p.skills) return {}; if((p.v || 1) < 2){ const m = [0, 1, 3, 4]; return Object.fromEntries(Object.entries(p.skills).map(([k, v]) => [k, m[v] ?? v])); } return p.skills; }catch(e){ return {}; } }
function modsFor(sk){ const st = window.YR.state(); const ex = window.YR.D.courses[st.course].excluded; return (SKILL_MOD[sk] || []).filter(m => !ex.includes(m)); }
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmtDate = d => { const [y, m, dd] = d.split('-'); return dd ? `${+dd} ${MONTHS[+m-1]} ${y}` : (m ? `${MONTHS[+m-1]} ${y}` : y); };
// With a closing date: open until then. Without one: treat as open for 30 days after it was found, so links never linger.
const daysAgo = d => (Date.parse(today) - Date.parse(d)) / 864e5;
const isOpen = j => j.c ? j.c >= today : (!!j.f && daysAgo(j.f) <= 30);
const latest = J.reduce((m, j) => j.f && j.f > m ? j.f : m, '');
const weekAgo = latest ? new Date(new Date(latest).getTime() - 6*864e5).toISOString().slice(0, 10) : '';
const isNew = j => j.f && j.f >= weekAgo;
const isKeyOnly = j => !(j.du && j.du.length);
const KEY_NOTE = 'Key details only: we saved the main facts about this role, but the full job description was not available. More detail may be added if we find it.';
const textOn = s => { const lum = h => { const c = [1,3,5].map(i => { const x = parseInt(h.substr(i,2),16)/255; return x <= .03928 ? x/12.92 : ((x+.055)/1.055)**2.4; }); return .2126*c[0] + .7152*c[1] + .0722*c[2]; };
  const L = lum(COLOURS[s] || '#000000'), white = 1.05/(L+.05), dark = (L+.05)/(lum('#2b0f1f')+.05); return white >= dark ? '#fff' : '#2b0f1f'; };

/* ---------- job panel ---------- */
function openJob(j){
  const c = COLOURS[j.s] || '#672146', open = isOpen(j);
  const list = a => `<ul class="plain">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const req = (j.rq || []).filter(x => !/^full requirements not listed|^further requirements in/i.test(x));
  let h = `<dl class="jfacts"><dt>Employer</dt><dd>${esc(j.e)}</dd><dt>Where</dt><dd>${esc(j.l || 'Not stated')}</dd>${j.p ? `<dt>Pay</dt><dd>${esc(j.p)}</dd>` : ''}${j.co ? `<dt>Contract</dt><dd>${esc(j.co)}</dd>` : ''}<dt>Career stage</dt><dd>${esc(STAGE[j.st] || j.st)}</dd>${j.c ? `<dt>${open ? 'Closes' : 'Closed'}</dt><dd>${esc(fmtDate(j.c))}</dd>` : ''}</dl>`;
  if(isKeyOnly(j)) h += `<p class="note keynote">${esc(KEY_NOTE)}</p>`;
  if((j.ar && j.ar.length) || (j.po && j.po.length)) h += `<p class="jtags">${(j.ar || []).map(d => `<span class="jtag d">${esc(d)}</span>`).join('')}${(j.ds || []).map(d => `<span class="jtag d">${esc(d)}</span>`).join('')}${(j.po || []).map(d => `<span class="jtag p">${esc(d)}</span>`).join('')}</p>`;
  if(j.sum) h += `<h3>The role</h3><p>${esc(j.sum)}</p>`;
  if(j.du && j.du.length) h += `<h3>Job description: what you'd do</h3>${list(j.du)}`;
  if(req.length || (j.de && j.de.length) || (j.qu && j.qu.length) || (j.qa && j.qa.length)){
    h += `<div class="pspec"><h3>Person specification</h3>`;
    if(req.length) h += `<h4>Essential</h4>${list(req)}`;
    if(j.de && j.de.length) h += `<h4>Desirable: what helps you stand out</h4>${list(j.de)}`;
    if(j.qu && j.qu.length) h += `<h4>Qualifications and registrations named</h4>${list(j.qu)}`;
    if(j.qa && j.qa.length) h += `<h4>Personal qualities</h4>${list(j.qa)}`;
    h += `</div>`;
  }
  if(j.sk && j.sk.length){ const me = myRatings();
    h += `<h3>Skills this role draws on</h3><ul class="skilllist">${j.sk.map(sk => { const r = me[sk], mods = modsFor(sk);
      return `<li><span class="skn">${esc(sk)}</span>${r !== undefined ? `<span class="skme lv${r}">You: ${r + 1}/5 ${LEVELS4[r]}</span>` : ''}${mods.length ? `<span class="skmods">Build it in: ${mods.slice(0, 4).map(m => esc(window.YR.short(m))).join(', ')}</span>` : `<span class="skmods">Built through placements, your project and team work across the course</span>`}</li>`; }).join('')}</ul>
      <p class="sources">Skills are tagged from the advert's wording. ${Object.keys(me).length ? 'Your ratings come from your skills passport.' : '<a href="passport.html" class="topp">Rate your skills in your passport</a> to compare.'}</p>`;
    // pathway towards this role
    const cnt = {}; j.sk.forEach(sk => modsFor(sk).forEach(m => cnt[m] = (cnt[m] || 0) + 1));
    const mods = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]);
    const txt = [j.sum, ...(j.rq || []), ...(j.de || []), ...(j.qu || [])].join(' ').toLowerCase();
    const exp = [];
    if(/placement|experience|volunt|work(ed|ing) (in|with)/.test(txt)) exp.push('relevant work experience, from your Year 2 placement, volunteering or a sandwich year');
    if(/coaching (award|qualification|licen)|ukcc|uefa|level [23] (coach|award|qualification)|coach education/.test(txt)) exp.push('a coaching award or licence in a sport you know');
    if(/first aid|itmmif|trauma/.test(txt)) exp.push('a first aid or pitch-side trauma qualification');
    if(/\bdbs\b|safeguard/.test(txt)) exp.push('a DBS check and a safeguarding course');
    if(/driving licen|full licen|own transport/.test(txt)) exp.push('a full driving licence');
    if(/sportscode|hudl|wyscout|statsbomb|excel|power bi|python|smartsheet/.test(txt)) exp.push('practice with the software named in the advert');
    const study = /master|msc|phd|doctor|pgce|qts|hcpc|physio|registered|chartered|accredit/.test(txt);
    h += `<div class="pathway"><h3>Your pathway towards this role</h3><ol>`;
    // Broad roles (teaching, academic, graduate schemes, any degree) should not steer students to particular modules.
    const broad = j.s === 'wider' || /lectur|tutor|academic|teacher|teaching|graduate (scheme|programme)|trainee manager/i.test(j.t);
    const fit = Object.entries(cnt).filter(x => x[1] >= 2).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
    h += broad
      ? `<li><b>Any electives can lead here.</b> What matters is depth in the subjects you would teach or work in, so choose the electives that interest you most. Employers often look for gaps in their own team's expertise, so adverts for the same role can differ.</li>`
      : `<li><b>Electives that can help.</b> ${fit.length ? fit.map(m => esc(window.YR.short(m))).join(', ') + ' build several of the skills in this advert. Other electives can lead here too.' : 'Many routes keep this open, so choose the electives that interest you most.'}</li>`;
    h += `${(j.qu || []).length ? `<li><b>Pack your kit bag.</b> Qualifications named in this advert: ${j.qu.map(esc).join(', ')}.</li>` : ''}<li><b>Collect the experience.</b> ${exp.length ? (s => s[0].toUpperCase() + s.slice(1))(exp.map(esc).join('; ')) + '.' : 'Placements, volunteering and part-time work in this area.'}</li>`;
    h += `<li><b>${study ? 'Plan further study or registration.' : 'Keep developing.'}</b> ${study ? 'This role names a postgraduate qualification, registration or accreditation. <a href="next-steps.html" class="topp">See postgraduate study at Hallam</a>.' : 'Build your skills passport and look at the next step up on this line.'}</li>`;
    h += `</ol></div>`;
  }
  if(j.n) h += `<h3>How this fits a career</h3><p>${esc(j.n)}</p>`;
  if(j.pw) h += `<h3>Pathway</h3><p>${esc(j.pw)}</p>`;
  h += `<p style="margin-top:18px"><button class="chip" data-strand="${j.s}"><span class="dot" style="background:${c}"></span>${esc(D.strands[j.s].name)}</button></p>`;
  h += `<p class="recnote">${open ? 'Live advert. ' : 'This advert has closed. '}This summary was recorded from the advert${j.so ? ' on ' + esc(j.so) : ''} in ${esc(fmtDate((j.f || today).slice(0, 7)))}, so it stays useful after the advert is taken down. Details are paraphrased; always check the employer's own advert before applying. Sheffield Hallam University does not check, recommend or endorse this opportunity.</p>`;
  if(open && j.u) h += `<p><a class="btn ghost" href="${esc(j.u)}" target="_blank" rel="noopener">Go to the live advert</a></p>`;
  panel(c, `${REGION[j.r]} · ${j.ty === 'job' ? 'Job' : j.ty.replace('-', ' ')}`, j.t, h);
}

/* ---------- departures board ---------- */
const FLAP = 'ABCDEFGHIJKLMNOPRSTUVWXYZ&0123456789';
const pool = (() => {
  const good = J.filter(j => j.t && j.t.length <= 44 && j.e);
  const by = r => good.filter(j => j.r === r).sort(() => Math.random() - .5);
  const L = by('local'), U = by('uk'), W = by('world'), out = [];
  while(L.length || U.length || W.length){ if(L.length) out.push(L.shift()); for(let i = 0; i < 3 && U.length; i++) out.push(U.shift()); if(W.length) out.push(W.shift()); }
  return out;
})();
function widths(){
  const ol = $('#boardRows'); const probe = document.createElement('i'); probe.textContent = 'M';
  const li = document.createElement('div'); li.style.visibility = 'hidden'; li.appendChild(probe); ol.appendChild(li);
  const cw = probe.getBoundingClientRect().width + 2; const avail = ol.clientWidth - 8; li.remove();
  if(innerWidth <= 760){ const n = Math.max(12, Math.floor((avail - 60) / cw)); return {d:n, e:n, w:0, cw}; }
  const rest = avail - 62 - 36; const tot = Math.floor(rest / cw);
  return innerWidth > 1180 ? {d:Math.round(tot*.5), e:Math.round(tot*.32), w:tot - Math.round(tot*.5) - Math.round(tot*.32), cw} : {d:Math.round(tot*.6), e:tot - Math.round(tot*.6), w:0, cw};
}
function fit(s, n){ s = (s || '').replace(/\s*\([^)]*\)/g, '').toUpperCase().replace(/[‘’]/g, "'").replace(/[–—]/g, '-'); return s.length > n ? s.slice(0, n-1).trimEnd() + '…' : s; }
function cells(text, n){ return Array.from({length:n}, (_, i) => `<i>${esc(text[i] || ' ')}</i>`).join(''); }
function flip(el, text, n, delay){
  const target = text.padEnd(n).slice(0, n), spans = el.children;
  if(reduce){ for(let i = 0; i < n; i++) spans[i].textContent = target[i]; return; }
  for(let i = 0; i < n; i++){
    const s = spans[i], end = target[i], turns = 4 + Math.floor(i * .6) + Math.floor(Math.random()*3);
    if(s.textContent === end && end === ' ') continue;
    let k = 0;
    setTimeout(function step(){ k++; if(k >= turns){ s.textContent = end; s.classList.remove('f'); return; }
      s.textContent = FLAP[Math.floor(Math.random()*FLAP.length)]; s.classList.add('f'); setTimeout(step, 45); }, delay);
  }
}
let W = document.getElementById("boardRows") ? widths() : {d:0, e:0, w:0, cw:0}, rowJobs = [], next = 0;
function rowHTML(){ return `<span class="sr-only b-name"></span><span class="b-line" aria-hidden="true"></span><span class="b-dest" aria-hidden="true">${cells('', W.d)}</span><span class="b-emp" aria-hidden="true">${cells('', W.e)}</span>${W.w ? `<span class="b-where" aria-hidden="true">${cells('', W.w)}</span>` : ''}`; }
function setRow(li, j, delay){
  li.querySelector('.b-line').style.background = COLOURS[j.s];
  li.querySelector('.b-line').style.color = textOn(j.s);
  li.querySelector('.b-line').textContent = CODE[j.s];
  li.querySelector('.b-name').textContent = `${j.t}, ${j.e}${j.l ? ', ' + j.l : ''}`;
  flip(li.querySelector('.b-dest'), fit(j.t, W.d), W.d, delay);
  flip(li.querySelector('.b-emp'), fit(j.e, W.e), W.e, delay + 120);
  if(W.w) flip(li.querySelector('.b-where'), fit(j.r === 'world' ? (j.l.split(',').slice(-2, -1)[0] || j.l).replace(/\(.*$/, '') : j.l.split(/[,(]/)[0], W.w), W.w, delay + 240);
}
function buildBoard(){
  const ol = $('#boardRows'); ol.innerHTML = ''; W = widths();
  const hd = document.querySelectorAll('.board-head span');
  if(hd.length){ hd[1].style.width = (W.d*W.cw) + 'px'; hd[2].style.width = (W.e*W.cw) + 'px'; hd[3].style.display = W.w ? '' : 'none'; }
  const n = innerWidth > 760 ? 7 : 5;
  rowJobs = [];
  for(let i = 0; i < n; i++){
    const j = pool[next++ % pool.length]; rowJobs.push(j);
    const li = document.createElement('div'); li.tabIndex = 0; li.setAttribute('role', 'button'); li.innerHTML = rowHTML();
    li.onclick = () => openJob(rowJobs[i]); li.onkeydown = e => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); openJob(rowJobs[i]); } };
    ol.appendChild(li); setRow(li, j, 200 + i*160);
  }
}
if(pool.length && $('#boardRows')){
  buildBoard();
  let row = 0, paused = false;
  $('#board').addEventListener('mouseenter', () => paused = true);
  $('#board').addEventListener('mouseleave', () => paused = false);
  const pb = $('#boardPause'); let held = false;
  if(pb){ if(reduce){ pb.hidden = true; } pb.onclick = () => { held = !held; pb.textContent = held ? 'Play' : 'Pause'; pb.setAttribute('aria-pressed', held); }; }
  if(!reduce) setInterval(() => { if(paused || held || document.hidden) return; const lis = $('#boardRows').children; const j = pool[next++ % pool.length]; rowJobs[row] = j; setRow(lis[row], j, 0); row = (row + 1) % lis.length; }, 2600);
  let lastW = innerWidth; addEventListener('resize', () => { if(Math.abs(innerWidth - lastW) > 120){ lastW = innerWidth; buildBoard(); } });
}
const tick = () => { const d = new Date(); $('#clock').textContent = String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0'); };
if($('#clock')){ tick(); setInterval(tick, 15000); }

/* ---------- stats ---------- */
const countries = new Set(J.filter(j => j.r === 'world').map(j => (j.l.match(/(USA|Australia|New Zealand|Canada|Ireland|Qatar|UAE|Dubai|Singapore|Switzerland|Germany|France|Spain|Netherlands)/i) || [''])[0].toLowerCase()).filter(Boolean));
const stats = [
  [J.length, 'real jobs and opportunities found since December 2026'],
  [J.filter(j => j.r === 'local').length, 'in Sheffield and South Yorkshire'],
  [ORDER.length + 1, 'career pathways to explore'],
  [D.pg.courses.filter(p => p.verified !== false).length, 'Hallam postgraduate next stops']
];
if($('#stats')) $('#stats').innerHTML = stats.map(([n, t]) => `<div><dt data-n="${n}">${reduce ? n : 0}</dt><dd>${esc(t)}</dd></div>`).join('');
if(!reduce && $('#stats')){
  const io = new IntersectionObserver(es => es.forEach(e => { if(!e.isIntersecting) return; io.disconnect();
    document.querySelectorAll('#stats dt').forEach(dt => { const n = +dt.dataset.n, t0 = performance.now();
      (function f(t){ const p = Math.min(1, (t - t0)/1400); dt.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if(p < 1) requestAnimationFrame(f); })(t0); }); }), {threshold:.4});
  io.observe($('#stats'));
}

/* ---------- quiz ---------- */
const Q = [
  {q:"Picture a working day you'd love. Where are you?", a:[
    ['Pitch-side, ready to treat any injuries', {therapy:2, perf:1}],
    ['In the gym, coaching someone through a workout', {fitness:2, coach:1}],
    ['Behind a laptop with match video or data', {analysis:2, research:1}],
    ['Running an event, from the gates to the scoreboard', {business:2, develop:1}],
    ['Coaching a team or a group of young players', {coach:2, teach:1}],
    ['Leading a community walk or a local health project', {community:2, clinical:1}]]},
  {q:'Which would make your day?', a:[
    ['An athlete back playing after an injury', {therapy:2, clinical:1}],
    ['A personal best after a training block you designed', {perf:2, coach:1}],
    ['A pupil who hated PE finally enjoying it', {teach:2, psych:1}],
    ['Landing a big sponsor or selling out a venue', {commercial:2, business:1}],
    ['Spotting a pattern in the data that nobody else saw', {analysis:2, research:1}],
    ['A local club growing because of your work', {develop:2, coach:1}],
    ['Someone telling you that you helped them through a tough time', {psych:2, community:1}]]},
  {q:'Pick your favourite tool.', a:[
    ['Heart rate monitor, force plate or lactate analyser', {perf:2, research:1}],
    ['Treatment couch and strapping tape', {therapy:2, fitness:1}],
    ['Laptop, video and spreadsheets', {analysis:2, commercial:1}],
    ['Whistle, cones and a session plan', {coach:2, teach:1}],
    ['A good conversation', {psych:2, clinical:1}],
    ['A research question and a stack of journal articles', {research:2, perf:1}]]},
  {q:'Who do you most want to work with?', a:[
    ['Elite and talented athletes', {perf:2, psych:1}],
    ['Children and young people at school', {teach:2, coach:1}],
    ['Patients and people living with a health condition', {clinical:2, therapy:1}],
    ['Gym members and personal training clients', {fitness:2, community:1}],
    ['Communities where fewer people are active', {community:2, clinical:1}],
    ['Fans, brands and businesses', {commercial:2, business:1}]]},
  {q:'Which subject do you enjoy most?', a:[
    ['Biology, anatomy or physiology', {perf:2, clinical:1}],
    ['Maths, computing or physics', {analysis:2, research:1}],
    ['Psychology or sociology', {psych:2, community:1}],
    ['Business, media or economics', {commercial:2, business:1}],
    ['Practical PE and leading sessions', {coach:2, teach:1}],
    ['Health and social care', {clinical:2, fitness:1}]]},
  {q:'How do you like to work?', a:[
    ['Hands-on, with one person at a time', {therapy:2, fitness:1}],
    ['In front of a group, leading the way', {teach:2, coach:1}],
    ['Behind the scenes, organising everything', {business:2, wider:1}],
    ['Asking questions and finding the answers', {research:2, analysis:1}],
    ['In a team, under pressure, where every detail counts', {wider:2, perf:1}],
    ['Out and about, meeting people where they are', {develop:2, community:1}]]},
  {q:'In ten years, you are…', a:[
    ['Running my own fitness or coaching business', {fitness:2, business:1}],
    ['Head of performance at a club or national team', {perf:2, analysis:1}],
    ['Researching or lecturing at a university', {research:2, psych:1}],
    ['Head of PE or leading a school', {teach:2, coach:1}],
    ['A senior clinician or healthcare scientist in the NHS', {clinical:2, therapy:1}],
    ['Leading a team in the forces, police or on a graduate scheme', {wider:2, business:1}],
    ['Running a stadium, venue or major event', {business:2, commercial:1}]]}
];
// Each pathway's score is scaled by how many points it could possibly get, so pathways that appear
// in fewer answers are not disadvantaged. Checked by simulating every answer combination: each pathway
// comes out top for 5-10% of combinations (13 lines plus Open to any degree), and answering the matching option every time always picks it.
const QMAX = {}; Q.forEach(q => q.a.forEach(a => Object.keys(a[1]).forEach(k => QMAX[k] = 0)));
Object.keys(QMAX).forEach(k => QMAX[k] = Q.reduce((t, q) => t + Math.max(0, ...q.a.map(a => a[1][k] || 0)), 0));
const qFit = (k, v) => v / Math.pow(QMAX[k] || 1, 0.75);
let qi = 0, score = {}, lastTop = '', who = document.body.classList.contains('screen') ? 'thinking' : '';
const ALLC = Object.keys(D.courses);
const cname = c => D.courses[c].name.replace('BSc (Hons) ', '');
/* For someone thinking about Hallam: does this pathway have roles that ask for a particular degree? From each role's courses, judged from what employers and professional bodies ask for. */
const FAMLABEL = {therapy:'a sports therapy or rehabilitation degree', sportsci:'a sport science degree', sandc:'a sport science or S&C degree', health:'a health or life science degree', psych:'a psychology route', nutrition:'a nutrition degree or master\'s', business:'a business, marketing or media degree'};
/* For someone thinking about Hallam: the headline is how many adverts on a pathway don't ask for a particular degree subject
   (from the job runs, once there are 20 or more adverts). Then the roles that do ask for one, the subject and which of our
   courses give it, from the career-role research (judged from employers' and professional bodies' criteria). */
function degreeGuide(s){
  const fit = (window.JOBS_DATA && JOBS_DATA.fit || {})[s];
  const rs = D.roles.filter(r => r.strand === s), tight = rs.filter(r => (r.courses || ALLC).length < ALLC.length);
  let lead;
  if(fit && fit.n >= 20) lead = `Of ${fit.n} adverts so far, ${fit.named} name a particular degree subject and ${fit.sport} ${fit.sport === 1 ? 'asks' : 'ask'} for a sport-related degree. The rest don't name a subject: a sport degree, relevant electives and experience all help.`;
  else if(rs.length) lead = (tight.length ? 'Most roles here' : 'Roles here') + ' don\'t name a particular degree subject: a sport degree, relevant electives and experience all help.';
  else return null;
  const groups = new Map();
  tight.forEach(r => {
    const m = /^Essential criteria name: (.*)$/.exec(r.coursesWhy || ''), f = m ? m[1].split(', ') : [];
    const subj = [...new Set(f.map(x => FAMLABEL[x]).filter(Boolean))].join(' or ') || 'a particular qualification';
    const miss = ALLC.filter(c => !r.courses.includes(c));
    const cs = miss.length === 1 ? `any course except ${cname(miss[0])}` : r.courses.map(cname).join(', ').replace(/, ([^,]*)$/, ' or $1');
    const k = subj + '|' + cs; if(!groups.has(k)) groups.set(k, {subj, cs, t: []});
    groups.get(k).t.push(r.t.replace(/\s*\((?!via)[^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim());
  });
  const roles = [...groups.values()].map(g => ({who: g.t[0] + (g.t.length > 1 ? ` and ${g.t.length - 1} similar` : ''), subj: g.subj, cs: g.cs}));
  const sandc = rs.some(r => /^S&C:/.test(r.coursesWhy || ''));
  return {lead, roles, sandc};
}
function progress(){ if(!$('#trackFill')) return; const p = qi / Q.length * 100; $('#trackFill').style.width = p + '%'; $('#trackTrain').style.left = p + '%'; }
function renderQ(){
  progress();
  if(!who){
    $('#quizBody').innerHTML = `<h3 class="qq">First, which fits you?</h3><div class="qa qwho"><button data-w="here">I'm at Hallam</button><button data-w="thinking">I'm thinking about Hallam</button></div>`;
    $('#quizBody').querySelectorAll('[data-w]').forEach(b => b.onclick = () => { who = b.dataset.w; renderQ(); });
    return;
  }
  if(qi >= Q.length) return renderResult();
  const it = Q[qi];
  $('#quizBody').innerHTML = `<p class="qn">Question ${qi+1} of ${Q.length}</p><h3 class="qq">${esc(it.q)}</h3><div class="qa">${it.a.map((a, i) => `<button data-i="${i}">${esc(a[0])}</button>`).join('')}</div>`;
  $('#quizBody').querySelectorAll('.qa button').forEach(b => b.onclick = () => {
    b.classList.add('picked'); Object.entries(it.a[+b.dataset.i][1]).forEach(([k, v]) => score[k] = (score[k] || 0) + v);
    setTimeout(() => { qi++; renderQ(); }, reduce ? 0 : 260);
  });
}
function renderResult(){
  const top = Object.entries(score).map(([k, v]) => [k, qFit(k, v), v]).sort((a, b) => b[1] - a[1] || b[2] - a[2]).slice(0, 3);
  const max = top[0][1];
  const order = [1, 0, 2].filter(i => top[i]);
  const podium = `<div class="podium" aria-label="Your top three career pathways">${order.map(i => { const [s] = top[i]; return `<div class="pod p${i + 1}" style="--c:${COLOURS[s]};--ct:${textOn(s)}"><span class="pname">${esc(D.strands[s].name)}</span><span class="pblock"><b>${['1st', '2nd', '3rd'][i]}</b></span></div>`; }).join('')}</div>`;
  $('#quizBody').innerHTML = `<h3 class="qq">Your podium</h3>${podium}<ol class="qres">${top.map(([s, v], i) => {
    const n = J.filter(j => j.s === s).length;
    return `<li style="--c:${COLOURS[s]}"><span class="qbar" style="--w:${Math.round(v/max*100)}%"></span><div class="qrow"><b>${esc(D.strands[s].name)}</b><span class="qbtns"><button class="btn small" data-show="${s}">Show on the map</button><button class="btn small ghost" data-jobs="${s}">${n} real jobs</button></span></div><p>${esc(D.strands[s].blurb || '')}</p></li>`; }).join('')}</ol>${who === 'thinking' ? `<div class="qthink"><h4>Thinking about Hallam?</h4><p>Your course, electives and experience all shape where you can go.</p>${top.map(([s]) => { const g = degreeGuide(s); return g ? `<div class="qdeg"><p><b>${esc(D.strands[s].name)}.</b> ${esc(g.lead)}${g.sandc ? ' S&C roles are open from any course, helped by S&C-related electives.' : ''}</p>${g.roles.length ? `<details><summary>Roles that ask for a particular degree</summary><ul>${g.roles.map(x => `<li>${esc(x.who)}: ${esc(x.subj)}. Likely to be met by ${esc(x.cs)}.</li>`).join('')}</ul></details>` : ''}</div>` : ''; }).join('')}<p><a class="btn small" href="#whyh">Why study with us</a> <a class="btn small ghost" href="https://www.shu.ac.uk/open-days" target="_blank" rel="noopener">Come to an open day<span class="sr-only">, opens in a new tab</span></a></p></div>` : ''}<p class="qcard"><button class="btn big" id="qcardbtn">Make my Game Plan card</button> <button class="linkbtn" id="qagain">Start again</button></p>`;
  $('#qcardbtn').onclick = () => window.YR3 && window.YR3.card(top[0][0]);
  lastTop = top[0][0];
  $('#quizBody').querySelectorAll('[data-show]').forEach(b => b.onclick = () => { location.href = 'map.html?line=' + b.dataset.show; });
  $('#quizBody').querySelectorAll('[data-jobs]').forEach(b => b.onclick = () => { location.href = 'jobs.html?line=' + b.dataset.jobs; });
  try{ localStorage.setItem('gameplan.quiz', JSON.stringify(top.map(x => x[0]))); }catch(err){}
  $('#qagain').onclick = () => { qi = 0; score = {}; if(!document.body.classList.contains('screen')) who = ''; renderQ(); };
}
if($('#quizBody')) renderQ();

/* ---------- tickets ---------- */
const F = {region:'local', line:'', stage:'', fresh:false, disc:'', pop:'', area:'', ty:'', pay:'', ct:'', ask:'', full:false, q:'', sort:'new'};
const TYPES = [['job','Jobs'],['graduate-scheme','Graduate schemes'],['internship','Internships'],['placement','Placements'],['sandwich','Placement years'],['volunteer','Volunteering'],['self','Self-employed or freelance'],['course','Courses']];
const PAYS = ['Paid','Expenses only','Voluntary','Not stated'];
const CTS = ['Permanent','Fixed term','Full time','Part time','Casual or seasonal','Self-employed or freelance'];
const isTy = (j, v) => v === 'self' ? (j.ct || []).includes('Self-employed or freelance') : j.ty === v;
const ASKS = ['Any degree','Sport-related degree','Postgraduate study','Professional registration','Award or certificate'];
const AREAS = ['Coaching','Schools and PE','Further and higher education','Sport science','Sports medicine and therapy','Performance analysis and data','Sports technology and engineering','Health and physical activity','Welfare and safeguarding','Sport development and community','Outdoor and adventure','Fitness and leisure','Officiating','Events, facilities and operations','Marketing, media and communications','Commercial and partnerships','Management and leadership','Research'];
const DISCS = ['Biomechanics','Nutrition','Physiology','Psychology','Strength and conditioning'];
const POPS = ['Elite and professional athletes','Club and grassroots players','Children and young people','Students in further and higher education','Patients and people with health conditions','Pregnant women and new parents','Older adults','Disabled people and para athletes','Women and girls','Communities and the public','Gym members and clients','Military, emergency services and workplaces','Fans, customers and partners'];
let shown = 12;
function filtered(){
  return J.filter(j => (F.region === 'all' || j.r === F.region || (F.region === 'uk' && j.r === 'local')) && (!F.line || j.s === F.line) && (!F.stage || j.st === F.stage) && (!F.fresh || isNew(j)) && (!F.area || (j.ar || []).includes(F.area)) && (!F.ty || isTy(j, F.ty)) && (!F.pay || j.pay === F.pay) && (!F.ct || (j.ct || []).includes(F.ct)) && (!F.ask || (j.ask || []).includes(F.ask)) && (!F.full || !isKeyOnly(j)) && (!F.q || [j.t, j.e, j.l, j.sum, j.pw].join(' ').toLowerCase().includes(F.q)) && (!F.disc || (j.ds || []).includes(F.disc)) && (!F.pop || (j.po || []).includes(F.pop)))
    .sort((a, b) => F.sort === 'new' ? ((b.f || '') > (a.f || '') ? 1 : (b.f || '') < (a.f || '') ? -1 : 0) : ((b.c || '0000') > (a.c || '0000') ? 1 : (b.c || '0000') < (a.c || '0000') ? -1 : 0));
}
let jbarBound = false;
function bindJbar(){
  if(jbarBound || !$('#jq')) return; jbarBound = true;
  let t; $('#jq').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { F.q = e.target.value.trim().toLowerCase(); shown = 12; renderTickets(); }, 200); });
  $('#jsort').addEventListener('change', e => { F.sort = e.target.value; renderTickets(); });
  $('#fFull').addEventListener('click', e => { F.full = !F.full; e.currentTarget.setAttribute('aria-pressed', F.full); shown = 12; renderTickets(); });
}
function renderFilters(){
  bindJbar();
  const cnt = r => J.filter(j => (r === 'all' || j.r === r || (r === 'uk' && j.r === 'local')) && (!F.line || j.s === F.line)).length;
  $('#fRegion').innerHTML = [['local', 'Sheffield & South Yorkshire'], ['uk', 'All of the UK'], ['world', 'Outside the UK'], ['all', 'Everywhere']]
    .map(([k, t]) => `<button aria-pressed="${F.region === k}" data-r="${k}">${t} <small>${cnt(k)}</small></button>`).join('') + `<button class="freshbtn" aria-pressed="${F.fresh}" id="fFresh"><span class="newb">New</span> this week <small>${J.filter(isNew).length}</small></button>`;
  $('#fLine').innerHTML = `<button aria-pressed="${!F.line}" data-l="">All pathways</button>` + [...ORDER, 'wider'].map(s => `<button aria-pressed="${F.line === s}" data-l="${s}" style="--c:${COLOURS[s]}" title="${esc(D.strands[s].name)}"><span class="dot" style="background:${COLOURS[s]}"></span>${esc(D.strands[s].name)}</button>`).join('');
  $('#fStage').innerHTML = [['', 'Any stage'], ['student', 'Student'], ['early', 'Starting out'], ['mid', 'Building'], ['senior', 'Leading']]
    .map(([k, t]) => `<button aria-pressed="${F.stage === k}" data-st="${k}">${t}</button>`).join('');
  $('#fRegion').querySelectorAll('button[data-r]').forEach(b => b.onclick = () => { F.region = b.dataset.r; shown = 12; if(window.YR3 && window.YR3.syncView) window.YR3.syncView(F.region); renderFilters(); renderTickets(); });
  $('#fFresh').onclick = () => { F.fresh = !F.fresh; shown = 12; renderFilters(); renderTickets(); };
  $('#fLine').querySelectorAll('button').forEach(b => b.onclick = () => { F.line = b.dataset.l; shown = 12; renderFilters(); renderTickets(); });
  $('#fStage').querySelectorAll('button').forEach(b => b.onclick = () => { F.stage = b.dataset.st; shown = 12; renderFilters(); renderTickets(); });
  if($('#fArea')){
    const n = (key, v) => J.filter(j => (j[key] || []).includes(v)).length;
    $('#fArea').innerHTML = `<button aria-pressed="${!F.area}" data-a="">Any area</button>` + AREAS.map(d => `<button aria-pressed="${F.area === d}" data-a="${esc(d)}">${esc(d)} <small>${n('ar', d)}</small></button>`).join('');
    const sci = F.area === 'Sport science'; $('#fSciWrap').hidden = !sci; if(!sci) F.disc = '';
    $('#fDisc').innerHTML = `<button aria-pressed="${!F.disc}" data-d="">All</button>` + DISCS.map(d => `<button aria-pressed="${F.disc === d}" data-d="${esc(d)}">${esc(d)} <small>${n('ds', d)}</small></button>`).join('');
    $('#fPop').innerHTML = `<button aria-pressed="${!F.pop}" data-p="">Anyone</button>` + POPS.map(d => `<button aria-pressed="${F.pop === d}" data-p="${esc(d)}">${esc(d)} <small>${n('po', d)}</small></button>`).join('');
    $('#fArea').querySelectorAll('button').forEach(b => b.onclick = () => { F.area = b.dataset.a; shown = 12; renderFilters(); renderTickets(); });
    $('#fDisc').querySelectorAll('button').forEach(b => b.onclick = () => { F.disc = b.dataset.d; shown = 12; renderFilters(); renderTickets(); });
    $('#fPop').querySelectorAll('button').forEach(b => b.onclick = () => { F.pop = b.dataset.p; shown = 12; renderFilters(); renderTickets(); });
    const seg = (id, key, items, attr) => { $(id).innerHTML = `<button aria-pressed="${!F[key]}" data-v="">Any</button>` + items.map(([v, t]) => `<button aria-pressed="${F[key] === v}" data-v="${esc(v)}">${esc(t)} <small>${J.filter(attr(v)).length}</small></button>`).join(''); $(id).querySelectorAll('button').forEach(b => b.onclick = () => { F[key] = b.dataset.v; shown = 12; renderFilters(); renderTickets(); }); };
    seg('#fType', 'ty', TYPES, v => j => isTy(j, v));
    seg('#fPay', 'pay', PAYS.map(x => [x, x]), v => j => j.pay === v);
    seg('#fCt', 'ct', CTS.map(x => [x, x]), v => j => (j.ct || []).includes(v));
    seg('#fAsk', 'ask', ASKS.map(x => [x, x]), v => j => (j.ask || []).includes(v));
    if(F.area || F.disc || F.pop || F.ty || F.pay || F.ct || F.ask) $('.fmore').open = true;
  }
}
function ticket(j, i){
  const open = isOpen(j);
  const when = j.c ? (open ? `Closes ${fmtDate(j.c)}` : `Closed ${fmtDate(j.c)} · example`) : `Found ${fmtDate(j.f || today)}`;
  return `<button class="tkt${open ? '' : ' closed'}" data-j="${i}" style="--c:${COLOURS[j.s]};--ct:${textOn(j.s)}">
    <span class="stub"><b>${CODE[j.s]}</b><span>${esc(STAGE[j.st] || '')}</span></span>
    <span class="tmain">${isNew(j) ? '<span class="newb">New</span>' : ''}<span class="tt">${esc(j.t)}</span><span class="te">${esc(j.e)}</span>
      <span class="tmeta"><span>${esc((j.l || '').replace(/\s*\((international|hybrid; international)[^)]*\)/, ''))}</span>${j.p && !/^not stated|^competitive$/i.test(j.p) ? `<span>${esc(j.p.length > 60 ? j.p.slice(0, 58) + '…' : j.p)}</span>` : ''}</span>
      <span class="twhen">${esc(when)}${j.ty !== 'job' ? ` · ${esc(j.ty.replace('-', ' '))}` : ''}${isKeyOnly(j) ? ` <span class="keyb" title="${esc(KEY_NOTE)}">Key details</span>` : ''}</span></span></button>`;
}
let current = [];
function renderTickets(){
  current = filtered();
  const box = $('#tickets');
  const where = F.region === 'all' ? 'everywhere' : F.region === 'local' ? 'in Sheffield and South Yorkshire' : F.region === 'uk' ? 'across the UK' : 'outside the UK';
  $('#jcount').textContent = current.length ? `${current.length} ${current.length === 1 ? 'role' : 'roles'} ${where}${F.line ? ' on the ' + D.strands[F.line].name + ' pathway' : ''}. ${F.sort === 'new' ? 'Newest first' : 'By closing date, latest first'}.` : '';
  if(!current.length){ box.innerHTML = `<p class="jempty">Nothing here yet. New roles are added twice a week. Try <button class="linkbtn" id="jall">everywhere</button> instead.</p>`; $('#jall').onclick = () => { F.region = 'all'; renderFilters(); renderTickets(); }; $('#jmore').hidden = true; return; }
  box.innerHTML = current.slice(0, shown).map(ticket).join('');
  box.querySelectorAll('.tkt').forEach(b => b.onclick = () => openJob(current[+b.dataset.j]));
  if(window.YR3 && window.YR3.mapDots) window.YR3.mapDots(current);
  $('#jmore').hidden = shown >= current.length;
}
if($('#tickets')){
  $('#jmore').onclick = () => { shown += 12; renderTickets(); };
  const ln = new URLSearchParams(location.search).get('line'); if(ln && D.strands[ln]){ F.line = ln; F.region = 'all'; }
  renderFilters(); renderTickets();
}

window.YR2 = {setRegion: r => { F.region = r; shown = 12; renderFilters(); renderTickets(); }, quizTops: () => { try{ return JSON.parse(localStorage.getItem('gameplan.quiz') || '[]'); }catch(err){ return []; } }, SKILL_MOD, SKILL_LIST, LEVELS4, LEVEL_DESC, modsFor, J, openJob, CODE, STAGE, REGION, fmtDate, isOpen, isNew, textOn, F, filtered: () => current, quizTop: () => lastTop || (window.YR2 ? window.YR2.quizTops()[0] : ''),
  setLine: s => { F.line = s; F.region = 'all'; shown = 12; renderFilters(); renderTickets(); }};
/* panel chips for strands inside job panels */
document.getElementById('pbody').addEventListener('click', e => { const b = e.target.closest('[data-strand]'); if(b && !b.onclick) openStrand(b.dataset.strand); });
})();
