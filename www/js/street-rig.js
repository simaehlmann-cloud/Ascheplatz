/* Ascheplatz | adapted from the project's KickMind stage, buehne, haare
   and zuschauer (beaa0d9). No external resources or asynchronous asset races. */
(function(THREE,assets){
'use strict';
if(!THREE||!assets)return;
const T=THREE;
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u)};
const seeded=s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
const luminance=c=>{const v=new T.Color(c);return .213*v.r+.715*v.g+.072*v.b};
// These five fixed Blender files have flat node lists, float attributes,
// unsigned short indices and no external images. Decode only that subset.
const models=new Map();
function source(key){
 if(models.has(key))return models.get(key);
 const text=atob(assets[key]),bytes=new Uint8Array(text.length);for(let i=0;i<text.length;i++)bytes[i]=text.charCodeAt(i);
 const view=new DataView(bytes.buffer),length=view.getUint32(12,true);
 const j=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+length)));
 function attr(i){
  const a=j.accessors[i],b=j.bufferViews[a.bufferView],width={SCALAR:1,VEC2:2,VEC3:3}[a.type];
  const Type=a.componentType===5123?Uint16Array:Float32Array;
  if(!width||b.byteStride||![5123,5126].includes(a.componentType))throw Error('Unsupported Blender layout');
  return new T.BufferAttribute(new Type(bytes.buffer,28+length+(b.byteOffset||0)+(a.byteOffset||0),a.count*width),width);
 }
 const root=new T.Group();
 for(const node of j.nodes){
  const group=new T.Group();group.name=node.name;root.add(group);
  if(node.translation)group.position.fromArray(node.translation);
  if(node.rotation)group.quaternion.fromArray(node.rotation);
  for(const p of j.meshes[node.mesh].primitives){
   const geo=new T.BufferGeometry(),m=j.materials[p.material];
   geo.setAttribute('position',attr(p.attributes.POSITION));geo.setAttribute('normal',attr(p.attributes.NORMAL));
   geo.setIndex(attr(p.indices));
   const mat=new T.MeshStandardMaterial({color:new T.Color().fromArray(m.pbrMetallicRoughness.baseColorFactor||[1,1,1]),roughness:.8});
   mat.name=m.name;
   const obj=new T.Mesh(geo,mat);group.add(obj);
  }
 }
 models.set(key,root);return root;
}
function rimLight(mat, col) {
  const c = new THREE.Color(col), old = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => { if (old) old(sh, r); sh.uniforms.uRim = { value: c }; sh.fragmentShader = 'uniform vec3 uRim;\n' + sh.fragmentShader.replace('#include <output_fragment>', 'float rimF = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6); outgoingLight += uRim * rimF * 0.42 * (0.35 + 0.65 * clamp(normal.y * 0.5 + 0.5, 0.0, 1.0));\n#include <output_fragment>'); };
  mat.customProgramCacheKey = () => 'rand'; return mat;
}
/* KickMind – Frisuren der 3D-Figur.
   Jede Frisur besteht aus geschwungenen Haarsträhnen, die der Kopfform folgen: am Ansatz dunkler,
   zur Spitze heller, mit einem Lichtband am Oberkopf. Darunter liegt eine Kopfhaut mit weichem
   Haaransatz. Alles wird zu einem Körper je Gelenk zusammengefasst (Farben je Ecke). */
'use strict';

