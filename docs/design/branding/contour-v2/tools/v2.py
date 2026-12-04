"""Contour, round 2: four relief-map variations, a character sheet and a logo sheet.
Run: python3 v2.py  -> writes ../*.html.  All animal data is EXAMPLE DATA."""
import sys; sys.dont_write_bytecode = True
import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, '..', '..', 'tools'))
import relief                                                        # noqa: E402
from kit import page, s02, s05, kmap, pin, dot, swatch, SHEET_CSS, V, cr, wobble_ring   # noqa: E402

OUT = os.path.join(HERE, '..')
INK, PAPER, LAGOON, PALE, SLATE = '#1E2B2F', '#F6F4EE', '#2C6683', '#E2EDF2', '#5B6568'
GF = 'family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Instrument+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500'

# =====================================================================
# Characters
# =====================================================================
CROW, CROW2, NAPE, BEAK = '#262C2F', '#3A4245', '#8E989C', '#3B4448'
ELE, EAR, FROG = '#B3BCC0', '#C8D0D3', '#DCEBD3'

def binoculars(x, y, s=1, c=LAGOON):
    return f"""<g transform='translate({x},{y}) scale({s})'><rect x='0' y='-1' width='13' height='7' rx='2.5' fill='{c}' stroke='{INK}' stroke-width='1.4'/>
<rect x='2' y='5.5' width='13' height='7' rx='2.5' fill='{c}' stroke='{INK}' stroke-width='1.4'/><rect x='12' y='-2' width='4' height='9' rx='1.5' fill='{PALE}' stroke='{INK}' stroke-width='1.3'/>
<rect x='14' y='4.5' width='4' height='9' rx='1.5' fill='{PALE}' stroke='{INK}' stroke-width='1.3'/></g>"""

def kaaka(x, y, s=1, pose='binoc', flip=False):
    """House crow, facing right. Box about 64 x 56, origin at the body centre."""
    f = -1 if flip else 1
    body = f"""<path d='M-18,14 L-33,25 L-27,11 Z' fill='{CROW}'/>
<path d='M-20,6 Q-22,-8 -6,-10 Q8,-10 10,4 Q10,20 -6,22 Q-18,22 -20,6 Z' fill='{CROW}'/>
<path d='M-6,22 L-8,29 M1,22 L2,29' stroke='{CROW}' stroke-width='2.2' stroke-linecap='round'/>
<ellipse cx='-1' cy='-8' rx='11' ry='8' fill='{NAPE}'/><circle cx='5' cy='-16' r='10' fill='{CROW}'/>"""
    eye = f"<circle cx='8' cy='-18' r='2.4' fill='#fff'/><circle cx='8.7' cy='-18' r='1.2' fill='{CROW}'/>"
    if pose == 'binoc':
        extra = (f"<path d='M12,-11 L22,-8 L12,-6 Z' fill='{BEAK}'/>" + binoculars(9, -23, 1)
                 + f"<path d='M-15,2 Q-2,-6 11,-10 L13,-5 Q0,4 -13,9 Z' fill='{CROW2}'/>")
        eye = ''
    elif pose == 'letter':
        extra = (f"<path d='M13,-19 L24,-15 L13,-12 Z' fill='{BEAK}'/><g transform='rotate(-8 30 -14)'><rect x='21' y='-21' width='18' height='12' rx='1.5' fill='#fff' stroke='{INK}' stroke-width='1.4'/>"
                 f"<path d='M21,-21 L30,-14 L39,-21' fill='none' stroke='{INK}' stroke-width='1.3'/></g><path d='M-16,0 Q-6,-4 4,6 Q-6,12 -16,8 Z' fill='{CROW2}'/>")
    else:
        extra = f"<path d='M13,-19 L25,-15 L13,-12 Z' fill='{BEAK}'/><path d='M-16,0 Q-6,-4 4,6 Q-6,12 -16,8 Z' fill='{CROW2}'/>"
    return f"<g transform='translate({x},{y}) scale({s*f},{s})'>{body}{extra}{eye}</g>"

def kaaka_head(x, y, s=1, binoc=True):
    """Head only with binoculars (logo mark)."""
    b = binoculars(9, -23, 1) if binoc else ''
    return f"""<g transform='translate({x},{y}) scale({s})'><ellipse cx='-3' cy='-4' rx='14' ry='10' fill='{NAPE}'/><circle cx='5' cy='-16' r='11' fill='{CROW}'/>
<path d='M13,-11 L23,-8 L13,-5 Z' fill='{BEAK}'/>{b}{'' if binoc else f"<circle cx='9' cy='-18' r='2.4' fill='#fff'/>"}</g>"""

