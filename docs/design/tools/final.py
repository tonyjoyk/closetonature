"""Final black-and-white screens for the Kerala MVP (after the 2026-12-04 audit).
Run: python3 final.py  -> writes ../final/screens/*.html
All animal data here is EXAMPLE DATA for layout only."""
import os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'ideation', 'tools'))
from keralamap import big, dp
OUT = os.path.join(HERE, '..', 'final', 'screens'); os.makedirs(OUT, exist_ok=True)

# ---------------- example data ----------------
PARKS = {  # short key: (full name, lon, lat, animals, easiest animal initials)
 'Periyar': ('Periyar Tiger Reserve', 77.16, 9.47, 38, 'GA'),
 'Parambikulam': ('Parambikulam Tiger Reserve', 76.78, 10.42, 33, 'GA'),
 'Thattekad': ('Thattekad Bird Sanctuary', 76.70, 10.13, 31, 'MG'),
 'Silent Valley': ('Silent Valley National Park', 76.45, 11.08, 29, 'NL'),
 'Wayanad': ('Wayanad Wildlife Sanctuary', 76.25, 11.70, 27, 'AE'),
 'Athirappilly': ('Vazhachal forests, Athirappilly', 76.60, 10.29, 21, 'GH'),
 'Chinnar': ('Chinnar Wildlife Sanctuary', 77.21, 10.33, 18, 'GS'),
 'Aralam': ('Aralam Wildlife Sanctuary', 75.86, 11.98, 15, 'MS'),
 'Eravikulam': ('Eravikulam National Park', 77.06, 10.19, 14, 'NT'),
 'Shendurney': ('Shendurney Wildlife Sanctuary', 77.12, 8.88, 12, 'NL'),
 'Kumarakom': ('Kumarakom Bird Sanctuary', 76.43, 9.62, 11, 'DA'),
 'Neyyar': ('Neyyar Wildlife Sanctuary', 77.15, 8.55, 9, 'MC'),
 'Peechi': ('Peechi-Vazhani Wildlife Sanctuary', 76.36, 10.55, 8, 'IP'),
 'Kadalundi': ('Kadalundi Bird Sanctuary', 75.83, 11.13, 7, 'WH'),
 'Chulannur': ('Chulannur Peafowl Sanctuary', 76.53, 10.73, 6, 'IP'),
 'Mangalavanam': ('Mangalavanam Bird Sanctuary', 76.27, 9.99, 5, 'NH'),
}
# name, group, risk(1-10), spot(1-10), parks
ANIMALS = [
 ('Nilgiri tahr','Mammals',7,9,['Eravikulam']),
 ('Indian peafowl','Birds',1,9,['Chulannur','Chinnar','Peechi']),
 ('Gaur','Mammals',6,8,['Periyar','Wayanad','Parambikulam','Eravikulam']),
 ('Asian elephant','Mammals',8,7,['Periyar','Wayanad','Parambikulam','Chinnar','Aralam']),
 ('Malabar giant squirrel','Mammals',1,7,['Thattekad','Periyar','Wayanad','Silent Valley']),
 ('Malabar grey hornbill','Birds',1,7,['Thattekad','Silent Valley','Periyar','Athirappilly']),
 ('Nilgiri langur','Mammals',6,6,['Eravikulam','Silent Valley','Periyar']),
 ('Lion-tailed macaque','Mammals',8,5,['Silent Valley','Parambikulam','Periyar','Shendurney']),
 ('Mugger crocodile','Reptiles',5,5,['Neyyar','Parambikulam','Chinnar']),
 ('Great hornbill','Birds',6,4,['Thattekad','Athirappilly','Parambikulam','Periyar']),
 ('Malabar trogon','Birds',2,4,['Thattekad','Periyar']),
 ('Malabar gliding frog','Amphibians',1,4,['Wayanad','Silent Valley']),
 ('Sri Lanka frogmouth','Birds',1,3,['Thattekad']),
 ('Bengal tiger','Mammals',7,2,['Periyar','Parambikulam','Wayanad']),
 ('King cobra','Reptiles',6,2,['Aralam','Thattekad','Silent Valley']),
 ('Purple frog','Amphibians',8,1,['Periyar']),
]
def A(name): return [a for a in ANIMALS if a[0]==name][0]
def ini(n):
    w = n.replace('-', ' ').split(); return (w[0][0]+w[-1][0]).upper() if len(w)>1 else n[:2].upper()
