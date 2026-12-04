"""Themed versions of the final screens (S02 browse, S05 animal open) and a brand-sheet layout.
Reuses the example data, map projection and Kerala outline from docs/design/tools/final.py.
Layout and content match the final black-and-white screens; only brand, colour and small touches change.
All animal data is EXAMPLE DATA for layout only."""
import os, sys, math
sys.dont_write_bytecode = True  # keep other folders free of __pycache__
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'tools'))
from final import PARKS, ANIMALS, A, ini, spot_word, risk_word, SORTED, projector, outline, STATE  # noqa: E402

OUT = os.path.join(HERE, '..', 'concepts'); os.makedirs(OUT, exist_ok=True)

# ---------------- contrast ----------------
def _lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
def lum(h):
    h = h.lstrip('#'); r, g, b = (int(h[i:i+2], 16) for i in (0, 2, 4))
    return 0.2126*_lin(r) + 0.7152*_lin(g) + 0.0722*_lin(b)
def cr(a, b):
    la, lb = lum(a), lum(b); hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)

# ---------------- base css ----------------
BASE = """*{box-sizing:border-box;margin:0;padding:0}
body{width:1280px;height:720px;overflow:hidden;font-family:var(--fb);color:var(--ink);background:var(--bg);font-size:15px;line-height:1.4;position:relative}
.hf{font-family:var(--fh)}
.hdr{height:52px;border-bottom:1.5px solid var(--hline);display:flex;align-items:center;padding:0 20px;gap:18px;background:var(--hbg);position:relative;z-index:3}
.place{font-weight:600;font-size:14px;padding-left:16px;border-left:1.5px solid var(--line)}
.search{border:1.5px solid var(--ctrl);border-radius:999px;padding:7px 16px;width:300px;color:var(--muted);font-size:14px;background:var(--surface)}
.hlink{font-weight:600;font-size:14px;text-decoration:underline;text-underline-offset:3px;color:var(--link)}
.chip{border:1.5px solid var(--ctrl);border-radius:var(--rchip);height:32px;padding:0 12px;font-weight:600;font-size:13px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;background:var(--surface);color:var(--ink)}
.chip.on{background:var(--primary);color:var(--onp);border-color:var(--primary)}
.chip.soft{border-color:var(--line)}
.muted{color:var(--muted)}
.ph{background:#e2e2e2;display:flex;align-items:center;justify-content:center;color:#595959;font-weight:700;position:relative;overflow:hidden;font-family:var(--fb)}
.ph::after{content:'';position:absolute;inset:0;background:linear-gradient(to top right,transparent calc(50% - .5px),#cfcfcf,transparent calc(50% + .5px)),linear-gradient(to top left,transparent calc(50% - .5px),#cfcfcf,transparent calc(50% + .5px))}
.ph span{position:relative;z-index:1;background:#e2e2e2;padding:0 4px}
.example{position:absolute;right:10px;bottom:8px;font-size:10px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;border:1px dashed var(--muted);color:var(--muted);padding:2px 6px;border-radius:4px;background:var(--surface);z-index:50;font-family:var(--fb)}
.seg{display:inline-flex;gap:2px;vertical-align:middle}.seg i{width:12px;height:14px;border:1.5px solid var(--segc);border-radius:var(--rseg);display:block}.seg i.f{background:var(--segc)}
.btn{display:inline-flex;align-items:center;justify-content:center;height:40px;padding:0 16px;border-radius:var(--rbtn);font-weight:700;font-size:14px;border:1.5px solid var(--ctrl);background:var(--surface);color:var(--ink);white-space:nowrap}
.btn.pri{background:var(--primary);color:var(--onp);border-color:var(--primary)}
.lnk{text-decoration:underline;text-underline-offset:3px;font-weight:600;color:var(--link)}
.ttl{font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--muted);font-family:var(--fl)}
.h2{font-family:var(--fh);font-size:20px;font-weight:var(--hw);letter-spacing:var(--hls)}
.ctl{width:40px;height:40px;border:1.5px solid var(--ctrl);background:var(--surface);border-radius:var(--rbtn2);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:18px;color:var(--ink)}
"""
DEFAULT_VARS = dict(bg='#fff', surface='#fff', hbg='#fff', ink='#111', muted='#6b6b6b', line='#d0d0d0', hline='#111', ctrl='#111',
                    primary='#111', onp='#fff', link='#111', segc='#111', tint='#f2f2f2', cardline='#111', tileline='#d0d0d0',
                    fh='Inter', fb='Inter', fl='Inter', hw='800', hls='-.3px', rchip='999px', rbtn='999px', rbtn2='10px', rseg='2px',
                    rtile='12px', rcard='12px', rphoto='14px')

