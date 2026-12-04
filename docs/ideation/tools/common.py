import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from keralamap import make

AREAS = {
 'Aralam': (75.86, 11.98), 'Wayanad': (76.25, 11.70), 'Silent Valley': (76.45, 11.08),
 'Kadalundi': (75.83, 11.13), 'Chulannur': (76.53, 10.73), 'Peechi': (76.36, 10.55),
 'Parambikulam': (76.78, 10.42), 'Athirappilly': (76.60, 10.29), 'Chinnar': (77.21, 10.33),
 'Eravikulam': (77.06, 10.19), 'Thattekad': (76.70, 10.13), 'Mangalavanam': (76.27, 9.99),
 'Kumarakom': (76.43, 9.62), 'Periyar': (77.16, 9.47), 'Shendurney': (77.12, 8.88),
 'Neyyar': (77.15, 8.55),
}
# name, sci, class, risk(1-10), spot(1-10), trend(-2..2 or None), areas  -- EXAMPLE VALUES ONLY
ANIMALS = [
 ('Great hornbill','Buceros bicornis','Bird',6,4,-1,['Thattekad','Athirappilly','Parambikulam','Periyar']),
 ('Nilgiri tahr','Nilgiritragus hylocrius','Mammal',7,9,1,['Eravikulam']),
 ('Asian elephant','Elephas maximus','Mammal',8,7,-1,['Periyar','Wayanad','Parambikulam','Chinnar','Aralam']),
 ('Gaur','Bos gaurus','Mammal',6,8,0,['Periyar','Wayanad','Parambikulam','Eravikulam']),
 ('Bengal tiger','Panthera tigris','Mammal',7,2,1,['Periyar','Parambikulam','Wayanad']),
 ('Lion-tailed macaque','Macaca silenus','Mammal',8,5,-1,['Silent Valley','Parambikulam','Periyar','Shendurney']),
 ('Malabar giant squirrel','Ratufa indica','Mammal',1,7,0,['Thattekad','Periyar','Wayanad','Silent Valley']),
 ('Nilgiri langur','Semnopithecus johnii','Mammal',6,6,-1,['Eravikulam','Silent Valley','Periyar']),
 ('Malabar grey hornbill','Ocyceros griseus','Bird',1,7,0,['Thattekad','Silent Valley','Periyar','Athirappilly']),
 ('Indian peafowl','Pavo cristatus','Bird',1,9,2,['Chulannur','Chinnar','Peechi']),
 ('Sri Lanka frogmouth','Batrachostomus moniliger','Bird',1,3,0,['Thattekad']),
 ('Malabar trogon','Harpactes fasciatus','Bird',2,4,-1,['Thattekad','Periyar']),
 ('King cobra','Ophiophagus hannah','Reptile',6,2,-1,['Aralam','Thattekad','Silent Valley']),
 ('Mugger crocodile','Crocodylus palustris','Reptile',5,5,0,['Neyyar','Parambikulam','Chinnar']),
 ('Malabar pit viper','Craspedocephalus malabaricus','Reptile',1,3,None,['Eravikulam','Silent Valley']),
 ('Purple frog','Nasikabatrachus sahyadrensis','Amphibian',8,1,None,['Periyar']),
 ('Malabar gliding frog','Rhacophorus malabaricus','Amphibian',1,4,None,['Wayanad','Silent Valley']),
]
def initials(n):
    w = n.replace('-', ' ').split()
    return (w[0][0] + w[-1][0]).upper() if len(w) > 1 else n[:2].upper()

FONT = "<link href='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap' rel='stylesheet'>"
CSS = """
*{box-sizing:border-box;margin:0;padding:0}
body{width:1280px;height:720px;overflow:hidden;font-family:Inter,Arial,sans-serif;color:#111;background:#fff;font-size:13px;line-height:1.35}
.hdr{height:52px;border-bottom:1.5px solid #111;display:flex;align-items:center;padding:0 20px;gap:16px}
.logo{font-weight:800;font-size:16px;letter-spacing:-.3px}
.logo small{font-weight:500;color:#777;font-size:12px;margin-left:6px}
.chip{border:1.5px solid #111;border-radius:999px;padding:4px 10px;font-weight:600;font-size:12px;display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
.chip.on{background:#111;color:#fff}
.chip.ghost{border-color:#bbb;color:#555}
.muted{color:#6b6b6b}
.ph{background:#e4e4e4;display:flex;align-items:center;justify-content:center;color:#8a8a8a;font-weight:700;position:relative;overflow:hidden}
.ph::after{content:'';position:absolute;inset:0;background:linear-gradient(to top right,transparent calc(50% - .5px),#cfcfcf,transparent calc(50% + .5px)),linear-gradient(to top left,transparent calc(50% - .5px),#cfcfcf,transparent calc(50% + .5px))}
.ph span{position:relative;z-index:1;background:#e4e4e4;padding:0 4px}
.example{position:absolute;right:12px;bottom:10px;font-size:10px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;border:1px dashed #999;color:#777;padding:2px 6px;border-radius:4px;background:#fff}
.note{position:absolute;background:#fff;border:2px solid #111;border-radius:10px;padding:8px 10px;font-size:12px;font-weight:600;box-shadow:4px 4px 0 #111;max-width:230px;z-index:20}
.note b{display:inline-flex;width:20px;height:20px;border-radius:50%;background:#111;color:#fff;align-items:center;justify-content:center;font-size:11px;margin-right:6px}
.num{display:inline-flex;width:22px;height:22px;border-radius:50%;background:#111;color:#fff;align-items:center;justify-content:center;font-size:11px;font-weight:800;position:absolute;z-index:21;box-shadow:0 0 0 3px #fff}
.seg{display:inline-flex;gap:2px;vertical-align:middle}
.seg i{width:9px;height:12px;border:1.5px solid #111;border-radius:2px;display:block}
.seg i.f{background:#111}
a{color:#111}
"""
def page(body, extra_css=''):
    return f"<html><head><meta charset='utf-8'>{FONT}<style>{CSS}{extra_css}</style></head><body>{body}</body></html>"

