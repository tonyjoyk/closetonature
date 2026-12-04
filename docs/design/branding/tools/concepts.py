"""Six branding concepts for Close to Nature. Run: python3 concepts.py
Writes ../concepts/cN-<slug>-sheet.html and cN-<slug>-screen.html."""
import sys; sys.dont_write_bytecode = True
import math
from kit import write, type_block, wobble_ring, contour_field, V, PARKS, cr

def lockup(T, mark, word, note):
    return f"""<div style='display:flex;align-items:center;gap:16px;margin-top:4px'>{mark}<div>{word}</div></div>
<div style='margin-top:16px;display:flex;flex-direction:column;gap:8px'>
<div style='border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:var(--hbg);display:flex;align-items:center;gap:14px'>{T['logo'](T)}<span class='place' style='font-size:13px'>Kerala</span></div>
<div style='border-radius:10px;padding:10px 12px;background:{T.get('inv_bg','var(--ink)')};display:flex;align-items:center;gap:14px'>{T['logo'](T, inv=True)}</div></div>
<div class='muted' style='font-size:12.5px;margin-top:10px;line-height:1.4'>{note}</div>"""

def copy_lines(lines):
    return ''.join(f"<div style='font-size:15px;line-height:1.4;padding:7px 0;border-bottom:1px dashed var(--line)'>{l}</div>" for l in lines)

def sig(svg, caption):
    return f"{svg}<div style='font-size:12.5px;line-height:1.4;margin-top:6px' class='muted'>{caption}</div>"

ALL = []

# =====================================================================
# C1 CONTOUR: contour-map field journal (Castform-like)
# =====================================================================
C1 = dict(n=1, slug='contour', name='Contour', screen='s02',
          idea='A calm field journal. Faint contour lines, one lagoon blue, and a tiny frog.',
          gf='family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Instrument+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500',
          vars=dict(bg='#F6F4EE', surface='#FFFFFF', hbg='#F6F4EE', ink='#1E2B2F', muted='#5B6568', line='#DCD7CB', hline='#BFB8A8',
                    ctrl='#1E2B2F', primary='#2C6683', onp='#FFFFFF', link='#1E2B2F', segc='#2C6683', tint='#E2EDF2',
                    cardline='#CFC9BB', tileline='#DCD7CB', fh='Fraunces', fb='Instrument Sans', fl='DM Mono', hw='600', hls='-.2px'),
          css=".ttl{text-transform:none;letter-spacing:0;font-weight:500;font-size:12px}.lab{text-transform:none!important;letter-spacing:0!important;font-weight:500!important;font-size:12px!important}")
def c1_mark(px=28, ink='#1E2B2F', fill='#FFFFFF', blue='#E2EDF2'):
    rings = ''.join(f"<path d='{wobble_ring(20, 27, r, 1.3, 0.12)}' fill='{blue if r == 5 else 'none'}' stroke='{ink}' stroke-width='1.6'/>" for r in (13, 9, 5))
    return f"""<svg width='{px}' height='{px}' viewBox='0 0 40 40' aria-hidden='true'>{rings}
<ellipse cx='20' cy='13.5' rx='9.5' ry='5.5' fill='{fill}' stroke='{ink}' stroke-width='1.6'/>
<circle cx='15' cy='8.8' r='3.4' fill='{fill}' stroke='{ink}' stroke-width='1.6'/><circle cx='25' cy='8.8' r='3.4' fill='{fill}' stroke='{ink}' stroke-width='1.6'/>
<circle cx='15.4' cy='9' r='1.4' fill='{ink}'/><circle cx='25.4' cy='9' r='1.4' fill='{ink}'/><path d='M17,15.2 Q20,17 23,15.2' fill='none' stroke='{ink}' stroke-width='1.3' stroke-linecap='round'/></svg>"""
def c1_logo(T, inv=False):
    ink = '#F6F4EE' if inv else '#1E2B2F'; fill = '#1E2B2F' if inv else '#FFFFFF'
    return f"<div style='display:flex;align-items:center;gap:8px'>{c1_mark(28, ink, fill, '#2C6683' if inv else '#E2EDF2')}<span style=\"font-family:'Fraunces';font-weight:600;font-size:21px;letter-spacing:-.3px;color:{ink}\">close to nature</span></div>"
def frog(x, y, s=1, ink='#1E2B2F'):
    return f"""<g transform='translate({x},{y}) scale({s})'><ellipse cx='0' cy='4' rx='13' ry='8' fill='#fff' stroke='{ink}' stroke-width='1.6'/>
<circle cx='-6' cy='-4' r='4.4' fill='#fff' stroke='{ink}' stroke-width='1.6'/><circle cx='6' cy='-4' r='4.4' fill='#fff' stroke='{ink}' stroke-width='1.6'/>
<circle cx='-5.4' cy='-3.8' r='1.8' fill='{ink}'/><circle cx='6.6' cy='-3.8' r='1.8' fill='{ink}'/><path d='M-4,5 Q0,8 4,5' fill='none' stroke='{ink}' stroke-width='1.3' stroke-linecap='round'/>
<path d='M-12,10 q-4,2 -7,1 M12,10 q4,2 7,1' stroke='{ink}' stroke-width='1.6' fill='none' stroke-linecap='round'/></g>"""
def c1_under(P, s, W, H):
    blobs = [(120, 430, 38), (250, 650, 26), (540, 170, 40), (590, 560, 30)] if W > 500 else [(70, 430, 30), (360, 120, 30)]
    out = contour_field(W, H, blobs, '#E0DACD', gap=17, sw=1)
    for i, (bx, by, R) in enumerate(blobs):
        for k, r in enumerate((R*0.45, R*0.8, R*1.15)):
            fill = '#E2EDF2' if (i == 0 and k == 0) else '#F6F4EE' if k == 0 else 'none'
            out += f"<path d='{wobble_ring(bx, by, r, i*1.7+k*0.3, 0.14)}' fill='{fill}' stroke='{'#9DBBCB' if i == 0 else '#D5CFC1'}' stroke-width='1'/>"
    return out
def c1_land(P, s, W, H):
    out = ''
    for j, (lon, lat, R) in enumerate([(77.06, 10.19, 70), (76.45, 11.08, 55), (77.16, 9.4, 60), (76.0, 11.8, 45), (77.15, 8.7, 40)]):
        x, y = P(lon, lat)
        for k in range(1, 6):
            out += f"<path d='{wobble_ring(x, y, R*k/5, j*2.1+k*0.4, 0.13)}' fill='none' stroke='#E6E1D5' stroke-width='1'/>"
    return out
