from final import *

KEY = """<div class='card' style='position:absolute;left:14px;bottom:76px;width:300px;padding:14px 16px;font-size:13px;box-shadow:4px 4px 0 #111'>
<div style='font-weight:800;font-size:15px;margin-bottom:6px'>Map key</div>
<div style='display:grid;grid-template-columns:34px 1fr;gap:8px 8px;align-items:center'>
<svg width='30' height='34'>{p}</svg><span>Each pin is a park or sanctuary. The photo shows the easiest animal to see there.</span>
<svg width='30' height='20'><rect x='2' y='2' width='26' height='16' rx='8' fill='#fff' stroke='#111' stroke-width='1.5'/><text x='15' y='14' text-anchor='middle' font-size='10' font-weight='800' font-family='Inter'>38</text></svg><span>The number is how many animals live there.</span>
<svg width='30' height='20'><circle cx='15' cy='10' r='6' fill='#111' stroke='#fff' stroke-width='2'/></svg><span>Small dots are parks too. Zoom in or click to see them.</span></div>
<div style='display:flex;justify-content:flex-end;margin-top:10px'><span class='btn pri' style='height:34px'>Got it</span></div></div>""".replace('{p}', pin(15, 33, '', r=11))
LOC = """<div class='card' style='position:absolute;right:14px;top:14px;width:300px;padding:14px 16px;box-shadow:4px 4px 0 #111'>
<div style='font-weight:800'>See which parks are near you?</div>
<div style='font-size:13px;margin-top:4px'>We use your location to show the closest parks. We don't store it.</div>
<div style='display:flex;gap:8px;margin-top:10px'><span class='btn pri' style='height:34px'>Use my location</span><span class='btn' style='height:34px'>Not now</span></div></div>"""

# S01 first visit
save('s01_first_visit', home(kmap(640,668), list_head() + grid(SORTED[:9]), mapextra=KEY+LOC))
# S02 browsing
save('s02_browse', home(kmap(640,668, labels=('Periyar',)), list_head() + grid(SORTED[:9])))
# S03 park selected, zoomed
ZB = (76.15, 77.45, 9.25, 10.95)
thatt = [a for a in SORTED if 'Thattekad' in a[4]]
save('s03_park_selected', home(kmap(640,668, bounds=ZB, selected='Thattekad', flip=('Thattekad',), labels=('Athirappilly','Eravikulam','Parambikulam','Periyar','Chinnar','Kumarakom','Peechi')),
     list_head(scope='31 animals at Thattekad Bird Sanctuary', counts=(31,6,19,4,2), note="<span class='chip on'>Thattekad &#10005;</span>") + grid(thatt[:6] + SORTED[9:12])))
# S04 keyboard focus on a tile previews its parks
save('s04_tile_focus', home(kmap(640,668, animal='Asian elephant', fade=True, labels=('Periyar','Wayanad','Aralam','Chinnar','Parambikulam'), flip=('Parambikulam',)),
     list_head() + grid(SORTED[:9], focus='Asian elephant'),
     overlay="<div class='card' style='position:absolute;left:330px;top:70px;width:290px;padding:10px 12px;font-size:13px;font-weight:600;box-shadow:4px 4px 0 #111'>Keyboard focus, a tap or hover shows the animal's parks. Other parks fade. Click or Enter opens the animal.</div>"))

# ---------- detail panel ----------
def score_card(label, word, num, bar, link, src=None, info=False):
    return f"""<div style='flex:1;border:1.5px solid #111;border-radius:12px;padding:10px 12px;position:relative'>
<div style='display:flex;justify-content:space-between;align-items:center'><span class='ttl'>{label}</span><span style='width:22px;height:22px;border:1.5px solid #111;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;{'background:#111;color:#fff' if info else ''}'>i</span></div>
<div style='font-size:20px;font-weight:800;margin-top:4px;line-height:1.2'>{word}</div>
<div style='display:flex;align-items:center;gap:8px;margin-top:4px;font-size:14px;font-weight:600'>{num}{bar}</div>
<div style='font-size:13px;margin-top:6px' class='lnk'>{link}</div>{f"<div class='muted' style='font-size:12px;margin-top:4px'>{src}</div>" if src else ''}</div>"""

