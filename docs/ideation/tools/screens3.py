from common import *
from screens1 import OUT
from screens2 import sheet, svgwrap

def persona(name, role, quote, facts, goals, pains, needs, success, tag):
    li = lambda xs: ''.join(f'<li>{x}</li>' for x in xs)
    return f"""<div style='width:590px;border:2px solid #111;border-radius:16px;padding:18px 20px;box-shadow:5px 5px 0 #111'>
<div style='display:flex;gap:14px;align-items:center'><div class='ph' style='width:64px;height:64px;border-radius:50%;font-size:10px;flex:none'><span>{name[0]}</span></div>
<div><div style='display:flex;gap:8px;align-items:center'><div style='font-size:20px;font-weight:800'>{name}</div><span class='chip {"on" if tag=="Primary" else ""}'>{tag}</span></div><div class='muted'>{role}</div></div></div>
<div style='margin-top:10px;font-size:14px;font-weight:600;font-style:italic'>&#8220;{quote}&#8221;</div>
<div class='muted' style='margin-top:6px;font-size:12px'>{facts}</div>
<div style='display:grid;grid-template-columns:1fr 1fr;gap:10px 18px;margin-top:10px;font-size:12px'>
<div><b>Wants to</b><ul style='margin:4px 0 0 16px'>{li(goals)}</ul></div>
<div><b>Frustrations today</b><ul style='margin:4px 0 0 16px'>{li(pains)}</ul></div>
<div><b>Needs from us</b><ul style='margin:4px 0 0 16px'>{li(needs)}</ul></div>
<div><b>Success looks like</b><div style='margin-top:4px'>{success}</div></div></div></div>"""

def personas():
    p1 = persona('Anjali', 'Parent of two (7 and 11), lives in Kochi', 'My kids ask me what animal that is, and I never know.',
        'Weekend trips within 3 hours. Uses phone for everything, laptop to plan. Not a wildlife expert.',
        ['Find a weekend outing the kids will love','Show them real animals, not just zoo ones','Teach them why animals need protecting'],
        ['Wildlife sites are full of jargon','Not sure what is safe or possible with kids','Plans trips and sees nothing'],
        ['Plain words, big photos','&#8220;Easy to spot&#8221; animals near her','Best time, what to bring, is it kid-friendly'],
        'Picks Thattekad from the map, goes on Saturday morning, kids see a hornbill.', 'Primary')
    p2 = persona('Rahul', 'Plans 3 to 4 wildlife trips a year, Bengaluru', 'I want to know where my best chance is, not just that the animal exists in Kerala.',
        'Owns binoculars and a mid-range camera. Reads trip reports and eBird. Plans weeks ahead.',
        ['Choose which park to visit for a target animal','Know the season and time of day','Plan a route across 2 or 3 parks'],
        ['Info is scattered across blogs, forums, eBird','Sighting chances are guesswork','Park pages say little about animals'],
        ['Honest spotting score with the reason','Which parks, with the best one first','Sources he can check'],
        'Uses the spotting score and How to spot to plan a 3-day trip to Munnar and Thattekad.', 'Primary')
    anti = """<div style='margin-top:18px;display:flex;gap:16px'><div style='flex:1;border:1.5px dashed #111;border-radius:12px;padding:10px 14px'><b>Not designing for (MVP):</b> researchers who need exact GPS sightings or raw data downloads. Exact locations can also put threatened animals at risk from poachers, so we show parks, not points.</div>
<div style='flex:1;border:1.5px solid #ccc;border-radius:12px;padding:10px 14px'><b>Secondary, later:</b> teachers planning a nature class; tourists from outside India visiting Kerala.</div></div>"""
    inner = f"<div style='display:flex;gap:24px;margin-top:18px'>{p1}{p2}</div>{anti}"
    open(f'{OUT}/w15_personas.html','w').write(sheet('Who we are designing for', 'Two primary personas. Based on your brief; to be checked in user interviews.', inner, 'body{font-size:12px} ul{line-height:1.5}'))

