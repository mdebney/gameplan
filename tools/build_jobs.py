"""Rebuild data/jobs.js from the weekly job finds data.json.
Usage, from anywhere: python3 tools/build_jobs.py /path/to/data.json"""
import json, re, sys, os, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = sys.argv[1]  # path to the job finds data.json
j = json.load(open(src))
s = open(os.path.join(ROOT, 'data/data.js')).read()
D = json.loads(s[s.index('{'):s.rindex('}')+1])
name2id = {v['name']: k for k, v in D['strands'].items()}
# Older records use the 12 original pathway names; map them to the 13 agreed lines (Dec 2026).
OLD = {'Performance science & S&C': 'perf', 'Analysis, data & sports tech': 'analysis', 'Clinical exercise & health': 'clinical',
       'Sports therapy & rehab': 'therapy', 'Physical activity & public health': 'community', 'PE & education': 'teach',
       'Coaching & talent': 'coach', 'Athlete wellbeing & psychology': 'psych', 'Sport business, events & media': 'business',
       'Fitness & enterprise': 'fitness', 'Research & academia': 'research', 'Open to any degree': 'wider'}
def strand_id(a):
    txt = ' '.join([a.get('title') or '', a.get('pathway') or '']).lower()
    sid = name2id.get(a.get('strand')) or OLD.get(a.get('strand'), 'wider')
    if sid == 'business' and re.search(r'marketing|media|commercial|partnership|sponsor|sales|brand|content|journalis|broadcast|agency|agent|ticket|fan engagement|communications|\bpr\b', txt): sid = 'commercial'
    if sid == 'community' and re.search(r'sport development|sports development|participation|club|community sport|foundation|community trust|sport for (development|change|good)|engagement officer|school games|inclusion', txt): sid = 'develop'
    if sid in ('teach', 'research') and re.search(r'lecturer|professor|universit|higher education|academic tutor|teaching fellow', txt) and not re.search(r'\bfe\b|college|further education', txt): sid = 'research'
    if sid == 'research' and re.search(r'\bfe\b|college lecturer|further education', txt): sid = 'teach'
    if sid in ('fitness',) and re.search(r'manager|director|general manager', txt) and not re.search(r'personal train|instructor', txt): sid = 'business'
    if re.search(r'referee|umpire|officiat|match official', txt): sid = 'coach'
    if re.search(r'swim(ming)? teacher|lifeguard|swim instructor|aquatics', txt) and sid in ('fitness','coach','wider','business'): sid = 'fitness'
    return sid
LOCAL = re.compile(r'sheffield|rotherham|barnsley|doncaster|south yorkshire', re.I)
WORLD = re.compile(r'\(international|; international|international[,)]|\busa\b|united states|australia|new zealand|canada|ireland|dublin|qatar|dubai|uae|singapore|switzerland|germany|france|spain|netherlands|hong kong|saudi|japan|india|europe\b|norway|sweden|denmark|italy', re.I)
NI = re.compile(r'belfast|northern ireland', re.I)
import sys as _s; _s.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from places import UK as PUK, WORLD as PW
from skills import tag as skill_tag
from disciplines import tag as disc_tag, extras as job_extras
def geo(l, d):
    l = (l or '').lower(); hits = sorted((l.find(k), -len(k), k) for k in d if re.search(r'(?<![a-z])' + re.escape(k) + r'(?![a-z])', l))
    return list(d[hits[0][2]]) if hits else None
COUNTRIES = {'australia','canada','denmark','france','germany','india','ireland','italy','japan','netherlands','new zealand','norway','qatar','saudi','spain','sweden','switzerland','uae','united states','usa'}
def geo_all(l, d):
    # Every distinct place named in the location, for roles based at more than one site.
    # Ignores country names and places within about 30 km of one already kept (e.g. Wembley and London).
    import math
    l = (l or '').lower()
    keys = [k for k in sorted(d, key=lambda k: l.find(k)) if re.search(r'(?<![a-z])' + re.escape(k) + r'(?![a-z])', l)]
    if any(k not in COUNTRIES for k in keys): keys = [k for k in keys if k not in COUNTRIES]
    km = lambda a, b: 111 * math.hypot(a[0] - b[0], (a[1] - b[1]) * math.cos(math.radians(a[0])))
    pts = []
    for k in keys:
        c = list(d[k])
        if all(km(c, q) > 30 for q in pts): pts.append(c)
    return pts if len(pts) > 1 else None