def aana(x, y, s=1, pose='front', sign=None):
    """Elephant calf, front view. Origin at the head centre."""
    eyes = (f"<path d='M-8,-8 q3,2.5 6,0 M2,-8 q3,2.5 6,0' fill='none' stroke='{INK}' stroke-width='1.6' stroke-linecap='round'/>" if pose == 'sleep'
            else f"<circle cx='-5' cy='-8' r='2' fill='{INK}'/><circle cx='5' cy='-8' r='2' fill='{INK}'/><circle cx='-4.4' cy='-8.6' r='.7' fill='#fff'/><circle cx='5.6' cy='-8.6' r='.7' fill='#fff'/>")
    if pose == 'sign':
        trunk = "M0,2 Q2,-2 12,-10 Q18,-16 18,-26"
    elif pose == 'sleep':
        trunk = "M-3,6 Q-6,16 -16,19 Q-24,20 -26,15"
    else:
        trunk = "M0,2 Q-1,16 4,20 Q9,22 9,16"
    body = '' if pose == 'peek' else f"""<rect x='-15' y='4' width='30' height='24' rx='10' fill='{ELE}' stroke='{INK}' stroke-width='1.6'/>
<rect x='-12' y='22' width='8' height='9' rx='3' fill='{ELE}' stroke='{INK}' stroke-width='1.6'/><rect x='4' y='22' width='8' height='9' rx='3' fill='{ELE}' stroke='{INK}' stroke-width='1.6'/>"""
    if pose == 'sleep':
        body = f"<ellipse cx='4' cy='16' rx='26' ry='11' fill='{ELE}' stroke='{INK}' stroke-width='1.6'/>"
    sg = ''
    if pose == 'sign' and sign:
        w = 12 + len(sign)*5.6
        sg = (f"<line x1='18' y1='-24' x2='18' y2='-38' stroke='{INK}' stroke-width='1.6'/><rect x='{18-w/2}' y='-56' width='{w}' height='19' rx='4' fill='#fff' stroke='{INK}' stroke-width='1.5'/>"
              f"<text x='18' y='-43' text-anchor='middle' font-family='Instrument Sans' font-weight='700' font-size='10' fill='{INK}'>{sign}</text>")
    zz = f"<text x='20' y='-18' font-family='Fraunces' font-size='12' font-weight='600' fill='{SLATE}'>z</text><text x='27' y='-26' font-family='Fraunces' font-size='9' font-weight='600' fill='{SLATE}'>z</text>" if pose == 'sleep' else ''
    return f"""<g transform='translate({x},{y}) scale({s})'>{body}
<ellipse cx='-17' cy='-3' rx='12' ry='14' fill='{EAR}' stroke='{INK}' stroke-width='1.6'/><ellipse cx='17' cy='-3' rx='12' ry='14' fill='{EAR}' stroke='{INK}' stroke-width='1.6'/>
<circle cx='0' cy='-5' r='15' fill='{ELE}' stroke='{INK}' stroke-width='1.6'/>
<path d='{trunk}' fill='none' stroke='{INK}' stroke-width='8.5' stroke-linecap='round'/><path d='{trunk}' fill='none' stroke='{ELE}' stroke-width='5.4' stroke-linecap='round'/>
<path d='M-6,3 q-2,4 -6,4 M6,3 q2,4 6,4' fill='none' stroke='{INK}' stroke-width='1.3' stroke-linecap='round'/>{eyes}{sg}{zz}</g>"""

def thavala(x, y, s=1, pose='sit', sign=None):
    if pose == 'peek':
        return f"""<g transform='translate({x},{y}) scale({s})'><path d='M-14,6 Q-14,-4 -6,-6 Q0,-8 6,-6 Q14,-4 14,6 Z' fill='{FROG}' stroke='{INK}' stroke-width='1.6'/>
<circle cx='-6' cy='-6' r='4.6' fill='#fff' stroke='{INK}' stroke-width='1.6'/><circle cx='6' cy='-6' r='4.6' fill='#fff' stroke='{INK}' stroke-width='1.6'/>
<circle cx='-5.4' cy='-6' r='1.9' fill='{INK}'/><circle cx='6.6' cy='-6' r='1.9' fill='{INK}'/></g>"""
    closed = pose == 'sleep'
    eyes = (f"<path d='M-9,-4 q3,2 6,0 M3,-4 q3,2 6,0' fill='none' stroke='{INK}' stroke-width='1.5' stroke-linecap='round'/>" if closed else
            f"<circle cx='-5.4' cy='-3.8' r='1.8' fill='{INK}'/><circle cx='6.6' cy='-3.8' r='1.8' fill='{INK}'/>")
    sg = ''
    if pose == 'sign' and sign:
        w = 12 + len(sign)*5.6
        sg = (f"<line x1='12' y1='4' x2='12' y2='-18' stroke='{INK}' stroke-width='1.6'/><rect x='{12-w/2}' y='-36' width='{w}' height='19' rx='4' fill='#fff' stroke='{INK}' stroke-width='1.5'/>"
              f"<text x='12' y='-23' text-anchor='middle' font-family='Instrument Sans' font-weight='700' font-size='10' fill='{INK}'>{sign}</text>")
    zz = f"<text x='14' y='-10' font-family='Fraunces' font-size='12' font-weight='600' fill='{SLATE}'>z</text><text x='21' y='-17' font-family='Fraunces' font-size='9' font-weight='600' fill='{SLATE}'>z</text>" if closed else ''
    return f"""<g transform='translate({x},{y}) scale({s})'><ellipse cx='0' cy='4' rx='13' ry='8' fill='{FROG}' stroke='{INK}' stroke-width='1.6'/>
<circle cx='-6' cy='-4' r='4.4' fill='{FROG if closed else '#fff'}' stroke='{INK}' stroke-width='1.6'/><circle cx='6' cy='-4' r='4.4' fill='{FROG if closed else '#fff'}' stroke='{INK}' stroke-width='1.6'/>
{eyes}<path d='M-4,5 Q0,8 4,5' fill='none' stroke='{INK}' stroke-width='1.3' stroke-linecap='round'/>
<path d='M-12,10 q-4,2 -7,1 M12,10 q4,2 7,1' stroke='{INK}' stroke-width='1.6' fill='none' stroke-linecap='round'/>{sg}{zz}</g>"""

