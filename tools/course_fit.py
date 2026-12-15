import re
FAM = [  # (family, regex) -- order irrelevant; a text can match several
 ('therapy', r"sports? therap|sports? rehab|physiotherap|osteopath|chiropract|graduate sport rehabilitator|\bbasrat\b|\bsst\b"),
 ('psych', r"psycholog"),
 ('teach', r"\bqts\b|qualified teacher|pgce|teacher training|\bqtls\b"),
 ('nutrition', r"nutrition|dietetic|\bsenr\b|dietitian"),
 ('sandc', r"strength and conditioning|\bs&c\b|\buksca\b|\bnsca\b"),
 ('sportsci', r"sports? (and exercise )?science|exercise science|physiolog|biomechanic|kinesiolog|human movement|sport and exercise"),
 ('health', r"public health|\bhealth\b|exercise referral|clinical exercise|cardiac|\bbacpr\b|nursing|allied health"),
 ('analysis', r"performance analysis|analytics|data science|statistic|computer science|mathemat|\bdata\b"),
 ('coaching', r"coaching|sports? coach"),
 ('pe', r"physical education|\bpe\b"),
 ('business', r"business|management|marketing|communications|journalism|media|events?\b|finance|accounting|economics|law\b|hr\b|human resources|commercial|leisure"),
 ('sport', r"sport-related|sport related|sports? (or|and) related|degree in sports?\b(?! (and exercise )?science| therap| coach| management| business| psycholog| rehab)|in sport,|sport, leisure|leisure|recreation"),
 ('related', r"relevant (sport|subject|field|discipline)|related (subject|field|discipline)"),
 ('any', r"any (degree|subject|discipline)|degree or equivalent|degree \(any|\bany\b.*degree|degree level|degree required|degree$|degree-level"),
]
FAMRE=[(f,re.compile(p,re.I)) for f,p in FAM]
def fams(text):
  return sorted({f for f,r in FAMRE if r.search(text)})

"""Re-run after adding or editing career roles in data/data.js:
    python3 tools/course_fit.py            # report only
    python3 tools/course_fit.py --write    # update roles' courses and coursesWhy

How it works: a role suits all six courses unless its essential criteria name a degree
subject that only some courses give. Hand-checked roles in OVERRIDES keep their judgement.
It also prints how often each course appears, so any lean towards one course shows up.
"""
import json, sys, collections
ALL = ['SES', 'SEH', 'ST', 'SC', 'PESS', 'SBM']
F2C = {'sportsci': ['SES','SEH','ST','SC','PESS'], 'sandc': ALL,  # S&C electives are open on every course
        'health': ['SES','SEH','ST'],
       'therapy': ['ST'], 'psych': ['SES'], 'nutrition': ['SES','SEH'], 'business': ['SBM']}
# Subjects that restrict which courses fit. Wider subjects named alongside them ("sport science
# or coaching") add their own courses; on their own, wider subjects or "sport-related" fit every course.
SPECIFIC = set(F2C)
WIDER = {'sport': ALL, 'coaching': ['SC', 'PESS'], 'pe': ['PESS'], 'analysis': ['SES', 'SC', 'SBM'], 'teach': ALL}
OPEN = {'any'}
# Courses that cover a subject in part but are not degrees in it: still listed, with a caveat and less weight.
PARTIAL = {'sportsci': {'PESS': 'PE and School Sport includes sport and exercise science but is not a sport science degree; relevant electives and experience strengthen an application.'}}
def degree_courses(texts):
  """Which of our courses meet the degree requirement in these criteria. Returns (restricted?, courses, families)."""
  f = set()
  for x in texts: f |= set(fams(x))
  if not texts or 'any' in f or not (f & SPECIFIC): return False, list(ALL), f
  cs = sorted({c for x in f for c in F2C.get(x, []) + WIDER.get(x, [])}, key=ALL.index)
  return len(cs) < len(ALL), cs, f
OVERRIDES = {  # title starts with: (courses, reason)
 'Sport Event Manager': (ALL, 'Degree helpful but no subject named; experience prioritised'),
 'Sports Journalist': (ALL, 'No degree subject required; published work counts'),
 'Healthcare science assistant': (ALL, 'GCSEs, or a foundation degree or equivalent experience; no subject named'),
 'Physiotherapy Technical Instructor': (ALL, 'Accepts a sport science degree or gym instructor / personal trainer qualifications'),
 'Trainee sport and exercise psychologist': (['SES'], 'Direct route: CASES SEPAR after a sport and exercise science degree. Graduates of any course can take a BPS-accredited psychology conversion first'),
 'Sport and Exercise Therapist (NHS': (['ST'], 'Needs professional registration such as SST membership'),
 'Osteopath': (['ST'], 'Accelerated route names sports therapy and rehabilitation degrees'),
}
def fit(r):
  for k, v in OVERRIDES.items():
    if r['t'].startswith(k): return v
  ess = [x for x in r.get('ess', []) if re.search(r'degree|qts|pgce|bsc|ba \(|undergraduate|graduate', x, re.I)]
  if not ess: return ALL, 'No degree subject named in the essential criteria'
  named, cs, f = degree_courses(ess)
  if not named and 'sandc' in f: return ALL, 'S&C: open to every course; S&C-related electives help'
  if not named: return ALL, 'Essential criteria accept any or any sport-related degree'
  return cs, 'Essential criteria name: ' + ', '.join(sorted(f))
def partial(r, cs):
  """Courses in cs that only partly cover the subject a role asks for, with the caveat to show."""
  m = re.match(r'Essential criteria name: (.*)$', r.get('coursesWhy') or '')
  f = set(m.group(1).split(', ')) if m else set()
  out = {}
  for fam, notes in PARTIAL.items():
    if fam in f and not (f & (SPECIFIC - {fam}) - {'sandc'}):
      out.update({c: t for c, t in notes.items() if c in cs})
  return out
if __name__ == '__main__':
  p = 'data/data.js'; s = open(p).read(); a = s.index('{'); b = s.rindex('}') + 1; d = json.loads(s[a:b])
  changed = 0
  for r in d['roles']:
    cs, why = fit(r)
    if r.get('courses') != cs or r.get('coursesWhy') != why: changed += 1
    r['courses'], r['coursesWhy'] = cs, why
    p_ = partial(r, cs)
    if p_: r['coursesPartial'] = p_
    else: r.pop('coursesPartial', None)
  c = collections.Counter(x for r in d['roles'] for x in r['courses'])
  print(f"{len(d['roles'])} roles; {changed} would change. Roles listing each course:", {k: c[k] for k in ALL})
  if '--write' in sys.argv:
    open(p, 'w').write(s[:a] + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + s[b:]); print('data/data.js updated')
