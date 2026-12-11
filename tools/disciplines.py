"""Tag each job with the disciplines it uses and the people it works with.
Physiology, biomechanics and psychology are the three core disciplines of the School's courses (as in CASES);
the others are the main applied areas students meet. Populations are kept separate on purpose: a discipline
such as physiology can be used with athletes, patients, the military or the public."""
import re
DISC = [
 ('Physiology', r'physiolog|vo2|cardio.?respiratory|\bcpet\b|lactate|metabolic|thermoregulat|heat (stress|acclimat)|altitude|hypoxi|environmental'),
 ('Biomechanics', r'biomechanic|force plate|gait|motion capture|kinematic|kinetic|movement analys|running analys'),
 ('Psychology', r'psycholog|mental (skills|performance)|mindset|behaviour change|behavior change|counsell|wellbeing practitioner|performance lifestyle|player care|welfare'),
 ('Nutrition', r'nutrition|dietit|dietary|fuelling|body composition'),
 ('Strength and conditioning', r'strength (and|&) conditioning|\bs&c\b|\bs and c\b|physical performance coach|athletic performance|athletic development|conditioning coach'),
 ('Coaching and teaching', r'\bcoach|teacher|teaching|\bpe\b|physical education|lecturer|tutor|instructor|pedagog|trainer'),
 ('Therapy and rehabilitation', r'therap|rehab|physiotherap|massage|injur|soft tissue|\bmsk\b|musculoskeletal|pitch.?side'),
 ('Data and analysis', r'analyst|\bdata\b|insight|scout|video|performance analys|statistic|software|developer|engineer'),
 ('Health and physical activity', r'physical activity|health improvement|exercise referral|social prescrib|public health|active travel|health (coach|trainer|promotion)|prehab|cardiac rehab|pulmonary rehab|wellness|wellbeing'),
 ('Business and management', r'manager|marketing|commercial|partnership|sponsor|events?\b|operations|finance|governance|trustee|board|ticket|sales|communications|media|fundrais|business'),
 ('Research', r'research|phd|studentship|doctoral|research scientist|laboratory|\blab\b|professor|lecturer'),
]
POP = [
 ('Elite and professional athletes', r'elite|athletes?\b|squad|academy (players|squad|coach|physio|sport|performance|analyst)|first team|olympic|paralympic|professional (sport|club|football|rugby|cricket|team)|high performance|sports institute|national team|\bgb\b|team gb|premier league|super league|\befl\b|international (athletes|squad)|world class'),
 ('Club and grassroots players', r'grassroots|club (members|players|volunteers)|community club|amateur|recreational|county|junior club|participants'),
 ('Children and young people', r'school|pupil|child|young people|youth|junior|physical education|\bpe teacher|academy players|under-?\d\d|\bu\d\d'),
 ('Students in further and higher education', r'universit|college|undergraduate|postgraduate|students?\b(?! placement)|lecturer|higher education|further education'),
 ('Patients and people with health conditions', r'patient|\bnhs\b|clinical|hospital|cardiac|pulmonary|cancer|long.?term condition|exercise referral|healthcare|inpatient|mental health|diabetes|rehabilitation service'),
 ('Pregnant women and new parents', r'antenatal|postnatal|pre.?natal|post.?natal|pregnan|perinatal|new (mums|mothers|parents)|maternity (exercise|fitness)'),
 ('Older adults', r'older (adult|people)|falls prevention|ageing|aging|later life|over 50|over 60|frailty'),
 ('Disabled people and para athletes', r'disab|para(lympic)? |para-|\bsend\b|special educational|wheelchair|inclusive sport|learning disabilit|deaf|visually impaired|blind'),
 ('Women and girls', r"women'?s|girls|female|this girl can|lionesses|wsl\\b|netball"),
 ('Communities and the public', r'communit|public health|inactive|participation|active partnership|social prescrib|local authority|council|residents|underserved|deprived'),
 ('Gym members and clients', r'\bgym\b|fitness|personal train|leisure centre|health club|members'),
 ('Military, emergency services and workplaces', r'military|\barmy\b|royal navy|royal air force|\braf\b|defen[cs]e|police|fire service|firefight|occupational|workplace|offshore|armed forces|ambulance'),
 ('Fans, customers and partners', r'\bfans?\b|supporters|customers|spectators|ticket|sponsors|partners|commercial|audience|members? experience'),
]
AREAS = [
 ('Coaching', r'\bcoach|coaching|talent (id|identification|development)|player development'),
 ('Schools and PE', r'pe teacher|teacher of pe|\bpe\b|physical education|school sport|primary|secondary|\bschool\b|pupil|teaching assistant|\bhlta\b|cover supervisor|outdoor education|send\b'),
 ('Further and higher education', r'lecturer|academic tutor|tutor in|professor|further education|\bfe\b|college|universit(y|ies) (teaching|lecturer)|teaching fellow|demonstrator|programme leader'),
 ('Sport science', r'physiolog|biomechanic|psycholog|nutrition|dietit|strength (and|&) conditioning|\bs&c\b|sports? scien|performance scien|athletic performance|physical performance|performance coach'),
 ('Sports medicine and therapy', r'therap|rehab|physio(?!log)|massage|medical|doctor|soft tissue|pitch.?side|\bmsk\b|musculoskeletal|injur|osteopath|chiropract'),
 ('Performance analysis and data', r'analyst|analysis|\bdata\b|insight|scout|statistic|video|software|engineer|(?<!coach )developer|technolog'),
 ('Welfare and safeguarding', r'welfare|safeguard|player care|performance lifestyle|wellbeing (officer|lead|manager|practitioner)|duty of care|integrity'),
 ('Health and physical activity', r'physical activity|health (improvement|coach|trainer|promotion)|exercise referral|social prescrib|public health|active travel|active (schools|lifestyles|partnership)|wellbeing|prehab|cardiac|pulmonary|healthcare scien|clinical exercise'),
 ('Sport development and community', r'sport for (development|change|good)|social impact|social change|participation|sport development|sports development|community|engagement officer|foundation|inclusion|club development|volunteer'),
 ('Outdoor and adventure', r'outdoor|adventure|climbing|mountain|paddl|watersport|instructor (kayak|canoe|ski|sail)|ski\\b|sailing|forest school'),
 ('Fitness and leisure', r'\bgym\b|fitness|personal train|leisure|lifeguard|swim(ming)? teacher|duty manager|health club'),
 ('Events, facilities and operations', r'event|operations|venue|facilit|stadium|ticket|match ?day|logistics|grounds(man|person|keeper|staff)?\\b|pitch care|groundsmanship|turf'),
 ('Officiating', r'referee|umpire|official|match official|judge\\b|officiating'),
 ('Sports technology and engineering', r'sports? tech|engineer|product (test|develop|design)|wearable|equipment design|research and development|r&d'),
 ('Marketing, media and communications', r'marketing|media|communications|content|social media|digital|\bpr\b|journalis|broadcast|brand'),
 ('Commercial and partnerships', r'commercial|partnership|sponsor|sales|business development|fundrais|account manager|territory manager|retail'),
 ('Management and leadership', None),
 ('Research', r'research|phd|studentship|doctoral|postdoc|laboratory|technician'),
]
# Management is judged from what the job involves, not its title.
MGMT_TEXT = r'line manag|manag(e|ing) (a |the )?(team|staff|department|budget|service|programme)|lead(s|ing)? (a |the )?(team|department|service|staff)|budget|strateg|head of department|oversee|supervis(e|ing|ion of) (staff|team|colleagues)|direct reports|recruit(ing)? and (manage|develop)'
MGMT_TITLE = r'head of|director|chief|trustee|board member|chair\b|\bceo\b'
SCI = ['Physiology','Biomechanics','Psychology','Nutrition','Strength and conditioning']
def areas(a, ds):
    head = (a.get('title','') + ' ' + a.get('pathway','')).lower()
    desc = ' '.join([a.get('summary',''), ' '.join(a.get('duties') or []), ' '.join(a.get('requirements') or [])]).lower()
    ar = [n for n, rx in AREAS if rx and re.search(rx, head)]
    if any(d in SCI for d in ds) and 'Sport science' not in ar: ar.append('Sport science')
    if 'Therapy and rehabilitation' in ds and 'Sports medicine and therapy' not in ar: ar.append('Sports medicine and therapy')
    if 'Data and analysis' in ds and 'Performance analysis and data' not in ar: ar.append('Performance analysis and data')
    if re.search(MGMT_TITLE, head) or re.search(MGMT_TEXT, desc): ar.append('Management and leadership')
    if not ar: ar = [n for n, rx in AREAS if rx and re.search(rx, head + ' ' + desc)][:2]
    if 'Schools and PE' in ar and 'Further and higher education' in ar and re.search(r'lecturer|professor|universit|college', head): ar.remove('Schools and PE')
    order = [n for n, _ in AREAS]
    return sorted(dict.fromkeys(ar), key=order.index)[:3]