def spot_word(s): return 'Easy to spot' if s>=8 else 'Good chance' if s>=5 else 'Hard to spot' if s>=3 else 'Very hard to spot'
def risk_word(r): return {1:'Low risk',2:'Low risk',3:'Near threatened',4:'Near threatened',5:'Vulnerable',6:'Vulnerable',7:'Endangered',8:'Endangered',9:'Critically endangered',10:'Extinct in the wild'}[r]

# ---------------- css ----------------
FONT = "<link href='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap' rel='stylesheet'>"
CSS = """*{box-sizing:border-box;margin:0;padding:0}
body{width:1280px;height:720px;overflow:hidden;font-family:Inter,Arial,sans-serif;color:#111;background:#fff;font-size:15px;line-height:1.4;position:relative}
.hdr{height:52px;border-bottom:1.5px solid #111;display:flex;align-items:center;padding:0 20px;gap:18px}
.logo{font-weight:800;font-size:17px;letter-spacing:-.3px}
.place{font-weight:600;font-size:14px;color:#111;padding-left:16px;border-left:1.5px solid #ccc}
.search{border:1.5px solid #111;border-radius:999px;padding:7px 16px;width:300px;color:#6b6b6b;font-size:14px}
.hlink{font-weight:600;font-size:14px;text-decoration:underline;text-underline-offset:3px}
.chip{border:1.5px solid #111;border-radius:999px;height:32px;padding:0 12px;font-weight:600;font-size:13px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;background:#fff}
.chip.on{background:#111;color:#fff}
.muted{color:#6b6b6b}
.ph{background:#e4e4e4;display:flex;align-items:center;justify-content:center;color:#6b6b6b;font-weight:700;position:relative;overflow:hidden}
.ph::after{content:'';position:absolute;inset:0;background:linear-gradient(to top right,transparent calc(50% - .5px),#d0d0d0,transparent calc(50% + .5px)),linear-gradient(to top left,transparent calc(50% - .5px),#d0d0d0,transparent calc(50% + .5px))}
.ph span{position:relative;z-index:1;background:#e4e4e4;padding:0 4px}
.example{position:absolute;right:10px;bottom:8px;font-size:10px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;border:1px dashed #999;color:#6b6b6b;padding:2px 6px;border-radius:4px;background:#fff;z-index:50}
.seg{display:inline-flex;gap:2px;vertical-align:middle}.seg i{width:12px;height:14px;border:1.5px solid #111;border-radius:2px;display:block}.seg i.f{background:#111}
.focus{outline:3px solid #111;outline-offset:2px;box-shadow:0 0 0 2px #fff}
.btn{display:inline-flex;align-items:center;justify-content:center;height:40px;padding:0 16px;border-radius:999px;font-weight:700;font-size:14px;border:1.5px solid #111;background:#fff}
.btn.pri{background:#111;color:#fff}
.card{background:#fff;border:1.5px solid #111;border-radius:14px}
.lnk{text-decoration:underline;text-underline-offset:3px;font-weight:600}
.ttl{font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:#6b6b6b}
.h2{font-size:20px;font-weight:800;letter-spacing:-.3px}
"""
def page(body, extra=''): return f"<html><head><meta charset='utf-8'>{FONT}<style>{CSS}{extra}</style></head><body>{body}</body></html>"
def header(): return """<div class='hdr'><div class='logo'>close to nature</div><div class='place'>Kerala</div><div style='flex:1'></div>
<div class='search'>Search animals or parks</div><div class='hlink'>How we score</div></div>"""
def seg(n): return "<span class='seg' aria-hidden='true'>" + ''.join(f"<i class='{'f' if i<n else ''}'></i>" for i in range(10)) + "</span>"
EX = "<div class='example'>Example data</div>"

# ---------------- map ----------------
K = math.cos(math.radians(10.5))
def projector(W, H, bounds, pad=14):
    lon0, lon1, lat0, lat1 = bounds
    s = min((W-2*pad)/((lon1-lon0)*K), (H-2*pad)/(lat1-lat0))
    ox = (W-(lon1-lon0)*K*s)/2; oy = (H-(lat1-lat0)*s)/2
    return (lambda lon, lat: (round(ox+(lon-lon0)*K*s,1), round(oy+(lat1-lat)*s,1))), s
STATE = (74.80, 77.50, 8.10, 12.85)
def outline(P, s):
    eps = 0.01 if s < 300 else 0.004
    d = ''
    for r in big:
        r = [tuple(p) for p in r]
        far = max(range(len(r)), key=lambda i:(r[i][0]-r[0][0])**2+(r[i][1]-r[0][1])**2)
        pts = dp(r[:far+1], eps)[:-1] + dp(r[far:], eps)
        if len(pts) < 4: continue
        d += 'M' + ' L'.join(f'{x},{y}' for x,y in (P(*p) for p in pts)) + 'Z '
    return d