def svg(w, h, inner, vb=None, style=''):
    return f"<svg width='{w}' height='{h}' viewBox='{vb or f'0 0 {w} {h}'}' style='display:block;{style}' aria-hidden='true'>{inner}</svg>"

# =====================================================================
# Logo explorations (Kaaka with binoculars)
# =====================================================================
def logo_a(px):   # head and shoulders in a pale circle
    inner = (f"<circle cx='30' cy='30' r='29' fill='{PALE}'/><clipPath id='la{px}'><circle cx='30' cy='30' r='29'/></clipPath><g clip-path='url(#la{px})'>"
             f"<ellipse cx='22' cy='62' rx='26' ry='17' fill='{CROW}'/><path d='M6,50 Q8,36 22,34 Q32,36 34,48 Z' fill='{NAPE}'/>"
             f"<circle cx='25' cy='29' r='13' fill='{CROW}'/><path d='M35,34 L51,38 L35,42 Z' fill='{BEAK}'/>{binoculars(30, 13, 1.1)}</g>")
    return svg(px, px, inner, '0 0 60 60')
def logo_b(px):   # full crow on a contour ring
    ring = ''.join(f"<path d='{wobble_ring(30, 48, r, 1.1, 0.10, sx=1.6, sy=0.45)}' fill='none' stroke='{INK}' stroke-width='1.4' opacity='{o}'/>" for r, o in ((12, 1), (17, .45)))
    return svg(px, px, f"{ring}{kaaka(31, 30, 0.72)}", '0 0 60 60')
def logo_c(px):   # crow perched on a map pin
    return svg(px, px, f"<path d='M30,57 L20,40 A14,14 0 1 1 40,40 Z' fill='{LAGOON}'/><circle cx='30' cy='30' r='6' fill='{PALE}'/>{kaaka(31, 8.5, 0.42)}", '0 0 60 60')
def logo_d(px):   # minimal: lens eyes
    return svg(px, px, f"""<rect x='1' y='1' width='58' height='58' rx='14' fill='{INK}'/><path d='M12,40 Q12,20 30,18 Q44,18 47,28 L56,33 L46,36 Q42,46 30,46 Q16,46 12,40 Z' fill='#262C2F' stroke='{NAPE}' stroke-width='1.4'/>
<circle cx='31' cy='29' r='6.5' fill='{PALE}' stroke='{LAGOON}' stroke-width='3'/><circle cx='42' cy='29' r='5' fill='{PALE}' stroke='{LAGOON}' stroke-width='3'/>""", '0 0 60 60')
LOGOS = [('A', 'Spotter in a circle', logo_a, 'Kaaka\'s head with binoculars in a pale lagoon circle. Reads clearly down to 16 px.'),
         ('B', 'Kaaka on the contour', logo_b, 'The whole crow, binoculars up, standing on a contour ring. Keeps the Contour link. Too detailed at 16 px, and the black crow disappears on dark.'),
         ('C', 'Perched on a pin', logo_c, 'Kaaka sits on a map pin, so the mark says "map". The crow is tiny at small sizes and lost on dark.'),
         ('D', 'Lens eyes', logo_d, 'Geometric: a dark crow head whose eye is a pair of lenses. Strong as an app icon, less friendly.')]
def wordmark(size=21, color=INK):
    return f"<span style=\"font-family:'Fraunces';font-weight:600;font-size:{size}px;letter-spacing:-.3px;color:{color};white-space:nowrap\">close to nature</span>"
def header_logo(T, inv=False):
    c = PAPER if inv else INK
    return f"<div style='display:flex;align-items:center;gap:8px'>{logo_a(30)}{wordmark(21, c)}</div>"

# =====================================================================
# Variations
# =====================================================================
def credit(W, H, style):
    if relief.source(style, W, H) == 'real':   # credit lines from basemaps/README.md, shortened to fit the panel
        return ('ESA WorldCover 2021 (CC BY 4.0) &#183; Elevation: Mapzen Terrain Tiles (SRTM, USGS, NOAA)' if W >= 600
                else 'ESA WorldCover 2021 (CC BY 4.0) &#183; Elevation: Mapzen (SRTM, USGS, NOAA)')
    return 'Relief: Wikimedia Commons, CC BY-SA'
CREDIT_CSS = 'background:rgba(255,255,255,.8);padding:1px 5px;border-radius:3px;color:#4A5457;white-space:nowrap'

