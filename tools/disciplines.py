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
 ('Athletes and performance sport', r'athlete|elite|academy|first team|olympic|paralympic|squad|professional (sport|club|football|rugby|cricket)|talent|player|high performance|sports institute|\bfc\b|football club|rugby|cricket club|performance sport'),
 ('Patients and clinical groups', r'patient|\bnhs\b|clinical|hospital|cardiac|pulmonary|cancer|long.?term condition|exercise referral|healthcare|inpatient'),
 ('Communities and the public', r'communit|public health|inactive|participation|active partnership|social prescrib|local authority|council|residents'),
 ('Children and young people', r'school|pupil|child|young people|youth|junior|physical education|\bpe teacher'),
 ('Military, police and workplaces', r'military|\barmy\b|royal navy|royal air force|\braf\b|defen[cs]e|police|fire service|firefight|occupational|workplace|offshore|armed forces'),
 ('Gym members and clients', r'\bgym\b|fitness|personal train|leisure centre|health club'),
 ('Students and researchers', r'universit|phd|studentship|lecturer|doctoral|higher education'),
]
AREAS = [
 ('Coaching', r'\bcoach(?!.*(strength|conditioning|s&c))|coaching|talent (id|identification|development)|player development'),
 ('Teaching and education', r'teacher|teaching|\bpe\b|physical education|lecturer|tutor|education officer|school sport|outdoor education|instructor of'),
 ('Sport science and medicine', r'physiolog|biomechanic|psycholog|nutrition|dietit|strength (and|&) conditioning|\bs&c\b|sports? scien|performance scien|therap|rehab|physio|massage|medical|doctor|soft tissue|athletic performance|physical performance'),
 ('Performance analysis and data', r'analyst|analysis|\bdata\b|insight|scout|recruitment analyst|statistic|video|software|engineer|(?<!coach )developer|technolog'),
 ('Sport development and community', r'participation|sport development|sports development|community|engagement officer|foundation|inclusion|club development|volunteer'),
 ('Health and physical activity', r'physical activity|health (improvement|coach|trainer|promotion)|exercise referral|social prescrib|public health|active travel|active (schools|lifestyles|partnership)|wellbeing|prehab|cardiac|pulmonary|healthcare scien|clinical exercise'),
 ('Fitness and leisure', r'\bgym\b|fitness|personal train|leisure|lifeguard|swim(ming)? teacher|duty manager|health club'),
 ('Events and operations', r'event|operations|venue|facilit|stadium|ticket|match ?day|logistics'),
 ('Marketing, media and communications', r'marketing|media|communications|content|social media|digital|pr\b|journalis|broadcast|brand'),
 ('Commercial and partnerships', r'commercial|partnership|sponsor|sales|business development|fundrais|account manager|territory manager|retail'),
 ('Management and governance', r'manager|director|head of|chief|governance|trustee|board|chair|finance|administrat|policy|hr\b'),
 ('Research', r'research|phd|studentship|doctoral|professor|postdoc|laboratory|technician'),
]
SCI = ['Physiology','Biomechanics','Psychology','Nutrition','Strength and conditioning','Therapy and rehabilitation']
def areas(a, ds):
    head = (a.get('title','') + ' ' + a.get('pathway','')).lower()
    text = ' '.join([head, a.get('summary','')]).lower()
    ar = [n for n, rx in AREAS if re.search(rx, head)]
    if any(d in SCI for d in ds) and 'Sport science and medicine' not in ar: ar.append('Sport science and medicine')
    if 'Data and analysis' in ds and 'Performance analysis and data' not in ar: ar.append('Performance analysis and data')
    if re.search(r'strength|conditioning|s&c', head) and 'Coaching' in ar: ar.remove('Coaching')
    if not ar: ar = [n for n, rx in AREAS if re.search(rx, text)][:2]
    if not ar: ar = ['Management and governance'] if re.search(r'officer|coordinator|co-ordinator', head) else []
    # 'Management and governance' is a catch-all: drop it when a more specific area fits, unless the title says manager/director/head.
    if len(ar) > 1 and 'Management and governance' in ar and not re.search(r'manager|director|head of|chief|governance|trustee|board|chair', head): ar.remove('Management and governance')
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
    if 'Children and young people' in po and re.search(r'school|teacher|pupil', head): po = [x for x in po if x != 'Athletes and performance sport']
    ds = ds[:4]
    return ds, po[:3], areas(a, ds)
