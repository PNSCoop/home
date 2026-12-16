"""English version of the public education framework summary (35 pages, 1440x810)."""
import html, base64
E = html.escape
LOGO = base64.b64encode(open('/home/claude/home/assets/ci/pns-horizontal-en.png', 'rb').read()).decode()
LOGOW = base64.b64encode(open('/home/claude/home/assets/ci/pns-horizontal-en-white.png', 'rb').read()).decode()
FOOT = 'Social Enterprise Education Framework · Public Summary 2026'
pages = []

def page(body, dark=False):
    pages.append((body, dark))

def head(eyebrow, title, sub=None):
    s = f'<div class="eb">{E(eyebrow)}</div><h2>{E(title)}</h2>'
    if sub: s += f'<p class="sub">{E(sub)}</p>'
    return s

def cards(items, gold=False):
    # items: (label, title, text)
    n = len(items)
    out = f'<div class="cards c{n}{" gold" if gold else ""}">'
    for lab, t, x in items:
        out += f'<div class="card">{f"<div class=lab>{E(lab)}</div>" if lab else ""}<div class="ct">{E(t)}</div><div class="cx">{x}</div></div>'
    return out + '</div>'

def table(cols, rows, widths=None, first_bold=True):
    w = ''.join(f'<col style="width:{x}%">' for x in widths) if widths else ''
    o = f'<table><colgroup>{w}</colgroup><tr>' + ''.join(f'<th>{E(c)}</th>' for c in cols) + '</tr>'
    for r in rows:
        o += '<tr>' + ''.join(f'<td class="{"k" if (i == 0 and first_bold) else ""}">{c}</td>' for i, c in enumerate(r)) + '</tr>'
    return o + '</table>'

def note(t, box=True):
    return f'<div class="{"note" if box else "plain"}">{t}</div>'

def stats(items):
    o = '<div class="stats">'
    for n, a, b in items:
        o += f'<div class="st"><div class="n">{E(n)}</div><div class="a">{E(a)}</div><div class="b">{E(b)}</div></div>'
    return o + '</div>'

def statement(eb, lines, text):
    page(f'<div class="stm"><div class="eb">{E(eb)}</div><h1>{"<br>".join(E(l) for l in lines)}</h1><p>{E(text)}</p></div>', dark=True)

# 1 cover
page(f'''<div class="cover"><img class="clogo" src="data:image/png;base64,{LOGO}"><div class="eb">Public summary · 2026</div><div class="bar"></div>
<h1>People &amp; Society<br>Social Enterprise Education Framework</h1>
<p class="cs">Competency model (SE-NCS) · Framework map · Learning formats · Strengths · Expected outcomes</p>
<p class="cd">December 2026 &nbsp;|&nbsp; Public summary</p></div>''')
# 2
page(head('At a glance', 'The backbone of our education framework') + stats([
    ('4', 'Talent profile elements', 'Mission · Cooperation · Communication · Innovation'),
    ('6+1', 'Competency groups', '1 common + 6 job competency groups'),
    ('30', 'Competency units', 'Defined in the SE-NCS way'),
    ('4', 'Levels', 'Introductory · Basic · Advanced · Expert'),
    ('8', 'Audiences', 'From aspiring founders to students'),
    ('6', 'Learning formats', 'Diagnosis · group training · intensive workshops · site visits · mentoring · competitions')]))
# 3
page(head('Key message', 'We propose three shifts') + cards([
    ('01', 'Assembled → competency-based', 'Instead of building courses by gathering lecturers and topics, we first set the competencies and level for each audience, then place courses.'),
    ('02', 'Stand-alone → connected', 'We put our operating structure — where education leads into diagnosis, mentoring, selection and evaluation, and follow-up support — at the core of the framework.'),
    ('03', 'Hours → outcomes', 'Beyond completion counts and hours, we explain the effect of education through audience-specific outcomes such as business plans, incorporation, designation and certification.')], gold=True))
# 4
page(head('Implications', 'Why an education framework now') + cards([
    ('Choice', 'For learners', 'They can find courses that fit their stage and needs, and know what to learn next.'),
    ('Competitiveness', 'For clients', 'Commissioned-training proposals can come with a design that includes audience analysis, competency goals and performance indicators.'),
    ('Operations', 'For People & Society', 'Course development, lecturer and mentor management, and outcome measurement can follow the same standard.')]))
