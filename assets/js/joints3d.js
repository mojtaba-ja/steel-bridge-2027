// The team's connections at true size (FreeCAD model of their connection packet, 16 gauge tubes): one view, one joint
// at a time. Data: assets/models/connections.json (7 Scripts/fc_team_joints.py). Draws only when something moves.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const C = { top: 0x4f6fc0, diag: 0x2e9e5c, side: 0xe0781c, fb: 0x3a8cd8, plate: 0x8d99a8, gusset: 0xa9b3bf, clevis: 0x77c497, bolt: 0x2b3038, weld: 0xc8261a };
function colorOf(p) {
  if (p.kind === 'bolt') return C.bolt;
  if (p.kind === 'weld') return C.weld;
  if (p.kind === 'edge') return C.side;
  if (p.kind === 'gusset') return C.gusset;
  if (p.kind === 'clevis') return C.clevis;
  if (p.kind === 'plate') return C.plate;
  if (p.name.startsWith('top chord')) return C.top;
  if (p.name.startsWith('diagonal')) return C.diag;
  return C.fb;
}
const G = '0.065 in wall (16 gauge)';
const INFO = {
  'tc west': ['Top chord', [['Tube', '2 x 2 in, ' + G], ['Pieces', '6 per side']]],
  'tc east': ['Top chord', [['Tube', '2 x 2 in, ' + G], ['Carries', 'the two splice plates, welded on']]],
  'c3 plate': ['Splice plate', [['Plate', '2 1/2 x 1 1/4 x 1/8 in'], ['Per splice', '2, one each side'], ['Welded to', 'the east piece'], ['Laps', '1 1/4 in over the west piece']]],
  'c3 bolt': ['Splice bolt', [['Bolt', '7/16 in, 2 3/4 in long'], ['Through', 'both plates and the tube'], ['Per splice', '1']]],
  'c4 gusset': ['Top gusset', [['Plate', '1/8 in, 3 in wide, 1 1/4 in deep'], ['Welded', 'under the top chord, both faces'], ['Holes', '2, 1 31/32 in apart, 3/4 in below the chord']]],
  'c5 gusset': ['Bottom gusset', [['Plate', '1/8 in, 2 1/2 in wide, 1 1/4 in tall'], ['Welded', 'on the bottom chord, both faces'], ['Holes', '2, 1 9/16 in apart, 3/4 in above the chord']]],
  'diag 1': ['Diagonal', [['Tube', '1 x 1 in, ' + G], ['Each end', '7/16 in slot, 1 in deep'], ['Ends', 'one 1/4 in bolt each']]],
  'diag 075': ['Diagonal', [['Tube', '3/4 x 3/4 in, ' + G], ['Each end', '7/16 in slot, 1 in deep'], ['Ends', 'one 1/4 in bolt each']]],
  'clevis': ['Clevis plates', [['Plates', 'two per diagonal end, 1/8 in, as wide as the tube'], ['Fit', 'in the slot, 3/16 in apart'], ['Hold', 'the gusset between them'], ['Free end', 'corners clipped 1/4 in, clear of the gusset welds'], ['Welded', 'along both slot edges']]],
  'weld clevis': ['Weld', [['Joins', 'each clevis plate to the slot edges'], ['Where', 'both slotted walls, 1 in long'], ['Made', 'in the shop']]],
  'diag bolt': ['Diagonal bolt', [['Bolt', '1/4 in, 1 in long'], ['Through', 'both clevis plates and the gusset']]],
  'bc': ['Bottom chord', [['Tube', '1 1/4 x 1 1/4 in, ' + G], ['Part of', 'the welded side assembly']]],
  'stub': ['Exterior crossmember', [['Tube', '1 x 1 in, ' + G], ['Welded to', 'the bottom chord'], ['Per bridge', '16']]],
  'recv plate': ['Receiving plate', [['Plate', '1/8 in'], ['Welded to', 'the crossmember end'], ['Carries', 'the stringer on its top edge']]],
  'fb plate': ['Floor beam end plate', [['Plate', '1/8 in, 1 3/4 x 2 in'], ['Below the tube', '3/4 in'], ['Bolts', '2, 1 in apart, 3/8 in below the tube']]],
  'fb': ['Floor beam', [['Tube', '1 1/4 x 1 1/4 in, ' + G], ['Piece', 'one removable piece'], ['Per bridge', '8']]],
  'c8 bolt': ['Floor beam bolt', [['Bolt', '1/4 in, 3/4 in long'], ['Nut', 'outside, driven with a 6 in nut setter'], ['Per floor beam end', '2'], ['Per bridge', '32']]],
  'stringer': ['Stringer', [['Tube', '2 x 1 in, ' + G + ', 2 in tall'], ['Top', '21 3/4 in above the floor'], ['Part of', 'the welded side assembly']]],
  'c1 plate': ['Stringer side plate', [['Plate', '2 1/2 x 3/4 x 1/8 in'], ['Per splice', '2, one each side, low on the stringer'], ['Welded to', 'the east piece'], ['Laps', '1 1/4 in over the west piece']]],
  'c2 plate': ['Bottom chord side plate', [['Plate', '2 1/2 x 1 x 1/8 in'], ['Per splice', '2, one each side'], ['Welded to', 'the east piece'], ['Laps', '1 1/4 in over the west piece']]],
  'weld c4': ['Weld', [['Joins', 'the gusset to the top chord'], ['Where', 'both faces, full 3 in'], ['Made', 'in the shop']]],
  'weld c3': ['Weld', [['Joins', 'each splice plate to the east piece'], ['Where', 'top and bottom edges'], ['Made', 'in the shop']]],
  'weld c5': ['Weld', [['Joins', 'the gusset to the bottom chord'], ['Where', 'both faces, full 2 1/2 in'], ['Made', 'in the shop']]],
  'weld c67': ['Weld', [['Joins', 'the crossmember to the bottom chord'], ['Made', 'in the shop']]],
  'weld recv': ['Weld', [['Joins', 'the crossmember to the receiving plate'], ['Made', 'in the shop']]],
  'weld stringer': ['Weld', [['Joins', 'the stringer to the top of the receiving plate'], ['Made', 'in the shop']]],
  'weld c8': ['Weld', [['Joins', 'the floor beam to its end plate'], ['Where', 'along the tube bottom'], ['Made', 'in the shop']]],
  'weld c2': ['Weld', [['Joins', 'each side plate to the east bottom chord'], ['Where', 'top and bottom edges'], ['Made', 'in the shop']]],
  'weld c1': ['Weld', [['Joins', 'each side plate to the east stringer'], ['Where', 'top and bottom edges'], ['Made', 'in the shop']]],
  'c1 bolt': ['Stringer splice bolt', [['Bolt', '1/4 in, 1 3/4 in long'], ['Through', 'both plates and the stringer'], ['Hole', '3/4 in from the west tube end'], ['Nut', 'inside the bridge']]],
  'c2 bolt': ['Bottom chord splice bolt', [['Bolt', '1/4 in, 2 in long'], ['Through', 'both plates and the chord'], ['Hole', '3/4 in from the west tube end'], ['Nut', 'outside the bridge']]],
};