const HAARE = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), GOLD = 2.399963;
  /* Haaransatz rund um den Kopf: Winkel von vorn (0) nach hinten (π) gegen Höhe, um die Ohren herum ausgespart */
  const LINE = [[0, 0.64], [0.4, 0.64], [0.75, 0.55], [1.02, 0.3], [1.14, -0.02], [1.3, -0.06], [1.42, 0.17], [1.72, 0.2], [1.95, -0.08], [2.4, -0.32], [3.2, -0.4]];
  const lineAt = (a) => { for (let i = 1; i < LINE.length; i++) if (a <= LINE[i][0]) { const [a0, y0] = LINE[i - 1], [a1, y1] = LINE[i], t = (a - a0) / (a1 - a0); return y0 + (y1 - y0) * t * t * (3 - 2 * t); } return -0.4; };
  const above = (v) => v.y - lineAt(Math.atan2(Math.abs(v.x), v.z)); // > 0: hier wachsen Haare
  const fib = (n) => { const o = []; for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, q = Math.sqrt(1 - y * y), a = i * GOLD; o.push(V(Math.cos(a) * q, y, Math.sin(a) * q)); } return o; };
  const slerp = (a, b, t) => { const w = Math.acos(clamp(a.dot(b), -1, 1)), s = Math.sin(w); return s < 1e-4 ? a.clone() : a.clone().multiplyScalar(Math.sin((1 - t) * w) / s).addScaledVector(b, Math.sin(t * w) / s); };
  const tangent = (d, v) => d.addScaledVector(v, -d.dot(v)).normalize();
  const cells = fib(520);
  const afroShapes = {};

  /* Sammelt Dreiecke mit Farbe */
  class Mesh3 {
    constructor(col, rnd) { this.p = []; this.n = []; this.c = []; this.i = []; this.col = new THREE.Color(col); this.rnd = rnd; }
    /* Ecke anlegen, liefert ihre Nummer */
    push(p, n, c) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c.r, c.g, c.b); return this.p.length / 3 - 1; }
    vert(p, n, c) { this.i.push(this.push(p, n, c)); }
    /* Strähne entlang der Punkte. w, th: halbe Breite und Dicke an der dicksten Stelle; opt.out: Richtung „nach außen“ je Punkt */
    lock(pts, w, th, opt) {
      const o = opt || {}, at = [], step = api.low && pts.length > 3 ? 2 : 1; for (let i = 0; i < pts.length - 1; i += step) at.push(i); at.push(pts.length - 1); /* einfache Fassung: halb so viele Ringe, Dreieck statt Fünfeck */
      if (step > 1) pts = at.map((i) => pts[i]);
      const m = pts.length - 1, K = api.low ? 3 : o.sides || 5, tone = (o.tone || 1) * (0.86 + this.rnd() * 0.26), root = o.root == null ? 0.45 : o.root, rings = [], t = V(), b = V();
      for (let i = 0; i <= m; i++) {
        const s = i / m, p = pts[i]; t.copy(pts[Math.min(m, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
        const n = tangent((o.out ? o.out(at[i], s) : p.clone().normalize()).clone(), t); b.crossVectors(t, n);
        const f = (root + (1 - root) * Math.sin(Math.min(1, s * 2.4) * Math.PI / 2)) * Math.pow(1 - Math.pow(s, o.tip || 2.6), 0.75) + 0.02;
        const lit = tone * (0.6 + 0.42 * Math.min(1, s * 1.7)) * (1 + (o.shine == null ? 0.3 : o.shine) * Math.exp(-Math.pow((n.y - 0.66) / 0.16, 2))) , ring = [];
        for (let k = 0; k < K; k++) {
          const a = k / K * Math.PI * 2 + Math.PI / 2, cx = Math.cos(a), sy = Math.sin(a);
          ring.push(this.push(p.clone().addScaledVector(b, cx * w * f).addScaledVector(n, sy * th * f), V().addScaledVector(b, cx * 0.75).addScaledVector(n, sy * 0.8 + 0.45).normalize(), this.col.clone().multiplyScalar(lit * (sy < -0.2 ? 0.7 : 1))));
        }
        rings.push(ring);
      }
      for (let i = 0; i < m; i++) for (let k = 0; k < K; k++) { const a = rings[i][k], b2 = rings[i][(k + 1) % K], c = rings[i + 1][k], d = rings[i + 1][(k + 1) % K]; this.i.push(a, c, b2, b2, c, d); }
    }
    /* Kopfhaut: kugelförmige Kappe bis zum Haaransatz; fade: wie weich sie in die Haut übergeht */
    scalp(R, skin, fade, dark, part) {
      const g = api.low ? new THREE.SphereGeometry(1, 30, 20) : new THREE.SphereGeometry(1, 56, 36), a = g.attributes.position, gi = g.index, sk = new THREE.Color(skin), hc = this.col.clone().multiplyScalar(dark), all = [], nr = [];
      const at = (i) => { const v = V().fromBufferAttribute(a, i).normalize(), q = above(v); let k = clamp((q + 0.015) / fade, 0, 1); k = k * k * (3 - 2 * k); if (part && Math.abs(v.x) < 0.045 && v.z > -0.75 && v.y > 0) k *= 0.25; const nz = 0.9 + 0.2 * Math.abs(Math.sin(v.x * 91 + v.y * 57) * Math.cos(v.z * 83 - v.y * 31)); return { v, q, c: sk.clone().lerp(hc.clone().multiplyScalar(nz), k) }; };
      for (let i = 0; i < a.count; i++) all.push(at(i));
      for (let i = 0; i < gi.count; i += 3) {
        const tri = [gi.getX(i), gi.getX(i + 1), gi.getX(i + 2)]; if (Math.max(...tri.map((k) => all[k].q)) < -0.03) continue;
        for (const k of tri) { const t = all[k]; if (nr[k] == null) nr[k] = this.push(t.v.clone().multiplyScalar(R * (1 - 0.02 * clamp(-t.q / 0.06, 0, 1))), t.v, t.c); this.i.push(nr[k]); }
      }
      g.dispose();
    }
    geo() { const g = new THREE.BufferGeometry(); g.setIndex(this.i); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
  }

  /* Strähne, die ab Punkt v einem Strömungsfeld über den Kopf folgt */
  function flow(v, comb, len, r, lift, steps) {
    const pts = [], d = v.clone(), st = len / steps / r;
    for (let i = 0; i <= steps; i++) { const s = i / steps; pts.push(d.clone().multiplyScalar(r * lift(s))); d.addScaledVector(tangent(comb(d), d), st).normalize(); }
    return pts;
  }

  const api = {
    low: false, /* einfache Fassung mit weniger Dreiecken (Mitspieler und Gegner im Match) */
    fib, above,
    build(self, kind, head, F, tieM, r) {
      const T = THREE, out = { top: r * 1.12, sway: [] }, rnd = seeded(17), col = F.hairCol, skin = F.skin, mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.56 });
      const M = new Mesh3(col, rnd), jit = (k) => (rnd() - 0.5) * k;
      const put = (m, parent) => { const q = self.add(parent, m.geo(), mat); q.userData.noHull = true; /* ohne Umrisslinie, die Strähnen zeichnen selbst */ return q; };
      const torus = (parent, R, t, pos, rot) => self.add(parent, new T.TorusGeometry(R, t, 8, 20), tieM, pos, rot);
      const L = lineAt;
      /* Punkte am Haaransatz entlang, seite -1 | 1 | 0 = ganz herum */
      const rim = (n, from, to) => { const o = []; for (let i = 0; i < n; i++) { const a = from + (to - from) * (i + 0.5) / n, y = clamp(L(Math.abs(a)) + 0.02, -0.9, 0.95), q = Math.sqrt(1 - y * y); o.push(V(Math.sin(a) * q, y, Math.cos(a) * q)); } return o; };
      /* Haare straff zu einem Zopfansatz ziehen, in zwei Lagen */
      const pull = (goal, starts, w, bulge) => { for (const s of starts) { const pts = [], n = 8, e = goal.clone().add(V(jit(0.09), jit(0.09), jit(0.09))).normalize(), bow = V(jit(0.05), jit(0.05), jit(0.05)); for (let i = 0; i <= n; i++) { const t = i / n, d = slerp(s, e, t).addScaledVector(bow, Math.sin(t * Math.PI)).normalize(); pts.push(d.multiplyScalar(r * (1.02 + bulge * Math.sin(Math.min(1, t * 1.5) * Math.PI / 2)))); } M.lock(pts, w, 0.011, { root: 0.6, tip: 9 }); } };
      /* Lose Strähne vor dem Ohr */
      const wisp = () => { for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const pts = []; for (let i = 0; i <= 7; i++) { const t = i / 7; pts.push(V(s * (r * (0.74 + 0.2 * Math.sin(t * 2.2)) + k * 0.008), r * (0.62 - t * (0.78 + k * 0.2)), r * (0.72 - 0.3 * t + k * 0.05) + Math.sin(t * 5) * 0.006)); } M.lock(pts, 0.011, 0.007, { tip: 2 }); } };

      switch (kind) {
        case 'buzz': {
          M.scalp(r * 1.024, skin, 0.24, 0.72);
          const down = (v) => V(v.x * 0.3, -0.35, v.y > 0.6 ? 0.8 : -0.4);
          for (const v of fib(1100)) { const q = above(v); if (q < 0.04 || rnd() > 0.5 + q) continue; M.lock(flow(v, down, 0.026, r, (s) => 1.022 + 0.022 * s, 2), 0.0055, 0.004, { sides: 3, tone: 1.05, root: 1 }); }
          break;
        }
        case 'locken': {
          M.scalp(r * 1.03, skin, 0.12, 0.55);
          for (const v of fib(250)) {
            const q = above(v); if (q < 0.03 || (v.y < 0 && q < 0.1)) continue;
            const len = 0.105 + rnd() * 0.06, ph = rnd() * 6.3, dir = rnd() < 0.5 ? 1 : -1, side = tangent(V(jit(1), jit(1), jit(1)), v), b = V().crossVectors(v, side), pts = [], n = 15, cs = [];
            for (let i = 0; i <= n; i++) {
              const t = i / n, a = ph + dir * t * 11.5, R = 0.0215 * Math.min(1, t * 4) * (1 - 0.25 * t);
              const c = v.clone().multiplyScalar(r * 1.0 + len * 0.72 * Math.sin(t * 1.9)).add(V(v.x * 0.02 * t, -0.085 * t * t, v.z * 0.02 * t)); cs.push(c);
              pts.push(c.clone().addScaledVector(side, Math.cos(a) * R).addScaledVector(b, Math.sin(a) * R));
            }
            M.lock(pts, 0.0125, 0.0125, { sides: 4, tip: 5, shine: 0.22, out: (i) => pts[i].clone().sub(cs[i]).addScaledVector(v, 0.012) });
          }
          out.top = r * 1.3; break;
        }
        case 'afro': {
          M.scalp(r * 1.03, skin, 0.12, 0.6);
          const fein = api.low ? 9 : 17; let afroShape = afroShapes[fein]; if (!afroShape) { /* einmal rechnen: runde Wolke aus vielen kleinen Büscheln, Gesicht und Ohren frei */
            const g = new T.IcosahedronGeometry(1, fein), a = g.attributes.position, S = afroShape = afroShapes[fein] = [];
            for (let i = 0; i < a.count; i++) {
              const v = V().fromBufferAttribute(a, i).normalize(); let best = -1, near = null; for (const c of cells) { const d = c.dot(v); if (d > best) { best = d; near = c; } }
              const e = Math.acos(Math.min(1, best)) / 0.09, m = clamp((above(v) + 0.16) / 0.95, 0, 1), k = Math.sqrt(m) * smooth(0, 0.16, m), bump = Math.max(0, 1 - e * e * 0.62), grain = Math.sin(v.x * 71) * Math.sin(v.y * 67) * Math.sin(v.z * 73);
              S.push({ v, k, R: 0.93 + k * (0.6 + 0.085 * bump + 0.03 * grain), n: v.clone().addScaledVector(v.clone().sub(near), 3).normalize(), c: 0.5 + 0.55 * bump + 0.14 * grain });
            }
            g.dispose();
          }
          const A = new Mesh3(col, rnd), off = V(0, r * 0.05, -r * 0.05);
          for (let i = 0; i < afroShape.length; i += 3) { if (afroShape[i].k + afroShape[i + 1].k + afroShape[i + 2].k < 0.02) continue; for (let j = 0; j < 3; j++) { const q = afroShape[i + j]; A.vert(q.v.clone().multiplyScalar(q.R * r).addScaledVector(off, q.k), q.n, A.col.clone().multiplyScalar(q.c * (0.95 + 0.25 * Math.max(0, q.v.y)))); } }
          put(A, head);
          for (const v of fib(520)) { if (above(v) < 0.75) continue; const R = r * 1.55, s = tangent(V(jit(1), jit(1), jit(1)), v), b = V().crossVectors(v, s), c = v.clone().multiplyScalar(R).add(off), pts = []; for (let i = 0; i <= 5; i++) { const a = i / 5 * 4.4; pts.push(c.clone().addScaledVector(s, Math.cos(a) * 0.013).addScaledVector(v, Math.sin(a) * 0.016).addScaledVector(b, i * 0.003)); } M.lock(pts, 0.005, 0.005, { sides: 3, tip: 6, shine: 0, tone: 0.8, out: () => v }); }
          out.top = r * 1.55; break;
        }
        case 'zopf': {
          M.scalp(r * 1.03, skin, 0.1, 0.62); const goal = V(0, 0.5, -0.87).normalize();
          pull(goal, rim(74, -Math.PI, Math.PI), 0.02, 0.05); pull(goal, fib(150).filter((v) => above(v) > 0.14 && v.dot(goal) < 0.9), 0.017, 0.062); wisp();
          const p = self.grp(head, [goal.x * r * 1.08, goal.y * r * 1.08, goal.z * r * 1.08]), H = new Mesh3(col, rnd); torus(p, 0.036, 0.015, [0, 0.004, -0.012], [0.5, 0, 0]);
          for (let k = 0; k < 34; k++) { const a = k * GOLD, q = Math.sqrt((k + 0.5) / 34), ox = Math.cos(a) * q, oz = Math.sin(a) * q, len = 0.4 + rnd() * 0.09, pts = [], wv = rnd() * 0.7; for (let i = 0; i <= 11; i++) { const t = i / 11, sp = 0.022 + 0.05 * Math.sin(Math.min(1, t * 1.35) * Math.PI * 0.86); pts.push(V(ox * sp + Math.sin(t * 6 + wv) * 0.014 * t, 0.045 * Math.sin(Math.min(1, t * 3.2) * Math.PI) - len * Math.pow(t, 1.25), -0.012 - 0.085 * Math.sin(Math.min(1, t * 2.2) * Math.PI / 2) + oz * sp + Math.cos(t * 6 + wv) * 0.01 * t)); } H.lock(pts, 0.017, 0.012, { tip: 3.2, tone: 0.8 + 0.25 * q, shine: 0.15, out: () => V(ox, 0.25, oz - 0.35).normalize() }); }
          put(H, p); out.sway.push(p); break;
        }
        case 'dutt': {
          M.scalp(r * 1.03, skin, 0.1, 0.62); const goal = V(0, 0.86, -0.51).normalize();
          pull(goal, rim(74, -Math.PI, Math.PI), 0.02, 0.05); pull(goal, fib(150).filter((v) => above(v) > 0.14 && v.dot(goal) < 0.9), 0.017, 0.062); wisp();
          const c = goal.clone().multiplyScalar(r * 1.38), B = new Mesh3(col, rnd), s = tangent(V(1, 0, 0), goal), b = V().crossVectors(goal, s), R = 0.092;
          const on = (th, ph, q) => c.clone().addScaledVector(goal, Math.cos(th) * q * 0.86).addScaledVector(s, Math.sin(th) * Math.cos(ph) * q).addScaledVector(b, Math.sin(th) * Math.sin(ph) * q);
          for (let k = 0; k < 19; k++) { const p0 = k / 19 * Math.PI * 2 + jit(0.2), pts = [], n = 13, hi = 0.25 + rnd() * 0.35; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(on(2.5 - (2.5 - hi) * t, p0 + t * 3.4, R * (1 + 0.05 * Math.sin(k * 5 + t * 3)))); } B.lock(pts, 0.023, 0.016, { tip: 7, root: 0.7, shine: 0.25, out: (i) => pts[i].clone().sub(c).normalize() }); }
          for (let k = 0; k < 5; k++) { const a = k * 1.26 + 0.4, pts = []; for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push(on(1.0 + t * 0.55, a + t * 0.5, R * (1.08 + 0.3 * t))); } B.lock(pts, 0.006, 0.005, { sides: 3, tip: 2, out: (i) => pts[i].clone().sub(c).normalize() }); }
          put(B, head); const tie = torus(head, r * 0.29, 0.016, goal.clone().multiplyScalar(r * 1.1).toArray()); tie.quaternion.setFromUnitVectors(V(0, 0, 1), goal); out.top = r * 1.6; break;
        }
        case 'zoepfe': {
          M.scalp(r * 1.03, skin, 0.1, 0.62, true);
          for (const sd of [-1, 1]) {
            const goal = V(sd * 0.9, -0.16, -0.42).normalize(), st = [];
            for (let i = 0; i < 30; i++) { const a = 0.86 - i / 29 * 2.75; st.push(V(sd * 0.05, Math.cos(a) * 0.998, Math.sin(a) * 0.998).normalize()); }
            pull(goal, st.filter((v) => above(v) > 0), 0.024, 0.055); pull(goal, rim(20, sd * 0.25, sd * 1.12), 0.018, 0.045); pull(goal, rim(14, sd * 1.9, sd * 3.0), 0.02, 0.045); pull(goal, fib(130).filter((v) => above(v) > 0.12 && v.x * sd > 0.16 && v.dot(goal) < 0.93), 0.018, 0.062);
            const g = self.grp(head, [goal.x * r * 1.1, goal.y * r * 1.1, goal.z * r * 1.1]), Z = new Mesh3(col, rnd), len = 0.36, n = 30;
            for (let k = 0; k < 3; k++) for (const e of [-1, 1]) { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, a = t * 15 + k * Math.PI * 2 / 3, q = 1 - 0.4 * t; pts.push(V(Math.sin(a) * 0.027 * q + sd * 0.012 * t + e * 0.007 * q * Math.cos(a), -len * t, Math.sin(a * 2) * 0.014 * q)); } Z.lock(pts, 0.0165, 0.0155, { tip: 14, root: 0.8, shine: 0.1, out: (i) => V(pts[i].x * 3, 0.1, pts[i].z * 30 + 0.02).normalize() }); }
            for (let k = 0; k < 9; k++) { const a = k * GOLD, pts = []; for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push(V(sd * 0.012 + Math.cos(a) * 0.02 * Math.sin(t * 2.4), -len - t * 0.085, Math.sin(a) * 0.02 * Math.sin(t * 2.4))); } Z.lock(pts, 0.01, 0.008, { sides: 4, tip: 2.4, out: () => V(Math.cos(a), 0.1, Math.sin(a)) }); }
            put(Z, g); torus(g, 0.02, 0.01, [sd * 0.012, -len, 0], [Math.PI / 2, 0, 0]); torus(g, 0.027, 0.011, [0, -0.002, 0], [Math.PI / 2, 0, 0]); out.sway.push(g);
          }
          break;
        }
        case 'iro': {
          M.scalp(r * 1.024, skin, 0.75, 0.62); const C = new Mesh3(col, rnd);
          for (const v of fib(1000)) { const q = above(v); if (q < 0.1 || Math.abs(v.x) < 0.2 || rnd() > 0.3 + q * 0.6) continue; M.lock(flow(v, () => V(0, -0.6, -0.8), 0.022, r, (s) => 1.022 + 0.018 * s, 2), 0.005, 0.004, { sides: 3, root: 1 }); }
          const N = 30; for (let i = 0; i < N; i++) for (let k = -2; k <= 2; k++) {
            const t = (i + (k & 1) * 0.5) / (N - 1), a = 0.8 - t * 2.75, base = V(k * 0.075, Math.cos(a), Math.sin(a)).normalize(), h = (0.075 + 0.135 * Math.sin(Math.pow(clamp(t, 0, 1), 0.7) * Math.PI)) * (1 - Math.abs(k) * 0.13) * (0.86 + rnd() * 0.28);
            const pts = [], back = V(0, Math.cos(a - 1.57), Math.sin(a - 1.57)); for (let j = 0; j <= 5; j++) { const s = j / 5; pts.push(base.clone().multiplyScalar(r * 1.0 + h * s).addScaledVector(back, h * 0.42 * s * s + jit(0.006) * s).add(V(-k * 0.007 * s, 0, 0))); }
            C.lock(pts, 0.02, 0.015, { tip: 2.1, root: 1, shine: 0.1, tone: 1.02, out: () => V(k * 0.6 + 0.001, 0.2, 0.5).normalize() });
          }
          put(C, head); out.top = r * 1.6; break;
        }
        default: { /* kurz: oben länger und zur Seite gelegt, Seiten kurz */
          M.scalp(r * 1.03, skin, 0.16, 0.6);
          const comb = (v) => { const top = smooth(0.3, 0.62, v.y), f = smooth(0.35, 0.75, v.z); return V(0.75 * top + v.x * 0.2 + f * 0.5, -(1 - top) * 1.1 + f * 0.25, top * (0.85 - f * 0.55) - (1 - top) * 0.35); };
          for (const v of fib(560)) {
            const q = above(v); if (q < 0.025) continue; const top = smooth(0.36, 0.66, v.y), front = top * smooth(0.3, 0.6, v.z);
            if (top < 0.5 && rnd() < 0.12) continue; if (top > 0.5 && rnd() < 0.45) continue;
            const hi = 0.03 + top * (0.13 + rnd() * 0.07) + front * 0.11, len = (0.05 + top * 0.105 + front * 0.035) * (0.85 + rnd() * 0.3);
            M.lock(flow(v, comb, len, r, (s) => 1.022 + hi * Math.sin(Math.min(1, s * 1.25) * Math.PI * 0.62), 6), 0.013 + top * 0.011, 0.007 + top * 0.007, { tip: 2.2, root: 0.7 });
          }
          out.top = r * 1.2;
        }
      }
      put(M, head); return out;
    }
  };
  return api;
})();
/* KickMind – Zuschauer im Match, auf der Startseite und beim Jonglieren: Figuren mit Gesicht, Frisuren, Armen und Beinen.
   Gebaut aus einfachen Formen und je Gruppe als ein Zeichenaufruf (InstancedMesh); Arme, Klatschen
   und Hüpfen rechnet die Grafikkarte. Vier Stufen, damit auch ein volles Stadion auf dem Handy läuft:
   nah am Tor mit Gesicht und Umriss, dahinter vereinfacht, weiter hinten rund 60 Dreiecke je Figur
   und in den obersten Rängen nur noch rund 20. */
