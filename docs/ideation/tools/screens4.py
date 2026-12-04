from common import *
from screens1 import OUT, park_pins
from screens2 import compact_list
def expanded():
    W,H = 1060, 668
    s,P = kerala_svg(W,H,pad=16); s += park_pins(P) + '</svg>'
    body = header() + f"""<div style='display:flex;height:668px'>
<div style='width:{W}px;position:relative;border-right:1.5px solid #111'>{s}{map_controls(W,H)}
<div style='position:absolute;left:16px;top:16px' class='chip on'>&#8592;&#8594; Map expanded &#183; Show list</div>
<div class='note' style='left:620px;top:90px'><b>1</b>Expand map: list shrinks to the same compact sidebar used when an animal is open. One pattern, learned once.</div>
<div class='note' style='left:620px;top:520px'><b>2</b>Map gets about 80% of the width. Useful for comparing parks; Kerala's tall shape gains zoom, not just sea.</div></div>
<div style='width:220px;padding:10px 8px;overflow:hidden'><div style='font-weight:800;padding:0 6px 6px;font-size:12px'>112 animals &#183; Spot &#9662;</div>{compact_list('')}</div></div><div class='example'>Example data</div>"""
    open(f'{OUT}/w18_expanded.html','w').write(page(body))
expanded()