const CUT_T = 1.2, CUT_COLOR = 0x8e5bd6;                  // drilled or cut-out material: slide-out time, colour
const CREASE = 28;                                         // degrees: sharper corners stay crisp (and get an edge line), rounder ones shade smooth
const GROW_T = 0.7;                                        // seconds a weld bead takes to run along its seam
function finish(c, lite) {                                       // painted tubes (clear coat), bare steel plates, dark bolts, welds
  if (c === C.bolt) return { metalness: 0.75, roughness: 0.36 };
  if (c === C.weld) return { metalness: 0.3, roughness: 0.6 };
  if (c === C.plate || c === C.gusset) return { metalness: 0.85, roughness: 0.3 };
  return lite ? { metalness: 0.12, roughness: 0.4 } : { metalness: 0.12, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.2 };
}
export async function jointsViewer(box, opts = {}) {
  const canvas = box.querySelector('canvas');
  const coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const prMax = Math.min(window.devicePixelRatio, coarse ? 1.5 : 2); let pr = prMax; renderer.setPixelRatio(pr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const shadows = !coarse;                               // soft shadows on desktop only; phones stay light
  if (shadows) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(-3, 8, 6); scene.add(sun); scene.add(sun.target);
  const SUN_DIR = new THREE.Vector3(-3, 8, 6).normalize();
  if (shadows) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.012; sun.shadow.radius = 3; }
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.6));
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 500); camera.layers.enable(1);   // layer 1: edge lines
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.screenSpacePanning = true;
  let dirty = true; controls.addEventListener('change', () => { dirty = true; });
  canvas.style.touchAction = 'pan-y';
  box.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) e.stopPropagation(); }, { capture: true });
  let visible = true; new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0.01 }).observe(box);

  const D = await (await fetch(opts.data || 'assets/models/connections.json')).json();
  if (D.cut && !INFO['diag 1'][1].some(r => r[0] === 'Cut')) {   // cut lengths come from the CAD model (once)
    INFO['diag 1'][1].splice(1, 0, ['Cut', D.cut['diag 1'] + ' long, square ends']); INFO['diag 075'][1].splice(1, 0, ['Cut', D.cut['diag 075'] + ' long, square ends']);
    for (const k of ['tc west', 'tc east']) INFO[k][1].splice(1, 0, ['Cut', `${D.cut.tc[1]} (end pieces ${D.cut.tc[0]} and ${D.cut.tc[2]})`]);
  }
  const groups = {}, picks = {}, labels = {}, notes = {}, dims = {}, byName = {}, cuts = {};
  const cutMat = new THREE.MeshStandardMaterial({ color: CUT_COLOR, metalness: 0.1, roughness: 0.55, side: THREE.DoubleSide });
  const Mat = coarse ? THREE.MeshStandardMaterial : THREE.MeshPhysicalMaterial;   // phones: the lighter shader (no clear coat)
  const mats = {}; const mat = c => mats[c] || (mats[c] = new Mat({ color: c, side: THREE.DoubleSide, shadowSide: THREE.BackSide, ...finish(c, coarse) }));
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x18202b, transparent: true, opacity: 0.42 });
  for (const [key, S] of Object.entries(D.scenes)) {
    const g = new THREE.Group(); g.visible = false; scene.add(g); groups[key] = g; picks[key] = [];
    for (const p of S.parts) {
      const raw = new THREE.BufferGeometry(); raw.setAttribute('position', new THREE.Float32BufferAttribute(p.mesh.v, 3)); raw.setIndex(p.mesh.f);
      const m = new THREE.Mesh(toCreasedNormals(raw, CREASE * Math.PI / 180), mat(colorOf(p))); m.userData = p; g.add(m); picks[key].push(m);
      m.castShadow = m.receiveShadow = shadows;
      if (p.kind !== 'weld') { const e = new THREE.LineSegments(new THREE.EdgesGeometry(raw, CREASE), edgeMat); e.layers.set(1); e.raycast = () => {}; m.add(e); }
      if (p.line) { m.matrixAutoUpdate = false; m.userData.p0 = new THREE.Vector3(...p.line[0]); m.userData.d = new THREE.Vector3(...p.line[1]).sub(m.userData.p0).normalize(); }
    }
    byName[key] = Object.fromEntries(picks[key].map(m => [m.userData.name, m]));
    cuts[key] = (S.cuts || []).map(c => {                 // drilled or cut-out material: fills its hole, then slides out
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(c.mesh.v, 3)); geo.setIndex(c.mesh.f);
      const m = new THREE.Mesh(toCreasedNormals(geo, CREASE * Math.PI / 180), cutMat); m.visible = false; m.castShadow = shadows; g.add(m);
      return { m, of: c.of, step: c.step, exit: new THREE.Vector3(...c.exit) };
    });
    const mk = (t, cls) => { const d = document.createElement('div'); d.className = cls; d.textContent = t; d.style.display = 'none'; box.appendChild(d); return d; };
    const nm = s => (s || '').replace('@hole', '').replace('@edge', '');           // a note or dimension rides along with its part
    labels[key] = S.labels.map(L => ({ p: new THREE.Vector3(...L.p), on: nm(L.on), d: mk(L.t, 'jlab') }));
    notes[key] = (S.notes || []).map(N => ({ step: N.step, p: new THREE.Vector3(...N.p), on: nm(N.on), d: mk(N.t, 'jlab') }));
    dims[key] = (S.dims || []).map(M => ({ step: M.step, a: new THREE.Vector3(...M.a), b: new THREE.Vector3(...M.b), o: new THREE.Vector3(...M.o), on: nm(M.on[0]), d: mk(M.t, 'jlab jdim') }));
  }
  const allOver = k => [...labels[k], ...notes[k], ...dims[k]];

  // tap a part: its card
  const card = document.createElement('div'); card.className = 'jcard'; box.appendChild(card);
  let sel = null; const hi = new THREE.Color(0xffc040);
  function select(m) {
    if (sel) { sel.material = mat(colorOf(sel.userData)); sel = null; }
    if (!m) { card.style.display = 'none'; dirty = true; return; }
    sel = m; m.material = m.material.clone(); m.material.color.lerp(hi, 0.55);
    const [title, rows] = INFO[m.userData.info] || [m.userData.name, []];
    card.innerHTML = `<button class="x" aria-label="Close">&times;</button><h4>${title}</h4><table>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>`;
    card.querySelector('.x').onclick = () => select(null);
    card.style.display = 'block'; dirty = true;
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = canvas.getBoundingClientRect();
    if (measuring) { measureTap(e.clientX - r.left, e.clientY - r.top, e.pointerType); return; }
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(picks[cur], false)[0]; select(hit ? hit.object : null);
  });

  // Measure button: tap two points on the steel for the distance between them, to the nearest 1/16 in. A tap snaps to
  // the nearest corner or edge point of the part under it; the points ride along with their parts during Put together
  let measuring = false, mpts = [], mhover = null, hoverQ = null, hoverRAF = 0, labelRects = [];
  const mhint = document.createElement('div'); mhint.className = 'jmhint'; mhint.style.display = 'none'; box.appendChild(mhint);
  const mlab = document.createElement('div'); mlab.className = 'jlab jdim jmeas'; mlab.style.display = 'none'; box.appendChild(mlab);
  const HINT = ['Select a point on the steel', 'Select a second point', 'Select two new points to measure again'];
  const inch = x => { const n = Math.round(x * 16), w = Math.floor(n / 16); let r = n % 16, d = 16;
    if (!r) return w + ' in'; while (r % 2 === 0) { r /= 2; d /= 2; } return (w ? w + ' ' : '') + r + '/' + d + ' in'; };
  const vw = new THREE.Vector3(), wp = P => P.local.clone().applyMatrix4(P.m.matrixWorld);
  const sph = new THREE.Sphere(), rayV = new THREE.Raycaster();
  function seen(p, shown) {                               // nothing stands between the camera and point p
    const d = p.distanceTo(camera.position); rayV.set(camera.position, p.clone().sub(camera.position).normalize()); rayV.far = d + 1;
    const h = rayV.intersectObjects(shown, false)[0]; return !h || h.distance > d - 0.03;
  }
  function snapAt(x, y, touch) {                          // the nearest visible corner of any part (never a weld bead) near
    const R = touch ? 24 : 14, shown = picks[cur].filter(m => m.visible), cand = [];   // (x, y); else the surface point there
    const k = H / 2 / Math.tan(camera.fov * Math.PI / 360);
    const cast = (u, v) => { ndc.set(u / W * 2 - 1, -(v / H) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.intersectObjects(shown, false)[0]; };
    const hit = cast(x, y); let top = hit;                // the part under the finger (the nearest of five rays around it,
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const h = cast(x + u * R / 4, y + v * R / 4); if (h && (!top || h.distance < top.distance)) top = h; }
    const under = top && top.object;                      // so a tap on a plate edge counts as the plate): its corners first
    for (const m of shown) {
      if (m.userData.kind === 'weld') continue;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      sph.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld); const c = scr(sph.center);   // skip parts far from the tap
      if (Math.hypot(c[0] - x, c[1] - y) > sph.radius * k / Math.max(0.1, sph.center.distanceTo(camera.position)) + R) continue;
      const pos = m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        vw.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
        const s = scr(vw), dd = Math.hypot(s[0] - x, s[1] - y); if (s[2] < 1 && dd < R) cand.push([m === under ? dd - 10 : dd, vw.clone(), m]);
      }
    }
    cand.sort((a, b) => a[0] - b[0]); let tests = 0;
    for (let i = 0; i < cand.length && tests < 14; i++) {
      if (i && cand[i][1].distanceTo(cand[i - 1][1]) < 1e-4) continue;   // the same corner, repeated in the mesh
      tests++; if (seen(cand[i][1], shown)) return { m: cand[i][2], local: cand[i][2].worldToLocal(cand[i][1].clone()) };
    }
    return hit ? { m: hit.object, local: hit.object.worldToLocal(hit.point.clone()) } : null;
  }
  function measureTap(x, y, type) {
    const p = snapAt(x, y, type !== 'mouse');
    if (!p) mpts = []; else { if (mpts.length >= 2) mpts = []; mpts.push(p); }
    mhint.textContent = HINT[mpts.length]; dirty = true;
  }
  function setMeasure(on) {
    measuring = on; mpts = []; mhover = null; if (on) select(null);
    if (opts.measureBtn) { opts.measureBtn.classList.toggle('on', on); opts.measureBtn.setAttribute('aria-pressed', String(on)); }
    mhint.textContent = HINT[0]; mhint.style.display = on ? '' : 'none'; canvas.style.cursor = on ? 'crosshair' : ''; dirty = true;
  }
  if (opts.measureBtn) opts.measureBtn.addEventListener('click', () => setMeasure(!measuring));
  canvas.addEventListener('pointermove', e => {           // mouse: a ring shows where a click will land, and a live line
    if (!measuring || e.pointerType !== 'mouse' || e.buttons) { if (mhover) { mhover = null; drawMeasure(labelRects); } return; }
    const r = canvas.getBoundingClientRect(); hoverQ = [e.clientX - r.left, e.clientY - r.top];
    if (!hoverRAF) hoverRAF = requestAnimationFrame(() => { hoverRAF = 0; mhover = snapAt(hoverQ[0], hoverQ[1], false); drawMeasure(labelRects); });
  });
  canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && mhover) { mhover = null; drawMeasure(labelRects); } });
  const hintRect = () => { const w = mhint.offsetWidth, h = mhint.offsetHeight; return [W / 2 - w / 2 - 3, H - 10 - h - 3, W / 2 + w / 2 + 3, H - 7]; };
  function drawMeasure(avoid) {                           // SVG only: hovering never redraws the 3D view
    const out = []; let rect = null; mlab.style.display = 'none';
    if (measuring && cur) {
      const pts = mpts.every(P => P.m.visible) ? mpts.map(wp) : []; let live = mpts.length === 1 && !!mhover && pts.length === 1;
      if (live) { const q = wp(mhover); if (q.distanceTo(pts[0]) > 0.03) pts.push(q); else live = false; }   // no 0 in label under the cursor
      const f = v => v.toFixed(1);
      if (mhover && mpts.length !== 1) { const s = scr(wp(mhover)); if (s[2] < 1) out.push(`<circle class="msnap" cx="${f(s[0])}" cy="${f(s[1])}" r="7"/>`); }
      const S = pts.map(scr);
      if (S.length === 2 && S.every(s => s[2] < 1)) {
        const [a, b] = S; out.push(`<line class="dm mline${live ? ' live' : ''}" x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}"/>`);
        mlab.textContent = inch(pts[0].distanceTo(pts[1])); mlab.style.display = '';
        const w = mlab.offsetWidth, h = mlab.offsetHeight, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        let nx = a[1] - b[1], ny = b[0] - a[0]; const nl = Math.hypot(nx, ny); if (nl < 1) { nx = 0; ny = -1; } else { nx /= nl; ny /= nl; }
        let best = null;
        for (const t of [0, 10, 22, 36, 54]) for (const sg of [1, -1]) {   // beside the line, inside the view, off the labels
          let x = mx + sg * nx * (t + Math.abs(nx) * w / 2 + 6), y = my + sg * ny * (t + Math.abs(ny) * h / 2 + 6);
          x = Math.min(Math.max(x, w / 2 + 4), W - w / 2 - 4); y = Math.min(Math.max(y, top0 + h / 2 + 3), H - h / 2 - 4);
          const r = [x - w / 2 - 2, y - h / 2 - 2, x + w / 2 + 2, y + h / 2 + 2], sc = (hits(r, avoid) ? 1e5 : 0) + t;
          if (!best || sc < best.sc) best = { sc, x, y, r };
        }
        mlab.style.left = best.x + 'px'; mlab.style.top = best.y + 'px'; rect = best.r;
      }
      for (const s of S) if (s[2] < 1) out.push(`<circle class="mdot" cx="${f(s[0])}" cy="${f(s[1])}" r="4.5"/>`);
    }
    gms.innerHTML = out.join(''); return rect;
  }

  // put together: the parts arrive in the team's assembly order, one step at a time (data: step, from)
  const STEP_T = 3.0, MOVE_T = 1.1; let playing = false, tPlay = 0;   // each step: move, then hold so its note can be read
  const HOLD = MOVE_T + Math.max(GROW_T, CUT_T) + 0.05;   // a step at rest: moved, welded, cut out, notes showing
  let pauseAt = null, shownT = -1;                        // pauseAt: the time Put together stops at (Pause, Back, Next)
  const ease = x => x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3);
  function pose(tt) {                                     // tt seconds into the animation; returns the current step
    const n = (D.scenes[cur].steps || ['']).length, k = Math.floor(tt / STEP_T), f = ease((tt - k * STEP_T) / MOVE_T), held = tt - k * STEP_T >= MOVE_T;
    for (const m of picks[cur]) {                         // keys: [step, place, arrive, pop]; place = offset from home (a shop place)
      const p = m.userData, K = p.keys || [[p.step || 0, [0, 0, 0], p.from || [0, 0, 0], 0]];
      let i = -1; for (let j = 0; j < K.length; j++) if (K[j][0] <= k) i = j;
      if (i < 0) { m.visible = false; continue; }
      const o = K[i][1], a = i ? K[i - 1][1] : [o[0] + K[i][2][0], o[1] + K[i][2][1], o[2] + K[i][2][2]], t = K[i][0] < k ? 1 : f;
      m.visible = !(i === 0 && K[0][3] && K[0][0] === k && !held);   // a weld appears once its pieces sit together
      m.position.set(a[0] + (o[0] - a[0]) * t, a[1] + (o[1] - a[1]) * t, a[2] + (o[2] - a[2]) * t);
      if (p.line) {                                       // ... and runs along its seam
        const gg = i === 0 && K[0][3] && K[0][0] === k ? ease(Math.min(1, Math.max(0.02, (tt - k * STEP_T - MOVE_T) / GROW_T))) : 1;
        const { p0, d } = p, s1 = gg - 1, M = m.matrix;
        M.set(1 + s1 * d.x * d.x, s1 * d.x * d.y, s1 * d.x * d.z, 0, s1 * d.y * d.x, 1 + s1 * d.y * d.y, s1 * d.y * d.z, 0,
              s1 * d.z * d.x, s1 * d.z * d.y, 1 + s1 * d.z * d.z, 0, 0, 0, 0, 1);
        const q = p0.clone().applyMatrix4(M); M.setPosition(m.position.x + p0.x - q.x, m.position.y + p0.y - q.y, m.position.z + p0.z - q.z);
      }
    }
    const ph = tt - k * STEP_T, g = ease(Math.min(1, Math.max(0, (ph - MOVE_T) / CUT_T)));
    for (const c of cuts[cur]) {                          // its step: in place while the piece arrives, then out it comes
      const par = byName[cur][c.of]; c.m.visible = c.step === k && g < 1 && par.visible;
      if (c.m.visible) c.m.position.copy(par.position).addScaledVector(c.exit, g);
    }
    return Math.min(k, n - 1);
  }
  function playUI() {                                    // the red button: Put together, Pause while it plays, Continue when paused
    const st = !playing ? 0 : pauseAt == null ? 1 : 2;
    if (opts.play) { opts.play.innerHTML = ['&#9654; Put together', '&#10074;&#10074; Pause', '&#9654; Continue'][st]; opts.play.classList.toggle('on', st === 1); }
    if (opts.stepBox) opts.stepBox.hidden = !st;
  }
  const curT = () => { const r = frozen ?? (performance.now() - tPlay) / 1000; return pauseAt == null ? r : Math.min(r, pauseAt); };
  function goTo(t, hold) { tPlay = performance.now() - t * 1000; pauseAt = hold; shownT = -1; dirty = true; playUI(); }
  function stopPlay(back = true) {
    if (!playing || !cur) return; playing = false; pauseAt = null; pose(1e6); if (back) camTo(restFrame(cur, restDir()));
    playUI();
    if (opts.caption) opts.caption.textContent = VIEW[cur]?.caption || '';
  }
  function play() {
    if (!(D.scenes[cur].steps || []).length) return;
    select(null); playing = true; pauseAt = null; shownT = -1; tPlay = performance.now(); camStep = -1; dirty = true; playUI();
  }
  function playBtn() {
    if (!playing) return play();
    const t = curT();
    if (pauseAt == null) { pauseAt = Math.max(t, Math.floor(t / STEP_T) * STEP_T + HOLD); dirty = true; playUI(); }   // finish this step's motion, then hold
    else goTo(t, null);                                   // continue from here
  }
  function stepBy(d) {                                    // Back replays the step before, Next plays the next one; both then hold
    if (!playing) return; const n = D.scenes[cur].steps.length, k = Math.max(0, Math.min(Math.floor(curT() / STEP_T), n - 1) + d);
    if (k >= n) { stopPlay(); return; }
    goTo(k * STEP_T, k * STEP_T + HOLD);
  }
  if (opts.play) opts.play.addEventListener('click', playBtn);
  if (opts.back) opts.back.addEventListener('click', () => stepBy(-1));
  if (opts.next) opts.next.addEventListener('click', () => stepBy(1));
  let labelsOn = true;                                    // Labels button: hides every label, note and dimension
  if (opts.labelsBtn) opts.labelsBtn.addEventListener('click', () => {
    labelsOn = !labelsOn; opts.labelsBtn.classList.toggle('on', labelsOn); opts.labelsBtn.setAttribute('aria-pressed', String(labelsOn)); dirty = true;
  });

  // one joint at a time
  const VIEW = opts.views || {};
  let cur = null, W = 0, H = 0;
  function frameAt(c, rad, v) {                           // camera target and position that fit a sphere of radius rad around c
    const fovV = camera.fov * Math.PI / 180, fovH = 2 * Math.atan(Math.tan(fovV / 2) * (camera.aspect || 1));
    return [c, c.clone().addScaledVector(v, rad / Math.sin(Math.min(fovV, fovH) / 2))];
  }
  const grow = () => box.clientWidth < 600 ? 1.45 : 1;   // phones: portrait frame, step back so the joint and its labels fit
  function restFrame(key, v) {                            // the whole joint
    const b = D.scenes[key].bbox, c = new THREE.Vector3((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2);
    if (VIEW[key]?.target) c.set(...VIEW[key].target);
    return frameAt(c, restRad(key), v);
  }
  const viewDir = () => camera.position.clone().sub(controls.target).normalize();
  const restDir = () => VIEW[cur]?.shopDir ? new THREE.Vector3(...VIEW[cur].dir).normalize() : viewDir();   // back from a shop view
  const restRad = key => { const b = D.scenes[key].bbox; return 0.5 * Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) * (VIEW[key]?.zoom || 0.62) * grow(); };
  const fitK = () => { const fovV = camera.fov * Math.PI / 180, fovH = 2 * Math.atan(Math.tan(fovV / 2) * (camera.aspect || 1)); return grow() / Math.sin(Math.min(fovV, fovH) / 2); };
  let camAnim = null, camStep = -1, fitted = 0;
  function refit() {                                      // the device turned: same angle and zoom, new distance
    const k = fitK(), s = fitted ? k / fitted : 1; fitted = k; if (Math.abs(s - 1) < 0.02) return;
    const far = (p, t) => p.sub(t).multiplyScalar(s).add(t); far(camera.position, controls.target);
    if (camAnim) { far(camAnim.fp, camAnim.ft); far(camAnim.tp, camAnim.tt); } controls.update();
  }
  function camTo([c, p]) { camAnim = { t0: performance.now(), ft: controls.target.clone(), fp: camera.position.clone(), tt: c, tp: p }; dirty = true; }
  const placeAt = (K, k) => { let o = null; for (const q of K) if (q[0] <= k) o = q[1]; return o; };
  function focusStep(k) {                                 // shop steps: look at the pieces being made; assembly steps: the whole joint
    const S = D.scenes[cur]; if (!/^Shop:/.test(S.steps[k] || '')) { camTo(restFrame(cur, restDir())); return; }
    const keysOf = m => m.userData.keys || [[m.userData.step || 0, [0, 0, 0], [0, 0, 0], 0]];
    const drilled = new Set(cuts[cur].filter(c => c.step === k).map(c => c.of));   // drilling: just the drilled pieces
    const act = picks[cur].filter(m => keysOf(m).some(q => q[0] === k) && (!drilled.size || drilled.has(m.userData.name))), places = act.map(m => placeAt(keysOf(m), k).join());
    const bx = new THREE.Box3();
    for (const m of picks[cur]) {
      const o = placeAt(keysOf(m), k); if (!o) continue;
      if (!act.includes(m) && !(o.some(x => x !== 0) && places.includes(o.join()))) continue;   // plus what waits at the same shop place
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      bx.union(m.geometry.boundingBox.clone().translate(new THREE.Vector3(...o)));
    }
    const dir = VIEW[cur]?.shopDir ? new THREE.Vector3(...VIEW[cur].shopDir).normalize() : viewDir();
    if (bx.isEmpty()) { camTo(restFrame(cur, restDir())); return; }   // close (with room for labels), never under about half the whole-joint view
    camTo(frameAt(bx.getCenter(new THREE.Vector3()), Math.max(0.625 * bx.getSize(new THREE.Vector3()).length() * grow(), 0.55 * restRad(cur)), dir));
  }
  function show(key) {
    if (cur) { groups[cur].visible = false; allOver(cur).forEach(L => { L.d.style.display = 'none'; }); gsv.innerHTML = ''; }
    select(null); stopPlay(false); camAnim = null; camStep = -1; cur = key; groups[key].visible = true;
    mpts = []; mhover = null; mhint.textContent = HINT[0];
    const [c, p] = restFrame(key, new THREE.Vector3(...(VIEW[key]?.dir || [0.6, 0.5, 1])).normalize());
    if (shadows) {                                        // the sun's shadow box covers the joint and its shop places
      const b = D.scenes[key].bbox, cc = new THREE.Vector3((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2);
      const R = 0.5 * Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) + 7, sc = sun.shadow.camera;
      sun.target.position.copy(cc); sun.position.copy(cc).addScaledVector(SUN_DIR, 3 * R);
      sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = 0.5; sc.far = 6 * R; sc.updateProjectionMatrix();
    }
    controls.target.copy(c); camera.position.copy(p); controls.update();
    (opts.buttons || []).forEach(x => x.classList.toggle('on', x.dataset.joint === key));
    if (opts.play) opts.play.style.display = (D.scenes[key].steps || []).length ? '' : 'none';
    if (opts.caption) opts.caption.textContent = VIEW[key]?.caption || '';
    dirty = true;
  }
  (opts.buttons || []).forEach(x => x.addEventListener('click', () => show(x.dataset.joint)));
  new ResizeObserver(() => { W = box.clientWidth; H = box.clientHeight; if (!W || !H) return; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); refit(); dirty = true; }).observe(box);
  W = box.clientWidth; H = box.clientHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); fitted = fitK();
  show(opts.start || Object.keys(D.scenes)[0]); playUI();
  if (opts.play && opts.play.dataset.pending) { delete opts.play.dataset.pending; play(); }   // pressed while still loading

  let nRender = 0, ema = 16, lastDraw = 0, lastAdj = 0; const v3 = new THREE.Vector3();
  let stepNow = 0, holdNow = false, frozen = null;   // frozen: a fixed time in Put together (?debug only, for tests)

  // overlay after each render: labels sit beside the parts (never on them) with a leader line to a dot on the part;
  // during Put together each step shows its own note or dimension once the parts have arrived
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'jsvg');
  svg.innerHTML = '<defs><marker id="jarr" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,1.5 L10,5 L0,8.5 z" fill="#9b1c10"/></marker></defs><g></g>';
  box.appendChild(svg); const gsv = svg.lastChild, gms = svg.appendChild(document.createElementNS(NS, 'g'));
  const OW = 200; let OH = 100, occ = new Uint8Array(OW * OH * 4), ocx = 0, ocy = 0;
  const occRT = new THREE.WebGLRenderTarget(OW, OH), occMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  function occupancy() {                                  // which screen cells the parts cover (tiny render, read back)
    const oh = Math.max(30, Math.round(OW * H / W)); if (oh !== OH) { OH = oh; occRT.setSize(OW, OH); occ = new Uint8Array(OW * OH * 4); }
    camera.layers.disable(1); renderer.shadowMap.autoUpdate = false;
    scene.overrideMaterial = occMat; renderer.setRenderTarget(occRT); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera);
    renderer.readRenderTargetPixels(occRT, 0, 0, OW, OH, occ); renderer.setRenderTarget(null); scene.overrideMaterial = null;
    camera.layers.enable(1); renderer.shadowMap.autoUpdate = true;
    let n = 0, sx = 0, sy = 0;
    for (let j = 0; j < OH; j++) for (let i = 0; i < OW; i++) if (occ[(j * OW + i) * 4 + 3]) { n++; sx += i; sy += OH - 1 - j; }
    ocx = n ? (sx / n + 0.5) * W / OW : W / 2; ocy = n ? (sy / n + 0.5) * H / OH : H / 2;
  }
  function cover(r) {                                     // covered cells under a screen rectangle [x0, y0, x1, y1]
    const i0 = Math.max(0, Math.floor(r[0] * OW / W)), i1 = Math.min(OW - 1, Math.floor(r[2] * OW / W));
    const j0 = Math.max(0, Math.floor(r[1] * OH / H)), j1 = Math.min(OH - 1, Math.floor(r[3] * OH / H)); let n = 0;
    for (let j = j0; j <= j1; j++) { const row = (OH - 1 - j) * OW; for (let i = i0; i <= i1; i++) if (occ[(row + i) * 4 + 3]) n++; }
    return n;
  }
  const scr = p => { v3.copy(p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z]; };
  const off = (v, on) => { const m = on && byName[cur][on]; return m ? v.clone().add(m.position) : v.clone(); };
  const hits = (r, placed) => placed.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
  const size = L => { if (!L.w || L.at !== W) { L.w = L.d.offsetWidth; L.h = L.d.offsetHeight; L.at = W; } return [L.w, L.h]; };
  const DIRS = [0, 1, -1, 2, -2, 3, -3, 4].map(k => k * Math.PI / 4), DISTS = [26, 46, 70, 98, 132, 175, 225, 280];
  let top0 = 0;
  function callouts(list, placed, svgOut) {
    const dots = list.map(L => scr(off(L.p, L.on)));      // a label never covers the spot another label points to
    const onDot = r => dots.filter(d => d[2] < 1 && d[0] > r[0] - 10 && d[0] < r[2] + 10 && d[1] > r[1] - 10 && d[1] < r[3] + 10).length;
    for (const L of list) {
      const [ax, ay, az] = scr(off(L.p, L.on)); if (az >= 1) continue;
      L.d.style.display = ''; const [w, h] = size(L); const base = Math.atan2(ay - ocy, ax - ocx); let best = null;
      for (const dist of DISTS) for (const da of DIRS) {
        const a = base + da, x = ax + Math.cos(a) * (dist + w / 2), y = ay + Math.sin(a) * (dist + h / 2);
        const r = [x - w / 2 - 3, y - h / 2 - 3, x + w / 2 + 3, y + h / 2 + 3];
        if (r[0] < 2 || r[2] > W - 2 || r[1] < top0 || r[3] > H - 2) continue;
        let sc = (hits(r, placed) ? 1e8 : 0) + onDot(r) * 2e6 + cover(r) * 400 + dist + Math.abs(da) * 14;
        if (L.last && L.last[0] === dist && L.last[1] === da) sc -= 40;     // keep its place while the view turns
        if (!best || sc < best.sc) best = { sc, x, y, r, key: [dist, da] };
      }
      if (!best) { const x = Math.min(Math.max(ax, w / 2 + 4), W - w / 2 - 4), y = Math.min(Math.max(ay - 36, top0 + h / 2 + 3), H - h / 2 - 4);
        best = { x, y, r: [x - w / 2 - 3, y - h / 2 - 3, x + w / 2 + 3, y + h / 2 + 3], key: null }; }
      if (measuring && hits(best.r, placed)) { L.d.style.display = 'none'; continue; }   // smallest phones: no free spot beside the measurement
      L.last = best.key; placed.push(best.r); L.d.style.left = best.x + 'px'; L.d.style.top = best.y + 'px';
      const ex = Math.min(Math.max(ax, best.x - w / 2), best.x + w / 2), ey = Math.min(Math.max(ay, best.y - h / 2), best.y + h / 2);
      svgOut.push(`<line class="ld" x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}"/><circle class="dot" cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.8"/>`);
    }
  }
  function dimensions(list, placed, svgOut) {
    for (const M of list) {
      const A0 = off(M.a, M.on), B0 = off(M.b, M.on), a = scr(A0), b = scr(B0), a2 = scr(A0.clone().add(M.o)), b2 = scr(B0.clone().add(M.o));
      if ([a, b, a2, b2].some(q => q[2] >= 1)) continue;
      const f = q => q.map(v => v.toFixed(1));
      const ext = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [q[0] + dx / l * 5, q[1] + dy / l * 5]; };
      if (M.o.lengthSq() > 1e-8) for (const [p, q] of [[a, a2], [b, b2]]) { const e = ext(p, q); svgOut.push(`<line class="ex" x1="${f(p)[0]}" y1="${f(p)[1]}" x2="${e[0].toFixed(1)}" y2="${e[1].toFixed(1)}"/>`); }
      svgOut.push(`<line class="dm" x1="${f(a2)[0]}" y1="${f(a2)[1]}" x2="${f(b2)[0]}" y2="${f(b2)[1]}" marker-start="url(#jarr)" marker-end="url(#jarr)"/>`);
      M.d.style.display = ''; const [w, h] = size(M);
      let ox = a2[0] - a[0], oy = a2[1] - a[1], ol = Math.hypot(ox, oy);
      if (ol < 1) { ox = a2[1] - b2[1]; oy = b2[0] - a2[0]; ol = Math.hypot(ox, oy) || 1; } ox /= ol; oy /= ol;
      const mx = (a2[0] + b2[0]) / 2, my = (a2[1] + b2[1]) / 2, lx = b2[0] - a2[0], ly = b2[1] - a2[1]; let best = null;
      for (const sg of [1, -1]) for (const sl of [0, 0.35, -0.35]) for (let t = 0; t <= 120; t += 6) {   // beside the line, off the parts
        let x = mx + lx * sl + sg * ox * (t + Math.abs(ox) * w / 2), y = my + ly * sl + sg * oy * (t + Math.abs(oy) * h / 2);
        x = Math.min(Math.max(x, w / 2 + 4), W - w / 2 - 4); y = Math.min(Math.max(y, top0 + h / 2 + 3), H - h / 2 - 4);
        const r = [x - w / 2 - 2, y - h / 2 - 2, x + w / 2 + 2, y + h / 2 + 2];
        let sc = (hits(r, placed) ? 1e5 : 0) + cover(r) * 600 + t + (sg < 0 ? 8 : 0) + Math.abs(sl) * 30;
        if (M.last && M.last[0] === sg && M.last[1] === sl && Math.abs(M.last[2] - t) <= 6) sc -= 20;   // stay put while the view turns
        if (!best || sc < best.sc) best = { sc, x, y, r, key: [sg, sl, t] };
      }
      if (best.sc >= 1e5) for (let d = 16; d <= 170; d += 10) for (let i = 0; i < 16; i++) {   // no room beside the line: anywhere
        const an = i * Math.PI / 8, key = -1 - i - 16 * d;                                        // around it, with a leader line
        const x = Math.min(Math.max(mx + Math.cos(an) * (d + w / 2), w / 2 + 4), W - w / 2 - 4), y = Math.min(Math.max(my + Math.sin(an) * (d + h / 2), top0 + h / 2 + 3), H - h / 2 - 4);
        const r = [x - w / 2 - 2, y - h / 2 - 2, x + w / 2 + 2, y + h / 2 + 2];
        const sc = (hits(r, placed) ? 1e5 : 0) + cover(r) * 600 + d + 40 - (M.last && M.last[2] === key ? 20 : 0);
        if (sc < best.sc) best = { sc, x, y, r, key: [0, 0, key] };
      }
      M.last = best.key; const px = mx + lx * best.key[1], py = my + ly * best.key[1];
      const ex = Math.min(Math.max(px, best.x - w / 2), best.x + w / 2), ey = Math.min(Math.max(py, best.y - h / 2), best.y + h / 2);
      if (Math.hypot(ex - px, ey - py) > 10) svgOut.push(`<line class="ld" x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}"/>`);
      placed.push(best.r); M.d.style.left = best.x + 'px'; M.d.style.top = best.y + 'px';
    }
  }
  function overlay() {
    for (const L of allOver(cur)) L.d.style.display = 'none';
    const md = box.querySelector('.modes'); top0 = md ? md.offsetTop + md.offsetHeight + 6 : 8;
    const hr = measuring ? hintRect() : null, mr = drawMeasure(hr ? [hr] : []);   // the hint and a measurement first;
    const placed = [hr, mr].filter(Boolean);              // labels then keep clear of both
    const want = !labelsOn ? null : playing ? (holdNow ? 'step' : null) : 'rest';
    if (!want) { gsv.innerHTML = ''; labelRects = hr ? [hr] : []; return; }
    occupancy(); const out = [];
    if (want === 'rest') callouts(labels[cur], placed, out);
    else { dimensions(dims[cur].filter(m => m.step === stepNow), placed, out); callouts(notes[cur].filter(n => n.step === stepNow), placed, out); }
    gsv.innerHTML = out.join(''); labelRects = placed.filter(r => r !== mr);
  }
  if (location.search.includes('debug')) (window.__viewers = window.__viewers || []).push({ id: box.id, renders: () => nRender, view: (k, o) => { VIEW[k] = Object.assign(VIEW[k] || {}, o); show(k); }, cam: () => ({ p: camera.position.toArray(), t: controls.target.toArray(), aspect: camera.aspect, W, H, anim: !!camAnim }),
    seek: t => { if (t == null) { frozen = null; stopPlay(); return; } select(null); frozen = t; playing = true; shownT = -1; dirty = true; },
    state: () => ({ playing, pauseAt, t: playing ? curT() : null, step: stepNow, hold: holdNow, renders: nRender }),
    measure: () => ({ on: measuring, n: mpts.length, pts: mpts.map(P => [P.m.userData.name, wp(P).toArray().map(v => +v.toFixed(4))]), text: mlab.style.display === 'none' ? '' : mlab.textContent, rect: mlab.style.display === 'none' ? null : [mlab.offsetLeft - mlab.offsetWidth / 2, mlab.offsetTop - mlab.offsetHeight / 2, mlab.offsetWidth, mlab.offsetHeight] }),
    bbox: name => { const g = byName[cur][name].geometry; g.computeBoundingBox(); return [g.boundingBox.min.toArray(), g.boundingBox.max.toArray()]; },
    proj: (name, v) => scr(new THREE.Vector3(...v).applyMatrix4(byName[cur][name].matrixWorld)) });
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || !W || !H) return;
    if (camAnim) {                                        // the camera eases to its next frame
      const u = Math.min(1, (now - camAnim.t0) / 900), e = ease(u);
      controls.target.lerpVectors(camAnim.ft, camAnim.tt, e); camera.position.lerpVectors(camAnim.fp, camAnim.tp, e);
      if (u >= 1) camAnim = null; dirty = true;
    }
    const moved = controls.update();
    if (playing) {
      const tt = curT();
      if (tt !== shownT) {                                // paused: nothing moves, so nothing is drawn until the view turns
        shownT = tt; const S = D.scenes[cur], k = pose(tt);
        if (k !== camStep) { camStep = k; focusStep(k); }
        stepNow = k; holdNow = tt - k * STEP_T > MOVE_T + 0.05;
        if (tt > S.steps.length * STEP_T + 0.6) stopPlay();
        else if (opts.caption) opts.caption.textContent = `Step ${k + 1} of ${S.steps.length}: ${S.steps[k]}`;
        dirty = true;
      }
    }
    if (!(dirty || moved)) return;
    dirty = false; nRender++;
    if (lastDraw && now - lastDraw < 120) { ema = 0.85 * ema + 0.15 * (now - lastDraw);
      if (now - lastAdj > 900) { if (ema > 26 && pr > 0.6) { pr = Math.max(0.6, pr * 0.8); lastAdj = now; renderer.setPixelRatio(pr); renderer.setSize(W, H, false); }
        else if (ema < 17 && pr < prMax) { pr = Math.min(prMax, pr * 1.15); lastAdj = now; renderer.setPixelRatio(pr); renderer.setSize(W, H, false); } } }
    lastDraw = now;
    renderer.render(scene, camera);
    overlay(now);
  }
  requestAnimationFrame(frame);
  return { show };
}