'use strict';

const FAN_NAH = 28, FAN_MITTE = 110, FAN_FERN = 260;
/* Farbfächer der Teile; aP.x sagt der Grafikkarte, welche Farbe ein Punkt bekommt */
const FAN_FARBE = { haut: 0, shirt: 1, haar: 2, hose: 3, dunkel: 4, schal: 5, weiss: 6 };
/* aP.y: -1/1 linker/rechter Arm, FAN_NUR_SCHAL ist bei Zuschauern ohne Schal unsichtbar */
const FAN_NUR_SCHAL = 9, FAN_OBEN = 2, FAN_UNTEN = 3, FAN_MUND = 4; /* Ober- und Unterschenkel der Sitzenden: beim Aufspringen strecken sie sich. Der Mund zeigt bei Enttäuschung nach unten */

/* Teile [Geometrie, Farbfach, Arm, ohne Umriss] zu einer Geometrie zusammenfassen */
function fanMerge(parts) {
  let n = 0, ni = 0; for (const [g] of parts) { n += g.attributes.position.count; ni += g.index.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n * 2), I = new Uint16Array(ni); let o = 0, k = 0;
  for (const [g, slot, arm] of parts) {
    const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
    for (let i = 0; i < c; i++) { A[(o + i) * 2] = slot; A[(o + i) * 2 + 1] = arm || 0; }
    for (let i = 0; i < g.index.count; i++) I[k++] = g.index.array[i] + o;
    o += c;
  }
  const q = new THREE.InstancedBufferGeometry(); q.setIndex(new THREE.BufferAttribute(I, 1));
  q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.BufferAttribute(N, 3)); q.setAttribute('aP', new THREE.BufferAttribute(A, 2)); return q;
}
const fanBall = (r, a, b, x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, a, b).scale(sx, sy, sz).translate(x, y, z);
/* Offenes Rohr von a nach b */
function fanRohr(a, b, r0, r1, seg) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r1, r0, A.distanceTo(B), seg, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); A.lerp(B, 0.5); return g.translate(A.x, A.y, A.z);
}
/* Höhe der Hüfte über dem Platz: sitzend auf der Bank, sonst stehen die Füße auf y = 0 */
const fanHip = (sitzt) => sitzt ? 0.05 : 0.46;

/* Nahe und mittlere Stufe. Liefert Figur und (nur nah) die Umrisslinie */
const softLook = () => !['fast', 'eco'].includes(window.Arena3D?.quality);
function fanFigur(sitzt, frisur, fein) {
  const rund = softLook(), h = fanHip(sitzt), s = rund ? (fein ? 10 : 7) : fein ? 8 : 5, K = h + 0.62, R = 0.205, L = [], add = (g, slot, arm, glatt) => L.push([g, slot, arm, glatt]);
  add(new THREE.CylinderGeometry(0.105, 0.165, 0.4, s, 1, true).scale(1.12, 1, 0.82).translate(0, h + 0.22, 0), FAN_FARBE.shirt);
  if (fein) add(fanBall(0.107, 8, 3, 0, h + 0.41, 0, 1.12, 0.45, 0.82), FAN_FARBE.shirt);
  add(fanBall(R, rund ? (fein ? 14 : 9) : fein ? 10 : 6, rund ? (fein ? 10 : 6) : fein ? 7 : 4, 0, K, 0, 1, 1.02, 0.96), FAN_FARBE.haut);
  for (const k of [-1, 1]) {
    if (sitzt) {
      add(fanRohr([k * 0.075, h + 0.05, 0], [k * 0.1, h + 0.06, 0.3], 0.085, 0.075, s - 2), FAN_FARBE.hose, FAN_OBEN); if (fein) add(fanBall(0.075, 6, 4, k * 0.1, h + 0.06, 0.3), FAN_FARBE.hose, FAN_OBEN);
      add(fanRohr([k * 0.1, h, 0.312], [k * 0.1, h - 0.3, 0.33], 0.055, 0.045, s - 2), FAN_FARBE.haut, FAN_UNTEN); add(fanBall(0.065, 6, 4, k * 0.1, h - 0.33, 0.37, 1, 0.75, 1.55), FAN_FARBE.dunkel, FAN_UNTEN);
      if (fein) add(fanRohr([k * 0.1, h - 0.17, 0.322], [k * 0.1, h - 0.3, 0.33], 0.056, 0.056, 6), FAN_FARBE.weiss, FAN_UNTEN, true);
    } else {
      add(fanRohr([k * 0.075, h + 0.06, 0], [k * 0.085, h - 0.17, 0], 0.085, 0.082, s - 2), FAN_FARBE.hose); add(fanRohr([k * 0.085, h - 0.15, 0], [k * 0.085, 0.05, 0], 0.055, 0.048, s - 2), FAN_FARBE.haut);
      if (fein) { add(fanBall(0.065, 6, 4, k * 0.085, 0.045, 0.04, 1, 0.75, 1.55), FAN_FARBE.dunkel); add(fanRohr([k * 0.085, 0.17, 0], [k * 0.085, 0.05, 0], 0.057, 0.057, 6), FAN_FARBE.weiss, 0, true); }
    }
    /* Der Arm hängt hier gerade herunter, gedreht wird er um die Schulter (siehe FAN_KOPF) */
    const X = k * 0.135, Y = h + 0.37;
    add(fanRohr([X, Y, 0], [X, Y - 0.15, 0], 0.056, 0.062, s - 2), FAN_FARBE.shirt, k); add(fanRohr([X, Y - 0.14, 0], [X, Y - 0.29, 0], 0.04, 0.036, s - 2), FAN_FARBE.haut, k);
    if (fein) { add(fanBall(0.056, 6, 4, X, Y, 0), FAN_FARBE.shirt, k); add(fanBall(0.052, 6, 5, X, Y - 0.32, 0), FAN_FARBE.haut, k); add(fanBall(0.045, 5, 4, k * R * 0.98, K - 0.01, 0, 0.6, 1, 1), FAN_FARBE.haut, 0, true); }
  }
  /* Haare: Kappe über dem Hinterkopf, vorn bleibt das Gesicht frei */
  const a = rund ? (fein ? 14 : 9) : fein ? 10 : 7, b = rund ? (fein ? 6 : 4) : fein ? 4 : 3, kappe = (r, th, tilt) => new THREE.SphereGeometry(r, a, b, 0, Math.PI * 2, 0, th).rotateX(tilt).translate(0, K, 0);
  if (frisur === 'muetze') { add(kappe(R * 1.1, 1.5, -0.12), FAN_FARBE.shirt); add(new THREE.CylinderGeometry(0.15, 0.15, 0.02, a, 1).scale(1, 1, 0.85).rotateX(0.16).translate(0, K + 0.065, 0.2), FAN_FARBE.shirt); add(kappe(R * 1.05, 1.9, -0.62), FAN_FARBE.haar, 0, true); }
  else if (frisur === 'locken') { add(kappe(R * 1.12, 1.75, -0.55), FAN_FARBE.haar); for (let i = 0; i < 9; i++) { const w = i / 9 * 6.283; add(fanBall(0.085, 6, 4, Math.sin(w) * 0.15, K + (i % 2 ? 0.1 : 0.15), Math.cos(w) * 0.13 - 0.045), FAN_FARBE.haar); } add(fanBall(0.12, 7, 5, 0, K + 0.18, -0.03), FAN_FARBE.haar); }
  else if (frisur === 'zopf') { add(kappe(R * 1.1, 1.85, -0.6), FAN_FARBE.haar); add(fanBall(0.06, 6, 4, 0, K + 0.07, -0.25), FAN_FARBE.schal, 0, true); add(fanRohr([0, K + 0.07, -0.27], [0, K - 0.24, -0.31], 0.075, 0.03, 6), FAN_FARBE.haar); add(fanBall(0.078, 6, 4, 0, K + 0.04, -0.28), FAN_FARBE.haar); }
  else if (frisur === 'lang') { add(kappe(R * 1.11, 1.85, -0.58), FAN_FARBE.haar); for (const k of [-1, 1]) add(fanRohr([k * 0.165, K + 0.06, -0.05], [k * 0.17, K - 0.2, -0.03], 0.075, 0.05, 5), FAN_FARBE.haar); add(fanRohr([0, K + 0.03, -0.12], [0, K - 0.2, -0.1], 0.15, 0.15, 7), FAN_FARBE.haar); }
  else { add(kappe(R * 1.1, 1.75, -0.62), FAN_FARBE.haar); if (fein) for (let i = -1; i <= 1; i++) add(new THREE.ConeGeometry(0.075, 0.15, 5).rotateX(0.75).rotateZ(-i * 0.5).translate(i * 0.095, K + 0.175, 0.09), FAN_FARBE.haar); }
  if (fein) {
    for (const k of [-1, 1]) { add(fanBall(0.036, 7, 5, k * 0.078, K + 0.012, R * 0.9, 0.85, 1.35, 0.4), FAN_FARBE.dunkel, 0, true); add(fanBall(0.011, 4, 3, k * 0.078 + 0.012, K + 0.032, R * 0.9 + 0.015, 1, 1, 0.5), FAN_FARBE.weiss, 0, true); }
    add(new THREE.TorusGeometry(0.045, 0.011, 4, 7, Math.PI).rotateZ(Math.PI).rotateX(-0.25).translate(0, K - 0.075, R * 0.9), FAN_FARBE.dunkel, FAN_MUND, true); add(fanBall(0.024, 5, 4, 0, K - 0.03, R * 0.97), FAN_FARBE.haut, 0, true);
    add(new THREE.TorusGeometry(0.118, 0.042, 5, 9).rotateX(Math.PI / 2).scale(1.08, 1, 0.95).translate(0, h + 0.435, 0.005), FAN_FARBE.schal, FAN_NUR_SCHAL); add(fanRohr([0.05, h + 0.42, 0.12], [0.065, h + 0.14, 0.155], 0.044, 0.05, 5), FAN_FARBE.schal, FAN_NUR_SCHAL); add(fanRohr([0.065, h + 0.2, 0.155], [0.067, h + 0.14, 0.158], 0.052, 0.054, 5), FAN_FARBE.weiss, FAN_NUR_SCHAL, true);
  }
  const out = [fanMerge(L), fein ? fanMerge(L.filter((x) => !x[3])) : null]; for (const [g] of L) g.dispose(); return out;
}
/* Ganz hinten: nur Rumpf, Kopf, Haare und zwei bewegte Arme */
function fanFern(sitzt) {
  const h = fanHip(sitzt), K = h + 0.62, L = [[new THREE.CylinderGeometry(0.12, 0.17, sitzt ? 0.4 : 0.62, 5, 1, true).translate(0, h + (sitzt ? 0.22 : 0.11), 0), FAN_FARBE.shirt], [new THREE.SphereGeometry(0.21, 5, 3).translate(0, K, 0), FAN_FARBE.haut], [new THREE.SphereGeometry(0.235, 5, 2, 0, Math.PI * 2, 0, 1.75).rotateX(-0.55).translate(0, K, 0), FAN_FARBE.haar]];
  for (const k of [-1, 1]) L.push([fanRohr([k * 0.135, h + 0.37, 0], [k * 0.135, h + 0.05, 0], 0.055, 0.045, 3), FAN_FARBE.haut, k]);
  const g = fanMerge(L); for (const [x] of L) x.dispose(); return [g, null];
}