def panel_content(animal='Great hornbill', hidden=False, tiger=False):
    n, g, risk, spot, parks = A(animal) if not hidden else ('Indian pangolin','Mammals',7,1,[])
    if tiger:
        trend_word, trend_num, trend_src = 'Rising', '+1', 'Kerala count'
    elif hidden:
        trend_word, trend_num, trend_src = 'No trend yet', '', None
    else:
        trend_word, trend_num, trend_src = 'Falling', '&#8722;1', 'India-wide'
    cards = f"""<div style='display:flex;gap:10px'>
{score_card('Chance of spotting', spot_word(spot), f'{spot}/10', seg(spot), '(how?)')}
{score_card('Risk of extinction', risk_word(risk), f'{risk}/10', seg(risk), 'What this means', 'IUCN Red List, worldwide')}
{score_card('Population trend', trend_word, trend_num, '', '(see trend)' if not hidden else '', trend_src)}</div>"""
    best = "" if hidden else f"""<div style='margin-top:12px;padding:10px 12px;background:#f2f2f2;border-radius:10px;display:flex;justify-content:space-between;align-items:center'>
<span><b>Best chance:</b> {'Periyar, October to March, on an early boat or guided walk.' if tiger else 'Thattekad, November to April, 6 to 9 am.'}</span><span class='lnk' style='font-size:13px'>Show on map</span></div>"""
    if hidden:
        where = """<div style='margin-top:8px;border:1.5px dashed #111;border-radius:10px;padding:12px'><b>We don't show where this animal lives.</b>
<div style='margin-top:4px'>It is hunted and sold illegally, so we keep its home private. It lives in forests across Kerala.</div></div>"""
    else:
        where = ''.join(f"<div style='display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid #e5e5e5'><span style='font-weight:600'>{PARKS[p][0]}</span><span class='muted' style='font-size:13px'>{'Seen often' if i<2 else 'Seen sometimes'} &#183; <span class='lnk' style='color:#111'>Show on map</span></span></div>" for i,p in enumerate(parks))
    photo = f"""<div class='ph' style='height:230px;border-radius:14px;font-size:12px'><span>1 photo (colour)</span></div>
<div style='display:flex;justify-content:space-between;font-size:12px;margin-top:6px' class='muted'><span>Photo: [photographer], CC BY-SA 4.0 &#8599;</span><span class='lnk' style='color:#111'>More photos on Wikipedia &#8599;</span></div>"""
    top = f"""{photo}
<div style='display:flex;align-items:center;gap:10px;margin-top:10px'><div style='font-size:27px;font-weight:800;letter-spacing:-.5px;text-decoration:underline;text-underline-offset:5px;text-decoration-thickness:2px'>{n}</div><span style='font-size:18px'>&#8599;</span><div style='flex:1'></div><span class='chip'>Copy link</span><span class='chip' style='width:40px;justify-content:center;font-size:18px;padding:0'>&#8943;</span></div>
{SECBAR}
<div style='margin-top:12px'>{cards}</div>{best}"""
    return top, where

SECBAR = """<div style='display:flex;gap:18px;margin-top:10px;font-size:13px;font-weight:700;border-bottom:1.5px solid #e0e0e0;padding-bottom:6px'><span style='border-bottom:2.5px solid #111;padding-bottom:5px'>Overview</span><span class='muted'>Where</span><span class='muted'>How to spot</span><span class='muted'>Trend</span><span class='muted'>Relatives</span></div>"""

def sidebar(sel):
    rows = ''.join(f"<div style='display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:8px;{'background:#111;color:#fff;' if a[0]==sel else ''}'><div class='ph' style='width:40px;height:40px;border-radius:50%;flex:none;font-size:10px'><span>{ini(a[0])}</span></div><div style='font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'>{a[0]}</div></div>" for a in SORTED[:13])
    return f"""<div style='padding:12px 8px'><div style='font-weight:800;padding:0 6px'>100 animals in Kerala</div>
<div style='display:flex;gap:4px;padding:8px 6px 8px'><span class='chip on' style='height:28px'>All</span><span class='chip' style='height:28px'>Easiest &#9662;</span></div>{rows}</div>"""