C1['logo'] = c1_logo
C1['map'] = dict(sea='#F6F4EE', land='#FFFFFF', coast='#1E2B2F', coast_w=1.2, pin='#1E2B2F', ring='#2C6683', label_bg='#E2EDF2',
                 label_t='#1E2B2F', label_line='#2C6683', dot='#1E2B2F', maplabel='#6E7679', under=c1_under, onland=c1_land)
C1['map_html'] = f"<svg style='position:absolute;left:58px;top:560px' width='60' height='40' viewBox='-30 -14 60 40'>{frog(0, 4, 0.9)}</svg>"
C1['palette'] = [
    ('#F6F4EE', 'Paper', 'Page and map sea', dict(fg='#1E2B2F', bg='#F6F4EE')),
    ('#1E2B2F', 'Ink', 'Text, pins, outlines', dict(fg='#1E2B2F', bg='#FFFFFF')),
    ('#2C6683', 'Lagoon', 'Buttons, chosen chip', dict(fg='#FFFFFF', bg='#2C6683')),
    ('#E2EDF2', 'Pale lagoon', 'Notes, park label', dict(fg='#1E2B2F', bg='#E2EDF2')),
    ('#5B6568', 'Slate', 'Small and quiet text', dict(fg='#5B6568', bg='#F6F4EE')),
    ('#E0DACD', 'Contour', 'Lines behind the map', dict(deco=True)),
]
_c1sig = f"""<svg width='360' height='196' viewBox='0 0 360 196' style='display:block;border-radius:10px;background:#F6F4EE'>
{contour_field(360, 196, [(110, 100, 34), (285, 70, 24)], '#D8D2C4', gap=15)}
{''.join(f"<path d='{wobble_ring(110, 100, r, 0.8 + i*0.4, 0.15)}' fill='{'#E2EDF2' if i == 0 else 'none' if i else 'none'}' stroke='#9DBBCB' stroke-width='1.1'/>" for i, r in enumerate((16, 28, 40)))}
{''.join(f"<path d='{wobble_ring(285, 70, r, 2 + i*0.3, 0.15)}' fill='none' stroke='#CFC8B8' stroke-width='1.1'/>" for i, r in enumerate((10, 20, 30)))}
<g>{'' }</g>{frog(250, 158, 1.25)}
<rect x='158' y='22' width='128' height='26' rx='13' fill='#E2EDF2' stroke='#2C6683'/><text x='222' y='39' text-anchor='middle' font-family='Instrument Sans' font-size='12' font-weight='600' fill='#1E2B2F'>Thavala says hello</text></svg>"""
C1['sheet'] = dict(
    lockup=lockup(C1, c1_mark(92), "<div style=\"font-family:'Fraunces';font-size:40px;font-weight:600;letter-spacing:-.8px;line-height:1\">close to<br>nature</div>",
                  'Lowercase serif wordmark. The mark is a tiny frog peeking over three contour rings.'),
    signature=sig(_c1sig, 'Contour lines bend around soft blobs, like a hill map. Thavala the frog (Malayalam for frog) sits on a line in one empty corner.'),
    copy=copy_lines(["Look closely. 100 animals live in Kerala's hills, rivers and coast.",
                     'Great hornbills are easiest to see at Thattekad, early in the morning.',
                     'Pick a park on the map to see who lives there.']),
    play='contour lines in empty map space, and the frog in one corner of the map.',
    never='on pins, scores, buttons, chips or any text. Lines always sit behind pins, very faint.',
    type=type_block(C1, 'Fraunces', 'Instrument Sans', '600', "<div style=\"font-family:'DM Mono';font-size:12px;margin-top:10px\" class='muted'>Small labels: DM Mono 12 px, sentence case. 10.13&#176;N, 76.70&#176;E</div>"))
ALL.append(C1)

# =====================================================================
# C2 PIP: a friendly mascot guide peeking in (SigNoz / Khan-like)
# =====================================================================
C2 = dict(n=2, slug='pip', name='Pip the Guide', screen='s05',
          idea='A clean, leafy UI with one small hornbill chick who peeks in from the edges.',
          gf='family=Nunito:wght@400;600;700;800;900',
          vars=dict(bg='#FFFFFF', surface='#FFFFFF', hbg='#FFFFFF', ink='#18231E', muted='#57625C', line='#D6DED9', hline='#C5CFC9',
                    ctrl='#18231E', primary='#1B6A47', onp='#FFFFFF', link='#1B6A47', segc='#1B6A47', tint='#E8F3EC',
                    cardline='#C5CFC9', tileline='#D6DED9', fh='Nunito', fb='Nunito', fl='Nunito', hw='800', hls='-.2px',
                    rtile='16px', rcard='16px', rbtn2='12px', side='#F7FAF8'))
BEAK = '#F2A93B'
def pip_head(x, y, s=1, look=1, ink='#18231E', blink=False):
    eye = (f"<path d='M-1,-5 Q4,-1 9,-5' fill='none' stroke='{ink}' stroke-width='2' stroke-linecap='round'/>" if blink else
           f"<circle cx='4' cy='-5' r='5.5' fill='#fff' stroke='{ink}' stroke-width='2'/><circle cx='5.5' cy='-5' r='2.6' fill='{ink}'/><circle cx='6.4' cy='-6' r='.9' fill='#fff'/>")
    return f"""<g transform='translate({x},{y}) scale({s*look},{s})'>
<circle cx='0' cy='0' r='20' fill='#EDF1EE' stroke='{ink}' stroke-width='2'/>
<path d='M-14,-14 Q-18,-26 -8,-22 M-10,-17 Q-10,-30 -1,-22' fill='none' stroke='{ink}' stroke-width='2' stroke-linecap='round'/>
<path d='M13,-10 Q28,-22 40,-10 Q34,-11 28,-9 Z' fill='{BEAK}' stroke='{ink}' stroke-width='2' stroke-linejoin='round'/>
<path d='M13,-6 Q36,-8 44,10 Q30,2 15,6 Z' fill='{BEAK}' stroke='{ink}' stroke-width='2' stroke-linejoin='round'/>
{eye}<circle cx='-6' cy='6' r='3.2' fill='#F6C9B9' opacity='.8'/></g>"""
def c2_mark(px=28, inv=False):
    bg = '#FFFFFF' if inv else '#1B6A47'
    return f"<svg width='{px}' height='{px}' viewBox='0 0 60 60' aria-hidden='true'><circle cx='30' cy='30' r='29' fill='{bg}'/><clipPath id='cm{px}{inv}'><circle cx='30' cy='30' r='29'/></clipPath><g clip-path='url(#cm{px}{inv})'>{pip_head(23, 38, 0.95)}</g></svg>"