def header(right=''):
    return f"""<div class='hdr'><div class='logo'>close to nature</div>
<span class='chip'>Kerala &#9662;</span>
<div style='flex:1'></div>
<div style='border:1.5px solid #111;border-radius:999px;padding:6px 14px;width:260px;color:#888'>Search animals or places</div>{right}</div>"""

def seg(n, total=10):
    return "<span class='seg'>" + ''.join(f"<i class='{'f' if i < n else ''}'></i>" for i in range(total)) + "</span>"

def trend_txt(t):
    if t is None: return 'Not enough data'
    return {2:'+2 Rising fast',1:'+1 Rising',0:'0 Stable',-1:'-1 Falling',-2:'-2 Falling fast'}[t]

def marker(x, y, label, state='default', r=17, pointer='bottom', name=None):
    """SVG marker: circle photo with pointer; tip sits on (x,y)."""
    op = '0.22' if state == 'dim' else '1'
    if state in ('hover', 'selected'): r = int(r * 1.35)
    sw = 4 if state in ('hover', 'selected') else 2.5
    if pointer == 'bottom':
        cx, cy = x, y - r - 9
        tri = f"M{x-7},{cy+r-3} L{x},{y} L{x+7},{cy+r-3} Z"
    else:  # side pointer: arrow on left side, tip at (x,y)
        cx, cy = x + r + 9, y
        tri = f"M{cx-r+3},{y-7} L{x},{y} L{cx-r+3},{y+7} Z"
    s = f"<g opacity='{op}'>"
    if state == 'selected':
        s += f"<circle cx='{cx}' cy='{cy}' r='{r+7}' fill='none' stroke='#111' stroke-width='1.5' stroke-dasharray='3 3'/>"
    s += f"<path d='{tri}' fill='#111'/>"
    s += f"<circle cx='{cx}' cy='{cy}' r='{r}' fill='#e4e4e4' stroke='#111' stroke-width='{sw}'/>"
    s += f"<text x='{cx}' y='{cy+4}' text-anchor='middle' font-size='{11 if r<20 else 13}' font-weight='800' fill='#666' font-family='Inter,Arial'>{label}</text>"
    if name and state in ('hover', 'selected'):
        w = 9 + len(name) * 6.6
        s += f"<rect x='{cx+r+6}' y='{cy-12}' width='{w}' height='24' rx='12' fill='#111'/><text x='{cx+r+6+w/2}' y='{cy+4}' text-anchor='middle' fill='#fff' font-size='12' font-weight='700' font-family='Inter,Arial'>{name}</text>"
    return s + "</g>"

def cluster(x, y, n, r=16, label=None, dim=False):
    op = '0.22' if dim else '1'
    s = f"<g opacity='{op}'><circle cx='{x}' cy='{y}' r='{r}' fill='#111'/><text x='{x}' y='{y+4}' text-anchor='middle' fill='#fff' font-size='12' font-weight='800' font-family='Inter,Arial'>{n}</text>"
    if label:
        s += f"<text x='{x+r+5}' y='{y+4}' font-size='11' font-weight='700' fill='#111' font-family='Inter,Arial'>{label}</text>"
    return s + "</g>"

def kerala_svg(W, H, inner='', labels=True, pad=14, fill='#f4f4f4'):
    d, P = make(W, H, pad=pad)
    s = f"<svg width='{W}' height='{H}' viewBox='0 0 {W} {H}' xmlns='http://www.w3.org/2000/svg' style='display:block'>"
    s += f"<rect width='{W}' height='{H}' fill='#fff'/>"
    if labels:
        ax, ay = P(75.25, 9.4); s += f"<text x='{ax}' y='{ay}' font-size='12' fill='#9a9a9a' font-style='italic' font-family='Inter,Arial' text-anchor='middle'>Arabian Sea</text>"
        tx, ty = P(77.35, 11.2); s += f"<text x='{tx}' y='{ty}' font-size='11' fill='#9a9a9a' font-family='Inter,Arial' text-anchor='middle'>Tamil Nadu</text>"
        kx, ky = P(75.9, 12.65); s += f"<text x='{kx}' y='{ky}' font-size='11' fill='#9a9a9a' font-family='Inter,Arial' text-anchor='middle'>Karnataka</text>"
    s += f"<path d='{d}' fill='{fill}' stroke='#111' stroke-width='1.5' stroke-linejoin='round'/>"
    return s, P

def map_controls(W, H):
    return f"""<div style='position:absolute;right:14px;bottom:14px;display:flex;flex-direction:column;gap:6px'>
<div style='width:32px;height:32px;border:1.5px solid #111;background:#fff;border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:16px'>+</div>
<div style='width:32px;height:32px;border:1.5px solid #111;background:#fff;border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:16px'>&#8722;</div>
<div style='width:32px;height:32px;border:1.5px solid #111;background:#fff;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:14px'>&#9678;</div></div>"""