def css_vars(T):
    v = dict(DEFAULT_VARS); v.update(T.get('vars', {}))
    out = ':root{'
    for k, val in v.items():
        if k in ('fh', 'fb', 'fl'): val = f"'{val}',system-ui,sans-serif"
        out += f'--{k}:{val};'
    return out + '}'

def page(T, body, extra=''):
    return (f"<!doctype html><html lang='en-IN'><head><meta charset='utf-8'><meta name='viewport' content='width=1280'>"
            f"<title>{T['name']}</title>"
            f"<link href='https://fonts.googleapis.com/css2?{T['gf']}&display=swap' rel='stylesheet'>"
            f"<style>{css_vars(T)}{BASE}{T.get('css','')}{extra}</style></head><body>{body}</body></html>")

def V(T, k):
    v = dict(DEFAULT_VARS); v.update(T.get('vars', {})); return v[k]

EX = "<div class='example'>Example data</div>"

def header(T):
    mid = T.get('header_mid', '')
    return f"""<div class='hdr'>{T['logo'](T)}<div class='place'>Kerala</div>{mid}<div style='flex:1'></div>
<div class='search'>Search animals or parks</div><div class='hlink'>How we score</div></div>"""

def seg(n):
    return "<span class='seg' aria-hidden='true'>" + ''.join(f"<i class='{'f' if i<n else ''}'></i>" for i in range(10)) + "</span>"

# ---------------- map ----------------
def pin(T, x, y, label, r=18, solid=False, ring=False, op=1, name=None, badge=None, flip=False):
    M = T['map']; fb = V(T, 'fb')
    st = M.get('pin', '#111'); cx, cy = x, y-r-9
    s = f"<g opacity='{op}'>"
    if ring: s += f"<circle cx='{cx}' cy='{cy}' r='{r+7}' fill='none' stroke='{M.get('ring', st)}' stroke-width='2' stroke-dasharray='4 3'/>"
    if M.get('pin_style') == 'stamp':
        s += f"<circle cx='{cx}' cy='{cy}' r='{r+3.5}' fill='{M.get('stamp_bg', '#fff')}' stroke='{st}' stroke-width='1.2' stroke-dasharray='1.6 2.4'/>"
    if M.get('pin_style') == 'glow':
        s += f"<circle cx='{cx}' cy='{cy}' r='{r+5}' fill='{M.get('glow', '#fff')}' opacity='.18'/>"
    if M.get('halo'):
        hw = M.get('halo_w', 3)
        s += f"<circle cx='{cx}' cy='{cy}' r='{r+hw}' fill='{M['halo']}'/><path d='M{x-7},{cy+r-3} L{x},{y} L{x+7},{cy+r-3} Z' fill='{M['halo']}' stroke='{M['halo']}' stroke-width='{2*hw}' stroke-linejoin='round'/>"
        if ring: s += f"<circle cx='{cx}' cy='{cy}' r='{r+7}' fill='none' stroke='{M['halo']}' stroke-width='5'/><circle cx='{cx}' cy='{cy}' r='{r+7}' fill='none' stroke='{M.get('ring', st)}' stroke-width='2' stroke-dasharray='4 3'/>"
    s += f"<path d='M{x-7},{cy+r-3} L{x},{y} L{x+7},{cy+r-3} Z' fill='{st}'/>"
    s += f"<circle cx='{cx}' cy='{cy}' r='{r}' fill='#e2e2e2' stroke='{st}' stroke-width='{4 if solid else 2.5}'/>"
    s += f"<text x='{cx}' y='{cy+4}' text-anchor='middle' font-size='11' font-weight='800' fill='#595959' font-family='{fb}'>{label}</text>"
    if badge is not None:
        bw = 14 + 7*len(str(badge)); bx = cx + r - 8; by = cy - r - 6
        fill, tc = (M.get('badge_on', st), M.get('badge_on_t', '#fff')) if solid else (M.get('badge_bg', '#fff'), M.get('badge_t', '#111'))
        s += (f"<rect x='{bx}' y='{by}' width='{bw}' height='20' rx='10' fill='{fill}' stroke='{st}' stroke-width='1.5'/>"
              f"<text x='{bx+bw/2}' y='{by+14}' text-anchor='middle' fill='{tc}' font-size='12' font-weight='800' font-family='{fb}'>{badge}</text>")
    if name:
        s += M.get('label', default_label)(T, cx, cy, r, name, flip)
    return s + "</g>"