# 5
statement('Education mission', ['We develop people who solve social problems', 'through business, run organizations together,', 'and prove it with results.'],
          'One sentence that captures People & Society’s experience supporting the full journey of social enterprises — from startup to growth, certification and transition.')
# 6
page(head('Principles', 'Five principles of our education') + cards([
    ('Principle 1', 'Start from the field', 'Pre-surveys and diagnosis first identify each participant’s stage and challenges.'),
    ('Principle 2', 'End with an output', 'Participants leave with tangible results such as business plans, roadmaps and indicator sheets.'),
    ('Principle 3', 'Participation is the default', 'Lectures are short; practice, discussion and presentations are long.'),
    ('Principle 4', 'Connection after education', 'Education leads into mentoring, selection, follow-up support and networks.'),
    ('Principle 5', 'Speak with outcomes', 'We explain impact through change in each audience, not hours completed.')]))
# 7
page(head('Talent profile', 'Mission · Cooperation · Communication · Innovation') + cards([
    ('MISSION', 'Mission', 'Keeps a critical awareness of social problems and makes social value the purpose of the business'),
    ('COOPERATION', 'Cooperation', 'Decides and shares together rather than alone, and works with others inside and outside the organization to get things done'),
    ('COMMUNICATION', 'Communication', 'Understands others on the premise of difference, and conveys and argues their own ideas clearly'),
    ('INNOVATION', 'Innovation', 'Tries new methods with limited resources, takes risks and creates change')]))
# 8
page(head('What competency means', 'We address both the visible and the invisible') + cards([
    ('Above the surface', 'Visible competencies', 'Knowledge and skills. Easy to observe and measure, and developed relatively quickly through lectures and practice.<br>e.g. writing a business plan, accounting basics, understanding SVI indicators'),
    ('Below the surface', 'Invisible competencies', 'Attitudes, values and motivation. Hard to observe and slow to develop, but they are what separates outcomes.<br>e.g. sense of social mission, collaborative attitude, resilience')], gold=True)
    + note('Competencies are behavioral traits linked to outstanding — not average — performance. Knowledge transfer alone is therefore not enough: participatory education and mentoring that address attitude and motivation are needed as well.', box=False))
# 9
page(head('Structure', 'Competency group → competency → competency unit → performance criteria') + cards([
    ('01', 'Competency group', 'A cluster of similar competencies<br>e.g. I Impact & performance management'),
    ('02', 'Competency', 'An ability needed to produce results<br>e.g. measuring social value'),
    ('03', 'Competency unit', 'The basic unit of training and assessment<br>e.g. I1 SVI measurement and management'),
    ('04', 'Performance criteria', 'Behavioral standards that show whether it has been acquired<br>e.g. Can organize evidence for each of the company’s SVI indicators')], gold=True))
# 10
page(head('All competency groups', '1 common competency group + 6 job competency groups') + table(
    ['Code', 'Competency group', 'Key question', 'Main audience'],
    [['C', 'Common competencies (Mission · Cooperation · Communication · Innovation)', 'Why, with whom and how do we work together?', 'All audiences'],
     ['V', 'Value & mission design', 'Which social problem will we solve, and through what change?', 'Aspiring founders · startup teams'],
     ['B', 'Business design & operation', 'How do we make it a sustainable business?', 'Startup teams · pre-social enterprises'],
     ['I', 'Impact & performance management', 'How do we measure and prove value?', 'Pre-social · established · large companies'],
     ['O', 'Organization & governance', 'How do we run the organization democratically and soundly?', 'Pre-social · established · staff'],
     ['R', 'Institutions & resources', 'How do we use public programs and external resources?', 'All stages · public officials'],
     ['L', 'Leadership & talent development', 'How do we lead and grow people?', 'Established']], [7, 33, 37, 23]))
