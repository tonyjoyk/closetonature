from common import *
OUT = os.path.join(os.path.dirname(__file__), '..', 'wireframes'); os.makedirs(OUT, exist_ok=True)
COUNTS = {'Periyar':38,'Thattekad':31,'Silent Valley':29,'Parambikulam':33,'Eravikulam':14,'Wayanad':27,'Chinnar':18,'Aralam':15,'Athirappilly':21,'Neyyar':9,'Shendurney':12,'Chulannur':6,'Peechi':8,'Kumarakom':11,'Mangalavanam':5,'Kadalundi':7}
TOP = {'Periyar':'AE','Thattekad':'SF','Silent Valley':'LM','Parambikulam':'BT','Eravikulam':'NT','Wayanad':'AE','Chinnar':'GS','Aralam':'KC','Athirappilly':'GH','Neyyar':'MC','Shendurney':'LM','Chulannur':'IP','Peechi':'IP','Kumarakom':'DA','Mangalavanam':'NH','Kadalundi':'GT'}

def badge(x, y, n, dim=False):
    op = '0.22' if dim else '1'
    w = 12 + 7 * len(str(n))
    return f"<g opacity='{op}'><rect x='{x}' y='{y}' width='{w}' height='18' rx='9' fill='#111' stroke='#fff' stroke-width='2'/><text x='{x+w/2}' y='{y+13}' text-anchor='middle' fill='#fff' font-size='10.5' font-weight='800' font-family='Inter,Arial'>+{n}</text></g>"

def park_pins(P, dim=False, only=None, r=15):
    s = ''
    for a, (lon, lat) in AREAS.items():
        if only and a not in only: continue
        x, y = P(lon, lat)
        s += marker(x, y, TOP[a], 'dim' if dim else 'default', r=r)
        s += badge(x + r - 4, y - 2 * r - 16, COUNTS[a] - 1, dim)
    return s

def tile(a, w=190, h=104, state=''):
    n, sci, cl, risk, spot, tr, areas = a
    border = '3px solid #111' if state == 'hover' else '1.5px solid #d0d0d0'
    lift = 'transform:translateY(-3px);box-shadow:4px 4px 0 #111;' if state == 'hover' else ''
    return f"""<div style='width:{w}px;border:{border};border-radius:12px;overflow:hidden;background:#fff;{lift}'>
<div class='ph' style='height:{h}px;font-size:11px'><span>photo</span></div>
<div style='padding:8px 10px 10px'><div style='font-weight:700;font-size:13px'>{n}</div>
<div class='muted' style='font-style:italic;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'>{sci}</div>
<div style='display:flex;gap:10px;margin-top:6px;font-size:11px;font-weight:600'><span>Spot {spot}/10</span><span class='muted'>Risk {risk}/10</span></div></div></div>"""

def row(a, state=''):
    n, sci, cl, risk, spot, tr, areas = a
    bg = 'background:#f1f1f1;outline:2.5px solid #111;' if state == 'hover' else ''
    return f"""<div style='display:flex;align-items:center;gap:12px;padding:8px 10px;border-bottom:1px solid #e6e6e6;border-radius:8px;{bg}'>
<div class='ph' style='width:52px;height:52px;border-radius:10px;font-size:10px;flex:none'><span>{initials(n)}</span></div>
<div style='flex:1;min-width:0'><div style='font-weight:700'>{n}</div><div class='muted' style='font-style:italic;font-size:11px'>{sci}</div></div>
<div style='text-align:right;font-size:11px;font-weight:600;line-height:1.6'><div>Spot {spot}/10</div><div class='muted'>Risk {risk}/10</div></div></div>"""

def list_controls(count='112 animals in Kerala'):
    return f"""<div style='display:flex;align-items:baseline;justify-content:space-between'><div style='font-size:18px;font-weight:800'>{count}</div><div class='muted' style='font-size:11px'>Updates as you move the map</div></div>
<div style='display:flex;gap:6px;margin-top:10px;flex-wrap:wrap'><span class='chip on'>All</span><span class='chip'>Mammals 31</span><span class='chip'>Birds 48</span><span class='chip'>Reptiles 19</span><span class='chip'>Amphibians 14</span>
<div style='flex:1'></div><span class='chip ghost'>Sort: Easiest to spot &#9662;</span></div>"""

