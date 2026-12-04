import json, math, sys, os
GEO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'geo')
f = json.load(open(GEO + '/kerala.json'))
polys = f['geometry']['coordinates']
def ring_area(r):
    a=0
    for i in range(len(r)-1):
        a += r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1]
    return abs(a)/2
rings = sorted([p[0] for p in polys], key=ring_area, reverse=True)
big = [r for r in rings if ring_area(r) > ring_area(rings[0])*0.002]
def dp(pts, eps):
    if len(pts) < 3: return pts
    (x1,y1),(x2,y2) = pts[0], pts[-1]
    dmax, idx = 0, 0
    for i in range(1,len(pts)-1):
        x0,y0 = pts[i]
        den = math.hypot(x2-x1,y2-y1) or 1e-12
        d = abs((y2-y1)*x0-(x2-x1)*y0+x2*y1-y2*x1)/den
        if d > dmax: dmax, idx = d, i
    if dmax > eps:
        return dp(pts[:idx+1],eps)[:-1] + dp(pts[idx:],eps)
    return [pts[0], pts[-1]]
LON0, LON1, LAT0, LAT1 = 74.80, 77.50, 8.10, 12.85
K = math.cos(math.radians(10.5))
def make(W, H, pad=10, eps=0.01):
    sx = (W-2*pad)/((LON1-LON0)*K); sy = (H-2*pad)/(LAT1-LAT0); s = min(sx, sy)
    ox = (W - (LON1-LON0)*K*s)/2; oy = (H - (LAT1-LAT0)*s)/2
    def P(lon, lat): return (round(ox + (lon-LON0)*K*s,1), round(oy + (LAT1-lat)*s,1))
    d = ''
    for r in big:
        r=[tuple(p) for p in r]
        far=max(range(len(r)),key=lambda i:(r[i][0]-r[0][0])**2+(r[i][1]-r[0][1])**2)
        pts = dp(r[:far+1],eps)[:-1]+dp(r[far:],eps)
        if len(pts) < 4: continue
        q = [P(*p) for p in pts]
        d += 'M' + ' L'.join(f'{x},{y}' for x,y in q) + 'Z '
    return d.strip(), P
if __name__ == '__main__':
    W, H = 560, 640
    d, P = make(W, H)
    print(len(d)); print(d[:300])