/* Oberste Ränge, wenige Pixel groß: gleiche Umrisse aus so wenig Dreiecken wie möglich. Kopf und Haare sind
   flache Kuppen, die Arme Streifen: diese Fans schauen immer zum Platz, von hinten sieht man sie nie */
function fanWinzig(sitzt) {
  const kuppe = (r, tief) => { const g = new THREE.CircleGeometry(r, 7, Math.PI / 14); g.attributes.position.setZ(0, tief); g.computeVertexNormals(); return g; };
  const h = fanHip(sitzt), K = h + 0.62, L = [[new THREE.CylinderGeometry(0.13, 0.18, sitzt ? 0.4 : 0.62, 3, 1, true).translate(0, h + (sitzt ? 0.22 : 0.11), 0), FAN_FARBE.shirt], [kuppe(0.205, 0.16).translate(0, K - 0.015, 0), FAN_FARBE.haut], [kuppe(0.235, 0.05).translate(0, K + 0.05, -0.05), FAN_FARBE.haar]];
  for (const k of [-1, 1]) L.push([new THREE.PlaneGeometry(0.1, 0.34).translate(k * 0.135, h + 0.2, 0), FAN_FARBE.haut, k]);
  const g = fanMerge(L); for (const [x] of L) x.dispose(); return [g, null];
}

/* iM: x Zufall, y Art (0 ruhig, 1 klatscht, 2 jubelt ab und zu, 3 hält eine Fahne), z Sprunghöhe, w Schal. iS.w: 1 Heimfan, 0 Gast.
   Bei guter Stimmung (uH) reißen die Heimfans nach und nach die Arme hoch. uR sind die Reaktionen aus FanMood:
   x Tor für Heim, y Tor für die Gäste, z knapp vorbei. Wer sich freut, springt auf, die andere Seite lässt den Kopf hängen. */
const FAN_KOPF = `attribute vec2 aP; attribute vec4 iS, iM; attribute vec3 iT, iH, iP; uniform float uT, uH, uB, uSitz; uniform vec3 uC, uR, uL, uW, uK; varying vec3 vF;
float fanZeit(float v) { return smoothstep(iM.x * 0.35, iM.x * 0.35 + 0.6, v); }
float fanFreude() { return fanZeit(mix(uR.y, uR.x, iS.w)); }
float fanLeid() { return fanZeit(mix(uR.x, uR.y, iS.w)); }
/* uW: La Ola (x Ort auf der Tribüne, y Stärke), uK: Gesang (x Takt, y Stärke, z 1 mit Klatschen), uL: Ball (x, z, Stärke) */
float fanOla() { float d = (instanceMatrix[3].x - uW.x) / 3.3; return uW.y * exp(-d * d); }
float fanChor() { return uK.y * iS.w * step(iM.x, 0.86); }
float fanBlick() {
  vec2 v = normalize(instanceMatrix[2].xz), b = uL.xy - instanceMatrix[3].xz;
  return clamp(atan(v.y * b.x - v.x * b.y, dot(v, b)), -1.05, 1.05) * uL.z * (0.75 + 0.25 * iM.x);
}
vec3 fanDreh(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
vec3 fanNeig(vec3 p, float h, float a) { float c = cos(a), s = sin(a), y = p.y - h; return vec3(p.x, h + c * y - s * p.z, s * y + c * p.z); }
vec3 fanArm(vec3 p, float k, bool ort) {
  if (abs(k) < 0.5 || abs(k) > 1.5) return p;
  vec3 o = vec3(k * 0.135, uB + 0.37, 0.0); if (ort) p -= o;
  bool halt = iM.y > 2.5 && k < 0.0;
  float w = uT * (6.0 + iM.x * 3.0) + iM.x * 6.28, los = smoothstep(0.35 + iM.x * 0.35, 0.75 + iM.x * 0.3, uH) * iS.w, leid = fanLeid(), kopf = fanZeit(uR.z);
  float jub = max(max(los, iM.y > 1.5 && iM.y < 2.5 ? smoothstep(-0.2, 0.5, sin(uT * 0.7 + iM.x * 40.0)) : 0.0) * (1.0 - leid) * (1.0 - kopf), fanFreude()), kl = iM.y > 0.5 && iM.y < 1.5 ? (1.0 - jub) * (1.0 - leid) : 0.0;
  float ola = fanOla(), chor = fanChor() * (1.0 - leid) * (1.0 - jub), schlag = 0.5 + 0.5 * cos(uK.x * 6.2832);
  jub = max(jub, ola); kopf *= 1.0 - ola; leid *= 1.0 - ola; kl *= 1.0 - max(ola, chor);
  if (halt) { jub = 1.0; kl = 0.0; kopf = 0.0; leid = 0.0; chor = 0.0; }
  float ax = mix(mix(-0.75, -1.35, kl), -0.15, max(jub, leid)), az = mix(mix(0.16, -0.24 + 0.24 * sin(w * 1.6), kl), 2.55 + (halt ? 0.0 : 0.28 * sin(w)), jub);
  /* im Takt: mit den Händen über dem Kopf klatschen oder die Faust hochreißen */
  ax = mix(ax, mix(k > 0.0 ? -2.75 + 0.55 * (1.0 - schlag) : -0.75, -2.55, uK.z), chor); az = mix(az, mix(0.15, -0.28 + 0.55 * (1.0 - schlag), uK.z), chor);
  ax = mix(ax, -0.22, kopf); az = mix(az, 2.8, kopf) * k;
  float c = cos(ax), s = sin(ax); p = vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
  c = cos(az); s = sin(az); p = vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z);
  return ort ? p + o : p;
}
`;
const FAN_ORT = `#include <begin_vertex>
  transformed = fanArm(transformed RAND, aP.y, true); if (aP.y > 5.0) transformed *= iM.w;
  { float freude = fanFreude(), leid = fanLeid(), kopf = fanZeit(uR.z), oben = max(0.0, transformed.y - uB);
    if (aP.y > 3.5 && aP.y < 4.5) { float m = uB + 0.53; transformed.y = m + (transformed.y - m) * (1.0 - 1.7 * max(leid, kopf)); }
    if (oben > 0.0 && (aP.y < 1.5 || aP.y > 3.5)) {
      /* erst den Kopf am Hals, dann den ganzen Oberkörper an der Hüfte neigen */
      if (abs(aP.y) < 0.5 || abs(aP.y - 4.0) < 0.5) transformed = fanNeig(transformed, uB + 0.42, step(uB + 0.42, transformed.y) * (0.42 * leid - 0.12 * kopf));
      transformed = fanNeig(transformed, uB, 0.2 * leid);
    }
    float dreh = fanBlick() * (1.0 - 0.8 * freude);
    if (oben > 0.0) transformed = fanDreh(transformed, dreh * ((iM.y > 2.5 ? 0.0 : 0.42) + (iM.y > 2.5 ? 1.0 : 0.58) * step(uB + 0.42, transformed.y) * step(abs(aP.y) * abs(aP.y - 4.0), 0.5)));
    transformed.x += oben * sin(uT * 1.3 + iM.x * 30.0) * 0.05;
    /* Aufstehen: die Füße bleiben stehen, der Oberschenkel dreht sich um die Hüfte, der Rest wandert mit */
    float auf = iM.y > 2.5 ? 0.0 : uSitz * 1.35 * freude, c = cos(auf), s = sin(auf);
    if (aP.y > 1.5 && aP.y < 2.5) { float y = transformed.y - uB - 0.055, z = transformed.z; transformed.y = uB + 0.055 + c * y - s * z; transformed.z = s * y + c * z; }
    if (aP.y < 2.5 || aP.y > 3.5) { transformed.y += 0.31 * s; transformed.z += 0.31 * (1.0 - c); }
    transformed.y += abs(sin(uT * (5.0 + iM.x * 2.5) + iM.x * 6.28)) * iM.z * (uH * mix(0.4, 1.0, iS.w) * (1.0 - leid) * (1.0 - kopf) + freude * 0.4) * (1.0 - 0.6 * auf);
    transformed.y += 0.30 * fanOla() + 0.17 * fanChor() * (1.0 - leid) * abs(cos(uK.x * 3.1416)); }
  vF = aP.x < 0.5 ? iS.rgb : aP.x < 1.5 ? iT : aP.x < 2.5 ? iH : aP.x < 3.5 ? iP : aP.x < 4.5 ? vec3(0.012, 0.009, 0.02) : aP.x < 5.5 ? uC : vec3(0.85);`;
/* o: siehe fanCrowd */
function fanMat(o, sitzt, rand) {
  const m = rand ? new THREE.MeshBasicMaterial({ color: '#1a1424', side: THREE.BackSide }) : new THREE.MeshStandardMaterial({ roughness: 0.8 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uT: o.time, uH: o.hype, uR: o.mood.uR, uL: o.look, uW: o.ola, uK: o.song, uB: { value: fanHip(sitzt) }, uSitz: { value: sitzt ? 1 : 0 }, uC: { value: new THREE.Color(o.col) }, uG: { value: o.glimm || 0 } });
    sh.vertexShader = FAN_KOPF + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = fanArm(objectNormal, aP.y, false);').replace('#include <begin_vertex>', FAN_ORT.replace('RAND', rand ? '+ normal * 0.013' : ''));
    if (!rand) sh.fragmentShader = 'uniform float uG; varying vec3 vF;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = vF;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vF * uG;');
  };
  if (!rand) rimLight(m, new THREE.Color(o.rim).multiplyScalar(0.35));
  m.customProgramCacheKey = () => rand ? 'fan-umriss' : 'fan'; return m;
}

/* Reaktion des Publikums: 'heim' (Tor für dich), 'gast' (Gegentor), 'knapp' (Pfosten, vorbei: Hände an den Kopf) */
class FanMood {
  constructor() { this.uR = { value: new THREE.Vector3() }; this.clear(); }
  clear() { this.k = null; this.uR.value.set(0, 0, 0); }
  react(k, dur) { this.clear(); this.k = k; this.t = 0; this.dur = dur || 3; }
  step(dt) {
    if (!this.k) return; this.t += dt; if (this.t > this.dur + 0.8) { this.clear(); return; }
    const v = clamp(this.t / 0.45, 0, 1) * (1 - smooth(this.dur, this.dur + 0.8, this.t)); this.uR.value.set(this.k === 'heim' ? v : 0, this.k === 'gast' ? v : 0, this.k === 'knapp' ? v : 0);
  }
}

/* Menge bauen. seats: [Ort, Blickrichtung, Heimfan, sitzt]
   o: parent, time und hype (Uniforms), mood (FanMood), col und gast (Trikotfarben), rim, glimm (Eigenleuchten bei Nacht),
   nah, mitte und fern (Anzahl je Stufe, der Rest ist winzig), rang(Ort): kleiner heißt näher an der Blickmitte. Liefert die Umrisslinien. */