def default_label(T, cx, cy, r, name, flip):
    M = T['map']; fb = V(T, 'fb')
    w = 16 + len(name)*7.0
    lx = cx - r - 8 - w if flip else cx + r + 8
    return (f"<rect x='{lx}' y='{cy-12}' width='{w}' height='24' rx='12' fill='{M.get('label_bg', '#111')}' stroke='{M.get('label_line', 'none')}'/>"
            f"<text x='{lx+w/2}' y='{cy+4}' text-anchor='middle' fill='{M.get('label_t', '#fff')}' font-size='12' font-weight='700' font-family='{fb}'>{name}</text>")

def dot(T, x, y, op=1):
    M = T['map']
    return f"<g opacity='{op}'><circle cx='{x}' cy='{y}' r='{M.get('dot_r', 6)}' fill='{M.get('dot', M.get('pin', '#111'))}' stroke='{M.get('dot_ring', '#fff')}' stroke-width='{M.get('dot_ring_w', 2)}'/></g>"

def halo_attr(M):
    return f" paint-order='stroke' stroke='{M['text_halo']}' stroke-width='3.5' stroke-linejoin='round'" if M.get('text_halo') else ''

def kmap(T, W, H, animal=None, fade=False, labels=(), r=18, flip=()):
    M = T['map']; fb = V(T, 'fb')
    P, s = projector(W, H, STATE)
    path = outline(P, s); cid = f'land{W}'
    out = (f"<svg width='{W}' height='{H}' viewBox='0 0 {W} {H}' xmlns='http://www.w3.org/2000/svg' style='display:block'>"
           f"<defs><clipPath id='{cid}'><path d='{path}'/></clipPath>{M.get('defs','')}</defs><rect width='{W}' height='{H}' fill='{M['sea']}'/>")
    if M.get('raster'): out += f"<image href='{M['raster'](W, H)}' x='0' y='0' width='{W}' height='{H}' preserveAspectRatio='none'/>"
    if M.get('under'): out += M['under'](P, s, W, H)
    for t, lon, lat in [('Arabian Sea', 75.25, 9.4), ('Tamil Nadu', 77.35, 11.2), ('Karnataka', 75.9, 12.65)]:
        x, y = P(lon, lat)
        out += f"<text x='{x}' y='{y}' font-size='12' fill='{M.get('maplabel', '#767676')}' font-style='italic' font-family='{fb}' text-anchor='middle'{halo_attr(M)}>{t}</text>"
    if M.get('land'): out += f"<path d='{path}' fill='{M['land']}' stroke='none'/>"
    if M.get('onland'): out += f"<g clip-path='url(#{cid})'>{M['onland'](P, s, W, H)}</g>"
    out += f"<path d='{path}' fill='none' stroke='{M['coast']}' stroke-width='{M.get('coast_w', 1.5)}' stroke-linejoin='round'/>"
    animal_parks = A(animal)[4] if animal else []
    ranked = sorted(PARKS, key=lambda k: (0 if k in animal_parks else 1, -PARKS[k][3]))
    placed, items = [], []
    for k in ranked:
        name, lon, lat, n, top = PARKS[k]
        x, y = P(lon, lat)
        if not (0 < x < W and 0 < y < H): continue
        cx, cy = x, y-r-9
        ok = all(math.hypot(cx-a, cy-b) >= 2*r+8 for a, b in placed)
        items.append((k, x, y, ok))
        if ok: placed.append((cx, cy))
    pins, dots = '', ''
    fo = M.get('fade', 0.4)
    for k, x, y, ok in items:
        name, lon, lat, n, top = PARKS[k]
        dim = fo if (fade and k not in animal_parks) else 1
        lbl = name.split(' ')[0] if k in labels else None
        if ok:
            pins += pin(T, x, y, ini(animal) if (animal and k in animal_parks) else top, r=r, ring=(animal is not None and k in animal_parks),
                        op=dim, badge=None if (animal and k in animal_parks) else n, name=lbl, flip=(k in flip))
        else:
            dots += dot(T, x, y, op=dim)
    over = M['over'](P, s, W, H) if M.get('over') else ''
    return out + dots + pins + over + '</svg>'