def base_theme(n, slug, name, style, idea, **kw):
    T = dict(n=n, slug=slug, name=name, style=style, idea=idea, gf=GF, logo=header_logo, s05_menu=True, credit_css=CREDIT_CSS,
             vars=dict(bg=PAPER, surface='#FFFFFF', hbg=PAPER, ink=INK, muted=SLATE, line='#DCD7CB', hline='#BFB8A8',
                       ctrl=INK, primary=LAGOON, onp='#FFFFFF', link=INK, segc=LAGOON, tint=PALE,
                       cardline='#CFC9BB', tileline='#DCD7CB', fh='Fraunces', fb='Instrument Sans', fl='DM Mono', hw='600', hls='-.2px'),
             css=".ttl{text-transform:none;letter-spacing:0;font-weight:500;font-size:12px}.lab{text-transform:none!important;letter-spacing:0!important;font-weight:500!important;font-size:12px!important}")
    T['map'] = dict(sea='#EEF4F5', land=None, raster=lambda W, H: relief.panel(style, W, H), coast=INK, coast_w=1.1, pin=INK, halo='#FFFFFF',
                    ring=LAGOON, label_bg='#FFFFFF', label_t=INK, label_line=LAGOON, badge_bg='#FFFFFF', badge_t=INK,
                    dot=INK, dot_ring='#FFFFFF', dot_ring_w=2.5, dot_r=6, text_halo='rgba(255,255,255,.85)', maplabel='#3E4A4E')
    for k, v in kw.items():
        if k in ('vars', 'map'): T[k].update(v)
        else: T[k] = v
    return T

V1 = base_theme(1, 'full-relief', 'Full relief', 'full',
                'The relief in natural colour, framed by the light paper UI and the one lagoon blue.',
                palette=[(PAPER, 'Paper', 'Page, list, sheets', dict(fg=INK, bg=PAPER)),
                         (INK, 'Ink', 'Text, pins, coast', dict(fg=INK, bg='#FFFFFF')),
                         (LAGOON, 'Lagoon', 'Buttons, chosen chip, rings', dict(fg='#FFFFFF', bg=LAGOON)),
                         (PALE, 'Pale lagoon', 'Best-chance box, notes', dict(fg=INK, bg=PALE)),
                         (SLATE, 'Slate', 'Quiet text', dict(fg=SLATE, bg=PAPER)),
                         ('#FFFFFF', 'Halo white', 'Pin and label halos on the map', dict(fg=INK, bg='#FFFFFF'))],
                treat='Relief at full colour inside Kerala. Neighbouring states fade 60% towards paper, the sea 35%. Grey district lines removed.',
                char='None on browse. Characters appear only in the places on the character sheet.',
                best='Seeing the land at a glance: hills, rivers, backwaters.', risk='Busiest map. Faded pins (S04, S05) can sink into the hill shading.')
V2 = base_theme(2, 'muted-relief', 'Muted relief', 'muted',
                'The relief softened and half desaturated, so pins and labels lead and the land stays readable.',
                vars=dict(bg='#F7F6F2', hbg='#F7F6F2'),
                map=dict(sea='#F0F4F5', label_bg=INK, label_t='#FFFFFF', label_line='none', maplabel='#4A5457'),
                palette=[('#F7F6F2', 'Paper', 'Page, list, sheets', dict(fg=INK, bg='#F7F6F2')),
                         (INK, 'Ink', 'Text, pins, park label', dict(fg='#FFFFFF', bg=INK)),
                         (LAGOON, 'Lagoon', 'Buttons, chosen chip, rings', dict(fg='#FFFFFF', bg=LAGOON)),
                         (PALE, 'Pale lagoon', 'Best-chance box, notes', dict(fg=INK, bg=PALE)),
                         (SLATE, 'Slate', 'Quiet text', dict(fg=SLATE, bg='#F7F6F2')),
                         ('#A7B39E', 'Muted relief', 'Map only, never text', dict(deco=True))],
                treat='Kerala at half saturation, lifted 28% towards paper. Neighbours almost paper, sea a pale wash. Pins in ink with white halos.',
                char='None on browse. Characters appear only in the places on the character sheet.',
                best='Usability: pins, numbers and labels are the strongest things on the map.', risk='The land reads paler than the owner\'s reference. Rivers become quiet.')
V3 = base_theme(3, 'greenery-first', 'Flat and calm', 'flat',
                'The calmest map: flat colour areas with a soft hill shade and few details. Placeholder bands until the real land-cover map arrives.',
                vars=dict(bg='#F8F7F2', hbg='#F8F7F2'),
                map=dict(sea='#E1EDF1', coast='#3E4A4E', coast_w=1, label_bg=PALE, label_t=INK, label_line=LAGOON),
                palette=[('#F8F7F2', 'Paper', 'Page, list, sheets', dict(fg=INK, bg='#F8F7F2')),
                         (INK, 'Ink', 'Text, pins', dict(fg=INK, bg='#FFFFFF')),
                         (LAGOON, 'Lagoon', 'Buttons, chosen chip, rings', dict(fg='#FFFFFF', bg=LAGOON)),
                         (PALE, 'Pale lagoon', 'Park label, notes', dict(fg=INK, bg=PALE)),
                         (SLATE, 'Slate', 'Quiet text', dict(fg=SLATE, bg='#F8F7F2')),
                         ('#A9C79C', 'Map band', 'Map only, never text', dict(deco=True))],
                treat='Placeholder: the reference relief flattened into two bands, green for low ground and tan for high ground, with a soft hill shade.',
                char='None on browse. Characters appear only in the places on the character sheet.',
                best='Calm browsing with children; the fewest distractions behind pins.', risk='Least detail. Until the land-cover map arrives, the green shows low ground, not forest.')