def pin(x, y, label, r=18, solid=False, ring=False, op=1, name=None, badge=None, flip=False, focus=False):
    cx, cy = x, y-r-9
    s = f"<g opacity='{op}'>"
    if ring: s += f"<circle cx='{cx}' cy='{cy}' r='{r+7}' fill='none' stroke='#111' stroke-width='1.5' stroke-dasharray='4 3'/>"
    if focus: s += f"<circle cx='{cx}' cy='{cy}' r='{r+6}' fill='none' stroke='#111' stroke-width='3'/>"
    s += f"<path d='M{x-7},{cy+r-3} L{x},{y} L{x+7},{cy+r-3} Z' fill='#111'/>"
    s += f"<circle cx='{cx}' cy='{cy}' r='{r}' fill='#e4e4e4' stroke='#111' stroke-width='{4 if solid else 2.5}'/>"
    s += f"<text x='{cx}' y='{cy+4}' text-anchor='middle' font-size='11' font-weight='800' fill='#6b6b6b' font-family='Inter,Arial'>{label}</text>"
    if badge is not None:
        bw = 14 + 7*len(str(badge)); bx = cx + r - 8; by = cy - r - 6
        fill, tc = ('#111','#fff') if solid else ('#fff','#111')
        s += f"<rect x='{bx}' y='{by}' width='{bw}' height='20' rx='10' fill='{fill}' stroke='#111' stroke-width='1.5'/><text x='{bx+bw/2}' y='{by+14}' text-anchor='middle' fill='{tc}' font-size='12' font-weight='800' font-family='Inter,Arial'>{badge}</text>"
    if name:
        w = 14 + len(name)*6.9
        lx = cx - r - 8 - w if flip else cx + r + 8
        s += f"<rect x='{lx}' y='{cy-12}' width='{w}' height='24' rx='12' fill='#111'/><text x='{lx+w/2}' y='{cy+4}' text-anchor='middle' fill='#fff' font-size='12' font-weight='700' font-family='Inter,Arial'>{name}</text>"
    return s + "</g>"
def dot(x, y, op=1, focus=False, name=None):
    s = f"<g opacity='{op}'>"
    if focus: s += f"<circle cx='{x}' cy='{y}' r='12' fill='none' stroke='#111' stroke-width='3'/>"
    s += f"<circle cx='{x}' cy='{y}' r='6' fill='#111' stroke='#fff' stroke-width='2'/>"
    if name:
        w = 14 + len(name)*6.9
        s += f"<rect x='{x+12}' y='{y-12}' width='{w}' height='24' rx='12' fill='#111'/><text x='{x+12+w/2}' y='{y+4}' text-anchor='middle' fill='#fff' font-size='12' font-weight='700' font-family='Inter,Arial'>{name}</text>"
    return s + "</g>"

def kmap(W, H, bounds=STATE, priority=(), selected=None, animal=None, fade=False, labels=(), r=18, flip=(), no_parks=False, extra='', you=None, focus_park=None):
    P, s = projector(W, H, bounds)
    out = f"<svg width='{W}' height='{H}' viewBox='0 0 {W} {H}' xmlns='http://www.w3.org/2000/svg' style='display:block'><rect width='{W}' height='{H}' fill='#fff'/>"
    if bounds == STATE:
        for t,lon,lat in [('Arabian Sea',75.25,9.4),('Tamil Nadu',77.35,11.2),('Karnataka',75.9,12.65)]:
            x,y = P(lon,lat); out += f"<text x='{x}' y='{y}' font-size='12' fill='#8a8a8a' font-style='italic' font-family='Inter,Arial' text-anchor='middle'>{t}</text>"
    out += f"<path d='{outline(P,s)}' fill='#f4f4f4' stroke='#111' stroke-width='1.5' stroke-linejoin='round'/>"
    if no_parks: return out + extra + '</svg>'
    animal_parks = A(animal)[4] if animal else []
    ranked = sorted(PARKS, key=lambda k: (0 if k in animal_parks else 1, 0 if k==selected else 1, -PARKS[k][3]))
    placed, items = [], []
    for k in ranked:
        name, lon, lat, n, top = PARKS[k]
        x, y = P(lon, lat)
        if not (0 < x < W and 0 < y < H): continue
        cx, cy = x, y-r-9
        ok = all(math.hypot(cx-a, cy-b) >= 2*r+8 for a,b in placed)
        items.append((k, x, y, ok))
        if ok: placed.append((cx, cy))
    pins, dots = '', ''
    for k, x, y, ok in items:
        name, lon, lat, n, top = PARKS[k]
        dim = 0.4 if (fade and k not in animal_parks and k != selected) else 1
        lbl = name.split(' ')[0] if k in labels or k == selected else None
        if k == selected: lbl = name
        if ok:
            pins += pin(x, y, ini(animal) if (animal and k in animal_parks) else top, r=r, solid=(k==selected), ring=(animal is not None and k in animal_parks),
                        op=dim, badge=None if (animal and k in animal_parks) else n, name=lbl, flip=(k in flip), focus=(k==focus_park))
        else:
            dots += dot(x, y, op=dim, focus=(k==focus_park), name=lbl)
    if you:
        x,y = P(*you); extra += f"<circle cx='{x}' cy='{y}' r='9' fill='#111' stroke='#fff' stroke-width='3'/><text x='{x+14}' y='{y+5}' font-size='13' font-weight='800' font-family='Inter,Arial'>You</text>"
    return out + dots + pins + extra + '</svg>'

