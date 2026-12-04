from common import *
from screens1 import OUT, park_pins, badge, row, tile, COUNTS, TOP
GH = ANIMALS[0]

def sheet(title, sub, inner, css=''):
    body = f"""<div style='padding:28px 36px'><div style='font-size:24px;font-weight:800;letter-spacing:-.4px'>{title}</div>
<div class='muted' style='font-size:14px;margin-top:4px'>{sub}</div>{inner}</div>"""
    return page(body, css)

def svgwrap(w, h, inner):
    return f"<svg width='{w}' height='{h}' viewBox='0 0 {w} {h}' xmlns='http://www.w3.org/2000/svg'>{inner}</svg>"

# ---------- W4 marker anatomy ----------
def markers_sheet():
    shapes = [('A. Pin, pointer at bottom', 'bottom', 'Familiar map pin. Tip marks the exact spot.'),
              ('B. Bubble, pointer on side', 'side', 'Your sketch. Reads like a speech bubble; label can sit inline.')]
    cells = ''
    for t, ptr, d in shapes:
        sv = marker(40, 80 if ptr=='bottom' else 46, 'GH', r=26, pointer=ptr)
        cells += f"<div style='border:1.5px solid #ddd;border-radius:14px;padding:16px;width:270px'><div style='font-weight:800'>{t}</div>{svgwrap(240,96,sv.replace('<g ', '<g transform=\"translate(60,0)\" ',1))}<div class='muted'>{d}</div></div>"
    states = [('Default','default'),('Hover from list','hover'),('Selected','selected'),('Faded (not hovered)','dim')]
    st = ''
    for t, s in states:
        sv = marker(60, 88, 'GH', s, r=22, name='Thattekad' if s != 'default' and s != 'dim' else None)
        st += f"<div style='width:200px;text-align:left'>{svgwrap(200,100,sv)}<div style='font-weight:700;margin-top:4px'>{t}</div></div>"
    cl = svgwrap(170, 100, marker(60, 88, 'AE', r=22) + badge(76, 26, 37))
    st += f"<div style='width:170px'>{cl}<div style='font-weight:700;margin-top:4px'>Park pin with count</div></div>"
    sizes = svgwrap(420, 90, marker(30,80,'GH',r=12) + marker(110,80,'GH',r=17) + marker(210,80,'GH',r=24) + marker(330,80,'GH',r=30))
    inner = f"""<div style='display:flex;gap:40px;margin-top:22px'>
<div><div style='font-weight:800;font-size:15px;margin-bottom:10px'>1. Shape</div><div style='display:flex;gap:16px'>{cells}</div>
<div style='font-weight:800;font-size:15px;margin:22px 0 6px'>3. Size grows with zoom</div>{sizes}
<div class='muted' style='width:560px'>State view 24px, park view 34px, close-up 48px. Photo must stay recognisable at the smallest size, so crops are tight on the face.</div></div>
<div><div style='font-weight:800;font-size:15px;margin-bottom:10px'>2. States</div><div style='display:flex;flex-wrap:wrap;gap:10px 6px;width:600px'>{st}</div>
<div style='margin-top:18px;border:2px solid #111;border-radius:12px;padding:12px 14px;width:560px;box-shadow:4px 4px 0 #111'><b>Recommendation:</b> A (bottom pointer). The tip makes the location exact, and it stacks cleanly in busy parks. In colour later, the ring can carry the risk colour.</div></div></div>"""
    open(f'{OUT}/w04_markers.html','w').write(sheet('Animal marker: shape, states, sizes', 'Round photo marker with a pointer. Black and white only; photo shown as grey placeholder.', inner))