FOREST, FOREST_D = '#2E5E3E', '#1F3B2A'
V4 = base_theme(4, 'bold-forest', 'Forest bold', 'bold',
                'A deep forest-green header and accent over the natural relief. Kaaka watches the list.',
                vars=dict(primary=FOREST, segc=FOREST, tint='#E3EDE2', hbg=FOREST_D, hline=FOREST_D, link=INK),
                map=dict(ring=FOREST, label_bg=FOREST, label_t='#FFFFFF', label_line='none'),
                css=".ttl{text-transform:none;letter-spacing:0;font-weight:500;font-size:12px}.lab{text-transform:none!important;letter-spacing:0!important;font-weight:500!important;font-size:12px!important}"
                    f".hdr{{color:{PAPER}}}.hdr .place{{border-color:#4F6B57}}.hdr .hlink{{color:{PAPER}}}.hdr .search{{border-color:#FFFFFF}}",
                palette=[(FOREST_D, 'Deep forest', 'Header', dict(fg=PAPER, bg=FOREST_D)),
                         (FOREST, 'Forest', 'Buttons, chosen chip, rings', dict(fg='#FFFFFF', bg=FOREST)),
                         (INK, 'Ink', 'Text, pins', dict(fg=INK, bg='#FFFFFF')),
                         ('#E3EDE2', 'Leaf wash', 'Best-chance box, notes', dict(fg=INK, bg='#E3EDE2')),
                         (PAPER, 'Paper', 'Page and list', dict(fg=SLATE, bg=PAPER)),
                         ('#EFE6D3', 'Sand', 'Neighbouring states on the map', dict(deco=True))],
                treat='Relief at full colour, slightly richer. Neighbours fade 55% towards sand. Forest-green park labels and rings.',
                char='Kaaka looks at the list from the corner by the heading. Still one character per screen, never on controls.',
                best='A brand that stands out and feels like the outdoors.', risk='The dark header pulls the eye from the map. The green accent is close to the map\'s own green.')
V4['logo'] = lambda T, inv=False: header_logo(T, inv=not inv)
V4['list_html'] = f"<svg style='position:absolute;left:236px;top:0px' width='66' height='50' viewBox='-36 -32 66 50' aria-hidden='true'>{kaaka(0, 0, 0.78, 'binoc', flip=True)}</svg>"
# When the real base maps (docs/design/branding/basemaps/) are present, these texts replace the reference-image ones.
REAL_TEXT = {
    1: dict(treat='Real base map, natural: forest in deep green with hill shading, other land in pale green, rivers in blue. Neighbouring states fade.',
            risk='Busiest map. In the Ghats, dark pins sit on dark forest, so they rely on their white halos.'),
    2: dict(treat='Real base map, muted: the same forest and hills in soft grey-green. Neighbours and sea are nearly paper.',
            risk='The forest is easy to miss at a glance. Rivers become quiet.'),
    3: dict(name='Greenery first', idea='The calmest map: forest as one flat green against pale open land, with no hill shading.',
            treat='Real base map, flat: forest in one flat green, other land pale, no hill shading and few details.',
            risk='Least detail. Without hill shading, the Western Ghats read only as forest.',
            pal5=('#9FBF95', 'Forest flat', 'Map only, never text', dict(deco=True))),
    5: dict(),
    4: dict(treat='Real base map, natural (as V1). Forest-green park labels and rings, and a deep forest header.',
            pal5=(SLATE, 'Slate', 'Quiet text', dict(fg=SLATE, bg=PAPER))),
}
RW = '16px 11px 15px 10px / 11px 16px 10px 15px'   # slightly uneven corners: a drawn-by-hand edge
V5 = base_theme(5, 'hand-drawn', 'Hand-drawn', 'hand',
                'A sketchbook field map: pen outlines, hatched forest and hand-lettered headings, with clean body text.',
                gf=GF + '&family=Patrick+Hand',
                vars=dict(bg='#FAF7EF', hbg='#FAF7EF', surface='#FFFEFA', line='#D9D1C0', hline='#3A4442', tileline='#C9BFAB', cardline='#3A4442',
                          tint='#E6EEF1', fh='Patrick Hand', hw='400', hls='0px', rtile=RW, rcard=RW, rphoto=RW,
                          rchip='18px 14px 17px 13px / 14px 18px 13px 17px', rbtn='20px 15px 19px 14px / 15px 20px 14px 19px',
                          rbtn2='12px 8px 11px 7px / 8px 12px 7px 11px', side='#F6F2E8'),
                map=dict(sea='#F7F5EF', coast='none', coast_w=0, halo_w=3.5, label_bg='#FFFEFA', label_t=INK, label_line=INK,
                         text_halo='rgba(250,247,239,.92)'),
                css=V1['css'] + """.search{border-radius:22px 16px 21px 15px / 16px 22px 15px 21px}
.h2{font-size:25px!important;line-height:1.1}
.hf[style*='font-size:27px']{font-size:33px!important}
.tile .hf,.hf[style*='font-size:20px']{font-family:'Instrument Sans',system-ui,sans-serif!important;font-weight:600!important;letter-spacing:-.2px!important}
.hf[style*='font-size:20px']{font-weight:700!important}
.hf[style*='padding:0 6px']{font-family:'Instrument Sans',system-ui,sans-serif!important;font-weight:700!important}""",
                palette=[('#FAF7EF', 'Sketch paper', 'Page, list, sheets', dict(fg=INK, bg='#FAF7EF')),
                         (INK, 'Pen ink', 'Text, pins, card edges', dict(fg=INK, bg='#FFFEFA')),
                         (LAGOON, 'Lagoon', 'Buttons, chosen chip, rings', dict(fg='#FFFFFF', bg=LAGOON)),
                         ('#E6EEF1', 'Pale lagoon', 'Best-chance box, notes', dict(fg=INK, bg='#E6EEF1')),
                         (SLATE, 'Slate', 'Quiet text', dict(fg=SLATE, bg='#FAF7EF')),
                         ('#6FA35E', 'Hatch green', 'Map forest only, never text', dict(deco=True))],
                treat='Hand-drawn base map: pen outline, hatched forest with small trees, hachures on slopes, blue rivers.',
                type_note='Headings: Patrick Hand 400 (list, section and panel titles). Tile names and score words stay in Instrument Sans.',
                char='Thavala sits on the sea on the map. All three friends and logo A share the pen-and-ink line of the map.',
                best='A warm, memorable look that families will enjoy, while the controls stay plain.',
                risk='Hatching is busy behind pins, so halos are wider (3.5 px). The hand font must stay on headings only.')