def c2_logo(T, inv=False):
    c = '#FFFFFF' if inv else '#18231E'
    return f"<div style='display:flex;align-items:center;gap:8px'>{c2_mark(30, inv)}<span style=\"font-family:'Nunito';font-weight:900;font-size:20px;letter-spacing:-.4px;color:{c}\">close to nature</span></div>"
C2['logo'] = c2_logo
C2['inv_bg'] = '#1B6A47'
C2['map'] = dict(sea='#F3F7F4', land='#FFFFFF', coast='#18231E', pin='#18231E', ring='#1B6A47', label_bg='#1B6A47', label_t='#FFFFFF', dot='#18231E')
C2['map_html'] = f"<svg style='position:absolute;left:0;top:396px' width='72' height='72' viewBox='-12 -36 72 72' aria-hidden='true'>{pip_head(0, 0, 1.2)}</svg>"
C2['where_head'] = ""
C2['palette'] = [
    ('#FFFFFF', 'White', 'Page and panels', dict(fg='#18231E', bg='#FFFFFF')),
    ('#18231E', 'Bark', 'Text, pins, outlines', dict(fg='#18231E', bg='#F3F7F4')),
    ('#1B6A47', 'Leaf', 'Buttons, links, chosen', dict(fg='#FFFFFF', bg='#1B6A47')),
    ('#E8F3EC', 'Mint', 'Best-chance box, tips', dict(fg='#18231E', bg='#E8F3EC')),
    ('#57625C', 'Moss grey', 'Quiet text', dict(fg='#57625C', bg='#FFFFFF')),
    (BEAK, 'Beak', "Pip's beak only", dict(deco=True)),
]
_c2sig = f"""<svg width='360' height='196' viewBox='0 0 360 196' style='display:block'>
<rect x='0' y='0' width='112' height='196' rx='10' fill='#F3F7F4'/><clipPath id='e1'><rect x='0' y='0' width='112' height='196' rx='10'/></clipPath>
<g clip-path='url(#e1)'>{pip_head(2, 98, 1.1)}</g><text x='56' y='184' text-anchor='middle' font-family='Nunito' font-size='11' font-weight='700' fill='#57625C'>Peeks from an edge</text>
<rect x='124' y='0' width='112' height='196' rx='10' fill='#F3F7F4'/>
<rect x='158' y='104' width='44' height='40' rx='6' fill='#fff' stroke='#18231E' stroke-width='2'/><text x='180' y='132' text-anchor='middle' font-family='Nunito' font-size='22' font-weight='900' fill='#1B6A47'>?</text>
{pip_head(176, 80, 0.9, blink=True)}<text x='180' y='184' text-anchor='middle' font-family='Nunito' font-size='11' font-weight='700' fill='#57625C'>Sits on help</text>
<rect x='248' y='0' width='112' height='196' rx='10' fill='#F3F7F4'/>{pip_head(296, 70, 0.8)}
<text x='304' y='124' text-anchor='middle' font-family='Nunito' font-size='12' font-weight='800' fill='#18231E'>No animals here.</text>
<text x='304' y='140' text-anchor='middle' font-family='Nunito' font-size='12' font-weight='600' fill='#18231E'>Try another park.</text>
<text x='304' y='184' text-anchor='middle' font-family='Nunito' font-size='11' font-weight='700' fill='#57625C'>Keeps you company</text></svg>"""
C2['sheet'] = dict(
    lockup=lockup(C2, c2_mark(92), "<div style=\"font-family:'Nunito';font-size:40px;font-weight:900;letter-spacing:-1px;line-height:1\">close to<br>nature</div>",
                  'Rounded, friendly wordmark. Pip, a great hornbill chick, Kerala\'s state bird, sits in a leaf-green circle.'),
    signature=sig(_c2sig, 'Pip peeks in at the edge of the map, sits on help, and keeps you company in empty states. At most one Pip on a screen.'),
    copy=copy_lines(['Hello. Pick an animal and we will show you where it lives.',
                     'Great hornbills are loud. You often hear their wings before you see them.',
                     'This one is hard to spot, so go early and be patient.']),
    play='edges of the map, help and empty states. One Pip per screen, never moving.',
    never='on pins, score cards, buttons or chips, or next to a hidden animal or an error message.',
    type=type_block(C2, 'Nunito', 'Nunito', '800 and 900'))
ALL.append(C2)

# =====================================================================
# C3 LOGBOOK: a spotter's logbook with gentle collecting badges (Khan-like)
# =====================================================================
C3 = dict(n=3, slug='logbook', name="Spotter's Logbook", screen='s02',
          idea='Plain and very usable, with a quiet logbook of parks visited, animals seen and badges.',
          gf='family=Lexend:wght@400;500;600;700&family=Source+Sans+3:wght@400;600;700',
          vars=dict(bg='#FFFFFF', surface='#FFFFFF', hbg='#FFFFFF', ink='#1B2030', muted='#596273', line='#DCE1EA', hline='#C9D0DC',
                    ctrl='#5F6B80', primary='#1F5CC4', onp='#FFFFFF', link='#1F5CC4', segc='#1F5CC4', tint='#EDF3FD',
                    cardline='#C9D0DC', tileline='#DCE1EA', fh='Lexend', fb='Source Sans 3', fl='Lexend', hw='600', hls='-.3px',
                    rbtn='10px', rchip='999px'))
TEAL, AMBER, PURPLE, CORAL = '#0F7F74', '#A86400', '#6E49C9', '#C2453F'
ICONS = {
    'park': "<path d='M0,-6 L5,2 L2,2 L6,7 L-6,7 L-2,2 L-5,2 Z' fill='#fff'/>",
    'eye': "<path d='M-6.5,0 Q0,-7 6.5,0 Q0,7 -6.5,0 Z' fill='#fff'/><circle r='2.4' fill='{c}'/>",
    'bird': "<path d='M-6,1 Q-2,-6 3,-3 L7,-4 L4,0 Q3,5 -3,5 Z' fill='#fff'/>",
    'drop': "<path d='M0,-7 Q6,1 0,6 Q-6,1 0,-7 Z' fill='#fff'/>",
    'sun': "<circle r='3.5' fill='#fff'/><g stroke='#fff' stroke-width='1.6' stroke-linecap='round'><path d='M0,-7 v1.5 M0,7 v-1.5 M-7,0 h1.5 M7,0 h-1.5'/></g>",
}
def badge(c, icon, r=10, x=0, y=0, ring=True):
    i = ICONS[icon].replace('{c}', c)
    return f"<g transform='translate({x},{y})'>{f"<circle r='{r+2.5}' fill='none' stroke='{c}' stroke-width='1.2' opacity='.45'/>" if ring else ''}<circle r='{r}' fill='{c}'/><g transform='scale({r/10})'>{i}</g></g>"