# ---------- W5 density options ----------
def density_sheet():
    W, H = 360, 520
    def mini(kind):
        s, P = kerala_svg(W, H, labels=False, pad=8)
        if kind == 'A':
            groups = [('Aralam','Wayanad',41),('Silent Valley','Kadalundi',36),('Thattekad','Eravikulam',124),('Periyar','Kumarakom',49),('Neyyar','Shendurney',21)]
            for a,b,n in groups:
                x1,y1 = P(*AREAS[a]); x2,y2 = P(*AREAS[b]); s += cluster((x1+x2)/2,(y1+y2)/2,n,r=14+n//12)
        elif kind == 'B':
            s += park_pins(P, r=12)
        else:
            for a,(lon,lat) in AREAS.items():
                x,y = P(lon,lat); rr = 6 + COUNTS[a]/2.2
                s += f"<circle cx='{x}' cy='{y}' r='{rr}' fill='#111' fill-opacity='0.16' stroke='#111' stroke-width='1'/>"
            for a in ['Periyar','Parambikulam','Thattekad']:
                x,y = P(*AREAS[a]); s += f"<text x='{x+8}' y='{y+4}' font-size='10' font-weight='700' font-family='Inter'>{a} {COUNTS[a]}</text>"
        return s + '</svg>'
    opts = [('A','Number clusters','Nearby animals merge into a numbered circle. Zoom in and it splits apart. Standard on map apps.','Hides which animal is where until you zoom. Clusters do not match real places.'),
            ('B','Park pins (recommended)','One pin per park: its easiest-to-spot animal, plus a count. Click a pin to filter the list to that park.','Shows real places people can visit. Busy centre of Kerala still crowds at state zoom.'),
            ('C','Density zones','Parks drawn as shaded circles sized by number of animals. Photos appear only after zooming in.','Clear overview of where life is. Loses the photo markers at first glance.')]
    cols = ''
    for k,t,how,tr in opts:
        rec = 'border:3px solid #111;box-shadow:5px 5px 0 #111' if k=='B' else 'border:1.5px solid #ccc'
        cols += f"""<div style='width:380px;border-radius:14px;padding:10px;{rec}'><div style='font-weight:800;font-size:15px'>{k}. {t}</div>
<div style='height:{H*0.86}px;overflow:hidden;display:flex;justify-content:center'><div style='transform:scale(.86);transform-origin:top center'>{mini(k)}</div></div>
<div style='font-size:12px'>{how}</div><div class='muted' style='font-size:12px;margin-top:4px'>Trade-off: {tr}</div></div>"""
    inner = f"<div style='display:flex;gap:22px;margin-top:14px'>{cols}</div>"
    open(f'{OUT}/w05_density.html','w').write(sheet('When a place has many animals', 'Kerala has roughly 1,000 species across our 4 groups. The map cannot show one photo per animal at state zoom.', inner, 'body{font-size:12px}'))

# ---------- detail panel parts ----------
def facts(a, compact=False):
    n, sci, cl, risk, spot, tr, areas = a
    def card(label, big, extra, link):
        return f"""<div style='flex:1;border:1.5px solid #111;border-radius:12px;padding:10px 12px'><div class='muted' style='font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.4px'>{label}</div>
<div style='font-size:20px;font-weight:800;margin-top:2px'>{big}</div><div style='margin-top:4px'>{extra}</div><div style='margin-top:4px;font-size:12px;font-weight:700;text-decoration:underline'>{link}</div></div>"""
    return f"""<div style='display:flex;gap:10px'>{card('Risk of extinction', f'{risk}/10', seg(risk), 'Vulnerable')}
{card('Chance of spotting', f'{spot}/10', seg(spot), '(how?)')}
{card('Population trend', '&#8722;1', '<span style="font-weight:700">&#8600; Falling</span>', '(see trend)')}</div>"""

def detail_top(a=GH, width=600):
    n, sci = a[0], a[1]
    return f"""<div class='ph' style='height:230px;border-radius:14px;font-size:12px'><span>1 photo (colour)</span></div>
<div style='display:flex;align-items:baseline;gap:10px;margin-top:14px'><div style='font-size:26px;font-weight:800;letter-spacing:-.5px'>{n}</div>
<a style='font-style:italic;font-size:14px'>{sci} &#8599;</a><span class='muted' style='font-size:11px'>Wikipedia</span></div>
<div style='display:flex;gap:6px;margin:12px 0 14px;font-size:12px;font-weight:700'><span style='border-bottom:2.5px solid #111;padding-bottom:3px'>Overview</span><span class='muted' style='margin-left:12px'>How to spot</span><span class='muted' style='margin-left:12px'>Trend</span><span class='muted' style='margin-left:12px'>Relatives</span><span class='muted' style='margin-left:12px'>Places</span></div>
{facts(a)}
<div style='margin-top:14px;font-weight:800'>Favourite food</div><div style='display:flex;gap:6px;margin-top:6px;flex-wrap:wrap'><span class='chip'>Wild figs</span><span class='chip'>Nutmeg-family fruit</span><span class='chip'>Lizards</span><span class='chip'>Large insects</span></div>"""

def map_with(a, W, H, pad=12):
    s, P = kerala_svg(W, H, pad=pad, labels=False)
    s += park_pins(P, dim=True, r=11)
    for ar in a[6]:
        x,y = P(*AREAS[ar]); s += marker(x, y, initials(a[0]), 'selected', r=13)
    return s + '</svg>'

def compact_list(sel, w=210):
    out = ''
    for a in sorted(ANIMALS, key=lambda a:-a[4])[:12]:
        on = 'background:#111;color:#fff;' if a[0]==sel else ''
        out += f"<div style='display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:8px;{on}'><div class='ph' style='width:30px;height:30px;border-radius:50%;flex:none;font-size:9px'><span>{initials(a[0])}</span></div><div style='font-weight:600;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'>{a[0]}</div></div>"
    return out

def rail(sel):
    out = ''
    for a in sorted(ANIMALS, key=lambda a:-a[4])[:13]:
        ring = 'box-shadow:0 0 0 3px #fff,0 0 0 5.5px #111;' if a[0]==sel else ''
        out += f"<div class='ph' style='width:40px;height:40px;border-radius:50%;margin:0 auto 9px;font-size:9px;{ring}'><span>{initials(a[0])}</span></div>"
    return out

def detail_layout(opt):
    if opt == 'A':
        mapw, side, sidecontent = 520, 76, f"<div style='padding:12px 0'>{rail(GH[0])}</div>"
    elif opt == 'B':
        mapw, side, sidecontent = 420, 220, f"<div style='padding:10px 8px'><div style='font-weight:800;padding:0 6px 6px;font-size:12px'>112 animals &#183; Spot &#9662;</div>{compact_list(GH[0])}</div>"
    else:
        mapw, side, sidecontent = 640, 0, ''
    detw = 1280 - mapw - side
    sidehtml = f"<div style='width:{side}px;border-right:1.5px solid #111;overflow:hidden'>{sidecontent}</div>" if side else ''
    back = "<div style='font-weight:700;margin-bottom:10px'>&#8592; Back to all 112 animals</div>" if opt=='C' else ''
    close = "<div style='position:absolute;right:16px;top:14px;width:30px;height:30px;border:1.5px solid #111;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;background:#fff'>&#10005;</div>"
    body = header() + f"""<div style='display:flex;height:668px'>
<div style='width:{mapw}px;border-right:1.5px solid #111;position:relative'>{map_with(GH, mapw, 668)}</div>{sidehtml}
<div style='width:{detw}px;padding:16px 22px;position:relative;overflow:hidden'>{close}{back}{detail_top(GH, detw)}</div></div><div class='example'>Example data</div>"""
    return page(body)

def detail_options():
    for o in 'ABC':
        open(f'{OUT}/w07{o.lower()}_detail_{o}.html','w').write(detail_layout(o))

# ---------- storyboard: opening detail ----------
def storyboard():
    def frame(mw, lw, dw, label, sub, tag):
        def box(w, t, fill='#fff', dashed=False):
            b = '1.5px dashed #111' if dashed else '1.5px solid #111'
            return f"<div style='width:{w}px;height:180px;border:{b};background:{fill};display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;text-align:center;padding:4px'>{t}</div>" if w else ''
        return f"""<div style='width:340px'><div style='display:flex;gap:0;border:2px solid #111;border-radius:10px;overflow:hidden'>{box(mw,'Map','#f4f4f4')}{box(lw,'List')}{box(dw,'Animal detail', '#fff')}</div>
<div style='margin-top:10px;font-weight:800'><span class='num' style='position:static;display:inline-flex;margin-right:6px'>{tag}</span>{label}</div><div class='muted' style='margin-top:3px'>{sub}</div></div>"""
    f1 = frame(168, 168, 0, 'Click a tile', 'Tile press state for 100ms so the click feels registered.', 1)
    f2 = frame(136, 64, 136, 'Panel slides in (250ms)', 'Detail slides from the right. List shrinks to a sidebar at the same time. Map eases to fit the animal&#39;s parks.', 2)
    f3 = frame(110, 56, 170, 'Settled', 'Selected tile highlighted in sidebar. Its parks shown as selected markers. Close (x) or Esc reverses it.', 3)
    inner = f"""<div style='display:flex;gap:30px;margin-top:26px;align-items:flex-start'>{f1}<div style='font-size:28px;margin-top:70px'>&#8594;</div>{f2}<div style='font-size:28px;margin-top:70px'>&#8594;</div>{f3}</div>
<div style='display:flex;gap:24px;margin-top:30px'>
<div style='flex:1;border:1.5px solid #ccc;border-radius:12px;padding:12px 14px'><b>Keep</b><br>Browser back button closes the panel. URL updates (closetonature.org/kerala/great-hornbill) so links can be shared.</div>
<div style='flex:1;border:1.5px solid #ccc;border-radius:12px;padding:12px 14px'><b>Clicking another animal</b><br>Content swaps in place, no slide. Panel scrolls back to top.</div>
<div style='flex:1;border:1.5px solid #ccc;border-radius:12px;padding:12px 14px'><b>Reduced motion</b><br>If the OS asks for less motion, swap instantly with no slide.</div></div>"""
    open(f'{OUT}/w07d_storyboard.html','w').write(sheet('Opening an animal: the transition', 'Like Claude opening a panel on the right: the chat gets narrower instead of being covered.', inner))

# ---------- W9 detail unrolled ----------
def detail_unrolled():
    a = GH
    places = ''.join(f"<div style='display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #e5e5e5'><span style='font-weight:600'>{p}</span><span class='muted'>Show on map &#8594;</span></div>" for p in a[6])
    col1 = f"""<div style='font-size:11px;font-weight:800;letter-spacing:.5px' class='muted'>TOP OF PANEL</div><div style='margin-top:6px'>{detail_top(a)}</div>
<div style='margin-top:14px;font-weight:800'>Where in Kerala</div>{places}"""
    ways = [('Guided birding walk','Thattekad, with a local guide'),('Forest road drive','Athirappilly to Vazhachal, early morning'),('Jeep safari','Parambikulam Tiger Reserve')]
    wayshtml = ''.join(f"<div style='border:1.5px solid #111;border-radius:10px;padding:8px 10px;margin-top:6px'><b>{t}</b><div class='muted'>{d}</div></div>" for t,d in ways)
    col2 = f"""<div style='font-size:11px;font-weight:800;letter-spacing:.5px' class='muted'>HOW TO SPOT</div>
<div style='font-size:20px;font-weight:800;margin-top:6px'>How to spot it</div>
<div style='display:grid;grid-template-columns:90px 1fr;gap:6px 10px;margin-top:10px'>
<b>Best time</b><span>6 to 9 am</span><b>Season</b><span>Nov to Apr, when wild figs fruit</span><b>Look for</b><span>Fruiting fig trees in tall forest</span><b>Listen for</b><span>Loud whooshing wingbeats and barking calls</span><b>Bring</b><span>Binoculars, quiet clothes</span></div>
<div style='margin-top:12px;font-weight:800'>Ways to see it</div>{wayshtml}
<div class='muted' style='margin-top:10px;font-size:11px'>Sources: eBird hotspot data, Kerala Forest Dept., field guides. Reviewed by a person before publishing.</div>"""
    pts = [(0,62),(1,60),(2,57),(3,56),(4,53)]
    W,H = 340,150
    line = ' '.join(f"{30+i*72},{H-20-(v-45)*5}" for i,v in pts)
    dots = ''.join(f"<circle cx='{30+i*72}' cy='{H-20-(v-45)*5}' r='4' fill='#111'/>" for i,v in pts)
    yrs = ''.join(f"<text x='{30+i*72}' y='{H-2}' font-size='10' text-anchor='middle' font-family='Inter' fill='#666'>{2021+i}</text>" for i in range(5))
    chart = svgwrap(W,H,f"<line x1='20' y1='{H-18}' x2='{W-10}' y2='{H-18}' stroke='#bbb'/><polyline points='{line}' fill='none' stroke='#111' stroke-width='2.5'/>{dots}{yrs}")
    rel = ''.join(f"<div style='width:62px;text-align:center'><div class='ph' style='width:52px;height:52px;border-radius:50%;margin:0 auto;font-size:9px'><span>{i}</span></div><div style='font-size:10px;font-weight:600;margin-top:4px'>{t}</div></div>" for i,t in [('RH','Rhinoceros hornbill'),('WH','Wreathed hornbill'),('MP','Malabar pied hornbill'),('MG','Malabar grey hornbill'),('IG','Indian grey hornbill')])
    col3 = f"""<div style='font-size:11px;font-weight:800;letter-spacing:.5px' class='muted'>TREND</div>
<div style='display:flex;justify-content:space-between;align-items:baseline;margin-top:6px'><div style='font-size:20px;font-weight:800'>Population trend</div><span class='chip on'>5 years</span></div>
<div class='muted' style='margin-top:2px'>&#8722;1 Falling. Index, 2021 = 100 <span class='chip ghost' style='margin-left:6px'>All years</span></div>
<div style='margin-top:6px'>{chart}</div><div class='muted' style='font-size:11px'>Source: State of India&#39;s Birds. Confidence: medium.</div>
<div style='font-size:11px;font-weight:800;letter-spacing:.5px;margin-top:16px' class='muted'>RELATIVES</div><div style='font-weight:800;font-size:16px;margin-top:4px'>Close relatives (max 5)</div>
<div style='display:flex;gap:4px;margin-top:8px'>{rel}</div>
<div style='font-size:11px;font-weight:800;letter-spacing:.5px;margin-top:16px' class='muted'>PLACES</div><div style='font-weight:800;font-size:16px;margin-top:4px'>Also found in (max 5)</div>
<div style='display:flex;gap:6px;margin-top:8px;flex-wrap:wrap'><span class='chip'>Bhutan</span><span class='chip'>Myanmar</span><span class='chip'>Thailand</span><span class='chip'>Malaysia</span><span class='chip'>Indonesia</span></div>"""
    body = f"""<div style='display:flex;gap:26px;padding:18px 24px'>
<div style='width:410px'>{col1}</div><div style='width:1px;background:#ccc'></div><div style='width:360px'>{col2}</div><div style='width:1px;background:#ccc'></div><div style='width:380px'>{col3}</div></div><div class='example'>Example data</div>"""
    open(f'{OUT}/w09_detail_unrolled.html','w').write(page(body.replace("height:230px","height:150px").replace("font-size:26px","font-size:22px")))

# ---------- W10 score display ----------
def scores_sheet():
    rows = [
     ('Risk of extinction', ['<b style="font-size:22px">6/10</b><div>Vulnerable</div>', f'<b style="font-size:22px">6/10</b><div style="margin-top:4px">{seg(6)}</div><div class="muted">Vulnerable</div>', '<b style="font-size:18px">&#9679;&#9679;&#9679;&#9675;&#9675;</b><div>Vulnerable</div>']),
     ('Chance of spotting', ['<b style="font-size:22px">4/10</b><div>Hard <u>(how?)</u></div>', f'<b style="font-size:22px">4/10</b><div style="margin-top:4px">{seg(4)}</div><div><u>(how?)</u></div>', '<b style="font-size:18px">&#9679;&#9679;&#9675;&#9675;&#9675;</b><div>Hard <u>(how?)</u></div>']),
     ('Population trend', ['<b style="font-size:22px">&#8722;1</b><div>Falling <u>(see trend)</u></div>', '<b style="font-size:22px">&#8600; &#8722;1</b><div>Falling <u>(see trend)</u></div>', svgwrap(120,36,"<polyline points='4,8 30,12 56,18 82,22 112,30' fill='none' stroke='#111' stroke-width='2.5'/>")+'<div>Falling <u>(see trend)</u></div>'])]
    heads = ['A. Number + word', 'B. Number + bar (recommended)', 'C. Dots or sparkline']
    th = ''.join(f"<div style='font-weight:800;padding:8px 12px;{'border:2.5px solid #111;border-bottom:none;border-radius:10px 10px 0 0' if i==1 else ''}'>{h}</div>" for i,h in enumerate(heads))
    grid = f"<div></div>{th}"
    for i,(lbl, cells) in enumerate(rows):
        grid += f"<div style='font-weight:800;padding:14px 0'>{lbl}</div>"
        for j,c in enumerate(cells):
            b = 'border-left:2.5px solid #111;border-right:2.5px solid #111;' + ('border-bottom:2.5px solid #111;border-radius:0 0 10px 10px;' if i==2 else '') if j==1 else ''
            grid += f"<div style='padding:14px 12px;border-top:1px solid #e5e5e5;{b}'>{c}</div>"
    inner = f"""<div style='display:grid;grid-template-columns:180px 300px 300px 300px;margin-top:20px'>{grid}</div>
<div style='display:flex;gap:20px;margin-top:22px'>
<div style='flex:1;border:1.5px solid #ccc;border-radius:12px;padding:10px 14px'><b>Why B:</b> the bar shows size at a glance without colour. When we add colour, the same bar takes the colour grade. Numbers stay for people who compare.</div>
<div style='flex:1;border:1.5px solid #ccc;border-radius:12px;padding:10px 14px'><b>Always pair a number with a word</b> (Vulnerable, Hard, Falling). Kids and first-time users read the word; the number is for comparing.</div>
<div style='flex:1;border:1.5px solid #ccc;border-radius:12px;padding:10px 14px'><b>Every score has an (i)</b> that explains in one line how it is worked out and where the data comes from.</div></div>"""
    open(f'{OUT}/w10_scores.html','w').write(sheet('How scores look in black and white', 'The three key numbers on every animal. Colour grading comes later and must not be the only signal.', inner))

# ---------- W11 anchor jump ----------
def anchor_sheet():
    def mini(step):
        hl = 'outline:3px solid #111;outline-offset:3px;' 
        if step == 1:
            c = f"<div class='ph' style='height:70px;border-radius:8px;font-size:10px'><span>photo</span></div><div style='font-weight:800;margin-top:6px'>Great hornbill</div><div style='display:flex;gap:6px;margin-top:6px'><div style='flex:1;border:1px solid #111;border-radius:6px;padding:4px;font-size:10px'>Risk 6/10</div><div style='flex:1;border:1px solid #111;border-radius:6px;padding:4px;font-size:10px;{hl}'>Spot 4/10 <u>(how?)</u></div><div style='flex:1;border:1px solid #111;border-radius:6px;padding:4px;font-size:10px'>Trend &#8722;1</div></div><div class='muted' style='margin-top:8px;font-size:10px'>Favourite food ...</div>"
        elif step == 2:
            c = "<div style='font-size:10px;font-weight:700;display:flex;gap:8px;border-bottom:1px solid #111;padding-bottom:4px'><span class='muted'>Overview</span><span style='border-bottom:2px solid #111'>How to spot</span><span class='muted'>Trend</span></div><div style='height:30px;margin-top:6px;background:repeating-linear-gradient(0deg,#eee 0 6px,#fff 6px 12px)'></div><div style='font-size:20px;text-align:center'>&#8595;</div><div class='muted' style='font-size:10px;text-align:center'>smooth scroll, 300ms</div>"
        else:
            c = f"<div style='font-size:10px;font-weight:700;display:flex;gap:8px;border-bottom:1px solid #111;padding-bottom:4px'><span class='muted'>Overview</span><span style='border-bottom:2px solid #111'>How to spot</span><span class='muted'>Trend</span></div><div style='margin-top:8px;padding:6px;border-radius:6px;background:#e8e8e8'><b>How to spot it</b><div style='font-size:10px'>Best time 6 to 9 am ...</div></div><div class='muted' style='font-size:10px;margin-top:6px'>Ways to see it ...</div><span class='chip' style='margin-top:10px;font-size:10px'>&#8593; Back to top</span>"
        return f"<div style='width:270px;height:230px;border:2px solid #111;border-radius:10px;padding:10px;overflow:hidden'>{c}</div>"
    steps = [('Click (how?) or (see trend)','Links look like links: underlined text in brackets, as you described.'),('Panel scrolls to the section','Section tabs stay pinned at the top so people always know where they are.'),('Section briefly highlighted','Grey wash fades out over 1s. A Back to top chip appears.')]
    s = ''
    for i,(t,d) in enumerate(steps):
        s += f"<div><div style='display:flex;align-items:center;gap:8px;margin-bottom:8px'><span class='num' style='position:static'>{i+1}</span><b>{t}</b></div>{mini(i+1)}<div class='muted' style='width:270px;margin-top:8px'>{d}</div></div>"
        if i < 2: s += "<div style='font-size:28px;margin-top:120px'>&#8594;</div>"
    inner = f"<div style='display:flex;gap:22px;margin-top:22px'>{s}<div style='width:240px;border:2px solid #111;border-radius:12px;padding:12px;box-shadow:4px 4px 0 #111;align-self:flex-start;margin-top:30px'><b>Alternative considered</b><br>Open How to spot as a pop-over on top of the score. Rejected: it hides the score you just read, and the content is too long for a pop-over.</div></div>"
    open(f'{OUT}/w11_anchor.html','w').write(sheet('Jumping from a score to its explanation', '(how?) on Chance of spotting and (see trend) on Population trend scroll within the panel.', inner))

# ---------- W12 image now vs later ----------
def image_sheet():
    inner = f"""<div style='display:flex;gap:40px;margin-top:24px'>
<div style='width:540px'><div style='display:flex;gap:8px;align-items:center'><span class='chip on'>MVP</span><b style='font-size:16px'>One photo per animal</b></div>
<div class='ph' style='height:260px;border-radius:14px;margin-top:12px;font-size:12px'><span>1 photo, full width</span></div>
<div class='muted' style='margin-top:6px;font-size:11px'>Photo: name of photographer, licence (e.g. CC BY-SA) &#8599;</div>
<ul style='margin:12px 0 0 18px;line-height:1.7'><li>Saves storage and data. One file, served in 3 sizes (marker, tile, panel).</li><li>Credit line under every photo, required by most free licences.</li><li>Pick photos that show the animal as you would see it in the wild.</li></ul></div>
<div style='width:560px;opacity:.55'><div style='display:flex;gap:8px;align-items:center'><span class='chip ghost'>Later</span><b style='font-size:16px'>Carousel with a peek</b></div>
<div style='display:flex;gap:10px;margin-top:12px;overflow:hidden;width:560px'><div class='ph' style='width:460px;flex:none;height:260px;border-radius:14px;font-size:12px'><span>photo 1</span></div><div class='ph' style='width:90px;flex:none;height:260px;border-radius:14px 0 0 14px;font-size:12px'><span>2</span></div></div>
<div style='display:flex;gap:6px;justify-content:center;margin-top:10px'><i style='width:8px;height:8px;border-radius:50%;background:#111'></i><i style='width:8px;height:8px;border-radius:50%;border:1.5px solid #111'></i><i style='width:8px;height:8px;border-radius:50%;border:1.5px solid #111'></i></div>
<ul style='margin:12px 0 0 18px;line-height:1.7'><li>Your original idea: main photo plus a slice of the next one, so it is obvious you can swipe.</li><li>Kept in the design so the layout does not change when we add it.</li></ul></div></div>"""
    open(f'{OUT}/w12_image.html','w').write(sheet('Animal photo: now and later', 'Decision taken: single image per animal for the MVP.', inner))

# ---------- W13 edge states ----------
def states_sheet():
    def card(title, content):
        return f"<div style='width:280px'><b>{title}</b><div style='height:250px;border:2px solid #111;border-radius:12px;margin-top:8px;padding:14px;position:relative;overflow:hidden'>{content}</div></div>"
    c1 = card('1. Before asking for location', "<div style='font-size:16px;font-weight:800'>See animals near you?</div><div class='muted' style='margin-top:6px'>We use your location only to centre the map. We never store it.</div><div style='margin-top:16px;background:#111;color:#fff;border-radius:999px;padding:9px;text-align:center;font-weight:700'>Use my location</div><div style='margin-top:8px;border:1.5px solid #111;border-radius:999px;padding:8px;text-align:center;font-weight:700'>Skip, show Kerala</div><div class='muted' style='margin-top:10px;font-size:11px'>Shown first, so the browser prompt is expected, not a surprise.</div>")
    c2 = card('2. Outside Kerala or location blocked', "<div style='border:1.5px solid #111;border-radius:10px;padding:10px;background:#f3f3f3'><b>We are starting with Kerala.</b><div class='muted' style='margin-top:4px'>More states are coming. Want to know when yours is ready?</div><div style='margin-top:8px;font-weight:700;text-decoration:underline'>Notify me</div></div><div class='ph' style='height:110px;margin-top:12px;border-radius:8px;font-size:11px'><span>Kerala map</span></div>")
    c3 = card('3. Not enough trend data', "<div style='font-weight:800'>Population trend</div><div style='font-size:20px;font-weight:800;margin-top:6px'>?</div><div>Not enough data yet</div><div class='muted' style='margin-top:8px'>This animal has only been counted once in Kerala (2018). We show a trend once there are 2 or more counts.</div><div style='margin-top:10px;font-weight:700;text-decoration:underline'>Where our data comes from</div>")
    sk = ''.join("<div style='display:flex;gap:8px;margin-top:10px'><div style='width:44px;height:44px;border-radius:8px;background:#ececec'></div><div style='flex:1'><div style='height:10px;background:#ececec;border-radius:4px;width:70%'></div><div style='height:8px;background:#f2f2f2;border-radius:4px;width:45%;margin-top:6px'></div></div></div>" for _ in range(4))
    c4 = card('4. Loading', f"<div style='height:12px;background:#ececec;border-radius:4px;width:60%'></div>{sk}<div class='muted' style='margin-top:12px;font-size:11px'>Grey blocks in the shape of the content. No spinners.</div>")
    inner = f"<div style='display:flex;gap:22px;margin-top:22px'>{c1}{c2}{c3}{c4}</div>"
    open(f'{OUT}/w13_states.html','w').write(sheet('Edge cases first-time visitors will hit', 'Designed now so the MVP never shows a blank or broken screen.', inner))

# ---------- W14 future linking ----------
def future_sheet():
    def panel(crumb, title, body):
        return f"<div style='width:330px;height:340px;border:2px solid #111;border-radius:12px;padding:14px;overflow:hidden'><div class='muted' style='font-size:11px;font-weight:700'>{crumb}</div><div style='font-size:20px;font-weight:800;margin-top:6px'>{title}</div>{body}</div>"
    p1 = panel('Great hornbill', 'Great hornbill', "<div class='ph' style='height:90px;border-radius:8px;margin-top:8px;font-size:10px'><span>photo</span></div><div style='margin-top:10px;font-weight:800'>Favourite food</div><div style='display:flex;gap:6px;margin-top:6px;flex-wrap:wrap'><span class='chip on'>Wild figs &#8594;</span><span class='chip'>Lizards</span></div><div style='margin-top:10px;font-weight:800'>Close relatives</div><div style='display:flex;gap:6px;margin-top:6px'><span class='chip'>Malabar pied hornbill &#8594;</span></div>")
    p2 = panel('&#8592; Great hornbill &#8250; Wild figs', 'Wild figs', "<div class='ph' style='height:90px;border-radius:8px;margin-top:8px;font-size:10px'><span>photo</span></div><div class='muted' style='margin-top:8px'>Fig trees fruit at different times, so they feed animals all year.</div><div style='margin-top:10px;font-weight:800'>Animals in Kerala that eat this</div><div style='display:flex;gap:6px;margin-top:6px;flex-wrap:wrap'><span class='chip'>Lion-tailed macaque</span><span class='chip'>Malabar grey hornbill</span><span class='chip'>+9</span></div><div class='muted' style='font-size:11px;margin-top:8px'>Map highlights these animals.</div>")
    p3 = panel('&#8592; Great hornbill &#8250; Malabar pied hornbill', 'Malabar pied hornbill', "<div class='ph' style='height:90px;border-radius:8px;margin-top:8px;font-size:10px'><span>photo</span></div><div class='muted' style='margin-top:8px'>Same panel as any animal. Breadcrumb shows how you got here.</div><div style='margin-top:10px;font-weight:700'>If not found in Kerala:</div><div class='muted'>Map shows nothing; a note says where it lives instead.</div>")
    inner = f"""<div style='display:flex;gap:18px;margin-top:20px;align-items:center'>{p1}<div style='font-size:24px'>&#8594;</div>{p2}<div style='font-size:24px'>or</div>{p3}</div>
<div style='margin-top:16px;border:2px solid #111;border-radius:12px;padding:10px 14px;box-shadow:4px 4px 0 #111;width:1100px'><b>Pattern: stack inside the same panel.</b> Each link pushes a new page into the right panel, with a breadcrumb and a back arrow. The map always reacts to what the panel shows. No new tabs, no pop-ups. MVP shows food as plain chips without links.</div>"""
    open(f'{OUT}/w14_future_links.html','w').write(sheet('Later: food and relatives as links', 'Not in the MVP, but planned now. Goes into the PRD as a future item.', inner))

if __name__ == "__main__":
    markers_sheet(); density_sheet(); detail_options(); storyboard(); detail_unrolled(); scores_sheet(); anchor_sheet(); image_sheet(); states_sheet(); future_sheet()
print('ok')