def sort_animals():
    return sorted(ANIMALS, key=lambda a: -a[4])

# ---------- W1: Home A 50/50 grid ----------
def home_a(hover=None, fname='w01_home_a'):
    W, H = 640, 668
    svg, P = kerala_svg(W, H)
    if hover:
        a = [x for x in ANIMALS if x[0] == hover][0]
        svg += park_pins(P, dim=True)
        for ar in a[6]:
            x, y = P(*AREAS[ar]); svg += marker(x, y, initials(hover), 'hover', r=17, name=ar)
    else:
        svg += park_pins(P)
    svg += '</svg>'
    tiles = ''.join(tile(a, state='hover' if a[0] == hover else '') for a in sort_animals()[:9])
    notes = ''
    if hover:
        notes = """<div class='note' style='left:980px;top:150px'><b>1</b>Hover a tile: its markers grow and show the park name. Everything else fades to 20%.</div>
<div class='note' style='left:330px;top:70px'><b>2</b>Hover a marker: the matching tile gets an outline. List scrolls only if the tile is off-screen.</div>
<div class='note' style='left:330px;top:560px'><b>3</b>Move or zoom the map: list shows only animals in view, with a Reset chip.</div>"""
    body = header() + f"""<div style='display:flex;height:668px'>
<div style='width:640px;position:relative;border-right:1.5px solid #111'>{svg}{map_controls(W,H)}</div>
<div style='width:640px;padding:18px 20px;overflow:hidden'>{list_controls()}
<div style='display:grid;grid-template-columns:repeat(3,190px);gap:14px;margin-top:16px'>{tiles}</div></div></div>{notes}
<div class='example'>Example data</div>"""
    if hover:
        body = body.replace(f"<div style='width:190px;border:3px", f"<div style='width:190px;border:3px", 1)
    open(f'{OUT}/{fname}.html', 'w').write(page(body))

# ---------- W2: Home B 60/40 rows ----------
def home_b():
    W, H = 768, 668
    svg, P = kerala_svg(W, H); svg += park_pins(P) + '</svg>'
    rows = ''.join(row(a) for a in sort_animals()[:10])
    body = header() + f"""<div style='display:flex;height:668px'>
<div style='width:768px;position:relative;border-right:1.5px solid #111'>{svg}{map_controls(W,H)}</div>
<div style='width:512px;padding:18px 18px;overflow:hidden'>{list_controls().replace("<div style='flex:1'></div><span class='chip ghost'>Sort: Easiest to spot &#9662;</span>","")}
<div style='margin-top:6px' class='muted'>Sort: Easiest to spot &#9662;</div><div style='margin-top:8px'>{rows}</div></div></div><div class='example'>Example data</div>"""
    open(f'{OUT}/w02_home_b.html', 'w').write(page(body))

# ---------- W3: Home C full map + floating list ----------
def home_c():
    W, H = 1280, 668
    svg, P = kerala_svg(W, H, pad=20); svg += park_pins(P) + '</svg>'
    rows = ''.join(row(a) for a in sort_animals()[:7])
    body = header() + f"""<div style='position:relative;height:668px'>{svg}{map_controls(W,H).replace('right:14px','right:450px')}
<div style='position:absolute;right:20px;top:20px;width:410px;height:628px;background:#fff;border:1.5px solid #111;border-radius:16px;padding:16px;overflow:hidden;box-shadow:6px 6px 0 #111'>
<div style='display:flex;justify-content:space-between;align-items:center'><div style='font-size:17px;font-weight:800'>112 animals in Kerala</div><span class='chip ghost'>Hide list</span></div>
<div style='display:flex;gap:5px;margin-top:10px;flex-wrap:wrap'><span class='chip on'>All</span><span class='chip'>Mammals</span><span class='chip'>Birds</span><span class='chip'>Reptiles</span><span class='chip'>Amphibians</span></div>
<div style='margin-top:10px'>{rows}</div></div></div><div class='example' style='right:450px'>Example data</div>"""
    open(f'{OUT}/w03_home_c.html', 'w').write(page(body))

if __name__ == "__main__":
    home_a(); home_b(); home_c(); home_a(hover="Asian elephant", fname="w06_linking")
print('done')