def branding():
    fonts = [('Inter','800','Clean, neutral, very readable at small sizes'),('Nunito','800','Rounded, friendly, good for families'),('Fraunces','700','Warm serif, feels like a field journal'),('Space Grotesk','700','Modern, a bit techy')]
    fl = "<link href='https://fonts.googleapis.com/css2?family=Nunito:wght@400;800&family=Fraunces:wght@700&family=Space+Grotesk:wght@700&display=swap' rel='stylesheet'>"
    marks = ''.join(f"<div style='border:1.5px solid #ccc;border-radius:12px;padding:14px 16px;width:280px'><div style=\"font-family:'{f}';font-weight:{w};font-size:28px;letter-spacing:-.5px\">close to nature</div><div class='muted' style='margin-top:6px'>{f}: {d}</div></div>" for f,w,d in fonts)
    logo = svgwrap(80,80,"<path d='M33,66 L40,78 L47,66 Z' fill='#111'/><circle cx='40' cy='38' r='30' fill='#fff' stroke='#111' stroke-width='4'/><path d='M22,48 C28,30 44,22 58,26 C54,40 42,50 22,48 Z' fill='#111'/>")
    voice = [('Say','You have a good chance of seeing this one early in the morning.','Avoid','Detection probability is moderate during crepuscular hours.'),
             ('Say','Not enough data yet. We will add a trend when there are more counts.','Avoid','Insufficient longitudinal data.'),
             ('Say','Please keep your distance and stay quiet.','Avoid','Do not disturb wildlife (rule list)')]
    vt = ''.join(f"<div style='display:grid;grid-template-columns:44px 1fr;gap:4px;margin-top:8px'><b>{a}</b><span>{b}</span><b class='muted'>{c}</b><span class='muted'><s>{d}</s></span></div>" for a,b,c,d in voice)
    inner = f"""<div style='display:flex;gap:28px;margin-top:16px'>
<div style='width:600px'><div style='font-weight:800;font-size:15px'>1. Wordmark, black and white only</div><div style='display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:10px'>{marks}</div>
<div style='display:flex;gap:14px;align-items:center;margin-top:14px'>{logo}<div><b>Symbol idea:</b> our own map marker with a leaf inside. The logo and the core UI element are the same shape.</div></div></div>
<div style='width:580px'><div style='font-weight:800;font-size:15px'>2. Voice: a friendly naturalist</div><div class='muted'>Simple, warm, curious. Short sentences. Explain every number in words.</div>{vt}
<div style='font-weight:800;font-size:15px;margin-top:16px'>3. Colour: deliberately not yet</div><div style='margin-top:4px'>We finalise interaction in black and white first. When colour comes, it carries <b>meaning first</b> (risk, trend), brand second, and nothing relies on colour alone.</div>
<div style='font-weight:800;font-size:15px;margin-top:14px'>4. Photos are the only colour</div><div style='margin-top:4px'>Animal in its habitat, eye level, sharp face, no captive animals, credit line always shown.</div></div></div>"""
    open(f'{OUT}/w16_branding.html','w').write(sheet('Brand: Close to Nature, black and white phase', 'Name decided. Everything else here is for discussion.', inner, 'body{font-size:12px}').replace('</head>', fl+'</head>'))

def spotting():
    ex = [('Gaur','Seen on most safaris in Periyar and Wayanad, by day, in open grassland',9,7,9,8,0),
          ('Great hornbill','Seen by many birders at Thattekad, but high in the canopy, Nov to Apr',3,3,8,5,0),
          ('Bengal tiger','Rarely seen even on safari, mostly at night, in dense forest',1,2,3,6,0),
          ('Purple frog','Underground most of the year; surfaces a few nights in the monsoon',1,1,2,1,0)]
    rows = ''.join(f"<tr><td><b>{n}</b><div class='muted' style='font-size:11px'>{d}</div></td><td>{a}</td><td>{b}</td><td>{c}</td><td>{e}</td><td><b style='font-size:16px'>{round(t)}</b>/10 {seg(round(t))}</td></tr>" for n,d,a,b,c,e,t in [(n,d,a,b,c,e,.4*a+.25*b+.2*c+.15*e) for n,d,a,b,c,e,_ in ex])
    inner = f"""<div style='display:flex;gap:22px;margin-top:16px;align-items:center;flex-wrap:wrap'>
<div style='border:2px solid #111;border-radius:12px;padding:10px 14px;font-weight:700;font-size:14px;box-shadow:4px 4px 0 #111'>Chance of spotting = 40% How often reported + 25% How visible + 20% How reachable + 15% How seasonal</div></div>
<div style='display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:14px;font-size:12px'>
<div style='border:1.5px solid #ccc;border-radius:10px;padding:8px 10px'><b>How often reported (40%)</b><br>Share of eBird checklists and iNaturalist trips at Kerala hotspots that record it. Real-world evidence.</div>
<div style='border:1.5px solid #ccc;border-radius:10px;padding:8px 10px'><b>How visible (25%)</b><br>Active by day? Lives in the open? Big or small? Shy? Scored from field guides by a reviewer.</div>
<div style='border:1.5px solid #ccc;border-radius:10px;padding:8px 10px'><b>How reachable (20%)</b><br>Found in a park with public safaris, trails or roads? Needs a permit or guide?</div>
<div style='border:1.5px solid #ccc;border-radius:10px;padding:8px 10px'><b>How seasonal (15%)</b><br>Seen all year, or only in some months? Migrants and monsoon-only animals score lower.</div></div>
<table style='width:100%;border-collapse:collapse;margin-top:14px;font-size:12px'><thead><tr style='text-align:left;border-bottom:2px solid #111'><th style='padding:6px 0'>Worked example</th><th>Reported</th><th>Visible</th><th>Reachable</th><th>Seasonal</th><th>Score</th></tr></thead>
<tbody>{rows.replace('<td>','<td style="padding:7px 0;border-bottom:1px solid #e5e5e5">')}</tbody></table>
<div class='muted' style='margin-top:8px;font-size:11px'>Example inputs for illustration only. Each input is 1 to 10. Weights are a starting point; we tune them against what real visitors report. The score shows on the park the user picks, so the same animal can score differently in different parks (later).</div>"""
    open(f'{OUT}/w17_spotting.html','w').write(sheet('Chance of spotting: proposed formula', 'Your example holds: a gaur on safari scores high, a tiger scores low.', inner, 'body{font-size:12px}'))

personas(); branding(); spotting()
print('ok')