def tag(a):
    text = ' '.join([a.get('title',''), a.get('pathway',''), a.get('summary',''), ' '.join(a.get('duties') or [])]).lower()
    title = (a.get('title','') + ' ' + a.get('pathway','')).lower()
    ds = [n for n, rx in DISC if re.search(rx, title)] or [n for n, rx in DISC if re.search(rx, text)][:2]
    if 'Strength and conditioning' in ds and 'Coaching and teaching' in ds and not re.search(r'teach|lecturer|\bpe\b', text): ds.remove('Coaching and teaching')
    # Sport science support roles draw on several disciplines at once (e.g. a club sport scientist: GPS data, S&C, physiology).
    if re.search(r'sports? scien|performance scien|sport science', title) and not re.search(r'lecturer|professor|teacher|tutor', title):
        for d in ('Physiology', 'Strength and conditioning', 'Data and analysis'):
            if d not in ds: ds.append(d)
    if re.search(r'\bgps\b|load monitoring|wearable', text) and 'Data and analysis' not in ds: ds.append('Data and analysis')
    # Strength and conditioning and nutrition are applied physiology, but also stand alone.
    if ('Strength and conditioning' in ds or 'Nutrition' in ds) and 'Physiology' not in ds: ds.append('Physiology')
    order = [n for n, _ in DISC]; ds = sorted(dict.fromkeys(ds), key=order.index)
    head = ' '.join([a.get('title',''), a.get('pathway',''), a.get('employer','')]).lower()
    po = [n for n, rx in POP if re.search(rx, head)] or [n for n, rx in POP if re.search(rx, text)][:2]
    if 'Children and young people' in po and re.search(r'school|teacher|pupil', head): po = [x for x in po if x != 'Elite and professional athletes']
    ds = ds[:4]
    return ds, po[:3], areas(a, ds)