# 11
page(head('Common competencies', 'Four basic competencies for every audience') + table(
    ['Competency', 'Definition', 'Elements'],
    [['C1 Mission', 'Keeps learning, sustains the social mission and seeks to create positive change in society', 'Understanding the mission, setting the mission, self-development'],
     ['C2 Cooperation', 'Decides together, shares roles and works with others inside and outside the organization to get things done', 'Cooperation within the organization, conflict resolution, inter-organizational cooperation'],
     ['C3 Communication', 'Understands others’ needs on the premise of difference, conveys ideas clearly and reaches agreement', 'Listening, evidence-based delivery, persuasion and winning support'],
     ['C4 Innovation', 'Looks actively at social problems and creates better value with new methods', 'Spotting opportunities, using resources, taking risks, creative thinking']], [16, 50, 34]))

def unit(code, name, desc, rows):
    page(head(f'Job competency group {code}', name, desc) + table(['Competency unit', 'Definition', 'Level'], rows, [27, 61, 12]))
unit('V', 'Value & mission design', 'Defining social problems and designing the social mission and theory of change', [
    ['V1 Understanding the social and solidarity economy', 'Understands the principles and institutions of the SSE, including social enterprises, cooperatives and village enterprises', 'L1'],
    ['V2 Defining the social problem', 'Specifies the social problem and stakeholders through data and field research', 'L1–L2'],
    ['V3 Social mission & theory of change', 'Designs the logic of change from social problem → social value → revenue model', 'L2–L3'],
    ['V4 Sharing the mission & organizational culture', 'Shares the mission with members and reflects it in how the organization works', 'L2–L3']])
unit('B', 'Business design & operation', 'Building and validating the business model, and handling finance and markets', [
    ['B1 Business model design', 'Designs customers, value proposition and revenue structure in a one-page model', 'L1–L2'],
    ['B2 Writing a business plan', 'Completes an evidence-based plan in the format of support programs and investors', 'L2'],
    ['B3 Market validation & MVP', 'Validates demand with prototypes and tests, and revises the model', 'L2–L3'],
    ['B4 Branding & marketing', 'Builds a brand that carries social value and runs online marketing', 'L2'],
    ['B5 Finance, tax & accounting', 'Reads financial statements and meets basic tax and accounting obligations', 'L1–L2'],
    ['B6 Fundraising', 'Prepares for crowdfunding, policy funds and impact investment', 'L2–L3'],
    ['B7 Market development (incl. B2G)', 'Plans and enters sales channels such as public procurement and KONEPS', 'L2–L3']])
unit('I', 'Impact & performance management', 'Measuring and reporting social value and business performance', [
    ['I1 Social value (SVI) measurement & management', 'Understands SVI indicators and manages evidence data systematically', 'L2–L3'],
    ['I2 ESG management', 'Understands ESG concepts and indicators and links them to the company’s activities', 'L1–L3'],
    ['I3 Performance management & KPIs', 'Sets quantitative and qualitative KPIs and reviews and improves them monthly', 'L2–L3'],
    ['I4 Impact reporting', 'Writes and publishes social impact and sustainability reports', 'L3–L4']])
unit('O', 'Organization & governance', 'Establishing the organization and running it democratically and lawfully', [
    ['O1 Establishing & running a cooperative', 'Handles founding procedures, articles of association, general meetings, change reports and registration', 'L1–L2'],
    ['O2 Governance & democratic decision-making', 'Designs and runs decision-making structures such as the board and general meeting', 'L2–L3'],
    ['O3 HR & labor', 'Manages employment contracts, social insurance and labor risks', 'L2'],
    ['O4 Management disclosure & business reports', 'Prepares and submits business reports and disclosures on time', 'L1–L2'],
    ['O5 Intellectual property', 'Understands patents and trademarks and sets a filing strategy', 'L1–L2']])
unit('R', 'Institutions & resources', 'Using certification and designation systems and external resources', [
    ['R1 Certification & designation systems', 'Understands and prepares for pre-social enterprise designation and social enterprise certification', 'L1–L2'],
    ['R2 Using financial support programs', 'Uses support for jobs, professional staff and business development strategically', 'L2'],
    ['R3 Networking & resource linkage', 'Builds formal and informal relationships and connects human and material resources', 'L1–L3'],
    ['R4 Collaboration & CSV partnerships', 'Designs collaboration structures and joint projects with companies and the public sector', 'L3–L4']])