def map_ui(W, extra=''):
    b = lambda t, aria='': f"<div style='width:40px;height:40px;border:1.5px solid #111;background:#fff;border-radius:10px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:18px'>{t}</div>"
    return f"""<div style='position:absolute;right:14px;bottom:30px;display:flex;flex-direction:column;gap:6px'>{b('+')}{b('&#8722;')}{b('&#9678;')}{b('&#10530;')}</div>
<div style='position:absolute;left:14px;bottom:30px' class='chip'>Map key</div>
<div style='position:absolute;left:14px;bottom:8px;font-size:10px' class='muted'>&#169; OpenStreetMap contributors, Protomaps</div>{extra}"""

# ---------------- list ----------------
def tile(a, focus=False, w=186):
    n, g, risk, spot, parks = a
    f = 'outline:3px solid #111;outline-offset:3px;' if focus else ''
    return f"""<div style='width:{w}px;border:1.5px solid #d0d0d0;border-radius:12px;overflow:hidden;background:#fff;{f}'>
<div class='ph' style='height:{int(w*0.62)}px;font-size:11px'><span>photo</span></div>
<div style='padding:8px 10px 10px'><div style='font-weight:700;font-size:16px;line-height:1.25'>{n}</div>
<div style='font-size:13px;font-weight:600;margin-top:4px'>{spot_word(spot)} &#183; {risk_word(risk)}</div>
<div class='muted' style='font-size:13px;margin-top:2px'>Lives in {len(parks)} park{'s' if len(parks)>1 else ''}</div></div></div>"""
def list_head(scope=None, chips_on='All', counts=(100,30,45,15,10), note=None):
    title = scope or f'{counts[0]} animals in Kerala'
    ch = ''.join(f"<span class='chip {'on' if l==chips_on else ''}'>{l} {c}</span>" if l!='All' else f"<span class='chip {'on' if l==chips_on else ''}'>All</span>"
                 for l,c in zip(['All','Mammals','Birds','Reptiles','Amphibians'], counts))
    return f"""<div style='display:flex;align-items:center;gap:10px'><div style='font-size:19px;font-weight:800'>{title}</div>{note or ''}</div>
<div style='display:flex;gap:6px;margin-top:10px;align-items:center'>{ch}<div style='flex:1'></div><span class='chip' style='border-color:#bbb'>Easiest to spot &#9662;</span></div>"""
def grid(animals, focus=None, top=14, rows_h=None):
    t = ''.join(tile(a, focus=(a[0]==focus)) for a in animals)
    return f"<div style='display:grid;grid-template-columns:repeat(3,186px);gap:14px;margin-top:{top}px'>{t}</div>"
SORTED = sorted(ANIMALS, key=lambda a: -a[3])

def home(mapsvg, listhtml, overlay='', mapextra=''):
    return page(header() + f"""<div style='display:flex;height:668px'>
<div style='width:640px;position:relative;border-right:1.5px solid #111;overflow:hidden'>{mapsvg}{map_ui(640, mapextra)}</div>
<div style='width:640px;padding:18px 22px;overflow:hidden;position:relative'>{listhtml}</div></div>{overlay}{EX}""")

def save(name, html):
    open(os.path.join(OUT, name + '.html'), 'w').write(html)