def c3_mark(px=28, inv=False):
    p = '#FFFFFF' if inv else '#1F5CC4'; t = '#1F5CC4' if inv else '#FFFFFF'
    return f"""<svg width='{px}' height='{px}' viewBox='0 0 40 40' aria-hidden='true'><rect x='4' y='3' width='30' height='34' rx='5' fill='{p}'/>
<rect x='4' y='3' width='6' height='34' rx='2' fill='{t}' opacity='.35'/><path d='M15,20 l4,4 l8,-9' fill='none' stroke='{t}' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'/></svg>"""
def c3_logo(T, inv=False):
    c = '#FFFFFF' if inv else '#1B2030'
    return f"<div style='display:flex;align-items:center;gap:7px'>{c3_mark(28, inv)}<span style=\"font-family:'Lexend';font-weight:600;font-size:19px;letter-spacing:-.5px;color:{c}\">close to nature</span></div>"
C3['logo'] = c3_logo
C3['inv_bg'] = '#1F5CC4'
C3['header_mid'] = f"""<div style='display:flex;align-items:center;gap:14px;margin-left:8px;padding:4px 14px 4px 8px;border:1px solid var(--line);border-radius:999px;font-size:13px;height:34px'>
<span style='display:flex;align-items:center;gap:6px'><svg width='24' height='24' viewBox='-12 -12 24 24'>{badge(TEAL, 'park', 9, ring=False)}</svg><b>3</b> parks visited</span>
<span style='display:flex;align-items:center;gap:6px'><svg width='24' height='24' viewBox='-12 -12 24 24'>{badge(AMBER, 'eye', 9, ring=False)}</svg><b>12</b> animals seen</span>
<span style='display:flex;align-items:center;gap:6px' class='muted'><span style='position:relative;width:64px;height:4px;border-radius:2px;background:#E3E7EF;display:inline-block'><span style='position:absolute;left:0;top:0;height:4px;width:38px;border-radius:2px;background:{PURPLE}'></span><span style='position:absolute;left:33px;top:-3px;width:10px;height:10px;border-radius:50%;background:{PURPLE};border:2px solid #fff'></span></span>3 of 5 to next badge</span></div>"""
SEEN = {'Indian peafowl', 'Gaur', 'Asian elephant', 'Malabar giant squirrel'}
C3['tile_photo'] = lambda T, a, i: (f"<span style='position:absolute;left:8px;top:8px;z-index:2;background:#fff;border:1.5px solid {TEAL};color:#0B5F57;border-radius:999px;font-size:11.5px;font-weight:700;padding:1px 8px 1px 5px;display:flex;align-items:center;gap:4px'><svg width='12' height='12' viewBox='0 0 12 12'><path d='M2,6.5 l2.6,2.6 l5.4,-6' fill='none' stroke='{TEAL}' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/></svg>Seen</span>" if a[0] in SEEN else '')
def c3_over(P, s, W, H):
    out = ''
    for k in ('Periyar', 'Parambikulam', 'Silent Valley'):
        _, lon, lat, _, _ = PARKS[k]; x, y = P(lon, lat)
        cx, cy = x - 15, y - 14
        out += f"<circle cx='{cx}' cy='{cy}' r='7.5' fill='{TEAL}' stroke='#fff' stroke-width='1.5'/><path d='M{cx-3.4},{cy+.2} l2.3,2.3 l4.3,-4.6' fill='none' stroke='#fff' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/>"
    return out
C3['map'] = dict(sea='#F5F7FB', land='#FFFFFF', coast='#1B2030', pin='#1B2030', ring='#1F5CC4', label_bg='#1F5CC4', label_t='#FFFFFF', dot='#1B2030', over=c3_over)
C3['palette'] = [
    ('#1F5CC4', 'Logbook blue', 'Buttons, links, chosen', dict(fg='#FFFFFF', bg='#1F5CC4')),
    ('#1B2030', 'Ink', 'Text, pins', dict(fg='#1B2030', bg='#FFFFFF')),
    ('#EDF3FD', 'Sky wash', 'Best-chance box, hover', dict(fg='#1B2030', bg='#EDF3FD')),
    (TEAL, 'Teal', 'Seen tick, parks badge', dict(fg='#0B5F57', bg='#FFFFFF')),
    (PURPLE, 'Violet', 'Progress dot, badges', dict(fg='#FFFFFF', bg=PURPLE)),
    (AMBER, 'Amber', 'Animals badge', dict(fg='#FFFFFF', bg=AMBER)),
]
_c3sig = f"""<svg width='360' height='196' viewBox='0 0 360 196' style='display:block'>
<g font-family='Lexend' font-size='11' fill='#1B2030' text-anchor='middle'>
{badge(TEAL, 'park', 17, 40, 40)}<text x='40' y='78' font-weight='600'>Ghats</text><text x='40' y='92' fill='#596273'>3 of 5 parks</text>
{badge(AMBER, 'eye', 17, 112, 40)}<text x='112' y='78' font-weight='600'>Sharp eyes</text><text x='112' y='92' fill='#596273'>12 animals</text>
{badge(PURPLE, 'bird', 17, 184, 40)}<text x='184' y='78' font-weight='600'>Birder</text><text x='184' y='92' fill='#596273'>8 birds</text>
{badge('#1F5CC4', 'drop', 17, 256, 40)}<text x='256' y='78' font-weight='600'>Monsoon</text><text x='256' y='92' fill='#596273'>Not yet</text>
<g opacity='.35'>{badge('#596273', 'sun', 17, 326, 40)}</g><text x='326' y='78' font-weight='600' fill='#596273'>Early bird</text><text x='326' y='92' fill='#596273'>Not yet</text></g>
<line x1='40' y1='118' x2='40' y2='186' stroke='#C9D0DC' stroke-width='2'/>
<circle cx='40' cy='124' r='7' fill='{TEAL}'/><path d='M36.6,124 l2.3,2.3 l4.3,-4.6' fill='none' stroke='#fff' stroke-width='1.8' stroke-linecap='round'/>
<text x='56' y='128' font-family='Source Sans 3' font-size='13' fill='#1B2030'><tspan font-weight='700'>Periyar Tiger Reserve.</tspan> Visited in May.</text>
<circle cx='40' cy='150' r='7' fill='{TEAL}'/><path d='M36.6,150 l2.3,2.3 l4.3,-4.6' fill='none' stroke='#fff' stroke-width='1.8' stroke-linecap='round'/>
<text x='56' y='154' font-family='Source Sans 3' font-size='13' fill='#1B2030'><tspan font-weight='700'>Great hornbill.</tspan> Seen at Thattekad.</text>
<circle cx='40' cy='176' r='7' fill='#fff' stroke='#5F6B80' stroke-width='1.6'/>
<text x='56' y='180' font-family='Source Sans 3' font-size='13' fill='#596273'>Next: visit 2 more parks for the Ghats badge.</text></svg>"""
C3['sheet'] = dict(
    lockup=lockup(C3, c3_mark(92), "<div style=\"font-family:'Lexend';font-size:38px;font-weight:600;letter-spacing:-1.4px;line-height:1.02\">close to<br>nature</div>",
                  'A small notebook with a tick. Lexend headings were made for easy reading, which suits children.'),
    signature=sig(_c3sig, 'Badges always have a shape and a word, never colour alone. The logbook line joins places and animals like course steps.'),
    copy=copy_lines(['You have seen 12 animals in 3 parks.',
                     'Visit 2 more parks to earn the Ghats badge.',
                     'Your logbook stays on this device. Only you can see it.']),
    play='the logbook strip in the header, a "Seen" tick on photos and visited pins, and badges.',
    never='no streaks to lose, no ranks, no pressure to visit. No badges for hidden or very rare animals.',
    type=type_block(C3, 'Lexend', 'Source Sans 3', '600'))