unit('L', 'Leadership & talent development', 'Leading and growing members, and sustaining oneself', [
    ['L1 Setting a vision', 'Communicates the vision and core values and draws voluntary participation from members', 'L3'],
    ['L2 Developing people', 'Sets growth plans for members and gives feedback and coaching', 'L3–L4'],
    ['L3 Entrepreneurial resilience', 'Manages stress and crises and builds the strength to keep going', 'L1–L3'],
    ['L4 Pitching & external communication', 'Presents the business persuasively to investors, judges and customers', 'L2–L3']])
# 18
page(head('Levels', 'Audiences and courses are placed on four levels') + table(
    ['Level', 'Definition', 'Guideline (example)', 'Applies to'],
    [['L1 Introductory', 'Understands concepts and can start with help', 'No experience to under 1 year', 'Aspiring founders, students, new staff'],
     ['L2 Basic', 'Can carry out practical work and produce outputs with help', '1–3 years', 'Startup teams, pre-social entrepreneurs'],
     ['L3 Advanced', 'Can perform and improve independently without help', '3+ years', 'Later-stage pre-social, established social entrepreneurs'],
     ['L4 Expert', 'Can guide and advise others and create new knowledge', '5+ years', 'Established leaders, mentors and lecturers']], [15, 40, 20, 25]))
# 19
page(head('Design principle', 'The framework is built on three axes') + cards([
    ('WHO', 'Audience axis', 'Who is the education for?<br>4 growth stages + staff + partners + future generation = 8 audiences'),
    ('WHAT', 'Content axis', 'What should they be able to do?<br>Common competencies + 6 job competency groups, 30 competency units, levels L1–L4'),
    ('HOW', 'Format axis', 'How do they learn?<br>Diagnosis, group training, intensive workshops, site visits, mentoring, competitions & showcases')])
    + note('Existing frameworks usually have two axes: audience × level. Because our audiences are very diverse and our education is combined with mentoring, site visits and competitions, we treat format as an independent axis.', box=False))
# 20 framework map
stage = lambda n, l, a, b, cls: f'<div class="sg {cls}"><b>{n}</b><i>{l}</i><span>{a}</span><span>{b}</span></div>'
page(head('Framework map', 'People & Society social enterprise education framework') + f'''
<div class="map"><div class="mis"><em>Education mission</em> People who solve social problems through business, run organizations together and prove it with results</div>
<div class="mrow"><div class="track"><div class="tt"><b>Growth track</b> · one journey from startup to certification and growth</div><div class="sgs">
{stage('Aspiring founders', 'L1 Introductory', 'Finding a social problem', 'Choosing a legal form', 's1')}
{stage('Startup teams', 'L2 Basic', 'Business plan camp', 'Incorporation · MVP', 's2')}
{stage('Pre-social entrepreneurs', 'L2–3 Basic·Advanced', 'SVI · KPI management', 'Funding · sales channels', 's3')}
{stage('Established social entrepreneurs', 'L3–4 Advanced·Expert', 'ESG · impact reporting', 'Leadership · CSV', 's4')}
</div></div><div class="side"><div><b>Organization members</b>Sharing the mission · admin practice</div><div><b>Ecosystem partners</b>Public · corporate · programs · ESG collaboration</div><div><b>Future generation</b>Students · awareness and careers</div></div></div>
<div class="grp">{''.join(f'<span>{x}</span>' for x in ['V Value·mission', 'B Business', 'I Impact', 'O Organization·governance', 'R Institutions·resources', 'L Leadership'])}</div>
<div class="com"><b>Common competencies</b> Mission · Cooperation · Communication · Innovation — basic competencies shared by every audience</div>
<div class="flow"><b>Learning formats</b> {' <em>→</em> '.join(f'<span>{x}</span>' for x in ['Diagnosis', 'Group training', 'Intensive workshops', 'Site visits', 'Mentoring', 'Competitions·showcases'])} <em>→</em> <span class="hl">Selection · follow-up support</span></div></div>''')
# 21
page(head('Audience axis', 'Eight audiences in four groups') + table(
    ['Group', 'Audiences', 'Relationship'],
    [['Growth stages (core)', 'Aspiring founders → startup teams → pre-social entrepreneurs → established social entrepreneurs', 'People who build and grow social enterprises'],
     ['Organization members', 'Social enterprise staff (practitioners)', 'People working inside social enterprises'],
     ['Ecosystem partners', 'Public officials and support-organization staff, large-company employees', 'People who work with social enterprises'],
     ['Future generation', 'Students (university and youth)', 'People who will take part in the future']], [20, 50, 30])
    + note('The four growth-stage audiences form one journey. All of our main programs — the startup program, growth package, certification and designation support, and follow-up support — sit on this axis.'))