function fanCrowd(o, seats, rnd) {
  const T = THREE, S = o.parent, m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), v = new T.Vector3(), c = new T.Color(), pick = (L) => L[(rnd() * L.length) | 0];
  const farben = (x, bunt) => { const b = new T.Color(x); return [b, b, b.clone().multiplyScalar(0.55), '#f4f1e6', b.clone().lerp(new T.Color('#ffffff'), 0.4), bunt]; }, homeC = farben(o.col, '#ffd23f'), gastC = farben(o.gast, '#3a3f55');
  const skins = ['#f6d3b4', '#eab98f', '#cf935f', '#97613b', '#684028'], hair = ['#2a1c18', '#4a2c1c', '#7a4a26', '#c98f45', '#e8c471', '#a8431f', '#1c1a22'], pants = ['#1b2140', '#3b5a8c', '#6b5a48', '#2c2c36', '#5f6675'];
  const rang = []; seats.map(([p], i) => [o.rang(p), i]).sort((a, b) => a[0] - b[0]).forEach(([, i], n) => { rang[i] = n; });
  /* Eine Gruppe je Stufe, Frisur und Tribüne: was hinter der Kamera liegt, fällt als Ganzes weg */
  const G = new Map(), flags = []; let nf = 0;
  seats.forEach(([p, yaw, home, sitzt], i) => {
    const st = rang[i] < o.nah ? 0 : rang[i] < o.nah + o.mitte ? 1 : rang[i] < o.nah + o.mitte + o.fern ? 2 : 3, fr = st === 0 ? pick(['kurz', 'zopf', 'muetze', 'locken', 'lang']) : st === 1 ? pick(['kurz', 'muetze', 'lang']) : '';
    const k = [st, fr, !!sitzt, st === 0 ? p.x < 0 : Math.round(yaw / 0.8) + (Math.abs(p.x) > 14 && p.z > 27 ? 'b' : 'a')].join('|');
    const fahne = home && nf < 70 && rnd() < 0.20; if (fahne) nf++;
    if (!G.has(k)) G.set(k, { st, fr, sitzt: !!sitzt, L: [] }); G.get(k).L.push([p, yaw, home, fahne]);
  });
  const umriss = [];
  for (const { st, fr, sitzt, L } of G.values()) {
    const [geo, hull] = st === 3 ? fanWinzig(sitzt) : st === 2 ? fanFern(sitzt) : fanFigur(sitzt, fr, st === 0), n = L.length, hip = fanHip(sitzt), A = { iS: new Float32Array(n * 4), iT: new Float32Array(n * 3), iH: new Float32Array(n * 3), iP: new Float32Array(n * 3), iM: new Float32Array(n * 4) };
    const im = new T.InstancedMesh(geo, fanMat(o, sitzt, false), n);
    L.forEach(([p, yaw, home, fahne], i) => {
      const s = 1 + rnd() * 0.22; m4.compose(p, q.setFromAxisAngle(up, yaw + (rnd() - 0.5) * 0.5), v.set(s, s, s)); im.setMatrixAt(i, m4);
      c.set(pick(skins)).toArray(A.iS, i * 4); A.iS[i * 4 + 3] = home ? 1 : 0; c.set(pick(home ? homeC : gastC)).toArray(A.iT, i * 3); c.set(pick(hair)).toArray(A.iH, i * 3); c.set(pick(pants)).toArray(A.iP, i * 3);
      const r = rnd(); A.iM.set([rnd(), fahne ? 3 : r < 0.45 ? 0 : r < 0.75 ? 1 : 2, fahne ? 0 : sitzt ? 0.1 + rnd() * 0.12 : 0.2 + rnd() * 0.5, home && rnd() < 0.4 ? 1 : 0], i * 4);
      if (fahne) flags.push([m4.clone(), hip]);
    });
    const bs = new T.Sphere().setFromPoints(L.map((x) => x[0])); bs.radius += 2.5;
    for (const g of [geo, hull]) if (g) { for (const a in A) g.setAttribute(a, new T.InstancedBufferAttribute(A[a], a === 'iM' || a === 'iS' ? 4 : 3)); g.boundingSphere = bs; }
    S.add(im);
    if (hull && !softLook()) { const u = new T.InstancedMesh(hull, fanMat(o, sitzt, true), n); u.instanceMatrix = im.instanceMatrix; S.add(u); umriss.push(u); }
  }
  if (flags.length) fanFlags(o, flags, homeC); return umriss;
}
/* Fahnen in deiner Trikotfarbe, die Stange steckt in der erhobenen Hand */
function fanFlags(o, flags, homeC) {
  const T = THREE, n = flags.length, m4 = new T.Matrix4(), c = new T.Color();
  const wave = (mat, tuch) => { mat.onBeforeCompile = (sh) => { sh.uniforms.uT = o.time; sh.uniforms.uH = o.hype; sh.vertexShader = 'uniform float uT; uniform float uH;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z;' + (tuch ? ' float q = position.x + 0.31; transformed.z += sin(uT * 7.0 + ph + q * 4.5) * 0.13 * q;' : '') + ' transformed.x += (position.y - 0.25) * sin(uT * (1.8 + ph * 0.01) + ph) * (0.06 + 0.12 * min(uH, 1.0));'); }; mat.customProgramCacheKey = () => tuch ? 'fan-tuch' : 'fan-stange'; return mat; };
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = 96; cv.height = 64; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 96, 64); g.fillStyle = 'rgba(20,20,46,0.28)'; g.fillRect(0, 22, 96, 20);
  g.fillStyle='#192039';g.fillRect(0,4,96,6);g.fillRect(0,54,96,6);
  g.save();g.translate(48,32);g.rotate(Math.PI*.25);g.fillRect(-18,-18,36,36);g.restore();
  g.fillStyle='#fff9cd';g.font='900 italic 25px sans-serif';g.textAlign='center';g.fillText('A',48,41); const ft = new T.CanvasTexture(cv); ft.encoding = T.sRGBEncoding;
  /* y = 0 liegt hier auf der Hüfte, die Hand bei x = -0.31, y = 0.64 */
  const F = new T.InstancedMesh(new T.PlaneGeometry(1.2, 0.75, 7, 1).translate(0.29, 1.62, 0.04), wave(new T.MeshBasicMaterial({ map: ft, side: T.DoubleSide }), true), n), pole = new T.InstancedMesh(new T.CylinderGeometry(0.02, 0.02, 1.55, 4).translate(-0.31, 1.225, 0.04), wave(new T.MeshBasicMaterial({ color: '#d8d2c4' }), false), n);
  flags.forEach(([m, hip], i) => { m4.makeTranslation(0, hip, 0).premultiply(m); F.setMatrixAt(i, m4); pole.setMatrixAt(i, m4); F.setColorAt(i, c.set(homeC[i % 3 === 2 ? 5 : i % 2 ? 2 : 0])); }); F.frustumCulled = pole.frustumCulled = false; o.parent.add(F, pole);
}
const tint = (v) => Math.max(0, Math.min(12, Math.round(v * 12)));
function thin(g, z, colors) {
  const A = g.attributes, P = A.position, N = A.normal, C = A.color, S = A.skinIndex, ix = g.index, map = new Map(), to = new Uint32Array(P.count), pos = [], nor = [], col = [], si = [], cnt = [], finish = [];
  for (let i = 0; i < P.count; i++) {
    /* Schlüssel als eine Zahl (unter 2^53), viel schneller als Text: Ort je 10 Bit, Gelenk, Farbe, Richtung */
    let k = (((Math.round(P.getX(i) / z) + 512) * 1024 + Math.round(P.getY(i) / z) + 512) * 1024 + Math.round(P.getZ(i) / z) + 512) * 40 + S.getX(i);
    if (colors) k = ((((k * 13 + tint(C.getX(i))) * 13 + tint(C.getY(i))) * 13 + tint(C.getZ(i))) * 27) + (Math.round(N.getX(i)) + 1) * 9 + (Math.round(N.getY(i)) + 1) * 3 + Math.round(N.getZ(i)) + 1;
    let n = map.get(k); if (n == null) { n = cnt.length; map.set(k, n); cnt.push(0); if(colors)finish.push(A.uv.getX(i),A.uv.getY(i)); pos.push(0, 0, 0); nor.push(0, 0, 0); col.push(C.getX(i), C.getY(i), C.getZ(i)); si.push(S.getX(i), 0, 0, 0); }
    to[i] = n; cnt[n]++; pos[n * 3] += P.getX(i); pos[n * 3 + 1] += P.getY(i); pos[n * 3 + 2] += P.getZ(i); nor[n * 3] += N.getX(i); nor[n * 3 + 1] += N.getY(i); nor[n * 3 + 2] += N.getZ(i);
  }
  const m = cnt.length, idx = [], w = new Float32Array(m * 4);
  for (let n = 0; n < m; n++) { w[n * 4] = 1; const l = Math.hypot(nor[n * 3], nor[n * 3 + 1], nor[n * 3 + 2]) || 1; for (let j = 0; j < 3; j++) { pos[n * 3 + j] /= cnt[n]; nor[n * 3 + j] /= l; } }
  for (let i = 0; i < ix.count; i += 3) { const a = to[ix.getX(i)], b = to[ix.getX(i + 1)], c = to[ix.getX(i + 2)]; if (a !== b && b !== c && a !== c) idx.push(a, b, c); }
  const q = new THREE.BufferGeometry(), F = (n, a, s) => q.setAttribute(n, new THREE.BufferAttribute(a, s)); q.setIndex(m > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1));
  if(colors)F('uv',new Float32Array(finish),2);
  F('position', new Float32Array(pos), 3); F('normal', new Float32Array(nor), 3); F('color', new Float32Array(col), 3); F('skinIndex', new Uint8Array(si), 4); F('skinWeight', w, 4); return q;
}

// The batched skin has no image texture: carry the original roughness
// and metalness through its two UV components, including the low LOD.
// Keep the shirt numbers on their own textured geometry.
function comicKit(cloth,wear){
  const m=rimLight(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62}), '#6f7f9a');
  const rim=m.onBeforeCompile;
  m.onBeforeCompile=(sh,r)=>{
    rim(sh,r);
    sh.uniforms.uStride=cloth;sh.uniforms.uWear=wear;
    sh.vertexShader='uniform vec2 uStride; varying vec2 vKitFinish; varying vec3 vBind;\n'+sh.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      vBind=position;vKitFinish = uv;
      if(uv.x>1.5){
       vKitFinish.x-=2.;
       float hem=1.-smoothstep(.88,1.22,position.y);
       transformed.z+=sign(position.z)*hem*(.006+.012*uStride.y)*sin(31.*position.x+2.*uStride.x);
      }`);
    sh.fragmentShader='uniform vec3 uWear; varying vec3 vBind; varying vec2 vKitFinish;\n'+sh.fragmentShader
      .replace('#include <roughnessmap_fragment>','float roughnessFactor = max(.22,vKitFinish.x-.17*uWear.y);')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor = vKitFinish.y;')
      .replace('#include <output_fragment>',`
        // Soft modelling clay: a wide terminator, warm light through the edge, a broad sheen.
        float grime=(1.-smoothstep(.20,1.04,vBind.y))*uWear.x;
        vec2 speck=floor(vBind.xy*48.+vBind.z*29.);
        float stain=fract(52.982*fract(dot(speck,vec2(.06711,.005837))));
        float wetEdge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        outgoingLight=mix(outgoingLight,mix(vec3(.067,.093,.069),vec3(.39,.115,.049),uWear.z),
          grime*(.22+.58*smoothstep(.71,.86,stain)));
        outgoingLight+=vec3(.13,.21,.29)*uWear.y*wetEdge;
        float keyBand = dot(normal,vec3(-.44,.78,.44));
        float wrap = smoothstep(-.75,.85,keyBand);
        float edge = pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.4);
        outgoingLight *= mix(vec3(.80,.80,.93),vec3(1.10,1.07,1.02),wrap);
        outgoingLight += diffuseColor.rgb * vec3(.20,.07,.035) * (1.-abs(wrap*2.-1.));
        outgoingLight += (diffuseColor.rgb*.5+vec3(.10,.085,.07)) * edge * (.25+.75*clamp(normal.y*.6+.4,0.,1.));
        outgoingLight += vec3(.085,.075,.06) * smoothstep(.72,1.,keyBand) * (1.-.6*vKitFinish.x);
        outgoingLight += vKitFinish.y * (.33*diffuseColor.rgb + vec3(.56,.48,.31)*smoothstep(.88,.94,keyBand));
        #include <output_fragment>`);
  };
  m.customProgramCacheKey=()=>'asche-clay-kit-v2';
  return m;
}