ALL.append(C3)

# =====================================================================
# C4 MONSOON: calm, modern monsoon-forest palette
# =====================================================================
C4 = dict(n=4, slug='monsoon', name='Monsoon Green', screen='s05',
          idea='Calm and modern. Forest green and laterite red on misty white, with small season signs.',
          gf='family=Manrope:wght@500;600;700;800&family=Figtree:wght@400;500;600;700',
          vars=dict(bg='#F2F5F1', surface='#FFFFFF', hbg='#F2F5F1', ink='#14231C', muted='#53625A', line='#D3DCD5', hline='#B7C4BB',
                    ctrl='#3E5247', primary='#1E5841', onp='#FFFFFF', link='#1E5841', segc='#1E5841', tint='#E0ECE3',
                    cardline='#C3CFC7', tileline='#CCD6CF', fh='Manrope', fb='Figtree', fl='Manrope', hw='800', hls='-.4px',
                    rcard='14px', rbtn2='12px', side='#F2F5F1'))
LATERITE = '#A3432A'
def cloud(x, y, s=1, rain=True, sun=True):
    sunsvg = f"<circle cx='9' cy='-6' r='6' fill='#F4C863' stroke='#14231C' stroke-width='1.4'/>" if sun else ''
    drops = "<g stroke='#2F7FA0' stroke-width='1.6' stroke-linecap='round'><path d='M-6,9 l-1.5,4 M0,9 l-1.5,4 M6,9 l-1.5,4'/></g>" if rain else ''
    return f"""<g transform='translate({x},{y}) scale({s})'>{sunsvg}<path d='M-10,6 Q-14,6 -14,1 Q-14,-4 -8,-4 Q-7,-10 0,-10 Q7,-10 8,-3 Q13,-3 13,1.5 Q13,6 8,6 Z' fill='#fff' stroke='#14231C' stroke-width='1.4' stroke-linejoin='round'/>{drops}</g>"""
def leaf(x, y, s=1, c='#1E5841'):
    return f"<g transform='translate({x},{y}) scale({s})'><path d='M-5,5 Q-6,-5 5,-6 Q6,4 -5,5 Z' fill='{c}'/><path d='M-4,4 L3,-3' stroke='#fff' stroke-width='1'/></g>"
def c4_mark(px=28, inv=False):
    g = '#FFFFFF' if inv else '#1E5841'; v = '#1E5841' if inv else '#FFFFFF'
    return f"""<svg width='{px}' height='{px}' viewBox='0 0 40 40' aria-hidden='true'><path d='M20,3 Q34,19 32,27 Q30,37 20,37 Q10,37 8,27 Q6,19 20,3 Z' fill='{g}'/>
<path d='M20,33 L20,14 M20,22 L26,17 M20,27 L14,22' stroke='{v}' stroke-width='2' fill='none' stroke-linecap='round'/></svg>"""
def c4_logo(T, inv=False):
    c = '#FFFFFF' if inv else '#14231C'
    return f"<div style='display:flex;align-items:center;gap:7px'>{c4_mark(28, inv)}<span style=\"font-family:'Manrope';font-weight:800;font-size:19px;letter-spacing:-.6px;color:{c}\">close to nature</span></div>"
def c4_under(P, s, W, H):
    out = "<g stroke='#DCE5DF' stroke-width='1' stroke-linecap='round'>"
    for i in range(70):
        x = (i*53) % (W+60) - 30; y = (i*97) % (H+40) - 20
        out += f"<path d='M{x},{y} l-5,13'/>"
    return out + '</g>'
C4['logo'] = c4_logo
C4['inv_bg'] = '#1E5841'
C4['map'] = dict(sea='#EAF0EC', land='#FBFCFA', coast='#14231C', coast_w=1.3, pin='#14231C', ring=LATERITE, label_bg='#1E5841', label_t='#FFFFFF',
                 dot='#14231C', maplabel='#5C6B63', under=c4_under)
C4['best_icon'] = f"<svg width='28' height='21' viewBox='-17 -14 34 28' aria-hidden='true' style='margin:-2px 0'>{cloud(0, 0, 1)}</svg>"
C4['where_icon'] = lambda i: (f"<svg width='24' height='12' viewBox='0 0 24 12' aria-hidden='true'>{leaf(6, 6, 1)}{leaf(18, 6, 1)}</svg>" if i < 2
                              else f"<svg width='24' height='12' viewBox='0 0 24 12' aria-hidden='true'>{leaf(6, 6, 1)}{leaf(18, 6, 1, '#C3CFC7')}</svg>")