# 22
page(head('Format axis', 'Six formats each take on a stage of learning') + table(
    ['Format', 'Role', 'Learning stage', 'Examples at People & Society'],
    [['Diagnosis', 'Identify current level and challenges', 'Start', 'Kickoff and business diagnosis, pre-surveys, setting KPIs'],
     ['Group training', 'Understand concepts and institutions', 'Understand', 'Mandatory training (common, advanced), certification and designation briefings'],
     ['Intensive workshops', 'Complete an output', 'Practice', 'Business plan camp, advanced IR, hackathons'],
     ['Site visits', 'Experience the field, build networks', 'Understand · motivate', 'Insight trips, growth stories of senior companies'],
     ['Mentoring', 'Apply to one’s own organization', 'Apply', 'Dedicated and expert mentoring, follow-up support'],
     ['Competitions · showcases', 'Verify outcomes, discover, motivate', 'Verify', 'Selection pitches and interviews, impact showcase, 3-minute pitches']], [17, 27, 16, 40]))
# 23
page(head('Framework map ①', 'Growth track: from aspiring founders to established social entrepreneurs') + table(
    ['Group', 'Aspiring founders (L1)', 'Startup teams (L2)', 'Pre-social entrepreneurs (L2–3)', 'Established (L3–4)'],
    [['C Common', 'The social economy and my mission', 'Team collaboration & communication workshop', 'Sharing the organization’s mission', 'Leader communication & negotiation'],
     ['V Value', 'Finding a social problem', 'Designing a theory of change', 'Refining the social mission', 'Impact strategy'],
     ['B Business', 'Idea → BM basics', 'Business plan camp, MVP', 'Marketing · fundraising · B2G', 'Scaling · attracting investment'],
     ['I Impact', '–', 'Understanding social value', 'SVI measurement, KPIs', 'ESG · impact reporting'],
     ['O Organization', 'Choosing a legal form', 'Incorporation · IP', 'HR & labor · disclosure', 'Advanced governance'],
     ['R·L Institutions·leader', 'Overview of support programs', 'Certification & designation requirements', 'Using financial support', 'CSV collaboration, developing people']], [14, 20, 22, 22, 22])
    + note('Read across to see one competency group deepen by stage; read down to see the bundle of courses each stage needs. Each cell is a representative course made up of several modules.'))
# 24
page(head('Framework map ②', 'Common competency track: the path every audience shares') + table(
    ['Level', 'C1 Mission', 'C2 Cooperation', 'C3 Communication', 'C4 Innovation'],
    [['L1 Introductory', 'Understanding social-economy missions', 'Understanding cooperation', 'Understanding communication', 'Analyzing social problems'],
     ['L2 Basic', 'Setting my and my organization’s mission', 'Practicing cooperation in the organization', 'Listening & feedback workshop', 'Creative problem solving'],
     ['L3 Advanced', 'Facilitating mission sharing', 'Designing inter-organizational collaboration', 'Persuading stakeholders', 'Hackathons · spotting opportunities'],
     ['L4 Expert', 'Training mission facilitators', 'Regional and sector cooperation structures', 'Designing public forums', 'Spreading innovation models']], [14, 21.5, 21.5, 21.5, 21.5])
    + note('Common-competency courses have few precedents. They need to be newly developed in a participatory way that deals with the “why” rather than knowledge transfer, and can become a distinctive area for People & Society.'))
# 25
D = {'●': '<span class="d f">●</span>', '○': '<span class="d">○</span>', '-': '<span class="d m">–</span>'}
rows = [['Aspiring founders', '○●○●-○'], ['Startup teams', '●●●○●●'], ['Pre-social entrepreneurs', '●●○○●●'], ['Established social entrepreneurs', '●○●●●○'],
        ['Staff', '○●●○○-'], ['Public officials · support orgs', '-●●●--'], ['Large-company employees', '-●○●○○'], ['Students', '-●●○-●']]