def extras(a):
    """Pay, contract and what the advert asks for: plain facts from the record, for filtering."""
    sal = (a.get('salary') or '').lower(); ty = a.get('type') or 'job'; co = (a.get('contract') or '').lower()
    if re.search(r'unpaid|voluntary|volunteer', sal) or ty == 'volunteer': pay = 'Voluntary'
    elif re.search(r'expenses', sal) and not re.search(r'\d{3}', sal): pay = 'Expenses only'
    elif re.search(r'[£$€]|\d{2,}|paid|stipend|salary|per hour|day rate|grade|band', sal): pay = 'Paid'
    else: pay = 'Not stated'
    ct = []
    for name, rx in [('Permanent', r'permanent'), ('Fixed term', r'fixed.?term|temporary|maternity|secondment|\d+ months?'),
                     ('Full time', r'full.?time'), ('Part time', r'part.?time|\d{1,2}(\.\d)? hours'),
                     ('Casual or seasonal', r'casual|seasonal|sessional|zero.?hours|bank\b|summer'),
                     ('Self-employed or freelance', r'self.?employ|freelance|own business|contractor|day rate')]:
        if re.search(rx, co): ct.append(name)
    req = ' '.join(a.get('requirements') or []).lower()
    allq = ' '.join((a.get('requirements') or []) + (a.get('qualifications') or [])).lower()
    ask = []
    if re.search(r'any (subject|discipline|degree)|degree in any', req): ask.append('Any degree')
    if re.search(r'degree in (a )?(sport|exercise|physical|kinesiology|health|related)|sport[- ]related degree|relevant degree|bsc', req): ask.append('Sport-related degree')
    if re.search(r'master|\bmsc\b|\bma\b|postgraduate|\bphd\b|doctorate|doctoral', req): ask.append('Postgraduate study')
    if re.search(r'\bhcpc\b|\bqts\b|qualified teacher|registered|registration|chartered|society of sports therapists|\bsst\b|\bbasrat\b|\bnmc\b|gmc', allq): ask.append('Professional registration')
    if re.search(r'uksca|ascc|coaching (award|licence|qualification)|uefa|ukcc|level [1-4]|cimspa|personal train|gym instructor|first aid|itmmif|nvq|accredit', allq): ask.append('Award or certificate')
    return pay, ct, ask