def detail_screen(fname, body, animal='Great hornbill', hidden=False, overlay=''):
    m = kmap(420, 668, animal=None if hidden else animal, fade=True, labels=() if hidden else (A(animal)[4][0],), r=15) if not hidden else kmap(420,668, fade=True, animal=None, extra="")
    if hidden:
        m = m.replace("<g opacity='1'>", "<g opacity='0.4'>")
        mapnote = "<div class='card' style='position:absolute;left:14px;top:14px;right:14px;padding:10px 12px;font-size:13px;font-weight:600'>No places shown for the Indian pangolin. We keep its home private.</div>"
    else: mapnote = ''
    save(fname, page(header() + f"""<div style='display:flex;height:668px'>
<div style='width:420px;position:relative;border-right:1.5px solid #111;overflow:hidden'>{m}{map_ui(420)}{mapnote}</div>
<div style='width:240px;border-right:1.5px solid #111;overflow:hidden'>{sidebar('Indian pangolin' if hidden else animal)}</div>
<div style='width:620px;position:relative;overflow:hidden'>
<div style='position:absolute;right:18px;top:14px;z-index:5' class='btn'>Close &#10005;</div>{body}</div></div>{overlay}{EX}"""))

top, where = panel_content()
# S05 animal open
detail_screen('s05_animal_open', f"<div style='padding:16px 22px'>{top}<div style='margin-top:14px' class='h2'>Where in Kerala</div>{where}</div>")
# S06 spotting info open
INFO = """<div class='card' style='position:absolute;left:880px;top:436px;width:340px;padding:14px 16px;font-size:14px;box-shadow:4px 4px 0 #111;z-index:30'>
<div style='font-weight:800;margin-bottom:6px'>How we work out this score</div>
This is our best guess. It is based on how often people have reported seeing this animal in Kerala, how easy it is to see, how easy its parks are to reach and the time of year.
<div style='margin-top:8px'><b>It is not a promise.</b> Wild animals move around, so you may not see one even on a good day.</div>
<div class='lnk' style='margin-top:8px;font-size:13px'>How we score</div></div>"""
top_i = top.replace("font-weight:800;{''}", "")
detail_screen('s06_spotting_info', f"<div style='padding:16px 22px'>{top.replace("font-size:12px;font-weight:800;'>i</span>", "font-size:12px;font-weight:800;background:#111;color:#fff'>i</span>", 1)}<div style='margin-top:14px' class='h2'>Where in Kerala</div>{where}</div>", overlay=INFO.replace('left:880px;top:436px','left:760px;top:150px'))

SB2 = SECBAR.replace("<span style='border-bottom:2.5px solid #111;padding-bottom:5px'>Overview</span><span class='muted'>Where</span><span class='muted'>How to spot</span>", "<span class='muted'>Overview</span><span class='muted'>Where</span><span style='border-bottom:2.5px solid #111;padding-bottom:5px'>How to spot</span>")
HOW = f"""<div style='padding:12px 22px'><div style='font-size:20px;font-weight:800'>Great hornbill</div>{SB2}
<div style='margin-top:12px;padding:12px 14px;background:#ececec;border-radius:12px'><div class='h2'>How to spot it</div>
<div style='display:grid;grid-template-columns:110px 1fr;gap:7px 12px;margin-top:10px'>
<b>Best time</b><span>6 to 9 am, when hornbills fly to fruiting trees.</span>
<b>Season</b><span>November to April, when wild figs are in fruit.</span>
<b>Look for</b><span>Fig trees heavy with fruit in tall forest. Hornbills often feed in pairs.</span>
<b>Listen for</b><span>Loud, whooshing wingbeats you can hear before you see the bird.</span>
<b>Bring</b><span>Binoculars. Wear dull colours and talk quietly.</span></div></div>
<div style='font-weight:800;margin-top:14px'>Ways to see it</div>
<div style='display:flex;gap:10px;margin-top:8px'>
<div style='flex:1;border:1.5px solid #111;border-radius:12px;padding:10px 12px'><b>Guided bird walk</b><div style='font-size:13px'>Thattekad Bird Sanctuary, with a Forest Department guide.</div><div class='lnk' style='font-size:13px;margin-top:4px'>Check the park is open &#8599;</div></div>
<div style='flex:1;border:1.5px solid #111;border-radius:12px;padding:10px 12px'><b>Jeep safari</b><div style='font-size:13px'>Parambikulam Tiger Reserve, run by the Forest Department.</div><div class='lnk' style='font-size:13px;margin-top:4px'>Check the park is open &#8599;</div></div></div>
<div style='border:1.5px dashed #111;border-radius:12px;padding:10px 12px;margin-top:10px;display:flex;gap:12px;align-items:flex-start'>
<svg width='26' height='24' style='flex:none;margin-top:2px'><path d='M13,2 L25,22 L1,22 Z' fill='none' stroke='#111' stroke-width='2' stroke-linejoin='round'/><text x='13' y='19' text-anchor='middle' font-size='12' font-weight='800' font-family='Inter'>!</text></svg>
<div><b>Forest road drive</b> <span class='muted' style='font-size:13px'>&#183; Athirappilly to Vazhachal, early morning</span>
<div style='font-size:13px;margin-top:2px'>Wild elephants use this road. Stay in your vehicle, keep your distance and follow Forest Department rules.</div>
<div class='lnk' style='font-size:13px;margin-top:4px'>Read the guidelines &#8599;</div></div></div>
<div class='muted' style='font-size:12px;margin-top:10px'>Guided visits are listed first. Sources: eBird hotspot reports, Kerala Forest Department, field guides. Checked 4 Dec 2026. See something wrong? Flag it for review.</div></div>"""
detail_screen('s07_how_to_spot', HOW)