page(head('Format combinations', 'Each audience combines formats differently') + table(
    ['Audience', 'Diagnosis', 'Group', 'Workshop', 'Visit', 'Mentoring', 'Competition'],
    [[a] + [D[c] for c in s] for a, s in rows], [28, 12, 12, 12, 12, 12, 12])
    + '<div class="leg">● Core format &nbsp;&nbsp; ○ Supporting format &nbsp;&nbsp; – Little used</div>')
# 26
page(head('Learning path example ①', 'From aspiring founder to startup team') + cards([
    ('01', 'Academy basics', 'Understanding the social economy, finding a social problem<br><em>Group training</em>'),
    ('02', 'Field visit', 'Visiting senior companies<br><em>Site visit</em>'),
    ('03', 'Idea workshop', 'BM basics, team building<br><em>Intensive workshop</em>'),
    ('04', 'Business plan camp', 'Plan in the official program format, 3-minute pitch<br><em>Intensive workshop</em>'),
    ('05', 'Applying to the startup program', 'Selection review<br><em>Competition</em>')], gold=True))
# 27
statement('What makes our education different', ['Education that doesn’t end with education:', 'we go with you through startup, designation and certification.'],
          'People & Society runs social enterprise support programs directly, so our education leads into selection, mentoring, evaluation and follow-up support.')
# 28
page(head('Strength ①', 'Field know-how from running support programs directly') + cards([
    ('', 'Social enterprise startup program', 'Runs the Korea Social Enterprise Promotion Agency’s startup (incubation) program in the Gyeonggi region — from recruitment and selection to mentoring, mandatory training, evaluation and follow-up support'),
    ('', 'Growth package', 'Operator of the Gyeonggi Social Economy Agency’s growth package: training, mentoring and KPI management, and participation in the impact membership'),
    ('', 'Gyeonggi Province commissioned projects', 'Certification and designation support, business report and management disclosure support, cooperative founding and operation support')]))
# 29
page(head('Strength ③', 'Education from those who know the system best') + stats([
    ('approx. 140', 'Social enterprise certification on-site reviews', '(as of 2021, Gyeonggi Province)'),
    ('approx. 320', 'Pre-social enterprise designation on-site reviews', '(as of 2021, Gyeonggi Province)'),
    ('approx. 1,100', '(Pre-)social enterprises covered', 'by business report and support program work')]))
# 30
page(head('Strength ⑥', 'Output-centered participatory learning, using AI') + cards([
    ('', 'Education that ends in an output', 'Intensive workshops that complete results such as plans, pitch decks, roadmaps and indicator sheets'),
    ('', 'Designing motivation to complete', 'Operating mechanisms such as fee refunds that keep participants engaged to the end'),
    ('', 'AI-assisted learning', 'AI research and interview-style drafting reduce the burden so participants can focus on what matters')]))
# 31
page(head('Comparison', 'Typical training vs. the People & Society framework') + table(
    ['Item', 'Typical training', 'People & Society framework'],
    [['Design basis', 'Topics and lecturers', 'Audience-specific competency model (SE-NCS) and levels'],
     ['Format', 'Lecture-centered', 'Combination of diagnosis, group training, workshops, visits, mentoring and competitions'],
     ['After training', 'Ends at completion', 'Connected to mentoring, selection and follow-up support'],
     ['Institutional training', 'Briefing-session level', 'Based on experience with on-site reviews and business report reviews'],
     ['Outputs', 'None or optional', 'Outputs specified for each course, required for completion'],
     ['Outcomes', 'Completion count and satisfaction', 'Stage-specific outcomes such as incorporation, designation, certification and funding']], [20, 30, 50]))
# 32
page(head('Expected outcomes', 'Three layers of effect: individual · organization · ecosystem') + cards([
    ('LEVEL 1', 'Individual', 'Stronger competencies and motivation: understanding of the social economy, practical skills, sense of mission and resilience'),
    ('LEVEL 2', 'Organization', 'Business and organizational results: plans and incorporation, sales and jobs, designation and certification, social value measurement'),
    ('LEVEL 3', 'Ecosystem', 'Entry and spread: new social enterprises entering, wider partner collaboration, alumni joining as mentors and lecturers')]))