C4['palette'] = [
    ('#F2F5F1', 'Mist', 'Page and sidebar', dict(fg='#14231C', bg='#F2F5F1')),
    ('#14231C', 'Deep forest', 'Text, pins', dict(fg='#14231C', bg='#FFFFFF')),
    ('#1E5841', 'Forest', 'Buttons, links, chosen', dict(fg='#FFFFFF', bg='#1E5841')),
    (LATERITE, 'Laterite', "Animal's parks ring, tags", dict(fg='#FFFFFF', bg=LATERITE)),
    ('#E0ECE3', 'Wet leaf', 'Best-chance box', dict(fg='#14231C', bg='#E0ECE3')),
    ('#2F7FA0', 'Rain', 'Rain and season icons', dict(deco=True)),
]
_c4sig = f"""<svg width='360' height='196' viewBox='0 0 360 196' style='display:block'>
<rect width='360' height='196' rx='10' fill='#EAF0EC'/>{c4_under(None, 1, 360, 196)}
<g font-family='Figtree' font-size='12' fill='#14231C' text-anchor='middle' font-weight='600'>
<rect x='14' y='16' width='100' height='92' rx='12' fill='#fff' stroke='#C3CFC7'/>{cloud(64, 50, 1.7, True, False)}<text x='64' y='96'>Monsoon</text>
<rect x='130' y='16' width='100' height='92' rx='12' fill='#fff' stroke='#C3CFC7'/>{cloud(180, 50, 1.7, True, True)}<text x='180' y='96'>After the rains</text>
<rect x='246' y='16' width='100' height='92' rx='12' fill='#fff' stroke='#C3CFC7'/><circle cx='296' cy='50' r='13' fill='#F4C863' stroke='#14231C' stroke-width='1.6'/><text x='296' y='96'>Dry season</text></g>
<rect x='14' y='122' width='332' height='60' rx='12' fill='#fff' stroke='#C3CFC7'/>
<g font-family='Figtree' font-size='13' fill='#14231C'>{leaf(34, 142, 1.2)}{leaf(48, 142, 1.2)}<text x='62' y='146' font-weight='600'>Seen often</text>
{leaf(34, 166, 1.2)}{leaf(48, 166, 1.2, '#C3CFC7')}<text x='62' y='170' font-weight='600'>Seen sometimes</text>
<text x='190' y='146' fill='#53625A'>Leaves always sit next</text><text x='190' y='166' fill='#53625A'>to the words.</text></g></svg>"""
C4['sheet'] = dict(
    lockup=lockup(C4, c4_mark(92), "<div style=\"font-family:'Manrope';font-size:40px;font-weight:800;letter-spacing:-1.6px;line-height:1\">close to<br>nature</div>",
                  'A raindrop with a growing leaf inside. Tight, modern sans wordmark.'),
    signature=sig(_c4sig, 'Small season signs on "Best chance" lines, and leaves beside "Seen often". Faint rain lines fill empty sea.'),
    copy=copy_lines(['The best time to see birds is after the rains, from November to April.',
                     'Go early. Most animals are busy at dawn.',
                     'Check the park is open before you set off.']),
    play='season signs next to dates, leaves next to "Seen often", and rain lines in empty sea.',
    never='season signs never replace the months, and nothing moves. No icons on buttons or score cards.',
    type=type_block(C4, 'Manrope', 'Figtree', '800'))
ALL.append(C4)

# =====================================================================
# C5 STAMP ALBUM: postage-stamp and field-guide illustration style
# =====================================================================
C5 = dict(n=5, slug='stamps', name='Stamp Album', screen='s02',
          idea='An old field guide meets a stamp album. Perforated photo frames and a park postmark.',
          gf='family=Spectral:ital,wght@0,500;0,600;0,700;1,500&family=Work+Sans:wght@400;500;600;700&family=Courier+Prime:wght@700',
          vars=dict(bg='#FAF5EA', surface='#FFFDF8', hbg='#FAF5EA', ink='#2A231F', muted='#665B51', line='#DDD1BE', hline='#2A231F',
                    ctrl='#2A231F', primary='#A93A26', onp='#FFFFFF', link='#26457A', segc='#2A231F', tint='#F2E8D6',
                    cardline='#2A231F', tileline='#D9CCB6', fh='Spectral', fb='Work Sans', fl='Work Sans', hw='700', hls='-.2px',
                    rtile='6px', rbtn='8px', rbtn2='8px', rcard='8px', rphoto='4px'),
          css=""".stamp{position:relative;padding:6px;background:
radial-gradient(circle at 50% 0,#FFFDF8 2.6px,transparent 3px) 0 0/9px 6px repeat-x,
radial-gradient(circle at 50% 100%,#FFFDF8 2.6px,transparent 3px) 0 100%/9px 6px repeat-x,
radial-gradient(circle at 0 50%,#FFFDF8 2.6px,transparent 3px) 0 0/6px 9px repeat-y,
radial-gradient(circle at 100% 50%,#FFFDF8 2.6px,transparent 3px) 100% 0/6px 9px repeat-y,#EADCC3}
.stamp .ph{border:1px solid #CDBB9C}.chip{padding:0 10px}""")
def hornbill_line(x, y, s=1, ink='#2A231F', fill='#FFFDF8'):
    return f"""<g transform='translate({x},{y}) scale({s})' fill='none' stroke='{ink}' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'>
<path d='M-14,8 Q-18,-6 -6,-12 Q4,-15 8,-8' fill='{fill}'/><path d='M7,-10 Q16,-17 26,-10 Q20,-10 16,-8 Z' fill='{fill}'/><path d='M8,-7 Q22,-6 28,4 Q18,-1 9,-2' fill='{fill}'/>
<circle cx='0' cy='-7' r='1.4' fill='{ink}'/><path d='M-14,8 Q-6,16 6,10 Q10,6 8,-2'/><path d='M-12,10 L-20,22 M-8,12 L-14,24 M-4,12 L-8,24'/><path d='M-6,-2 Q-2,4 4,2'/></g>"""
def c5_mark(px=28, inv=False):
    paper = '#FFFDF8'; ink = '#2A231F'; edge = '#A93A26' if not inv else '#FFFDF8'
    holes = ''.join(f"<circle cx='{x}' cy='{y}' r='1.6' fill='{'#FAF5EA' if not inv else '#A93A26'}'/>" for x in range(4, 40, 4) for y in (2, 38)) + \
            ''.join(f"<circle cx='{x}' cy='{y}' r='1.6' fill='{'#FAF5EA' if not inv else '#A93A26'}'/>" for y in range(6, 36, 4) for x in (2, 38))
    return f"""<svg width='{px}' height='{px}' viewBox='0 0 40 40' aria-hidden='true'><rect x='2' y='2' width='36' height='36' fill='{edge}'/>{holes}
<rect x='6' y='6' width='28' height='28' fill='{paper}'/><g transform='translate(18,22) scale(.62)'>{hornbill_line(0, 0, 1, ink, paper)}</g></svg>"""
def c5_logo(T, inv=False):
    c = '#FFFDF8' if inv else '#2A231F'
    return f"<div style='display:flex;align-items:center;gap:8px'>{c5_mark(30, inv)}<span style=\"font-family:'Spectral';font-weight:700;font-size:21px;letter-spacing:-.2px;color:{c}\">Close to Nature</span></div>"