SB3 = SECBAR.replace("<span style='border-bottom:2.5px solid #111;padding-bottom:5px'>Overview</span>", "<span class='muted'>Overview</span>").replace("<span class='muted'>Trend</span>", "<span style='border-bottom:2.5px solid #111;padding-bottom:5px'>Trend</span>")
chips = lambda xs: ''.join(f"<span class='chip' style='border-color:#bbb;font-weight:500'>{x}</span>" for x in xs)
rel = ''.join(f"<div style='width:96px;text-align:center'><div class='ph' style='width:56px;height:56px;border-radius:50%;margin:0 auto;font-size:10px'><span>{ini(t)}</span></div><div style='font-size:12px;font-weight:600;margin-top:4px'>{t}</div>{f'<div class=muted style=font-size:11px>{c}</div>' if c else ''}</div>" for t,c in [('Rhinoceros hornbill','Not in Kerala'),('Wreathed hornbill','Not in Kerala'),('Malabar pied hornbill',''),('Malabar grey hornbill',''),('Indian grey hornbill','')])
BOTTOM = f"""<div style='padding:12px 22px'><div style='font-size:20px;font-weight:800'>Great hornbill</div>{SB3}
<div class='h2' style='margin-top:12px'>Population trend</div>
<div style='margin-top:4px'><b>Falling across India.</b> State of India's Birds 2023 shows fewer great hornbills over the long term. We don't have yearly counts for Kerala yet, so there is no chart.</div>
<div class='muted' style='font-size:12px;margin-top:4px'>How sure we are: medium. Checked Dec 2026.</div>
<div class='h2' style='margin-top:14px'>Favourite food</div><div style='display:flex;gap:6px;margin-top:8px;flex-wrap:wrap'>{chips(['Wild figs','Nutmeg-family fruit','Small lizards','Large insects'])}</div>
<div class='h2' style='margin-top:14px'>Close relatives</div><div style='display:flex;gap:6px;margin-top:8px'>{rel}</div>
<div class='h2' style='margin-top:12px'>Also found in</div><div style='display:flex;gap:6px;margin-top:8px;flex-wrap:wrap'>{chips(['Bhutan','Myanmar','Thailand','Malaysia','Indonesia'])}</div>
<div style='margin-top:14px;padding-top:10px;border-top:1.5px solid #e0e0e0;font-size:12px' class='muted'>Sources: IUCN Red List, State of India's Birds 2023, eBird, Wikipedia. Data checked 4 Dec 2026. <span class='lnk' style='color:#111'>Sources and licences</span> &#183; <span class='lnk' style='color:#111'>Spotted a mistake? Flag it for review.</span></div></div>"""
detail_screen('s08_trend_relatives', BOTTOM)