// A soft round mark laid onto the head: every point is projected onto the
// surface and takes its normal. The head is the same model for everyone, so
// the projection is done once per place; only the colours differ.
const facePlaces=new Map();
const faceMat=()=>new T.MeshStandardMaterial({color:'#ffffff',roughness:.62,metalness:0,vertexColors:true});
function facePatch(head,x,y,z,w,h,rim,core,lift=.0011){
  const key=[x,y,z,w,h].join();let base=facePlaces.get(key);
  const rings=w>.02?5:1,around=w>.02?20:8;
  if(!base){
    head.updateWorldMatrix(true,true);
    const meshes=[];head.traverse(o=>{if(o.isMesh&&o.userData.km)meshes.push(o)});
    const dir=new T.Vector3(x,y,z).normalize(),right=new T.Vector3(0,1,0).cross(dir).normalize(),up=dir.clone().cross(right);
    const ray=new T.Raycaster(),inv=head.matrixWorld.clone().invert(),pos=[],nor=[],idx=[];
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3(),bary=new T.Vector3();
    const place=(u,v)=>{
      const from=dir.clone().multiplyScalar(1).addScaledVector(right,u*w).addScaledVector(up,v*h).applyMatrix4(head.matrixWorld);
      ray.set(from,dir.clone().negate().transformDirection(head.matrixWorld));
      const hit=ray.intersectObjects(meshes,false)[0];if(!hit)return false;
      const at=hit.object.geometry.attributes,q=hit.object.worldToLocal(hit.point.clone()),f=hit.face;
      T.Triangle.getBarycoord(q,a.fromBufferAttribute(at.position,f.a),b.fromBufferAttribute(at.position,f.b),c.fromBufferAttribute(at.position,f.c),bary);
      n.set(0,0,0).addScaledVector(a.fromBufferAttribute(at.normal,f.a),bary.x).addScaledVector(b.fromBufferAttribute(at.normal,f.b),bary.y).addScaledVector(c.fromBufferAttribute(at.normal,f.c),bary.z);
      n.transformDirection(hit.object.matrixWorld).transformDirection(inv);
      hit.point.applyMatrix4(inv).addScaledVector(n,lift);pos.push(hit.point.x,hit.point.y,hit.point.z);nor.push(n.x,n.y,n.z);return true;
    };
    let whole=place(0,0);
    for(let i=1;i<=rings;i++)for(let j=0;j<around;j++){const t=j/around*Math.PI*2;whole=place(Math.cos(t)*i/rings,Math.sin(t)*i/rings)&&whole}
    if(whole)for(let j=0;j<around;j++){
      const k=(j+1)%around;idx.push(0,1+j,1+k);
      for(let i=1;i<rings;i++){const p=1+(i-1)*around,q=p+around;idx.push(p+j,q+j,q+k,p+j,q+k,p+k)}
    }
    base={pos:whole?pos:[0,0,0],nor:whole?nor:[0,0,1],idx};facePlaces.set(key,base);
  }
  const geo=new T.BufferGeometry(),col=[],c=new T.Color();
  for(let i=0;i<base.pos.length/3;i++){
    const k=i?(Math.floor((i-1)/around)+1)/rings:0,f=(1-k*k)**1.5;c.copy(rim).lerp(core,rings>1?f:1);col.push(c.r,c.g,c.b);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(base.pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(base.nor,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(base.idx);return geo;
}
// Every choice of the player editor as plain values for a model.
function figure(player){
 const {look={},i=0,team=0,gk}=player;
 const hairStyles=['sweep','buzz','locken','afro','zopf','dutt','zoepfe','iro'];
 const index=Math.max(0,i)%4;
 const skin=look.skin||['#b5744b','#704331','#e4a775','#955335'][index];
 const jersey=gk?(team?'#ffb127':'#17b8dd'):team?look.shirt||'#e83346':look.shirt||'#d4fc61';
 const hair=hairStyles.includes(look.cut)?look.cut:(team?['iro','buzz','zoepfe','sweep']:['sweep','locken','afro','dutt'])[index];
 const fig={street:player.street===true,skin,jersey,hair,hairCol:look.hair||['#25202b','#291a14','#431b13','#c08a47'][index],
   gender:look.appearance==='Mädchen / Frau'?'f':'m',shorts:team?'#291b45':'#102e46',
   shoe:{c:gk?'#182b4b':team?'#2a1743':'#132336',a:team?'#ffcb36':'#18dbd6'},
   hat:look.hat,neck:look.neck,ears:look.ears,age:look.type,face:look.face??[1,4,7,2,6,9,5,8][(Math.max(0,i)+(team?4:0))%8],
   width:look.body==='Kräftig'?1.38:look.body==='Schlank'?.80:1,keeper:gk,number:gk?1:i===0?10:4+i};
 const fit={copper:['#ff712e','#ffd794','#502834'],tide:['#12d5ce','#e6fff6','#101451'],nova:['#e860ff','#fbff68','#241143'],ember:['#ff495d','#ffe689','#351e43'],wave:['#008d9f','#59fbe6','#052b4e'],flare:['#ff5a26','#fff386','#462351'],midnight:['#5c39bb','#f19dff','#210f42']}[look.style];
 if(Array.isArray(fit)&&!gk&&!team){
   if(['copper','tide','nova'].includes(look.style))fig.jersey=fit[0];
   fig.shoe={c:fit[0],a:fit[1],shine:true};fig.shorts=fit[2];fig.accent=fit[0];
 }
 const kicks=[null,['#ed4830','#ffe671'],['#d9ffff','#1b79f9'],['#bcff32','#41058e']][look.kicks];
 if(kicks&&!team&&!gk)fig.shoe={c:kicks[0],a:kicks[1],shine:true};
 return fig;
}
class StreetRig {
  constructor(scene,player,preview){
    this.T=T;this.scene=scene;
    const fig=this.fig=figure(player);
    HAARE.low=!preview;
    try{this.build(fig)}finally{HAARE.low=false}
    this.root=this.ch.root;this.bake(!preview&&(player.i||0)!==0);this.setFace('focus');
  }
  mat(color, o) { return new this.T.MeshStandardMaterial(Object.assign({ color, roughness: 0.62, metalness: 0 }, o || {})); }
  add(parent, geo, material, pos, rot, scl) {
    const m = new this.T.Mesh(geo, material); m.castShadow = true; m.receiveShadow = true;
    if (pos) m.position.set(pos[0], pos[1], pos[2]); if (rot) m.rotation.set(rot[0], rot[1], rot[2]); if (scl) m.scale.set(scl[0], scl[1], scl[2]);
    parent.add(m); return m;
  }
  grp(parent, pos) { const g = new this.T.Group(); if (pos) g.position.set(pos[0], pos[1], pos[2]); parent.add(g); return g; }
  tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new this.T.CanvasTexture(c); t.encoding = this.T.sRGBEncoding; return t; }
  build(F){
    const add=this.add.bind(this),mat=this.mat.bind(this),fem=F.gender==='f';
    const skinM = mat(F.skin), jerM = mat(F.jersey), hairM = mat(F.hairCol, { roughness: 0.75 }), shortsM = mat(F.shorts);
    const torsoM=mat(F.jersey,{roughness:.88});torsoM.userData.fabric=true;
    const shape=F.width-1,depth=1+shape*.83;
    const youth=F.age==='Kind'?1:F.age==='Jugendlich'?.42:0;
    const SH = F.shoe, bootM = mat(SH.c, { roughness: SH.shine ? 0.22 : 0.35, metalness: SH.shine ? 0.55 : 0 });
    if (SH.glow) { bootM.emissive = new T.Color(SH.glow); bootM.emissiveIntensity = 0.35; }
    const stripeM = SH.a ? mat(SH.a) : jerM, inkM = mat('#17131f', { roughness: 0.25 }), tieM = mat(F.jersey);
    const root = this.grp(this.scene); root.rotation.y = 0.35;
    const FG=source('figur');
    const trimM = mat(luminance(F.jersey) > 0.7 ? '#1f6fd6' : '#ffffff'), soleM = mat('#26232e', { roughness: 0.8 }), sockMt = mat(F.jersey);
    const seg = (name, parent, map, mirror, scl) => {
      const src = FG.getObjectByName(name); if (!src) return null;
      const o = src.clone(true); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set((mirror ? -1 : 1) * (scl ? scl[0] : 1), 1, 1);
      o.traverse((m) => { if (m.isMesh) { m.material = map[m.material.name] || skinM; m.castShadow = true; m.receiveShadow = true; m.userData.km = true; } });
      if(/pelvis|thigh|shin|uarm/.test(name)){
       const gain=1+shape*(name==='seg_pelvis'?.81:name==='seg_thigh'?.71:.40);
       o.scale.x*=gain;o.scale.z*=gain;
      }
      parent.add(o); return o;
    };
    const J = {};
    J.hips = this.grp(root, [0, 0.8, 0]);
    seg('seg_pelvis', J.hips, { shorts: shortsM, trim: shortsM }, false, fem ? [1.06] : null);
    const leg = (side) => {
      const hip = this.grp(J.hips, [side * 0.095, -0.02, 0]);
        seg('seg_thigh', hip, { shorts: shortsM, trim: trimM, skin: skinM }, side < 0);
        const knee = this.grp(hip, [0, -0.37, 0]); seg('seg_shin', knee, { skin: skinM, sock: sockMt, trim: trimM }, side < 0);
        const ank = this.grp(knee, [0, -0.36, 0]); seg('seg_boot', ank, { boot: bootM, sole: soleM, stripe: stripeM }, side < 0);
        // Coloured bands and ankle detailing are baked into the skinned kit.
        const band=(parent,radius,h,y,cloth)=>{
          const seam=add(parent,new T.CylinderGeometry(radius,radius*.98,h,12),cloth,[0,y,0]);
          seam.userData.noHull=true;
        };
        band(knee,.065,.037,-.119,shortsM);
        band(knee,.064,.021,-.161,trimM);
        band(knee,.049,.043,-.313,shortsM);
        for(let i=0;i<2;i++)add(ank,new T.BoxGeometry(.083,.012,.014),trimM,[0,.033-i*.012,.051+i*.03],[0,side*.18,0]).userData.noHull=true;
        return { hip, knee, ank };
    };
    const Lg = leg(1), Rg = leg(-1);
    J.spine = this.grp(J.hips, [0, 0.06, 0]);
    seg('seg_torso', J.spine, { jersey: torsoM, trim: trimM, skin: skinM }, false, fem ? [0.9] : null);
    if(F.accent){
     const patch=mat(F.accent);
     if(F.accent==='#ff495d'){
      for(let j=0;j<3;j++){
       const slash=add(J.spine,new T.BoxGeometry(.235,.037,.021),j===1?stripeM:patch,[0,.165+j*.05,.118],[0,0,-.42]);
       slash.userData.noHull=true;
      }
     }
     for(const side of [-1,1]){
      add(J.spine,new T.BoxGeometry(.061,.34,.047),patch,[side*.138,.222,.08],[0,0,-side*.1]).userData.noHull=true;
      add(J.spine,new T.BoxGeometry(.126,.038,.051),patch,[side*.139,.394,.071],[0,0,side*.44]).userData.noHull=true;
     }
    }
    const collar=add(J.spine,new T.TorusGeometry(.098,.014,6,22),trimM,[0,.462,0],[Math.PI/2,0,0],[1,.93,1]);
    collar.userData.noHull=true;
    for(const side of [-1,1]){
     add(J.spine,new T.BoxGeometry(.029,.24,.033),stripeM,[side*.159,.16,.048],[0,0,-side*.09]).userData.noHull=true;
    }
    const numTex=this.tex(192,192,(g,w,h)=>{
      const dark=luminance(F.jersey)>.45,ink=dark?'#12223e':'#fffae8';
      g.translate(96,94);g.transform(1,0,-.12,1,0,0);
      g.fillStyle=F.shorts;g.fillRect(-84,-29,168,18);g.fillRect(-74,-6,148,19);
      g.font='1000 114px Impact, sans-serif';g.textAlign='center';g.textBaseline='middle';
      g.strokeStyle=dark?'#fffbd9':'#17172a';g.lineWidth=12;
      g.strokeText(String(F.number),0,3,141);
      g.fillStyle=ink;g.fillText(String(F.number),0,3,141);
      for(let i=-1;i<=1;i++)g.fillRect(i*22-7,-79,14,10);
      g.fillRect(-48,60,96,7);g.fillStyle=SH.a;g.fillRect(-37,72,74,7);
    });
    const num = new T.Mesh(new T.PlaneGeometry(.225,.225),new T.MeshStandardMaterial({map:numTex,transparent:true,roughness:.6}));
    num.position.set(0,.247,.131);J.spine.add(num);
    for(const s of [-1,1]){
      add(J.spine,new T.BoxGeometry(.135,.034,.028),shortsM,[s*.057,.391,.103],[0,s*.19,s*.47]).userData.noHull=true;
      add(J.spine,new T.BoxGeometry(.102,.027,.169),stripeM,[s*.132,.445,0],[0,0,-s*.18]).userData.noHull=true;
    }
    const arm = (side) => {
      const sh = this.grp(J.spine, [side * (fem ? 0.19 : 0.205), 0.39, 0]);
        seg('seg_uarm', sh, { jersey: jerM, trim: trimM, skin: skinM }, side < 0);
        add(sh,new T.CylinderGeometry(.065,.064,.037,12),shortsM,[0,-.132,0]).userData.noHull=true;
        const el = this.grp(sh, [0, -0.27, 0]); seg('seg_farm', el, { skin: skinM }, side < 0);

        if(F.keeper){
          add(el,new T.SphereGeometry(.074,12,8),trimM,[0,-.254,.01],null,[1,1.3,1]);
          // Separated latex fingers and dark knuckle seams are merged into
          // the forearm skin, so a save needs no extra draw calls.
          for(let j=0;j<4;j++){
            const tilt=(j-1.5)*.136;
            add(el,new T.CapsuleGeometry(.016,.052-.006*Math.abs(j-1.5),3,6),trimM,
              [tilt*.30,-.327+.009*Math.abs(j-1.5),.03],[-.21,0,tilt]).userData.noHull=true;
          }
          add(el,new T.CylinderGeometry(.065,.065,.044,12),shortsM,[0,-.201,.01]);
          add(el,new T.SphereGeometry(.038,8,6),trimM,[-side*.061,-.249,.032],null,[1,1.42,1]);
          for(const k of [-1,0,1])add(el,new T.BoxGeometry(.024,.068,.015),jerM,[k*.033,-.277,.077]).userData.noHull=true;
        }else{
          // Cartoon hands, large enough to read next to the oversized head.
          // The palm faces the body and the thumb points forward.
          add(el,new T.SphereGeometry(.058,12,8),skinM,[0,-.250,.004],null,[.62,1.02,1]);
          for(let j=0;j<4;j++){
            const off=j-1.5,rim=.007*Math.abs(off-.4);
            add(el,new T.CapsuleGeometry(.0165,.050-rim,3,6),skinM,[-side*.008,-.318+rim,.004-off*.029],[off*.10,0,-side*.20]);
          }
          add(el,new T.CapsuleGeometry(.0185,.040,3,6),skinM,[-side*.012,-.262,.066],[-.72,0,-side*.15]);
        }
        return { sh, el };
    };
    const La = arm(1), Ra = arm(-1);
    // Folded hems, lacing and the seam of the shorts follow the skeleton.
    const piping=mat(F.accent||F.shoe.a);
    for(const [side,leg] of [[-1,Rg],[1,Lg]]){
      const tape=add(leg.hip,new T.BoxGeometry(.012,.134,.024),piping,[side*.09*(1+shape*.65),-.116,.023]);
      tape.userData.noHull=true;
      for(let j=0;j<3;j++){
       const stud=add(leg.ank,new T.BoxGeometry(.078,.015,.022),soleM,[0,-.071,.107-.057*j]);
       stud.userData.noHull=true;
      }
    }
    for(const arm of [La,Ra]){
     const hem=add(arm.sh,new T.CylinderGeometry(.067,.064,.013,12),piping,[0,-.15,0]);
     hem.userData.noHull=true;
    }
    const r = 0.25;
    J.head = this.grp(J.spine, [0, 0.54, 0]);
    const head = this.grp(J.head, [0, 0.23, 0]);
    seg('seg_head', head, { skin: skinM, skinShade: mat(new T.Color(F.skin).multiplyScalar(0.78)) });
    const face = { eyes: [], brows: [] };
    for (const s of [-1, 1]) {
      const e = this.grp(head, [s * 0.09, 0.035, r * 0.9]);
      add(e, new T.SphereGeometry(0.041, 16, 12), inkM, null, null, [0.85, 1.15, 0.5]);
      add(e, new T.SphereGeometry(0.012, 8, 8), new T.MeshBasicMaterial({ color: '#ffffff' }), [-0.011, 0.018, 0.02]);
      add(e,new T.SphereGeometry(.007,6,5),mat('#a3edff'),[.01,-.018,.019]).userData.noHull=true;
      face.eyes.push(e);
      const brow=this.grp(head,[s*.092,.115,r*.92]);
      add(brow,new T.CapsuleGeometry(.011,.055,4,6),mat(F.hairCol),null,[0,0,Math.PI/2+s*.15]);
      face.brows.push(brow);
      if (fem) for (let k = 0; k < 2; k++) add(head, new T.BoxGeometry(0.032, 0.008, 0.01), inkM, [s * (0.128 + k * 0.006), 0.072 - k * 0.02, r * 0.86], [0, -s * 0.5, s * (0.5 - k * 0.35)]);
    }
    for(const s of [-1,1]){
      // Blush and freckles lie in the skin itself, so no profile shows a bump.
      const tone=new T.Color(F.skin),blush=tone.clone().lerp(new T.Color('#ff6f7f'),.38),dot=tone.clone().multiplyScalar(.62);
      add(head,facePatch(head,s*.145,-.058,.205,.056,.040,tone,blush),faceMat()).userData.noHull=true;
      for(let i=0;i<3;i++)add(head,facePatch(head,s*(.120+i*.022),-.036-(i%2)*.018,.215,.0058,.0058,dot,dot,.0016),faceMat()).userData.noHull=true;
      add(head,new T.SphereGeometry(.042,10,7),skinM,[s*.237,-.011,.028],null,[.83,1.26,.68]);
    }
    face.smile = add(head, new T.TorusGeometry(0.042, 0.01, 6, 16, Math.PI), inkM, [0, -0.08, r * 0.95], [0.2, 0, Math.PI]);
    face.open = add(head, new T.SphereGeometry(0.05, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#7a1f2b'), [0, -0.07, r * 0.93], [0.25, 0, 0], [1.1, 0.9, 0.5]);
    // Clenched teeth for duels and hard shots.
    face.teeth = this.grp(head, [0, -0.085, r * 0.945]);
    add(face.teeth, new T.BoxGeometry(0.098, 0.040, 0.012), inkM, [0, 0, 0], [0.2, 0, 0]).userData.noHull = true;
    for (let i = 0; i < 4; i++) add(face.teeth, new T.BoxGeometry(0.0185, 0.025, 0.012), mat('#fff8ea'), [(i - 1.5) * 0.021, 0, 0.006], [0.2, 0, 0]).userData.noHull = true;
    face.teeth.visible = false;
    face.o = add(head, new T.TorusGeometry(0.02, 0.01, 8, 14), inkM, [0, -0.095, r * 0.95], [0.2, 0, 0]);

    hairM.dispose();
    // Keep accessories in the same skinned draw as the kit. Under a hat
    // use cropped sides to avoid cutting the crown through long hair.
    const hat=F.hat==='flame'?'cap':F.hat==='neon'?'beanie':F.hat,covered=['cap','reverse','beanie','bucket'].includes(hat);
    const hair=HAARE.build(this,covered?'buzz':F.hair,head,F,tieM,r);
    const dark=mat(F.hat==='flame'?'#ff3e16':F.hat==='neon'?'#d9ff3a':'#122136'),cream=mat('#fff2c6'),gold=mat('#ffc64a',{roughness:.24,metalness:.70}),silver=mat('#cceafa',{roughness:.20,metalness:.75});
    const metal=F.neck==='ice'?mat('#56f5ff',{emissive:0x0b4367,metalness:.2}):F.neck==='silver'?silver:gold;
    const piece=(parent,geometry,m,pos,rot,scale)=>{
     const obj=add(parent,geometry,m,pos,rot,scale);obj.userData.noHull=true;return obj;
    };
    if(covered){
     const hatRoot=this.grp(head,[0,.096,0]);
     hatRoot.rotation.y=hat==='reverse'?Math.PI:0;
     if(hat==='cap'||hat==='reverse'){
      piece(hatRoot,new T.SphereGeometry(.284,28,12,0,Math.PI*2,0,Math.PI/2),dark,[0,0,0],null,[1,.83,1.05]);
      piece(hatRoot,new T.CylinderGeometry(.284,.282,.052,28),jerM,[0,.009,0]);
      piece(hatRoot,new T.SphereGeometry(.227,24,8),jerM,[0,-.013,.248],[.11,0,0],[1,.084,.79]);
      piece(hatRoot,new T.SphereGeometry(.028,10,8),jerM,[0,.234,0]);
      piece(hatRoot,new T.BoxGeometry(.061,.061,.013),cream,[0,.097,.276],[-.35,0,Math.PI/4]);
     }else if(hat==='beanie'){
      piece(hatRoot,new T.SphereGeometry(.283,28,14,0,Math.PI*2,0,1.73),jerM,[0,.047,-.021],[-.2,0,0],[1,1.09,1.05]);
      piece(hatRoot,new T.CylinderGeometry(.294,.29,.097,28),dark,[0,.021,0]);
      piece(hatRoot,new T.BoxGeometry(.105,.055,.013),cream,[.05,.024,.285],[0,.16,0]);
      piece(hatRoot,new T.SphereGeometry(.076,14,10),jerM,[0,.334,-.099]);
     }else{
      piece(hatRoot,new T.CylinderGeometry(.22,.29,.205,24),dark,[0,.104,0]);
      piece(hatRoot,new T.CylinderGeometry(.277,.292,.061,24),jerM,[0,.024,0]);
      piece(hatRoot,new T.CylinderGeometry(.294,.397,.077,32),dark,[0,-.047,0]);
      piece(hatRoot,new T.CylinderGeometry(.397,.401,.013,32),jerM,[0,-.091,0]);
     }
    }
    if(F.neck==='gold'||F.neck==='silver'||F.neck==='ice'){
     const points=[[-.125,.443,.03],[-.108,.397,.116],[0,.306,.156],[.108,.397,.116],[.125,.443,.03]];
     const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
     piece(J.spine,new T.TubeGeometry(curve,20,.009,6,false),metal,[0,0,0]);
     piece(J.spine,new T.CylinderGeometry(.033,.033,.016,12),metal,[0,.293,.156],[Math.PI/2,0,0]);
    }
    for(const side of [-1,1]){
     if(F.ears==='hoops')piece(head,new T.TorusGeometry(.045,.009,6,18),gold,[side*.249,-.096,.069],[0,side*.4,0]);
     if(F.ears==='studs')piece(head,new T.OctahedronGeometry(.028),silver,[side*.249,-.055,.084]);
    }

    // Team accents stay on the upper arm and wrist during every pose.
    const band=mat(F.number===10?'#ff922f':F.shorts);
    add(La.sh,new T.CylinderGeometry(.069,.065,.052,16),band,[0,-.083,0]);
    for(const arm of [La,Ra])add(arm.el,new T.CylinderGeometry(.038,.037,.046,14),trimM,[0,-.179,0]);
    J.spine.scale.set(F.width*(1-youth*.09),1,depth);
    const headSize=1+.135*youth;
    J.head.scale.set(headSize/J.spine.scale.x,headSize,headSize/depth);
    for(const arm of [La,Ra]){
      arm.sh.scale.x=1/J.spine.scale.x;arm.sh.scale.z=1/depth;
    }
    for(const eye of face.eyes)eye.position.x*=1+youth*.08;
    face.smile.scale.x=1+youth*.21;
    const hull = new T.MeshBasicMaterial({ color: '#1a1424', side: T.BackSide }), list = [];
    root.traverse((o) => { if (o.isMesh && !o.material.transparent && o.material !== inkM && o.material.type !== 'MeshBasicMaterial' && !o.userData.noHull) { o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius > 0.035) list.push(o); } });
    for (const o of list) {
      if (o.userData.km) {
        const g0 = o.geometry; let hg = g0.userData.hull;
        if (!hg) { hg = g0.clone(); const ps = hg.attributes.position, ns = hg.attributes.normal; for (let i = 0; i < ps.count; i++) ps.setXYZ(i, ps.getX(i) + ns.getX(i) * 0.0095, ps.getY(i) + ns.getY(i) * 0.0095, ps.getZ(i) + ns.getZ(i) * 0.0095); g0.userData.hull = hg; }
        const hl = new T.Mesh(hg, hull); hl.userData.shared = true; o.add(hl); continue;
      }
      const p = o.geometry.parameters || {}; const rad = p.radiusTop ? Math.max(p.radiusTop, p.radiusBottom) : p.radius || o.geometry.boundingSphere.radius;
      const kx = 1 + 0.011 / rad, ky = p.height ? 1 + 0.004 / (p.height / 2) : p.length ? 1 + 0.011 / (p.length / 2 + rad) : kx;
      const hl = new T.Mesh(o.geometry, hull); hl.scale.set(kx, ky, kx); o.add(hl);
    }

    this.ch={root,J,Lg,Rg,La,Ra,head,face,hair};
  }
  setFace(m) { const f = this.ch.face; f.smile.visible = m === 'focus'; f.open.visible = m === 'cheer'; f.o.visible = m === 'shock'; f.teeth.visible = m === 'strain'; for (const e of f.eyes) e.scale.set(1, m === 'cheer' ? 0.32 : m === 'shock' ? 1.25 : 1, 1); f.brows.forEach((b) => { b.position.y = m === 'shock' ? 0.14 : 0.115; }); this.mood = m; }
  bake(compact) {
    const T = THREE, ch = this.ch, root = this.root;
    root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.updateMatrixWorld(true);
    const bones = [root, ch.J.hips, ch.Lg.hip, ch.Lg.knee, ch.Lg.ank, ch.Rg.hip, ch.Rg.knee, ch.Rg.ank, ch.J.spine, ch.La.sh, ch.La.el, ch.Ra.sh, ch.Ra.el, ch.J.head, ...ch.hair.sway, ...ch.face.eyes, ...ch.face.brows];
    const keep = new Set([ch.face.smile, ch.face.open, ch.face.o, ch.face.teeth]);
    const boneOf = (o) => { for (let p = o; p; p = p.parent) { const i = bones.indexOf(p); if (i >= 0) return i; } return 0; };
    const parts = { body: [], hull: [] }, drop = [], skin = new T.Color(this.fig.skin);
    let num = null;
    root.traverse((m) => {
      if (!m.isMesh) return;
      let k = m; while (k && !keep.has(k)) k = k.parent;
      if (k) return;
      const mt = m.material;
      if (mt.map && mt.transparent) { num = m; return; }
      drop.push(m);
      const col = mt.color.clone(); if (mt.transparent) col.lerpColors(skin, mt.color, mt.opacity);
      const list = mt.side === T.BackSide ? parts.hull : parts.body;

      list.push({ m, col, bone: boneOf(m) });
    });
    /* Ecken bleiben geteilt (Index): das spart der Grafikkarte rund zwei Drittel der Rechnungen je Figur */
    const merge = (list) => {
      let n = 0, ni = 0; for (const p of list) { const g = p.m.geometry; n += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), idx = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      const v = new T.Vector3(), nm = new T.Matrix3(); let o = 0, oi = 0;
      for (const p of list) {
        const g = p.m.geometry, A = g.attributes, vc = p.m.material.vertexColors && A.color, mw = p.m.matrixWorld, flip = mw.determinant() < 0, c = A.position.count, gx = g.index, ic = gx ? gx.count : c; nm.getNormalMatrix(mw);
        for (let i = 0; i < c; i++) {
          const d = o + i;
          v.fromBufferAttribute(A.position, i).applyMatrix4(mw).toArray(pos, d * 3);
          v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize().toArray(nor, d * 3);
          col[d * 3] = p.col.r * (vc ? vc.getX(i) : 1); col[d * 3 + 1] = p.col.g * (vc ? vc.getY(i) : 1); col[d * 3 + 2] = p.col.b * (vc ? vc.getZ(i) : 1);
          uv[d*2]=(p.m.material.roughness??.71)+(p.m.material.userData.fabric?2:0);
          uv[d*2+1]=p.m.material.metalness??0;
          si[d * 4] = p.bone; sw[d * 4] = 1;
        }
        for (let i = 0; i < ic; i++) { const s = flip ? (i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i) : i; idx[oi + i] = o + (gx ? gx.getX(s) : s); } /* gespiegelte Teile: Umlaufsinn drehen */
        o += c; oi += ic;
      }
      const g = new T.BufferGeometry(); g.setIndex(new T.BufferAttribute(idx, 1));
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
      g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
      return g;
    };

    const skel=new T.Skeleton(bones);
    const put=(geo,mat,name)=>{
      const s=new T.SkinnedMesh(geo,mat);s.name=name;
      s.frustumCulled=false;root.add(s);s.bind(skel,new T.Matrix4());
    };
    const solid=merge(parts.body),edges=merge(parts.hull);
    this.cloth={value:new T.Vector2()};this.wear={value:new T.Vector3()};
    put(compact?thin(solid,window.Arena3D?.quality==='fast'||window.Arena3D?.quality==='eco'?.018:.010,true):solid,comicKit(this.cloth,this.wear),'street-kit');
    put(thin(edges,compact?.026:.016,false),new T.MeshBasicMaterial({color:'#161425',side:T.BackSide}),'ink-outline');
    edges.dispose();
    // A reduced, skinned silhouette on the pitch follows each foot and arm.
    // Equal-depth fragments are discarded to avoid darkening overlapping limbs.
    const shadow=new T.MeshBasicMaterial({color:0x0c1426,transparent:true,opacity:.30,depthFunc:T.LessDepth,side:T.DoubleSide});
    shadow.forceSinglePass=true;
    shadow.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
        vec4 ground = modelMatrix * vec4(transformed,1.);
        ground.xz += vec2(.52,-.35)*ground.y;
        ground.y=.009;
        vec4 mvPosition=viewMatrix*ground;
        gl_Position=projectionMatrix*mvPosition;`);
    };
    put(thin(solid,.069,false),shadow,'cast-shadow');
    if(compact)solid.dispose();
    for(const m of drop)m.removeFromParent();
    const back=num.clone();back.rotation.y=Math.PI;back.position.set(0,.26,-.125);back.scale.setScalar(1.19);num.parent.add(back);
  }
}
// Only the seats in the middle of the picture get full figures; a phone on a
// low setting draws fewer of them, without the separate outline.
function crowdBudget(){return softLook()?{nah:14,mitte:46,fern:110}:{nah:0,mitte:26,fern:80}}
function crowd(parent,field,shirt,provided,deep=1){
 const seats=[],rnd=seeded(717),hall=field==='hall',rows=hall?3:2;
 if(provided)seats.push(...provided);else for(let row=0;row<rows;row++){
  for(let i=0;i<42;i++){
   const x=(i-20.5)*.92+(rnd()-.5)*.18;
   if(!hall&&(row===1&&Math.abs(x)<8||rnd()<.17))continue;
   const z=hall?-12.1-row*.95*deep:-12.55-row*.94;
   seats.push([new T.Vector3(x,hall?.655+row*.6:0,z),-x*.022,rnd()<(x<0?.85:.30),false]);
  }
 }
 const mood=new FanMood(),time={value:0},hype={value:0},look={value:new T.Vector3()},ola={value:new T.Vector3()},song={value:new T.Vector3()},spot=new T.Vector3();
 const stand=new T.Group();stand.name='supporters';parent.add(stand);
 fanCrowd({parent:stand,time,hype,mood,look,ola,song,col:shirt||'#d4fc61',gast:'#e83346',rim:'#ffe7bd',...crowdBudget(),rang:p=>Math.abs(p.x)-p.z*2},seats,rnd);
 let last=null,lastAccent=null,shout=-8,wave=-1,quiet=16;
 const edge=Math.max(...seats.map(([p])=>Math.abs(p.x)))+3;
 return (g,dt)=>{
  time.value=g.elapsed;
  const goal=g.cinematic?.type==='goal'?g.cinematic:null;
  if(goal&&last!==goal)mood.react(goal.team?'gast':'heim',(goal.duration||2.2)+(goal.live?.duration||0));
  if(g.deadBall?.corner&&g.deadBall.age<.02)mood.react('knapp',1.05);
  if(!goal&&g.nearMiss>g.elapsed&&mood.k!=='knapp')mood.react('knapp',.8);
  if(!goal&&g.accent&&g.accent!==lastAccent){
   lastAccent=g.accent;
   mood.react(g.accent.kind==='save'?'knapp':g.accent.id<10?'heim':'gast',.72);
  }
  if(!goal&&g.time<=5&&g.time>0&&g.elapsed-shout>1.3&&!g.nearMiss){
   mood.react(g.score?.[0]>=g.score?.[1]?'heim':'gast',.72);shout=g.elapsed;
  }
  last=goal;mood.step(dt);
  // All heads follow the ball. The stands may be turned, so ask the group.
  if(g.ball){stand.worldToLocal(spot.set((g.ball.x-500)*.045,0,(g.ball.y-309)*.045));look.value.set(spot.x,spot.z,Math.min(1,look.value.z+dt))}
  // One chant moves the whole block in time with the drum that is heard.
  const chant=window.SFX?.chant,live=chant&&chant.left()>0&&!g.cinematic&&!g.paused;
  song.value.set(live?chant.at()/chant.beat:song.value.x,Math.max(0,Math.min(1,song.value.y+(live?dt*5:-dt*4))),live?+chant.hands:song.value.z);
  // A wave runs around while the ball is safe, and after every goal at home.
  if(wave<0&&!goal&&g.restart<=0&&g.elapsed>quiet&&!live&&!mood.k&&g.time>12){wave=0;quiet=g.elapsed+26}
  if(goal&&!goal.team&&goal.t>1.25&&wave<0&&g.elapsed>quiet-22){wave=0;quiet=g.elapsed+26}
  if(wave>=0){wave+=dt*.42;ola.value.set((wave*2-1)*edge,Math.min(1,wave*9)*Math.min(1,(1-wave)*9),0);if(wave>=1){wave=-1;ola.value.y=0}}
  hype.value=goal?.98:g.accent&&g.elapsed-g.accent.at<1.1?.86:g.applause>g.elapsed?.68:g.powerFlash>0?.6:g.lastPlay?.81:g.ball?.delivery?.kind==='shot'?.56:g.time<10?.43:.10+.06*Math.sin(g.elapsed*2);
 };
}
// Trees from Blender: short integers in, one geometry each. Rebuilt after disposal.
let leafMat=null;
function leafy(id){
 const m=window.KiezModels[id],raw=(b,A)=>{const t=atob(b),x=new Uint8Array(t.length);for(let i=0;i<t.length;i++)x[i]=t.charCodeAt(i);return new A(x.buffer)},g=new T.BufferGeometry();
 const f=(b,k)=>new T.BufferAttribute(Float32Array.from(raw(b,Int16Array),v=>v/k),3);
 g.setAttribute('position',f(m.p,8192));g.setAttribute('normal',f(m.n,32000));g.setAttribute('color',f(m.c,32000));g.setIndex(new T.BufferAttribute(raw(m.i,Uint16Array),1));return g;
}
function prop(key,parent,x,y,z,scale=1,yaw=0){
 const [id,part]=key.split('/');
 if(window.KiezModels?.[id]){
  const tree=new T.Mesh(leafy(id),leafMat=leafMat||new T.MeshStandardMaterial({vertexColors:true,color:0x8c9a78,roughness:.9}));
  const copy=new T.Group();copy.name=id;copy.add(tree);copy.userData.windTree=true;
  copy.position.set(x,y,z);copy.rotation.y=yaw;copy.scale.setScalar(scale);parent.add(copy);return copy;
 }
 const root=source(id);
 const copy=(part?root.getObjectByName(part):root).clone(true);
 if(id.startsWith('baum_'))copy.userData.windTree=true;
 copy.position.set(x,y,z);copy.rotation.y=yaw;copy.scale.setScalar(scale);parent.add(copy);
 return copy;
}
window.Street3D={StreetRig,figure,crowd,prop};
})(window.THREE,window.StreetGLB);