def map_ui(T):
    return f"""<div style='position:absolute;right:14px;bottom:30px;display:flex;flex-direction:column;gap:6px'><div class='ctl'>+</div><div class='ctl'>&#8722;</div><div class='ctl'>&#9678;</div><div class='ctl'>&#10530;</div></div>
<div style='position:absolute;left:14px;bottom:30px' class='chip'>Map key</div>
<div style='position:absolute;left:14px;bottom:8px;font-size:10px;{T.get('credit_css','')}' class='muted'>{T.get('credit', '&#169; OpenStreetMap contributors, Protomaps')}</div>"""

# ---------------- S02 browse ----------------
def tile(T, a, w=186, i=0):
    n, g, risk, spot, parks = a
    ph = f"<div class='ph' style='height:{int(w*0.62)}px;font-size:11px'><span>photo</span>{T.get('tile_photo', lambda T,a,i:'')(T,a,i)}</div>"
    if T.get('tile_frame'): ph = T['tile_frame'](T, ph)
    return f"""<div class='tile' style='width:{w}px;border:1.5px solid var(--tileline);border-radius:var(--rtile);overflow:hidden;background:var(--surface)'>
{ph}<div style='padding:8px 10px 10px'><div class='hf' style='font-weight:var(--hw);font-size:16px;line-height:1.25;letter-spacing:var(--hls)'>{n}</div>
<div style='font-size:13px;font-weight:600;margin-top:4px'>{spot_word(spot)} &#183; {risk_word(risk)}</div>
<div class='muted' style='font-size:13px;margin-top:2px'>Lives in {len(parks)} park{'s' if len(parks)>1 else ''}</div></div></div>"""

def list_head(T):
    counts = (100, 30, 45, 15, 10)
    ch = ''.join(f"<span class='chip{' on' if l=='All' else ''}'>{l}{'' if l=='All' else ' '+str(c)}</span>"
                 for l, c in zip(['All', 'Mammals', 'Birds', 'Reptiles', 'Amphibians'], counts))
    return f"""<div style='display:flex;align-items:center;gap:10px'><div class='h2' style='font-size:19px'>100 animals in Kerala</div></div>
<div style='display:flex;gap:6px;margin-top:10px;align-items:center'>{ch}<div style='flex:1'></div><span class='chip soft'>Easiest to spot &#9662;</span></div>"""

def s02(T):
    m = kmap(T, 640, 668, labels=('Periyar',))
    grid = ''.join(tile(T, a, i=i) for i, a in enumerate(SORTED[:9]))
    body = header(T) + f"""<div style='display:flex;height:668px'>
<div style='width:640px;position:relative;border-right:1.5px solid var(--hline);overflow:hidden;background:{T['map']['sea']}'>{m}{map_ui(T)}{T.get('map_html','')}</div>
<div style='width:640px;padding:18px 22px;overflow:hidden;position:relative;background:var(--bg)'>{list_head(T)}
<div style='display:grid;grid-template-columns:repeat(3,186px);gap:14px;margin-top:14px'>{grid}</div>{T.get('list_html','')}</div></div>{T.get('screen_html','')}{EX}"""
    return page(T, body)

