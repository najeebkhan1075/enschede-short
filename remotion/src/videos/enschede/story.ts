// Enschede Fireworks Disaster. Timed to words.json (218 words, 69.646 s).
export const FPS = 30;
export const TOTAL = 2089;
export const D0 = 0.0;
export const PARK: V3 = [150, D0, -150];
export const POND_AT: V3 = [150, D0, -150];
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const EXPLODE = 35.565; // final explosion
export const HIT = 32.788; // depot exploded
export const FLAK = 41.049; // died, stated plainly
export const PATCH = 50.13; // chain reaction
export const KETTLE = 24.193; // flames reached containers
export type Light = "day" | "golden";
export type Crowd = "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number; towns?: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 116, light: "golden", crowd: "none", tau: (t) => t },
  { id: 2, a: 116, b: 250, light: "day", crowd: "none", tau: (t) => t },
  { id: 3, a: 250, b: 375, light: "day", crowd: "none", tau: (t) => t },
  { id: 4, a: 375, b: 459, light: "day", crowd: "none", tau: (t) => t },
  { id: 5, a: 459, b: 583, light: "day", crowd: "none", tau: (t) => t },
  { id: 6, a: 583, b: 726, light: "day", crowd: "none", tau: (t) => t },
  { id: 7, a: 726, b: 847, light: "day", crowd: "none", tau: (t) => t },
  { id: 8, a: 847, b: 934, light: "day", crowd: "none", tau: (t) => t },
  { id: 9, a: 934, b: 1051, light: "day", crowd: "none", tau: (t) => t },
  { id: 10, a: 1051, b: 1205, light: "day", crowd: "none", tau: (t) => t },
  { id: 11, a: 1205, b: 1337, light: "golden", crowd: "none", tau: (t) => t },
  { id: 12, a: 1337, b: 1496, light: "day", crowd: "none", tau: (t) => t },
  { id: 13, a: 1496, b: 1604, light: "day", crowd: "none", tau: (t) => t },
  { id: 14, a: 1604, b: 1748, light: "day", crowd: "none", tau: (t) => t },
  { id: 15, a: 1748, b: 1886, light: "day", crowd: "none", tau: (t) => t },
  { id: 16, a: 1886, b: 2089, light: "golden", crowd: "none", tau: (t) => t },
];
export const XFADE: Record<number, number> = { 3: 8, 5: 8, 8: 8, 11: 8, 12: 8, 14: 8, 15: 8, 16: 8 };
export const FLASH_AT = 116;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const S1a=(f:number)=>dolly([4.48, 3.98, 16.5],[0.0, 2.95, -1.0],pushK(f,0,0.0017),{fov:45,roll:0});
const S1b=(f:number)=>dolly([-4.13, 3.78, 15.5],[0.0, 2.85, -1.0],pushK(f,58,0.0017),{fov:43,roll:0.035});
const S2a=(f:number)=>dolly([-5.17, 4.34, 18.5],[0.0, 2.75, -1.0],pushK(f,116,0.0017),{fov:45,roll:0});
const S2b=(f:number)=>dolly([4.82, 4.14, 17.5],[0.0, 2.65, -1.0],pushK(f,183,0.0017),{fov:43,roll:-0.035});
const S3a=(f:number)=>dolly([4.82, 4.16, 17.5],[0.0, 2.75, -1.0],pushK(f,250,0.0017),{fov:45,roll:0});
const S3b=(f:number)=>dolly([-4.48, 3.96, 16.5],[0.0, 2.65, -1.0],pushK(f,312,0.0017),{fov:43,roll:0.035});
const S4a=(f:number)=>dolly([-5.17, 4.34, 18.5],[0.0, 2.95, -1.0],pushK(f,375,0.0017),{fov:45,roll:0});
const S4b=(f:number)=>dolly([4.82, 4.14, 17.5],[0.0, 2.85, -1.0],pushK(f,417,0.0017),{fov:43,roll:-0.035});
const S5a=(f:number)=>dolly([4.13, 3.80, 15.5],[0.0, 2.55, -1.0],pushK(f,459,0.0017),{fov:45,roll:0});
const S5b=(f:number)=>dolly([-3.79, 3.60, 14.5],[0.0, 2.45, -1.0],pushK(f,521,0.0017),{fov:43,roll:0.035});
const S6a=(f:number)=>dolly([-4.13, 3.80, 15.5],[0.0, 2.65, -1.0],pushK(f,583,0.0017),{fov:45,roll:0});
const S6b=(f:number)=>dolly([3.79, 3.60, 14.5],[0.0, 2.55, -1.0],pushK(f,654,0.0017),{fov:43,roll:-0.035});
const S7a=(f:number)=>dolly([4.82, 4.16, 17.5],[0.0, 3.05, -1.0],pushK(f,726,0.0017),{fov:45,roll:0});
const S7b=(f:number)=>dolly([-4.48, 3.96, 16.5],[0.0, 2.95, -1.0],pushK(f,786,0.0017),{fov:43,roll:0.035});
const S8a=(f:number)=>dolly([-4.48, 3.98, 16.5],[0.0, 2.75, -1.0],pushK(f,847,0.0017),{fov:45,roll:0});
const S8b=(f:number)=>dolly([4.13, 3.78, 15.5],[0.0, 2.65, -1.0],pushK(f,890,0.0017),{fov:43,roll:-0.035});
const S9a=(f:number)=>dolly([5.51, 4.52, 19.5],[0.0, 3.35, -1.0],pushK(f,934,0.0017),{fov:45,roll:0});
const S9b=(f:number)=>dolly([-5.17, 4.32, 18.5],[0.0, 3.25, -1.0],pushK(f,992,0.0017),{fov:43,roll:0.035});
const S10a=(f:number)=>dolly([-5.17, 4.34, 18.5],[0.0, 2.85, -1.0],pushK(f,1051,0.0017),{fov:45,roll:0});
const S10b=(f:number)=>dolly([4.82, 4.14, 17.5],[0.0, 2.75, -1.0],pushK(f,1128,0.0017),{fov:43,roll:-0.035});
const S11a=(f:number)=>dolly([3.79, 3.62, 14.5],[0.0, 2.35, -1.0],pushK(f,1205,0.0017),{fov:45,roll:0});
const S11b=(f:number)=>dolly([-3.44, 3.42, 13.5],[0.0, 2.25, -1.0],pushK(f,1271,0.0017),{fov:43,roll:0.035});
const S12a=(f:number)=>dolly([-4.48, 3.98, 16.5],[0.0, 2.95, -1.0],pushK(f,1337,0.0017),{fov:45,roll:0});
const S12b=(f:number)=>dolly([4.13, 3.78, 15.5],[0.0, 2.85, -1.0],pushK(f,1416,0.0017),{fov:43,roll:-0.035});
const S13a=(f:number)=>dolly([4.13, 3.80, 15.5],[0.0, 2.75, -1.0],pushK(f,1496,0.0017),{fov:45,roll:0});
const S13b=(f:number)=>dolly([-3.79, 3.60, 14.5],[0.0, 2.65, -1.0],pushK(f,1550,0.0017),{fov:43,roll:0.035});
const S14a=(f:number)=>dolly([-4.48, 3.98, 16.5],[0.0, 2.75, -1.0],pushK(f,1604,0.0017),{fov:45,roll:0});
const S14b=(f:number)=>dolly([4.13, 3.78, 15.5],[0.0, 2.65, -1.0],pushK(f,1676,0.0017),{fov:43,roll:-0.035});
const S15a=(f:number)=>dolly([5.17, 4.34, 18.5],[0.0, 2.85, -1.0],pushK(f,1748,0.0017),{fov:45,roll:0});
const S15b=(f:number)=>dolly([-4.82, 4.14, 17.5],[0.0, 2.75, -1.0],pushK(f,1817,0.0017),{fov:43,roll:0.035});
const S16a=(f:number)=>dolly([-4.13, 3.80, 15.5],[0.0, 2.65, -1.0],pushK(f,1886,0.0017),{fov:45,roll:0});
const S16b=(f:number)=>dolly([3.79, 3.60, 14.5],[0.0, 2.55, -1.0],pushK(f,1987,0.0017),{fov:43,roll:-0.035});
const CAMS: Record<number, Key[]> = {
 1:[{f:0,s:S1a},{f:58,dur:26,s:S1b}],
 2:[{f:116,s:S2a},{f:183,dur:26,s:S2b}],
 3:[{f:250,s:S3a},{f:312,dur:26,s:S3b}],
 4:[{f:375,s:S4a},{f:417,dur:26,s:S4b}],
 5:[{f:459,s:S5a},{f:521,dur:26,s:S5b}],
 6:[{f:583,s:S6a},{f:654,dur:26,s:S6b}],
 7:[{f:726,s:S7a},{f:786,dur:26,s:S7b}],
 8:[{f:847,s:S8a},{f:890,dur:26,s:S8b}],
 9:[{f:934,s:S9a},{f:992,dur:26,s:S9b}],
 10:[{f:1051,s:S10a},{f:1128,dur:26,s:S10b}],
 11:[{f:1205,s:S11a},{f:1271,dur:26,s:S11b}],
 12:[{f:1337,s:S12a},{f:1416,dur:26,s:S12b}],
 13:[{f:1496,s:S13a},{f:1550,dur:26,s:S13b}],
 14:[{f:1604,s:S14a},{f:1676,dur:26,s:S14b}],
 15:[{f:1748,s:S15a},{f:1817,dur:26,s:S15b}],
 16:[{f:1886,s:S16a},{f:1987,dur:26,s:S16b}],
};
const KICKS: [number, number][] = [[HIT, 0.4], [EXPLODE, 0.5]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(SHOTS[id - 1].tau(T(f)));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
{f:0,cInf:7,focus:()=>[0,2.0,-1]}, {f:116,cInf:5,focus:()=>[0,2.0,-1]}, {f:250,cInf:0,focus:()=>[0,2.0,-1]}, {f:375,cInf:5,focus:()=>[0,2.0,-1]}, {f:459,cInf:6,focus:()=>[0,2.0,-1]}, {f:583,cInf:8,focus:()=>[0,2.0,-1]}, {f:726,cInf:5,focus:()=>[0,2.0,-1]}, {f:847,cInf:6,focus:()=>[0,2.0,-1]}, {f:934,cInf:0,focus:()=>[0,2.0,-1]}, {f:1051,cInf:5,focus:()=>[0,2.0,-1]}, {f:1205,cInf:8,focus:()=>[0,2.0,-1]}, {f:1337,cInf:6,focus:()=>[0,2.0,-1]}, {f:1496,cInf:7,focus:()=>[0,2.0,-1]}, {f:1604,cInf:6,focus:()=>[0,2.0,-1]}, {f:1748,cInf:5,focus:()=>[0,2.0,-1]}, {f:1886,cInf:7,focus:()=>[0,2.0,-1]},
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
