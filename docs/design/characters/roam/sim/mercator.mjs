// A Web Mercator view for the simulation, standing in for the real map.
// zoom is the 256 px tile zoom: the world is 256 * 2^zoom px wide. (MapLibre's
// own zoom number is one lower for the same scale, because its world is 512 px
// at zoom 0. roam.js measures the scale from project(), so either works.)
export function mercator({ zoom, center, W = 640, H = 668 }) {
  const world = 256 * 2 ** zoom, rad = Math.PI / 180;
  const X = (lon) => (lon + 180) / 360 * world;
  const Y = (lat) => (1 - Math.asinh(Math.tan(lat * rad)) / Math.PI) / 2 * world;
  const cx = X(center[0]) - W / 2, cy = Y(center[1]) - H / 2;
  const project = (lon, lat) => ({ x: X(lon) - cx, y: Y(lat) - cy });
  const unproject = (x, y) => ({ lon: (x + cx) / world * 360 - 180, lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + cy) / world))) / rad });
  const nw = unproject(0, 0), se = unproject(W, H);
  return { zoom, center, W, H, bounds: [nw.lon, se.lat, se.lon, nw.lat], project, unproject };
}
