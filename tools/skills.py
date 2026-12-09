"""Controlled skills list shared by job finds, the job panel and the skills passport."""
import re
SKILLS = {
 'Communication': r'communicat|present|reporting|written|writing|social media|content|media|liaise|liaising|interpersonal|public speaking',
 'Teamwork': r'\bteam|multidisciplinary|\bmdt\b|collaborat|alongside|work(?:ing)? with (?:coaches|staff|colleagues|clinicians)',
 'Working one-to-one with people': r'client|patient|one-to-one|1:1|individual|personal train|referral|player care|mentor|athlete support|caseload',
 'Coaching and teaching': r'coach|teach|instruct|tutor|educat|\bpe\b|lesson|deliver(?:s|ing)? (?:sessions|activit|programmes)|classes',
 'Practical testing': r'\btest|assess|screen|measur|\blab\b|laborator|physiolog|biomechan|body composition|strength and conditioning|\bs&c\b|\bgps\b|force plate|anthropometr',
 'Data and analysis': r'\bdata|analys|analyt|statistic|coding|sportscode|hudl|wyscout|statsbomb|excel|power bi|insight|metric|\bkpi|monitor',
 'Research and evidence': r'research|evidence|\bphd|literature|evaluat|publication|clinical trial|study',
 'Planning and organising': r'\bplan|organis|coordinat|schedul|\bevent|logistic|operations|project|admin|deadline',
 'Leadership': r'\blead|head of|manager|management|director|supervis|line manag|mentor',
 'Digital and tech': r'digital|software|technolog|\bapp\b|platform|online|\bcrm\b|smartsheet|power automate|python|\bsql\b|video|website|wearable',
 'Problem solving': r'problem|solution|improv|innovat|adapt|troubleshoot|creative',
 'Commercial awareness': r'commercial|\bsales|sponsor|partnership|revenue|budget|marketing|business|ticketing|membership|income|fundrais|retail|account manag',
 'Safeguarding and wellbeing': r'safeguard|welfare|wellbeing|well-being|mental health|\bdbs\b|duty of care|first aid|child protection',
 'Cultural awareness and inclusion': r'inclusi|divers|cultur|equality|equity|international|language|multilingual|underrepresented|under-represented|disab',
 'Networking and relationships': r'relationship|network|stakeholder|liais|engag|community|outreach|volunteers',
}
RX = {k: re.compile(v, re.I) for k, v in SKILLS.items()}
def tag(a, n=99):
    given = [s for s in (a.get('skills') or []) if s in SKILLS]
    if given: return given[:n]
    txt = ' '.join([a.get('title') or '', a.get('summary') or '', a.get('pathway') or ''] + [str(x) for k in ('duties','requirements','desirable','qualifications') for x in (a.get(k) or [])])
    sc = {k: len(r.findall(txt)) for k, r in RX.items()}
    return [k for k, v in sorted(sc.items(), key=lambda x: -x[1]) if v][:n]