# 33
page(head('Measurement model', 'We measure the effect of education in four steps') + table(
    ['Step', 'Question', 'How People & Society measures it'],
    [['1 Reaction', 'Were participants satisfied?', 'Satisfaction per session, rating against expectations'],
     ['2 Learning', 'What did they learn?', 'Before-and-after self-assessment (based on behavioral indicators), output evaluation'],
     ['3 Behavior', 'Did anything change in the field?', 'Mentoring logs, monthly KPI progress'],
     ['4 Results', 'Did it lead to organizational results?', 'Outcome sheet (incorporation, designation and certification, prototypes, funding, sales, jobs)']], [15, 30, 55]))
# 34
page(head('Value proposition', 'What value we offer, and to whom') + cards([
    ('PARTICIPANT', 'For participants', 'Education that fits their stage, outputs they keep, and support that continues after training'),
    ('CLIENT', 'For clients', 'A design with audience analysis, competency goals and performance indicators, and measurable outcome reporting'),
    ('ECOSYSTEM', 'For the ecosystem', 'More new entrants, a virtuous cycle of alumni becoming mentors and lecturers, and wider partner collaboration')]))
# 35
statement('Closing', ['Education that doesn’t end with education:', 'we go with you to the next step.'],
          'For education partnerships, tailored commissioned training and institutional or corporate partnerships, please use the Partnership page at www.pns.or.kr/en/partner/ or call +82-31-894-5120.')