def postmark_label(T, cx, cy, r, name, flip):
    x = cx + r + 44
    waves = ''.join(f"<path d='M{x+27},{cy-6+i*6} q5,-3 10,0 t10,0 t10,0' fill='none' stroke='#A93A26' stroke-width='1.3'/>" for i in range(3))
    return f"""<g><circle cx='{x}' cy='{cy}' r='27' fill='#FFFDF8' fill-opacity='.92' stroke='#A93A26' stroke-width='1.6'/><circle cx='{x}' cy='{cy}' r='22.5' fill='none' stroke='#A93A26' stroke-width='.8'/>
<text x='{x}' y='{cy+3.5}' text-anchor='middle' font-family='Courier Prime' font-weight='700' font-size='9.5' fill='#7E2A1B'>{name.upper()}</text>{waves}</g>"""
def c5_under(P, s, W, H):
    return "<g stroke='#EDE3D0' stroke-width='1'>" + ''.join(f"<path d='M0,{y} H{W}'/>" for y in range(4, H, 6)) + "</g>"
C5['logo'] = c5_logo
C5['inv_bg'] = '#A93A26'
C5['tile_frame'] = lambda T, ph: f"<div class='stamp'>{ph}</div>"
C5['map'] = dict(sea='#FAF5EA', land='#FFFDF8', coast='#2A231F', coast_w=1.4, pin='#2A231F', pin_style='stamp', stamp_bg='#FFFDF8', ring='#A93A26',
                 dot='#2A231F', dot_ring='#FAF5EA', maplabel='#6E6359', under=c5_under, label=postmark_label)
C5['palette'] = [
    ('#FAF5EA', 'Album paper', 'Page and map sea', dict(fg='#2A231F', bg='#FAF5EA')),
    ('#2A231F', 'Ink', 'Text, pins, line art', dict(fg='#2A231F', bg='#FFFDF8')),
    ('#A93A26', 'Post red', 'Buttons, postmark', dict(fg='#FFFFFF', bg='#A93A26')),
    ('#26457A', 'Ink blue', 'Links', dict(fg='#26457A', bg='#FAF5EA')),
    ('#EADCC3', 'Stamp edge', 'Photo frames', dict(fg='#2A231F', bg='#EADCC3')),
    ('#665B51', 'Sepia', 'Quiet text', dict(fg='#665B51', bg='#FAF5EA')),
]
_c5sig = f"""<svg width='360' height='196' viewBox='0 0 360 196' style='display:block'>
<defs><pattern id='perf' width='9' height='9' patternUnits='userSpaceOnUse'><circle cx='4.5' cy='4.5' r='2.6' fill='#FFFDF8'/></pattern></defs>
<g transform='rotate(-4 80 98)'><rect x='18' y='22' width='124' height='150' fill='#EADCC3'/>
{''.join(f"<circle cx='{18+i*9+4}' cy='22' r='2.8' fill='#FFFDF8'/><circle cx='{18+i*9+4}' cy='172' r='2.8' fill='#FFFDF8'/>" for i in range(14))}
{''.join(f"<circle cx='18' cy='{22+i*9+4}' r='2.8' fill='#FFFDF8'/><circle cx='142' cy='{22+i*9+4}' r='2.8' fill='#FFFDF8'/>" for i in range(17))}
<rect x='26' y='30' width='108' height='134' fill='#FFFDF8' stroke='#CDBB9C'/>{hornbill_line(78, 96, 2.0)}
<text x='80' y='156' text-anchor='middle' font-family='Spectral' font-style='italic' font-size='12' fill='#2A231F'>Great hornbill</text></g>
<g transform='translate(262,74)'><circle r='56' fill='none' stroke='#A93A26' stroke-width='2'/><circle r='48' fill='none' stroke='#A93A26' stroke-width='1'/>
<text y='-8' text-anchor='middle' font-family='Courier Prime' font-weight='700' font-size='13' fill='#7E2A1B'>THATTEKAD</text>
<text y='10' text-anchor='middle' font-family='Courier Prime' font-weight='700' font-size='10' fill='#7E2A1B'>BIRD SANCTUARY</text>
<text y='26' text-anchor='middle' font-family='Courier Prime' font-weight='700' font-size='10' fill='#7E2A1B'>KERALA</text></g>
{''.join(f"<path d='M200,{146+i*9} q9,-4 18,0 t18,0 t18,0 t18,0 t18,0 t18,0' fill='none' stroke='#A93A26' stroke-width='1.4'/>" for i in range(4))}</svg>"""
C5['sheet'] = dict(
    lockup=lockup(C5, c5_mark(92), "<div style=\"font-family:'Spectral';font-size:38px;font-weight:700;letter-spacing:-.6px;line-height:1.02\">Close to<br>Nature</div>",
                  'A perforated stamp with a line drawing of a hornbill, in the style of an old field guide. Book-like serif wordmark.'),
    signature=sig(_c5sig, 'Photos sit in perforated stamp frames. The chosen park gets a round postmark. Line drawings appear only in the logo and empty states.'),
    copy=copy_lines(['Every animal here lives in a real park you can visit.',
                     'Thattekad Bird Sanctuary has 31 animals, and most of them are birds.',
                     'Great hornbill. Look for it in tall fig trees, early in the morning.']),
    play='photo frames, the park postmark on the map, and line drawings in empty states.',
    never='no perforations on buttons, chips or score cards. Postmarks never cover a pin or a number.',
    type=type_block(C5, 'Spectral', 'Work Sans', '700', "<div style=\"font-family:'Courier Prime';font-weight:700;font-size:12px;margin-top:10px;color:#7E2A1B\">POSTMARK: COURIER PRIME 9.5 PX, CAPITALS, MAP ONLY</div>"))
ALL.append(C5)

# =====================================================================
# C6 NIGHT SAFARI: bolder wildcard, dark UI with eyes peeking in
# =====================================================================
C6 = dict(n=6, slug='night-safari', name='Night Safari', screen='s05',
          idea='The bold wildcard. A dark forest UI where photos glow and friendly eyes peek from the dark.',
          gf='family=Space+Grotesk:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500',
          vars=dict(bg='#0E1814', surface='#14211C', hbg='#0E1814', ink='#E8F0EB', muted='#9DB0A6', line='#2B3D35', hline='#2B3D35',
                    ctrl='#7E968A', primary='#E6CB6A', onp='#16201B', link='#E6CB6A', segc='#E6CB6A', tint='#1D2E27',
                    cardline='#34483F', tileline='#2B3D35', fh='Space Grotesk', fb='IBM Plex Sans', fl='IBM Plex Mono', hw='600', hls='-.5px',
                    side='#101C17', rcard='10px'),
          css=".ttl{text-transform:none;letter-spacing:0;font-weight:500;font-size:12px}.lab{text-transform:none!important;letter-spacing:0!important;font-weight:500!important;font-size:11.5px!important}")