out = []; seen = set()
for a in j['adverts']:
    key = (re.sub(r'\W+', '', (a.get('title') or '').lower()), re.sub(r'\W+', '', (a.get('employer') or '').lower())[:8])
    if key in seen: continue
    seen.add(key)
    loc = a.get('location') or ''
    if LOCAL.search(loc): region = 'local'
    elif WORLD.search(loc) and not NI.search(loc): region = 'world'
    else: region = 'uk'
    sid = strand_id(a)
    summ = a.get('summary') or ''
    out.append({k: v for k, v in {
        't': a.get('title'), 'e': a.get('employer'), 'l': loc, 'r': region, 's': sid,
        'st': a.get('stage') or 'early', 'cs': {'starting':'early','building':'mid','leading':'lead','top':'top'}.get((a.get('careerStep') or '').lower(), ''), 'ty': ('course' if re.search(r'\b(pgce|msc|ma|phd studentship)\b', (a.get('title') or ''), re.I) and not re.search(r'studentship|intern', (a.get('title') or ''), re.I) else (a.get('type') or 'job')),
        'p': a.get('salary') or '', 'c': a.get('closes') or '', 'f': a.get('found') or '',
        'u': a.get('url') or '', 'pw': a.get('pathway') or '', 'sum': summ,
        'n': a.get('progressionNote') or '', 'rq': a.get('requirements') or None, 'de': a.get('desirable') or None,
        'du': a.get('duties') or None, 'qu': a.get('qualifications') or None, 'qa': a.get('qualities') or None, 'co': a.get('contract') or '', 'sk': skill_tag(a), 'ds': [d for d in disc_tag(a)[0] if d in ('Physiology','Biomechanics','Psychology','Nutrition','Strength and conditioning')], 'po': disc_tag(a)[1], 'ar': disc_tag(a)[2], 'pay': job_extras(a)[0], 'ct': job_extras(a)[1], 'ask': job_extras(a)[2], 'so': a.get('source') or '', 'g': geo(loc, PW if region == 'world' else ({k: v for k, v in PUK.items() if k in ('sheffield','rotherham','barnsley','doncaster','conisbrough')} if region == 'local' else PUK)), 'gs': geo_all(loc, PW if region == 'world' else PUK)}.items() if v not in ('', None, [])})
# Safety check: never replace the live jobs file with a broken or much smaller one.
# If anything looks wrong, stop with an error and leave data/jobs.js untouched, so nothing is committed.
target = os.path.join(ROOT, 'data/jobs.js')
problems = []
if not out: problems.append('no jobs were produced')
bad = [o.get('t') or '(no title)' for o in out if not (o.get('t') and o.get('e') and o.get('s'))]
if bad: problems.append(f'{len(bad)} jobs are missing a title, employer or pathway, e.g. {bad[:3]}')
try:
    old_txt = open(target).read()
    old_n = len(json.loads(old_txt[old_txt.index('=') + 1:].rstrip().rstrip(';'))['jobs'])
except Exception:
    old_n = 0
if old_n and len(out) < old_n * 0.9 and '--allow-shrink' not in sys.argv:
    problems.append(f'job count fell from {old_n} to {len(out)} (records are never deleted, so this suggests a bad data file; pass --allow-shrink if intended)')
# Which courses meet each advert's degree requirement, totalled per pathway. Uses the same rules as
# tools/course_fit.py, so the site's course guidance follows the adverts as the dataset grows.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from course_fit import degree_courses, ALL as ALLC, fit as role_fit
DEG = re.compile(r'degree|qts|pgce|\bbsc\b|undergraduate|graduate', re.I)
fit = {}
for o in out:
    segs = [x for x in (o.get('rq') or []) + (o.get('qu') or []) if isinstance(x, str) and DEG.search(x)]
    named, cs, fm = degree_courses(segs)
    sportrel = not named and bool(fm & {'sport', 'related', 'sandc', 'coaching', 'pe', 'analysis', 'sportsci'})
    exp = any(isinstance(x, str) and re.search(r'experience', x, re.I) for x in (o.get('rq') or []))
    e = fit.setdefault(o['s'], {'n': 0, 'named': 0, 'sport': 0, 'exp': 0, 'meets': {c: 0 for c in ALLC}})
    e['n'] += 1; e['named'] += named; e['sport'] += sportrel; e['exp'] += exp
    for c in cs: e['meets'][c] += 1
# Drift report for the run summary: where the adverts and the career-role research disagree
for sid in sorted(fit):
    e = fit[sid]; rs = [r for r in D['roles'] if r['strand'] == sid]
    if e['n'] < 20 or not rs: continue
    ad = [c for c in ALLC if e['meets'][c] / e['n'] >= 0.9]
    ro = [c for c in ALLC if sum(c in role_fit(r)[0] for r in rs) / len(rs) >= 0.9]
    if set(ad) != set(ro): print(f'Course-fit drift on {sid}: adverts suggest {ad}, career roles suggest {ro}')
text = 'window.JOBS_DATA=' + json.dumps({'updated': j.get('updated'), 'fit': fit, 'jobs': out}, ensure_ascii=False, separators=(',', ':')) + ';\n'
if len(json.loads(text[text.index('=') + 1:].rstrip().rstrip(';'))['jobs']) != len(out): problems.append('output did not round-trip as JSON')
if problems:
    sys.exit('SAFETY CHECK FAILED, data/jobs.js was NOT changed and nothing should be committed:\n- ' + '\n- '.join(problems))
open(target, 'w').write(text)
from collections import Counter
print(len(out), Counter(o['r'] for o in out), Counter(o['s'] for o in out))