# S09 trend with real counts (tiger)
pts = [(2006,46),(2010,71),(2014,136),(2018,190),(2022,213)]
W,H = 560,190
def X(y): return 40 + (y-2006)/16*(W-70)
def Y(v): return H-30 - v/240*(H-50)
poly = ' '.join(f'{X(a)},{Y(b)}' for a,b in pts)
dots = ''.join(f"<circle cx='{X(a)}' cy='{Y(b)}' r='5' fill='#111'/><text x='{X(a)}' y='{Y(b)-10}' text-anchor='middle' font-size='12' font-weight='700' font-family='Inter'>{b}</text><text x='{X(a)}' y='{H-10}' text-anchor='middle' font-size='12' fill='#6b6b6b' font-family='Inter'>{a}</text>" for a,b in pts)
grid_l = ''.join(f"<line x1='40' y1='{Y(v)}' x2='{W-20}' y2='{Y(v)}' stroke='#e5e5e5'/><text x='32' y='{Y(v)+4}' text-anchor='end' font-size='11' fill='#6b6b6b' font-family='Inter'>{v}</text>" for v in (0,100,200))
chart = f"<svg width='{W}' height='{H}'>{grid_l}<polyline points='{poly}' fill='none' stroke='#111' stroke-width='2.5'/>{dots}</svg>"
TIGER = f"""<div style='padding:12px 22px'><div style='font-size:20px;font-weight:800'>Bengal tiger</div>{SB3}
<div style='display:flex;justify-content:space-between;align-items:center;margin-top:12px'><div class='h2'>Population trend</div><div style='display:flex;gap:6px'><span class='chip'>Last 5 years</span><span class='chip on'>All counts</span></div></div>
<div style='margin-top:4px'><b>Rising.</b> Kerala's tiger count went up from 136 in 2014 to 213 in 2022.</div>
<div style='margin-top:10px'>{chart}</div>
<div style='font-size:13px;margin-top:4px'>Number of tigers counted in Kerala. Counts happen every 4 years.</div>
<div class='muted' style='font-size:12px;margin-top:4px'>Source: All India Tiger Estimation. How sure we are: high. Checked Dec 2026.</div>
<div class='card' style='margin-top:12px;padding:10px 12px;font-size:13px;border-style:dashed'>Rule: the chart opens on "Last 5 years". If that window has fewer than 2 counts, it opens on "All counts" instead.</div></div>"""
detail_screen('s09_trend_with_counts', TIGER, animal='Bengal tiger')

# S10 flag for review dialog
MENU = """<div class='card' style='position:absolute;left:1040px;top:378px;width:220px;padding:6px 0;box-shadow:4px 4px 0 #111;z-index:30;font-size:14px'>
<div style='padding:8px 14px'>Copy link</div><div style='padding:8px 14px;background:#ececec;font-weight:700'>Flag for review</div><div style='padding:8px 14px'>View sources</div></div>"""
opts = ['A fact or number is wrong','The map shows the wrong place','The photo is wrong','How to spot needs changes','Something else']
radios = ''.join(f"<div style='display:flex;align-items:center;gap:10px;padding:5px 0'><span style='width:18px;height:18px;border:2px solid #111;border-radius:50%;display:inline-flex;align-items:center;justify-content:center'>{'<i style=width:8px;height:8px;border-radius:50%;background:#111;display:block></i>' if i==0 else ''}</span>{o}</div>" for i,o in enumerate(opts))
DIALOG = f"""<div style='position:absolute;inset:0;background:rgba(17,17,17,.45);z-index:40'></div>
<div class='card' style='position:absolute;left:380px;top:70px;width:520px;padding:22px 24px;z-index:41;box-shadow:6px 6px 0 #111'>
<div style='display:flex;justify-content:space-between;align-items:center'><div class='h2'>Flag Great hornbill for review</div><span class='btn' style='height:34px'>Close &#10005;</span></div>
<div class='muted' style='font-size:14px;margin-top:4px'>Tell us what looks wrong. We check every flag.</div>
<div style='font-weight:700;margin-top:14px'>What looks wrong?</div>{radios}
<div style='font-weight:700;margin-top:10px'>Add a note</div>
<div style='border:1.5px solid #111;border-radius:10px;height:84px;padding:10px;margin-top:6px;font-size:14px'>The trend says falling, but the 2024 bird count for Thattekad shows more hornbills. Source: Kerala Bird Atlas.</div>
<div style='font-weight:700;margin-top:10px'>Your email <span class='muted' style='font-weight:400'>(optional, only if you'd like a reply)</span></div>
<div style='border:1.5px solid #111;border-radius:10px;height:40px;margin-top:6px'></div>
<div style='display:flex;gap:10px;margin-top:14px;align-items:center'><span class='btn pri'>Send</span><span class='btn'>Cancel</span><div style='flex:1'></div><span class='muted' style='font-size:12px'>We add the page and section for you.</span></div></div>"""
detail_screen('s10_flag_for_review', f"<div style='padding:16px 22px'>{top}<div style='margin-top:14px' class='h2'>Where in Kerala</div>{where}</div>", overlay=DIALOG)
# S18 flag sent
TOAST = """<div class='card' style='position:absolute;left:820px;top:610px;width:420px;padding:12px 16px;z-index:41;box-shadow:4px 4px 0 #111;display:flex;gap:12px;align-items:center'>
<span style='width:26px;height:26px;border-radius:50%;background:#111;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:800;flex:none'>&#10003;</span>
<div><b>Thanks. We got your note.</b><div style='font-size:13px'>We'll check it and fix anything that's wrong.</div></div></div>"""
detail_screen('s18_flag_sent', f"<div style='padding:16px 22px'>{top}<div style='margin-top:14px' class='h2'>Where in Kerala</div>{where}</div>", overlay=TOAST)
detail_screen('s05b_menu_open', f"<div style='padding:16px 22px'>{top}<div style='margin-top:14px' class='h2'>Where in Kerala</div>{where}</div>", overlay=MENU)