CSS = '''@font-face{font-family:P;src:url(file:///root/.fonts/Pretendard-Regular.otf)}@font-face{font-family:P;font-weight:600;src:url(file:///root/.fonts/Pretendard-SemiBold.otf)}@font-face{font-family:P;font-weight:700;src:url(file:///root/.fonts/Pretendard-Bold.otf)}@font-face{font-family:P;font-weight:800;src:url(file:///root/.fonts/Pretendard-ExtraBold.otf)}
@page{size:1440px 810px;margin:0}*{box-sizing:border-box;margin:0;padding:0}body{font-family:P,sans-serif;color:#2b3340}
.pg{width:1440px;height:810px;position:relative;overflow:hidden;page-break-after:always;background:#fff;border-top:10px solid #1f3a5c;padding:50px 64px 0}
.pg.dark{background:#1f3a5c;border-top-color:#d99a12;color:#fff}
.ft{position:absolute;left:64px;right:64px;bottom:26px;display:flex;align-items:center;gap:16px;font-size:12px;color:#7a828e}.ft img{height:22px}.ft .no{margin-left:auto}.dark .ft{color:#b9c4d3}
.eb{font-size:13px;font-weight:700;color:#b07a00;letter-spacing:.02em;margin-bottom:8px}.dark .eb{color:#f0b429}
h2{font-size:30px;font-weight:800;color:#1f3a5c;letter-spacing:-.01em;margin-bottom:8px}.sub{font-size:15px;color:#555e6b;margin-bottom:6px}
.cards{display:grid;gap:14px;margin-top:22px}.c2{grid-template-columns:1fr 1fr}.c3{grid-template-columns:repeat(3,1fr)}.c4{grid-template-columns:repeat(4,1fr)}.c5{grid-template-columns:repeat(5,1fr)}
.card{border-top:3px solid #1f3a5c;padding:18px 18px 20px;background:#fff;box-shadow:0 1px 0 #e6e9ee,inset 0 0 0 1px #eef0f3}.gold .card{border-top:0;border-left:3px solid #d99a12}
.lab{font-size:12px;font-weight:700;color:#b07a00;margin-bottom:6px;letter-spacing:.03em}.ct{font-size:17px;font-weight:800;color:#1f3a5c;margin-bottom:8px;line-height:1.3}.cx{font-size:14px;line-height:1.6;color:#4a525e}.cx em{font-style:normal;font-weight:600;color:#1f3a5c;font-size:13px}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:22px}.st{border:1px solid #e3e6eb;padding:20px 22px 22px}.st .n{font-size:52px;font-weight:800;color:#1f3a5c;line-height:1.1;margin-bottom:10px}.st .a{font-size:15px;font-weight:600;color:#2b3340}.st .b{font-size:14px;color:#606874;margin-top:4px;line-height:1.5}
table{width:100%;border-collapse:collapse;margin-top:20px;font-size:14px;table-layout:fixed}th{background:#1f3a5c;color:#fff;font-weight:700;padding:9px 12px;font-size:13.5px}td{padding:9px 12px;border-bottom:1px solid #e3e6eb;line-height:1.45;vertical-align:middle}td.k{background:#f3f5f8;font-weight:700;color:#1f3a5c;text-align:center}
.d{font-size:16px;color:#1f3a5c}.d.m{color:#9aa1ab}td:not(.k){}.leg{font-size:13px;color:#555e6b;margin-top:12px}
.note{margin-top:20px;background:#fdf6e6;border-left:4px solid #d99a12;padding:12px 16px;font-size:14px;line-height:1.6;color:#4a4030}.plain{margin-top:20px;font-size:14.5px;line-height:1.7;color:#4a525e}
.cover{padding-top:30px}.clogo{height:64px;margin-bottom:28px}.cover .eb{font-size:16px}.bar{width:76px;height:4px;background:#d99a12;margin:4px 0 30px}.cover h1{font-size:54px;font-weight:800;color:#1f3a5c;line-height:1.2;letter-spacing:-.015em}.cs{font-size:19px;color:#4a525e;margin-top:26px}.cd{font-size:15px;font-weight:700;color:#2b3340;margin-top:18px}
.stm{padding-top:190px}.stm h1{font-size:48px;font-weight:800;line-height:1.3;letter-spacing:-.01em;margin:6px 0 30px}.stm p{font-size:17px;color:#d5dde8;max-width:1150px;line-height:1.6}
.map{margin-top:18px;font-size:13px}.mis{background:#1f3a5c;color:#fff;padding:12px 16px;font-size:15.5px;font-weight:700}.mis em{font-style:normal;color:#f0b429;margin-right:10px}
.mrow{display:grid;grid-template-columns:1fr 280px;gap:10px;margin-top:10px}.track{border:2px solid #1f3a5c;padding:10px}.tt{font-size:13px;color:#555e6b;margin-bottom:8px}.tt b{color:#1f3a5c}
.sgs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}.sg{padding:10px 26px 10px 12px;clip-path:polygon(0 0,calc(100% - 16px) 0,100% 50%,calc(100% - 16px) 100%,0 100%);display:flex;flex-direction:column;gap:2px;min-height:112px}
.sg b{font-size:14.5px;color:#1f3a5c}.sg i{font-style:normal;font-weight:700;color:#b07a00;font-size:13px}.sg span{color:#4a525e;font-size:13px}.s1{background:#eef1f5}.s2{background:#dfe6ee}.s3{background:#c9d5e3}.s4{background:#1f3a5c}.s4 b,.s4 span{color:#fff}.s4 i{color:#f0b429}
.side{display:flex;flex-direction:column;gap:8px}.side div{border-left:3px solid #d99a12;padding:6px 10px;color:#555e6b;font-size:12.5px;line-height:1.45}.side b{display:block;color:#1f3a5c;font-size:13.5px}
.grp{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-top:10px}.grp span{border:1.5px solid #1f3a5c;text-align:center;padding:7px 4px;font-weight:700;color:#1f3a5c;font-size:13px}
.com{background:#d99a12;color:#1f2530;padding:10px 16px;margin-top:10px;font-size:14px}.com b{margin-right:10px}
.flow{margin-top:12px;font-size:13px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.flow b{color:#1f3a5c;margin-right:6px}.flow span{background:#f3f5f8;padding:4px 8px}.flow em{font-style:normal;color:#b07a00;font-weight:800}.flow .hl{background:#fdf0cf;font-weight:700}'''

out = '<!doctype html><html lang="en"><head><meta charset="utf-8"><style>' + CSS + '</style></head><body>'
for i, (b, dark) in enumerate(pages, 1):
    lg = LOGOW if dark else LOGO
    out += f'<section class="pg{" dark" if dark else ""}">{b}' + ('' if i == 1 else f'<div class="ft"><img src="data:image/png;base64,{lg}"><span>{FOOT}</span><span class="no">{i}</span></div>') + '</section>'
open('/home/claude/work/edupdf/en.html', 'w').write(out + '</body></html>')
print(len(pages))