GLOW = '#F2E08A'
EYES_DEF = "<filter id='gl' x='-1' y='-1' width='3' height='3'><feGaussianBlur stdDeviation='2.2'/></filter>"
def eyes(x, y, s=1, blink=False):
    if blink:
        return f"<g transform='translate({x},{y}) scale({s})'><path d='M-10,0 q4,3 8,0 M2,0 q4,3 8,0' stroke='{GLOW}' stroke-width='1.8' fill='none' stroke-linecap='round'/></g>"
    return f"""<g transform='translate({x},{y}) scale({s})'><g filter='url(#gl)' opacity='.7'><circle cx='-6' cy='0' r='5' fill='{GLOW}'/><circle cx='6' cy='0' r='5' fill='{GLOW}'/></g>
<circle cx='-6' cy='0' r='4' fill='{GLOW}'/><circle cx='6' cy='0' r='4' fill='{GLOW}'/><circle cx='-5' cy='.6' r='1.9' fill='#0E1814'/><circle cx='7' cy='.6' r='1.9' fill='#0E1814'/></g>"""
def c6_over(P, s, W, H):
    fl = ''.join(f"<circle cx='{x}' cy='{y}' r='1.6' fill='{GLOW}' opacity='.75'/>" for x, y in [(40, 150), (84, 262), (30, 372), (128, 520), (60, 590), (300, 70), (380, 210)])
    return eyes(56, 214, 1) + eyes(118, 372, 0.85, blink=True) + eyes(370, 120, 0.8) + fl
def c6_mark(px=28, inv=False):
    bg = '#E6CB6A' if not inv else '#0E1814'
    return f"""<svg width='{px}' height='{px}' viewBox='0 0 40 40' aria-hidden='true'><defs>{EYES_DEF}</defs><circle cx='20' cy='20' r='19' fill='#0E1814' stroke='{bg}' stroke-width='2'/>
<path d='M6,30 Q12,18 20,26 Q28,16 34,30 Z' fill='#1E3A2E'/>{eyes(20, 17, 1.05)}</svg>"""
def c6_logo(T, inv=False):
    c = '#0E1814' if inv else '#E8F0EB'
    return f"<div style='display:flex;align-items:center;gap:8px'>{c6_mark(28, inv)}<span style=\"font-family:'Space Grotesk';font-weight:600;font-size:20px;letter-spacing:-.6px;color:{c}\">close to nature</span></div>"
C6['logo'] = c6_logo
C6['inv_bg'] = '#E6CB6A'
C6['map'] = dict(sea='#0B1411', land='#16261F', coast='#6F8A7D', coast_w=1.3, pin='#DCE8E1', badge_bg='#14211C', badge_t='#E8F0EB', ring='#E6CB6A',
                 label_bg='#E6CB6A', label_t='#16201B', dot='#DCE8E1', dot_ring='#0B1411', pin_style='glow', glow='#E6CB6A', maplabel='#8CA197',
                 fade=0.35, defs=EYES_DEF, over=c6_over)
C6['palette'] = [
    ('#0E1814', 'Night', 'Page and map', dict(fg='#E8F0EB', bg='#0E1814')),
    ('#14211C', 'Canopy', 'Panels and cards', dict(fg='#E8F0EB', bg='#14211C')),
    ('#E8F0EB', 'Moonlight', 'Text, pins', dict(fg='#E8F0EB', bg='#14211C')),
    ('#E6CB6A', 'Firefly', 'Buttons, links, chosen', dict(fg='#16201B', bg='#E6CB6A')),
    ('#9DB0A6', 'Lichen', 'Quiet text', dict(fg='#9DB0A6', bg='#14211C')),
    (GLOW, 'Eyeshine', 'Peeking eyes only', dict(deco=True)),
]
_c6sig = f"""<svg width='360' height='196' viewBox='0 0 360 196' style='display:block'><defs>{EYES_DEF}</defs>
<rect width='360' height='196' rx='10' fill='#0B1411'/>
<path d='M0,196 Q30,120 70,150 Q100,90 140,140 Q170,100 200,150 Q240,110 280,150 Q320,120 360,160 L360,196 Z' fill='#16261F'/>
<path d='M0,196 Q50,160 90,180 Q140,150 190,180 Q250,160 300,182 Q330,170 360,186 L360,196 Z' fill='#1E3A2E'/>
{eyes(60, 128, 1.4)}{eyes(190, 132, 1.1, blink=True)}{eyes(300, 146, 1.2)}
{''.join(f"<circle cx='{x}' cy='{y}' r='2' fill='{GLOW}' opacity='.8'/>" for x, y in [(30, 40), (110, 70), (160, 30), (240, 60), (330, 40), (270, 100), (130, 110)])}
<text x='16' y='26' font-family='IBM Plex Mono' font-size='11' fill='#9DB0A6'>who is out tonight?</text></svg>"""
C6['sheet'] = dict(
    lockup=lockup(C6, c6_mark(92), "<div style=\"font-family:'Space Grotesk';font-size:40px;font-weight:600;letter-spacing:-1.6px;line-height:1\">close to<br>nature</div>",
                  'Two friendly eyes in a dark circle. Space Grotesk wordmark with monospace labels, like a field instrument.'),
    signature=sig(_c6sig, 'Round, friendly eyes and a few fireflies in empty dark map space. One pair blinks shut. Never scary, never near data.'),
    copy=copy_lines(['Some animals are easier to see at dusk.',
                     'Pick a park on the map to see who lives there.',
                     'Hard to spot does not mean impossible. Go early and stay quiet.']),
    play='eyes and fireflies in empty map space, and the logo.',
    never='no eyes near pins, numbers or text, and none in hidden-place or error messages. Photos stay the brightest thing.',
    type=type_block(C6, 'Space Grotesk', 'IBM Plex Sans', '600', "<div style=\"font-family:'IBM Plex Mono';font-size:12px;margin-top:10px\" class='muted'>Labels: IBM Plex Mono 12 px, sentence case.</div>"))
ALL.append(C6)

if __name__ == '__main__':
    files = []
    for T in ALL:
        files += write(T)
    # contrast report
    for T in ALL:
        for p in T['palette']:
            if 'fg' in p[3]:
                print(T['n'], p[1], f"{cr(p[3]['fg'], p[3]['bg']):.2f}")
    print('\n'.join(files))