# ---------------- S05 animal open ----------------
def score_card(label, word, num, bar, link, src=None):
    return f"""<div style='flex:1;border:1.5px solid var(--cardline);border-radius:var(--rcard);padding:10px 12px;position:relative;background:var(--surface)'>
<div style='display:flex;justify-content:space-between;align-items:center'><span class='ttl'>{label}</span><span style='width:22px;height:22px;border:1.5px solid var(--ctrl);border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;flex:none'>i</span></div>
<div class='hf' style='font-size:20px;font-weight:var(--hw);margin-top:4px;line-height:1.2;letter-spacing:var(--hls)'>{word}</div>
<div style='display:flex;align-items:center;gap:8px;margin-top:4px;font-size:14px;font-weight:600'>{num}{bar}</div>
<div style='font-size:13px;margin-top:6px' class='lnk'>{link}</div>{f"<div class='muted' style='font-size:12px;margin-top:4px'>{src}</div>" if src else ''}</div>"""

def secbar():
    return """<div style='display:flex;gap:18px;margin-top:10px;font-size:13px;font-weight:700;border-bottom:1.5px solid var(--line);padding-bottom:6px'><span style='border-bottom:2.5px solid var(--primary);padding-bottom:5px;color:var(--ink)'>Overview</span><span class='muted'>Where</span><span class='muted'>How to spot</span><span class='muted'>Trend</span><span class='muted'>Relatives</span></div>"""

def panel(T, animal='Great hornbill'):
    n, g, risk, spot, parks = A(animal)
    cards = f"""<div style='display:flex;gap:10px'>
{score_card('Chance of spotting', spot_word(spot), f'{spot}/10', seg(spot), '(how?)')}
{score_card('Risk of extinction', risk_word(risk), f'{risk}/10', seg(risk), 'What this means', 'IUCN Red List, worldwide')}
{score_card('Population trend', 'Falling', '&#8722;1', '', '(see trend)', 'India-wide')}</div>"""
    best = f"""<div style='margin-top:12px;padding:10px 12px;background:var(--tint);border-radius:10px;display:flex;justify-content:space-between;align-items:center;position:relative'>
<span style='display:flex;align-items:center;gap:8px'>{T.get('best_icon','')}<span><b>Best chance:</b> Thattekad, November to April, 6 to 9 am.</span></span><span class='lnk' style='font-size:13px'>Show on map</span></div>"""
    wi = T.get('where_icon', lambda i: '')
    where = ''.join(f"<div style='display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--line)'><span style='font-weight:600'>{PARKS[p][0]}</span><span class='muted' style='font-size:13px;display:flex;align-items:center;gap:5px'>{wi(i)}{'Seen often' if i<2 else 'Seen sometimes'} &#183; <span class='lnk'>Show on map</span></span></div>" for i, p in enumerate(parks))
    photo = f"""<div class='ph' style='height:230px;border-radius:var(--rphoto);font-size:12px'><span>1 photo (colour)</span></div>
<div style='display:flex;justify-content:space-between;font-size:12px;margin-top:6px' class='muted'><span>Photo: [photographer], CC BY-SA 4.0 &#8599;</span><span class='lnk'>More photos on Wikipedia &#8599;</span></div>"""
    if T.get('photo_frame'): photo = T['photo_frame'](T, photo)
    return f"""<div style='padding:16px 22px'>{photo}
<div style='display:flex;align-items:center;gap:10px;margin-top:10px'><div class='hf' style='font-size:27px;font-weight:var(--hw);letter-spacing:-.5px;text-decoration:underline;text-underline-offset:5px;text-decoration-thickness:2px;text-decoration-color:var(--primary)'>{n}</div><span style='font-size:18px'>&#8599;</span><div style='flex:1'></div><span class='chip'>Copy link</span>{"<span class='chip' style='width:40px;justify-content:center;font-size:18px;padding:0'>&#8943;</span>" if T.get('s05_menu') else ''}</div>
{secbar()}<div style='margin-top:12px'>{cards}</div>{best}
<div style='margin-top:14px;display:flex;align-items:center;gap:10px;position:relative' class='h2'>Where in Kerala{T.get('where_head','')}</div>{where}</div>"""

def sidebar(T, sel):
    rows = ''.join(f"<div style='display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:8px;{'background:var(--primary);color:var(--onp);' if a[0]==sel else ''}'><div class='ph' style='width:40px;height:40px;border-radius:50%;flex:none;font-size:10px'><span>{ini(a[0])}</span></div><div style='font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'>{a[0]}</div>{T.get('side_mark', lambda a: '')(a)}</div>" for a in SORTED[:13])
    return f"""<div style='padding:12px 8px'><div class='hf' style='font-weight:var(--hw);padding:0 6px;letter-spacing:var(--hls)'>100 animals in Kerala</div>
<div style='display:flex;gap:4px;padding:8px 6px 8px'><span class='chip on' style='height:28px'>All</span><span class='chip' style='height:28px'>Easiest &#9662;</span></div>{rows}</div>"""