V5['map_html'] = f"<svg style='position:absolute;left:70px;top:528px' width='64' height='48' viewBox='-32 -22 64 48' aria-hidden='true'>{thavala(0, 2, 1.45, 'sit')}</svg>"
V5['char_svg'] = svg(250, 64, f"{thavala(26, 38, 1.25, 'sit')}{kaaka(92, 34, 0.72, 'binoc')}{aana(160, 34, 0.78, 'front')}<g transform='translate(204,10)'>{logo_a(44).replace('<svg ', '<svg x=\'0\' y=\'0\' ', 1)}</g>", style='flex:none')
VS = [V1, V2, V3, V4, V5]
for T in VS:
    T['credit'] = credit(640, 668, T['style'])
    if relief.source(T['style'], 640, 668) == 'real':
        R = REAL_TEXT[T['n']]
        for k in ('name', 'idea', 'treat', 'risk'):
            if k in R: T[k] = R[k]
        if 'pal5' in R: T['palette'][5] = R['pal5']

# =====================================================================
# Variation sheet
# =====================================================================
def crop_svg(svgtxt, x, y, w, h, dw, dh):
    svgtxt = re.sub(r"width='\d+' height='\d+' viewBox='0 0 \d+ \d+'", f"width='{dw}' height='{dh}' viewBox='{x} {y} {w} {h}'", svgtxt, count=1)
    return svgtxt.replace("<svg ", "<svg preserveAspectRatio='xMidYMid slice' ", 1)