# S11 search
DROP = """<div class='card' style='position:absolute;left:752px;top:46px;width:340px;padding:10px 0;box-shadow:4px 4px 0 #111;z-index:40'>
<div class='ttl' style='padding:2px 14px 6px'>Animals</div>
<div style='padding:6px 14px;background:#ececec'><b>Horn</b>bill, great</div><div style='padding:6px 14px'>Malabar grey <b>horn</b>bill</div><div style='padding:6px 14px'>Malabar pied <b>horn</b>bill</div><div style='padding:6px 14px'>Indian grey <b>horn</b>bill</div>
<div class='ttl' style='padding:10px 14px 6px;border-top:1px solid #e5e5e5;margin-top:6px'>Parks</div><div style='padding:6px 14px' class='muted'>No parks match "horn"</div></div>"""
s11 = home(kmap(640,668), list_head() + grid(SORTED[:9]), overlay=DROP).replace("<div class='search'>Search animals or parks</div>", "<div class='search' style='color:#111;outline:3px solid #111;outline-offset:2px'>horn|</div>")
s11 = s11.replace("<b>Horn</b>bill, great", "Great <b>horn</b>bill")
save('s11_search', s11)

# S12 no results
SEA = (73.6, 74.9, 9.0, 10.6)
empty_map = "<div style='position:absolute;left:250px;top:200px;font-style:italic;color:#8a8a8a;font-size:13px'>Arabian Sea</div><div class='card' style='position:absolute;left:150px;top:270px;width:340px;padding:16px;text-align:center'><b>No parks in this part of the map.</b><div style='margin-top:10px'><span class='btn pri'>Show all of Kerala</span></div></div>"
empty_list = list_head(scope='0 animals in this part of the map', chips_on='Amphibians', counts=(0,0,0,0,0), note="<span class='chip on'>Show all of Kerala &#10005;</span>") + """<div style='margin-top:90px;text-align:center'><div style='font-size:18px;font-weight:800'>No amphibians in this part of the map.</div>
<div style='margin-top:6px'>Move the map, or see every amphibian in Kerala.</div><div style='margin-top:14px'><span class='btn pri'>Show all of Kerala</span></div></div>"""
save('s12_no_results', home(kmap(640,668, bounds=SEA), empty_list, mapextra=empty_map))

# S13 return visit
looked = ''.join(f"<div style='display:flex;align-items:center;gap:6px;border:1.5px solid #111;border-radius:999px;padding:3px 10px 3px 3px'><div class='ph' style='width:26px;height:26px;border-radius:50%;font-size:8px'><span>{ini(n)}</span></div><span style='font-size:13px;font-weight:600'>{n}</span></div>" for n in ['Great hornbill','Asian elephant','Nilgiri tahr'])
ret = list_head() + f"<div style='margin-top:12px'><div style='font-size:13px;font-weight:700'>You looked at</div><div style='display:flex;gap:8px;margin-top:6px'>{looked}</div></div>" + grid(SORTED[:6], top=12)
save('s13_return_visit', home(kmap(640,668), ret))