def s05(T, animal='Great hornbill'):
    m = kmap(T, 420, 668, animal=animal, fade=True, labels=(A(animal)[4][0],), r=15)
    body = header(T) + f"""<div style='display:flex;height:668px'>
<div style='width:420px;position:relative;border-right:1.5px solid var(--hline);overflow:hidden;background:{T['map']['sea']}'>{m}{map_ui(T)}{T.get('map_html','')}</div>
<div style='width:240px;border-right:1.5px solid var(--hline);overflow:hidden;background:var(--side, var(--bg))'>{sidebar(T, animal)}</div>
<div style='width:620px;position:relative;overflow:hidden;background:var(--surface)'>
<div style='position:absolute;right:18px;top:14px;z-index:5' class='btn'>Close &#10005;</div>{panel(T, animal)}{T.get('panel_html','')}</div></div>{T.get('screen_html','')}{EX}"""
    return page(T, body)

# ---------------- brand sheet ----------------
SHEET_CSS = """
.sh{position:absolute;inset:0;padding:18px 22px}
.top{display:flex;align-items:baseline;gap:14px;height:44px}
.num{font-family:var(--fl);font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--muted)}
.cname{font-family:var(--fh);font-size:26px;font-weight:var(--hw);letter-spacing:var(--hls)}
.idea{font-size:14px;color:var(--muted)}
.gridsh{display:grid;grid-template-columns:392px 432px 392px;grid-template-rows:310px 310px;gap:12px;margin-top:6px}
.cell{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:14px 16px;overflow:hidden;position:relative}
.lab{font-family:var(--fl);font-size:10.5px;font-weight:700;letter-spacing:.7px;text-transform:uppercase;color:var(--muted);margin-bottom:8px}
.sw{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.swc{border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--surface)}
.swc .c{height:52px;display:flex;align-items:flex-end;padding:4px 7px;font-size:11px;font-weight:700}
.swc .t{padding:5px 7px 6px;font-size:10.5px;line-height:1.3}
.swc .t b{font-size:11.5px}
.pass{display:inline-block;font-size:9.5px;font-weight:700;border:1px solid currentColor;border-radius:4px;padding:0 4px;margin-top:2px}
"""
def swatch(hexv, role, use, fg=None, bg=None, deco=False):
    if deco:
        badge = "<span class='pass'>Decoration only</span>"
        txt = ''
    else:
        c = cr(fg, bg)
        grade = 'AA' if c >= 4.5 else ('AA large' if c >= 3 else 'Fails')
        badge = f"<span class='pass'>{c:.1f}:1 {grade}</span>"
        txt = ''
    tcol = '#fff' if cr(hexv, '#ffffff') >= cr(hexv, '#111111') else '#111'
    return f"""<div class='swc'><div class='c' style='background:{hexv};color:{tcol}'>{hexv.upper()}</div><div class='t'><b>{role}</b><br>{use}<br>{badge}</div></div>"""