def sheet(T):
    style = T['style']
    TT = dict(T); TT['map'] = dict(T['map'], fade=0)   # only the chosen animal's parks, so no pin is cut by the crop edge
    m = kmap(TT, 640, 668, animal='Great hornbill', fade=True, labels=('Thattekad',), r=18)
    crop = crop_svg(m, 280, 280, 330, 197, 360, 215)
    pal = ''.join(swatch(*p[:3], **p[3]) for p in T['palette'])
    strip = (f"<svg width='336' height='86' viewBox='0 0 336 86' style='display:block'><image href='{relief.panel(style, 640, 668, scale=1, crop=(300, 430, 336, 86), q=78)}' x='0' y='0' width='336' height='86'/>"
             f"{pin(T, 30, 76, 'GA', badge=38)}{pin(T, 104, 76, 'GH', ring=True)}{pin(T, 168, 76, 'MG', name='Periyar')}{dot(T, 316, 56)}</svg>")
    src = 'reference image, placeholder' if relief.source(style, 640, 668) == 'reference' else 'real base map'
    body = f"""<div class='sh'>
<div class='top'><span class='num'>Contour V{T['n']} of 5 &#183; brand sheet</span><span class='cname'>{T['name']}</span><span class='idea'>{T['idea']}</span></div>
<div class='gridsh'>
<div class='cell' style='padding-bottom:10px'><div class='lab'>{'Relief (reference image, placeholder)' if src.startswith('reference') else 'Base map (real data)'}</div><div style='border-radius:10px;overflow:hidden;border:1px solid var(--line)'>{crop}</div>
<div class='muted' style='font-size:12px;margin-top:6px;line-height:1.4'>{T['treat']}</div></div>
<div class='cell'><div class='lab'>Palette, with text contrast checked (WCAG AA is 4.5:1)</div><div class='sw'>{pal}</div></div>
<div class='cell'><div class='lab'>Pins, park dot, buttons and chips</div>
<div style='border:1px solid var(--line);border-radius:10px;overflow:hidden'>{strip}</div>
<div style='display:flex;justify-content:space-between;font-size:11px;margin:4px 2px 0' class='muted'><span>Park with total</span><span>Animal's park</span><span>Selected</span><span>Small park</span></div>
<div style='display:flex;gap:8px;margin-top:12px;flex-wrap:wrap'><span class='btn pri'>Use my location</span><span class='btn'>Not now</span><span class='btn' style='padding:0 12px'>Close &#10005;</span></div>
<div style='display:flex;gap:6px;margin-top:10px;flex-wrap:wrap'><span class='chip on'>All</span><span class='chip'>Birds 45</span><span class='chip'>Copy link</span><span class='chip' style='width:40px;justify-content:center;font-size:18px;padding:0'>&#8943;</span><span class='chip soft'>Easiest to spot &#9662;</span></div></div>
<div class='cell'><div class='lab'>Type</div><div class='hf' style='font-size:34px;font-weight:var(--hw);letter-spacing:-.2px;line-height:1.05'>Great hornbill</div>
<div class='muted' style='font-size:12px;margin-top:4px'>{T.get('type_note', 'Headings: Fraunces 600. Panel name 27 px, section 20 px, tile name 16 px.')}</div>
<div style='font-size:15px;margin-top:12px;line-height:1.45'>Best chance: Thattekad, November to April, 6 to 9 am. Listen for loud, whooshing wingbeats.</div>
<div class='muted' style='font-size:12px;margin-top:4px'>Body: Instrument Sans 400 and 600. Body 15 px, small text 13 px.</div>
<div style=\"font-family:'DM Mono';font-size:12px;margin-top:10px\" class='muted'>Map and card labels: DM Mono 12 px, sentence case.</div></div>
<div class='cell'><div class='lab'>Header</div>
<div style='border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:var(--hbg);display:flex;align-items:center;gap:14px'>{T['logo'](T)}<span class='place hdr-place' style='font-size:13px;{"color:"+PAPER+";border-color:#4F6B57" if T is V4 else ""}'>Kerala</span></div>
<div class='lab' style='margin-top:14px'>Characters in this variation</div>
<div style='display:flex;gap:12px;align-items:center'>{T.get('char_svg') or svg(76, 60, kaaka(36, 34, 0.8, 'binoc', flip=True) if T is V4 else thavala(38, 36, 1.3, 'peek'))}<div style='font-size:13px;line-height:1.45'>{T['char']}</div></div></div>
<div class='cell'><div class='lab'>Best for, and the risk</div>
<div style='font-size:14px;line-height:1.5'><b>Best for:</b> {T['best']}</div><div style='font-size:14px;line-height:1.5;margin-top:8px'><b>Risk:</b> {T['risk']}</div>
<div class='muted' style='font-size:12px;margin-top:12px;line-height:1.45'>Pins and dots keep a white halo on every map. The chosen animal's parks keep the dashed ring. Map credit: {T['credit']}.</div></div>
</div></div>"""
    return page(T, body, SHEET_CSS)

# =====================================================================
# Character sheet and logo sheet
# =====================================================================
SHEETT = base_theme(0, 'x', 'x', 'full', '')
def card(inner, label, w=176, h=150):
    return f"<div style='width:{w}px'><div style='height:{h - 24}px;border:1px solid var(--line);border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden'>{inner}</div><div style='font-size:12px;margin-top:5px;text-align:center' class='muted'>{label}</div></div>"

def edge_peek(inner, w=150, h=110):
    return svg(w, h, f"<clipPath id='ep{abs(hash(inner)) % 9999}'><rect x='0' y='0' width='{w}' height='{h-30}'/></clipPath><g clip-path='url(#ep{abs(hash(inner)) % 9999})'>{inner}</g><line x1='6' y1='{h-30}' x2='{w-6}' y2='{h-30}' stroke='{INK}' stroke-width='1.5'/>")