# S14 phone visitor
PHONE = """<div style='display:flex;align-items:center;justify-content:center;gap:60px;height:720px'>
<div style='width:300px;height:620px;border:3px solid #111;border-radius:36px;padding:22px 18px;position:relative'>
<div style='font-weight:800'>close to nature</div>
<div class='ph' style='height:180px;border-radius:14px;margin-top:16px;font-size:11px'><span>photo</span></div>
<div style='font-size:22px;font-weight:800;margin-top:10px'>Great hornbill</div>
<div style='margin-top:10px'>Close to Nature works best on a computer for now. Open this link on a laptop to see the map and where to find this animal.</div>
<div style='margin-top:16px'><span class='btn pri' style='width:100%'>Copy link</span></div>
<div class='muted' style='font-size:13px;margin-top:12px'>A phone version is on our list.</div></div>
<div style='width:420px'><div class='h2'>Phone visitor from a shared link</div>
<div style='margin-top:8px'>Most shared links are opened on a phone. Until the phone version exists, we show the animal and an honest note, with a way to open it later on a computer.</div>
<div class='muted' style='margin-top:8px;font-size:13px'>Shown below 1024 px wide.</div></div></div>"""
save('s14_phone_visitor', page(PHONE + EX))

# S15 states sheet
def box(t, inner): return f"<div style='width:282px'><div style='font-weight:800;font-size:14px;margin-bottom:6px'>{t}</div><div style='height:300px;border:2px solid #111;border-radius:12px;padding:14px;position:relative;overflow:hidden'>{inner}</div></div>"
sk = ''.join("<div style='display:flex;gap:8px;margin-top:10px'><div style='width:54px;height:44px;border-radius:8px;background:#ececec'></div><div style='flex:1'><div style='height:11px;background:#ececec;border-radius:4px;width:70%'></div><div style='height:9px;background:#f2f2f2;border-radius:4px;width:45%;margin-top:6px'></div></div></div>" for _ in range(5))
STATES = f"""<div style='padding:26px 34px'><div style='font-size:24px;font-weight:800'>Loading, errors and missing data</div>
<div class='muted' style='margin-top:4px'>Every screen has a plain answer for when something is missing. No blank screens and no spinners.</div>
<div style='display:flex;gap:18px;margin-top:20px'>
{box('Loading', "<div style='height:12px;background:#ececec;border-radius:4px;width:55%'></div>"+sk+"<div class='muted' style='font-size:12px;margin-top:12px'>The Kerala outline shows at once. Pins fade in when the data arrives.</div>")}
{box('Data did not load', "<div style='font-weight:800;margin-top:60px'>We couldn't load the animals.</div><div style='margin-top:6px'>Please check your connection and try again.</div><div style='margin-top:14px'><span class='btn pri'>Try again</span></div>")}
{box('Missing photo, risk not assessed', "<div style='border:1.5px solid #d0d0d0;border-radius:12px;overflow:hidden'><div style='height:110px;background:#f2f2f2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px'><svg width='60' height='40'><path d='M5,35 C15,10 35,5 55,20 C45,30 25,38 5,35 Z' fill='none' stroke='#6b6b6b' stroke-width='2'/><circle cx='45' cy='18' r='2' fill='#6b6b6b'/></svg><span class='muted' style='font-size:12px'>No photo yet</span></div><div style='padding:8px 10px'><div style='font-weight:700;font-size:16px'>Wayanad bush frog</div><div style='font-size:13px;font-weight:600;margin-top:4px'>Hard to spot &#183; Not assessed yet</div><div class='muted' style='font-size:13px'>Lives in 1 park</div></div></div>")}
{box('Shared link to an unknown animal', "<div style='font-weight:800;margin-top:50px'>We don't have this animal yet.</div><div style='margin-top:6px'>It may have a different name here. Try searching, or look through all 100 animals.</div><div style='margin-top:12px' class='search'>Search animals or parks</div><div style='margin-top:10px'><span class='btn'>See all animals</span></div>")}
</div></div>"""
save('s15_states', page(STATES + EX))