def sheet(T):
    S = T['sheet']
    pal = ''.join(swatch(*p[:3], **p[3]) for p in T['palette'])
    pins = f"""<svg width='336' height='78' viewBox='0 0 336 78' style='display:block'>
{pin(T, 26, 70, 'GA', badge=38)}{pin(T, 96, 70, 'GH', ring=True)}{pin(T, 160, 70, 'MG', name='Periyar')}{dot(T, 322, 52)}</svg>"""
    body = f"""<div class='sh'>
<div class='top'><span class='num'>Concept {T['n']} of 6 &#183; brand sheet</span><span class='cname'>{T['name']}</span><span class='idea'>{T['idea']}</span></div>
<div class='gridsh'>
<div class='cell'><div class='lab'>Name lockup and mark</div>{S['lockup']}</div>
<div class='cell'><div class='lab'>Palette, with text contrast checked (WCAG AA is 4.5:1)</div><div class='sw'>{pal}</div></div>
<div class='cell'><div class='lab'>Signature playful element</div>{S['signature']}</div>
<div class='cell'><div class='lab'>Voice, three sample lines</div>{S['copy']}
<div style='margin-top:12px;padding-top:10px;border-top:1px solid var(--line);font-size:13px;line-height:1.45'><b>Where it plays:</b> {S['play']}<br><b>Never:</b> {S['never']}</div></div>
<div class='cell'><div class='lab'>Type</div>{S['type']}</div>
<div class='cell'><div class='lab'>Map pin, park dot, buttons and chips</div>
<div style='background:{T['map']['land']};border:1px solid var(--line);border-radius:10px;padding:6px 10px 2px'>{pins}</div>
<div style='display:flex;justify-content:space-between;font-size:11px;margin:4px 2px 0' class='muted'><span>Park with total</span><span>Animal's park</span><span>Selected</span><span>Small park</span></div>
<div style='display:flex;gap:8px;margin-top:12px;flex-wrap:wrap'><span class='btn pri'>Use my location</span><span class='btn'>Not now</span><span class='btn' style='padding:0 12px'>Close &#10005;</span></div>
<div style='display:flex;gap:6px;margin-top:10px;flex-wrap:wrap'><span class='chip on'>All</span><span class='chip'>Birds 45</span><span class='chip'>Copy link</span><span class='chip soft'>Easiest to spot &#9662;</span></div>
</div></div></div>"""
    return page(T, body, SHEET_CSS + T.get('sheet_css', ''))

def type_block(T, head_name, body_name, head_w, extra=''):
    return f"""<div class='hf' style='font-size:34px;font-weight:var(--hw);letter-spacing:var(--hls);line-height:1.05'>{T.get('type_sample','Great hornbill')}</div>
<div class='muted' style='font-size:12px;margin-top:4px'>Headings: {head_name} {head_w}. Panel name 27 px, section 20 px, tile name 16 px.</div>
<div style='font-size:15px;margin-top:12px;line-height:1.45'>Best chance: Thattekad, November to April, 6 to 9 am. Listen for loud, whooshing wingbeats.</div>
<div class='muted' style='font-size:12px;margin-top:4px'>Body: {body_name} 400 and 600. Body 15 px, small text 13 px, labels 11 px.</div>{extra}"""

def write(T):
    slug = f"c{T['n']}-{T['slug']}"
    open(os.path.join(OUT, slug + '-sheet.html'), 'w').write(sheet(T))
    open(os.path.join(OUT, slug + '-screen.html'), 'w').write(s02(T) if T['screen'] == 's02' else s05(T))
    return [os.path.join(OUT, slug + '-sheet.html'), os.path.join(OUT, slug + '-screen.html')]

# ---------------- decoration helpers ----------------
def wobble_ring(cx, cy, r, seed, wob=0.16, n=72, sx=1.0, sy=1.0):
    pts = []
    for i in range(n):
        t = 2*math.pi*i/n
        rr = r*(1 + wob*math.sin(3*t+seed)*0.6 + wob*0.4*math.sin(5*t+seed*1.7) + wob*0.3*math.cos(2*t+seed*0.5))
        pts.append((cx + rr*math.cos(t)*sx, cy + rr*math.sin(t)*sy))
    return 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + 'Z'

def contour_field(W, H, blobs, stroke, gap=16, sw=1, start=-40, amp=8, freq=0.011):
    """Flowing near-horizontal lines that bend around blob centres (cx, cy, R)."""
    out = ''
    y0 = start
    i = 0
    while y0 < H + 40:
        pts = []
        for xi in range(-10, W + 20, 8):
            x, y = xi, y0 + amp*math.sin(xi*freq + i*0.35)
            for (bx, by, R) in blobs:
                d = math.hypot(x-bx, y-by)
                if d < R*1.9:
                    push = (R*1.9 - d) * 0.55
                    if d > 0.01:
                        x += (x-bx)/d*push*0.25; y += (y-by)/d*push
            pts.append((x, y))
        out += f"<path d='M{' L'.join(f'{x:.1f},{y:.1f}' for x, y in pts)}' fill='none' stroke='{stroke}' stroke-width='{sw}'/>"
        y0 += gap; i += 1
    return out