def character_sheet():
    rows = [
        ('Thavala', 'thavala', 'frog', 'Patient and calm. Waits with you.',
         [card(edge_peek(thavala(75, 82, 2.2, 'peek')), 'Peeking over an edge'),
          card(svg(150, 110, thavala(66, 78, 2.0, 'sign', 'Map key')), 'Holding a sign'),
          card(svg(150, 110, thavala(68, 70, 2.1, 'sleep')), 'Sleeping')],
         [('Map key', 'peeks over the top edge of the key card'), ('Loading', 'sleeping, with "Getting the map ready."')]),
        ('Kaaka', 'kaaka', 'crow', 'Curious and sharp-eyed. Always looking.',
         [card(svg(150, 110, kaaka(70, 62, 1.35, 'binoc')), 'Binoculars up'),
          card(svg(150, 110, kaaka(62, 62, 1.35, 'letter')), 'Carrying your note'),
          card(svg(150, 110, f"<rect x='52' y='70' width='46' height='34' rx='6' fill='#fff' stroke='{INK}' stroke-width='1.6'/><text x='75' y='95' text-anchor='middle' font-family='Fraunces' font-weight='600' font-size='22' fill='{LAGOON}'>?</text>{kaaka(74, 40, 0.95, 'sit')}"), 'Perched on a question')],
         [('No results', 'binoculars up, with "No animals or parks match."'), ('Flag sent', 'carrying the note, with "Thanks. We got your note."')]),
        ('Aana', 'aana', 'elephant calf', 'Gentle and steady. Shows the way.',
         [card(edge_peek(aana(75, 86, 1.9, 'peek')), 'Peeking over an edge'),
          card(svg(150, 110, aana(58, 76, 1.0, 'sign', 'Best on a computer')), 'Holding a sign'),
          card(svg(150, 110, aana(70, 62, 1.5, 'sleep')), 'Sleeping')],
         [('Empty states', 'peeks over the message, such as "No parks in this part of the map."'), ('Phone page', 'holds the "Best on a computer" sign')]),
    ]
    html = ''
    for name, slug, kind, trait, poses, where in rows:
        wh = ''.join(f"<div style='margin-top:6px;font-size:13.5px;line-height:1.4'><b>{a}:</b> {b}</div>" for a, b in where)
        html += f"""<div style='display:flex;gap:12px;align-items:stretch;height:178px'>
<div style='width:196px;padding-top:8px'><div class='hf' style='font-size:30px;font-weight:600;line-height:1'>{name}</div><div class='muted' style='font-size:13px;margin-top:4px'>Malayalam for {kind}</div><div style='font-size:13.5px;margin-top:10px;line-height:1.4'>{trait}</div></div>
{''.join(poses)}
<div style='flex:1;border-left:2px solid var(--line);padding:6px 0 0 16px'><div class='lab'>Appears in</div>{wh}</div></div>"""
    body = f"""<div class='sh'><div class='top'><span class='num'>Contour &#183; characters</span><span class='cname'>Thavala, Kaaka and Aana</span><span class='idea'>Three small friends. Simple shapes, two or three poses each, and they never move.</span></div>
<div style='margin-top:8px;display:flex;flex-direction:column;gap:6px'>{html}</div>
<div style='margin-top:4px;padding:9px 14px;border-radius:10px;background:{PALE};font-size:13.5px;line-height:1.4'><b>Rules:</b> at most one character on a screen (the logo does not count). Never on buttons, chips, pins, search, score cards or the animal panel. Never on an error message. Each one is drawn at 40 to 70 px and always sits next to plain words, so nothing depends on the picture.</div></div>"""
    return page(SHEETT, body, SHEET_CSS + ".lab{margin-bottom:2px!important}")

def logo_sheet():
    cols = ''
    for key, name, fn, note in LOGOS:
        tab = lambda bg, fg: f"<div style='display:flex;align-items:center;gap:6px;background:{bg};border-radius:8px 8px 0 0;padding:6px 10px;width:150px;font-size:12px;color:{fg}'>{fn(16)}<span>close to nature</span></div>"
        cols += f"""<div class='cell' style='display:flex;flex-direction:column;gap:12px;{'outline:2.5px solid '+LAGOON+';outline-offset:-2px' if key == 'A' else ''}'>
<div style='display:flex;justify-content:space-between;align-items:baseline'><span class='lab' style='margin:0'>Logo {key}</span>{"<span style='font-size:11px;font-weight:700;color:#fff;background:"+LAGOON+";border-radius:999px;padding:2px 8px'>My pick</span>" if key == 'A' else ''}</div>
<div class='hf' style='font-size:20px;font-weight:600;margin-top:-6px'>{name}</div>
<div style='display:flex;justify-content:center;padding:6px 0'>{fn(120)}</div>
<div style='border:1px solid var(--line);border-radius:10px;padding:10px;display:flex;align-items:center;gap:8px;background:{PAPER}'>{fn(30)}{wordmark(19)}</div>
<div style='border-radius:10px;padding:10px;display:flex;align-items:center;gap:8px;background:{INK}'>{fn(30)}{wordmark(19, PAPER)}</div>
<div><div class='muted' style='font-size:11px;margin-bottom:4px'>Favicon at 32 and 16 px</div><div style='display:flex;align-items:flex-end;gap:10px'>{fn(32)}{fn(16)}{tab('#E8E6E0', INK)}</div></div>
<div style='font-size:12.5px;line-height:1.4' class='muted'>{note}</div></div>"""
    body = f"""<div class='sh'><div class='top'><span class='num'>Contour &#183; logo</span><span class='cname'>Kaaka with binoculars</span><span class='idea'>Four ways to draw the mark. All use the lowercase Fraunces wordmark.</span></div>
<div style='display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:8px;height:620px'>{cols}</div></div>"""
    return page(SHEETT, body, SHEET_CSS)

# =====================================================================
if __name__ == '__main__':
    files = []
    def w(name, html):
        p = os.path.join(OUT, name); open(p, 'w').write(html); files.append(p)
    for T in VS:
        base = f"v{T['n']}-{T['slug']}"
        w(base + '-sheet.html', sheet(T))
        w(base + '-s02.html', s02(T))
    for T in (V1, V2, V5):
        T['credit'] = credit(420, 668, T['style'])
        w(f"v{T['n']}-{T['slug']}-s05.html", s05(T))
    w('characters.html', character_sheet())
    w('logo.html', logo_sheet())
    relief.fit_check(os.path.join(OUT, 'previews', 'map-fit-check.png'))
    for T in VS:
        for p in T['palette']:
            if 'fg' in p[3]: print(T['n'], p[1], f"{cr(p[3]['fg'], p[3]['bg']):.2f}")
    for f in files: print(os.path.basename(f), os.path.getsize(f)//1024, 'KB')