# S16 How we score page
HS = """<div style='padding:22px 60px'><div class='muted' style='font-size:13px'>&#8592; Back to the map</div>
<div style='font-size:28px;font-weight:800;margin-top:8px;letter-spacing:-.5px'>How we score animals</div>
<div style='margin-top:6px;max-width:900px'>Every animal has three scores. Each one is a number from 1 to 10 with a word next to it. Here is what goes into each score and where the data comes from.</div>
<div style='display:flex;gap:18px;margin-top:18px'>
<div style='flex:1' class='card'><div style='padding:16px'><div class='h2'>Chance of spotting</div>
<div style='margin-top:6px;font-size:14px'>Our best guess at how likely you are to see the animal on a visit. It is not a promise.</div>
<div style='margin-top:10px;font-size:14px'><b>What goes in:</b></div><ul style='margin:4px 0 0 18px;font-size:14px;line-height:1.6'><li>How often people report seeing it in Kerala (40%)</li><li>How easy it is to see: size, shyness, day or night (25%)</li><li>How easy its parks are to visit (20%)</li><li>Whether it is around all year (15%)</li></ul>
<div class='muted' style='font-size:12px;margin-top:8px'>Easy to spot 8 to 10 &#183; Good chance 5 to 7 &#183; Hard to spot 3 to 4 &#183; Very hard to spot 1 to 2</div></div></div>
<div style='flex:1' class='card'><div style='padding:16px'><div class='h2'>Risk of extinction</div>
<div style='margin-top:6px;font-size:14px'>How close the animal is to dying out worldwide. It comes from the IUCN Red List. We add one point if its numbers are falling.</div>
<div style='display:grid;grid-template-columns:1fr auto;gap:4px 10px;margin-top:10px;font-size:14px'><span>Low risk</span><b>1 to 2</b><span>Near threatened</span><b>3 to 4</b><span>Vulnerable</span><b>5 to 6</b><span>Endangered</span><b>7 to 8</b><span>Critically endangered</span><b>9</b><span>Extinct in the wild</span><b>10</b></div>
<div class='muted' style='font-size:12px;margin-top:8px'>"Risk" is about the animal, not about danger to you.</div></div></div>
<div style='flex:1' class='card'><div style='padding:16px'><div class='h2'>Population trend</div>
<div style='margin-top:6px;font-size:14px'>Whether the number of animals is going up or down. We use Kerala counts where they exist, and India-wide trends where they don't.</div>
<div style='display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin-top:10px;font-size:14px'><b>+2</b><span>Rising fast</span><b>+1</b><span>Rising</span><b>0</b><span>Stable</span><b>&#8722;1</b><span>Falling</span><b>&#8722;2</b><span>Falling fast</span></div>
<div class='muted' style='font-size:12px;margin-top:8px'>If there isn't enough data, we say "No trend yet". We never guess.</div></div></div></div>
<div class='muted' style='font-size:13px;margin-top:16px'>Every score and guide lists its sources. If something looks wrong, choose Flag for review from the &#8943; menu on the animal and we'll check it. <span class='lnk' style='color:#111'>Sources and licences</span></div></div>"""
save('s16_how_we_score', page(header() + HS + EX))

# S17 Sources and licences
rows = [('Risk of extinction','IUCN Red List of Threatened Species','Non-commercial use','Yearly'),
        ('Population trend','State of India’s Birds; All India Tiger Estimation','Cited, see report','Yearly'),
        ('Where animals live','GBIF and eBird sighting records, matched to parks','CC BY / eBird terms','Monthly'),
        ('Chance of spotting','Our score, from eBird and iNaturalist records plus a reviewer','Our method','Monthly'),
        ('Names and Wikipedia links','Wikidata','CC0','Monthly'),
        ('Photos','Wikimedia Commons, one per animal','Credit shown on each photo','When changed'),
        ('Map','OpenStreetMap contributors, Protomaps','ODbL','Yearly')]
tr = ''.join(f"<tr><td style='padding:9px 10px;font-weight:700'>{a}</td><td style='padding:9px 10px'>{b}</td><td style='padding:9px 10px'>{c}</td><td style='padding:9px 10px'>{d}</td></tr>" for a,b,c,d in rows)
SRC = f"""<div style='padding:22px 60px'><div class='muted' style='font-size:13px'>&#8592; Back to the map</div>
<div style='font-size:28px;font-weight:800;margin-top:8px;letter-spacing:-.5px'>Sources and licences</div>
<div style='margin-top:6px'>Where each piece of information comes from and how often we check it. Data last checked 4 Dec 2026.</div>
<table style='width:100%;border-collapse:collapse;margin-top:16px;font-size:14px'><thead><tr style='text-align:left;border-bottom:2px solid #111'><th style='padding:8px 10px'>What</th><th style='padding:8px 10px'>Source</th><th style='padding:8px 10px'>Licence</th><th style='padding:8px 10px'>Checked</th></tr></thead>
<tbody>{tr.replace('<tr>','<tr style="border-bottom:1px solid #e5e5e5">')}</tbody></table>
<div class='muted' style='font-size:13px;margin-top:14px'>Close to Nature is a non-commercial, open-source project. Found something wrong? Use Flag for review on the animal's page.</div></div>"""
save('s17_sources', page(header() + SRC + EX))
print('ok')
