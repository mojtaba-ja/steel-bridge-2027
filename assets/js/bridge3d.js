// Whole-bridge 3D viewer: true tube sizes from the STAAD.Pro model, a "steel" view and a "STAAD" view (line model,
// supports, the two deck loads and the deflected shape, exaggerated). Data: assets/models/bridge.json (web_bridge.py).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const ROLE = {
  'top chord':     { c: 0x4f6fc0, name: 'Top chord' },
  'diagonal':      { c: 0x2e9e5c, name: 'Diagonal' },
  'post':          { c: 0x3a8cd8, name: 'Post' },
  'floor beam':    { c: 0x3a8cd8, name: 'Floor beam (removable)' },
  'bottom chord':  { c: 0xe0781c, name: 'Bottom chord (side assembly)' },
  'stringer':      { c: 0xe0781c, name: 'Stringer (side assembly)' },
  'stub':          { c: 0xe0781c, name: 'Exterior crossmember (side assembly)' },
  'stringer seat': { c: 0xe0781c, name: 'Stringer bearing (side assembly)' },
  'leg':           { c: 0x8792a2, name: 'Leg' },
  'brace':         { c: 0x6fbf8f, name: 'End brace' },
  'top tie':       { c: 0x3a8cd8, name: 'Top tie' },
  'other':         { c: 0x9aa0a8, name: 'Member' },
};
const SEC = { T075X065: '3/4 x 3/4 x 0.065 in tube (16 gauge)', T200X065: '2 x 2 x 0.065 in tube (16 gauge)', R200X100X065: '2 x 1 x 0.065 in tube (16 gauge), 2 in tall',
              T075X048: '3/4 x 3/4 x 0.048 in tube', T100X048: '1 x 1 x 0.048 in tube', T100X065: '1 x 1 x 0.065 in tube (16 gauge)',
              T125X065: '1 1/4 x 1 1/4 x 0.065 in tube (16 gauge)', T150X065: '1 1/2 x 1 1/2 x 0.065 in tube' };
const ftin = L => { const f = Math.floor(L / 12), i = Math.round(L - 12 * f); return f ? `${f} ft ${i} in` : `${i} in`; };
function heat(t) {                                   // 0..1 -> blue, light blue, yellow, orange, red
  const s = [[0x2c, 0x7b, 0xb6], [0xab, 0xd9, 0xe9], [0xff, 0xff, 0xbf], [0xfd, 0xae, 0x61], [0xd7, 0x19, 0x1c]];
  const x = Math.max(0, Math.min(0.9999, t)) * 4, i = Math.floor(x), f = x - i, a = s[i], b = s[i + 1];
  return new THREE.Color().setRGB((a[0] + (b[0] - a[0]) * f) / 255, (a[1] + (b[1] - a[1]) * f) / 255, (a[2] + (b[2] - a[2]) * f) / 255, THREE.SRGBColorSpace);
}


// ---- every device: drag sideways to turn (then any direction), swipe up or down scrolls the page, pinch zooms.
// Home page views: the mouse wheel scrolls the page; Ctrl/Cmd + wheel or a trackpad pinch zooms. Paused off screen.
function interaction(box, canvas, controls, { wheelZoom = false } = {}) {
  canvas.style.touchAction = 'pan-y';
  const state = { visible: true };
  new IntersectionObserver(es => { state.visible = es[0].isIntersecting; }, { threshold: 0.01 }).observe(box);
  if (!wheelZoom) box.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) e.stopPropagation(); }, { capture: true });
  return state;
}

export async function bridgeViewer(box, opts = {}) {
  const dark = !!opts.dark;
  const canvas = box.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const coarse = matchMedia('(pointer: coarse)').matches;
  const prMax = Math.min(window.devicePixelRatio, coarse ? 1.5 : 2); let pr = prMax; renderer.setPixelRatio(pr);
  renderer.shadowMap.enabled = !coarse; renderer.shadowMap.type = THREE.PCFSoftShadowMap;   // phones: no shadows (half the drawing work)
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = dark ? 1.05 : 1.0;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 5000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.screenSpacePanning = true;
  let sway = opts.autoRotate !== false && !coarse, dirty = true;   // phones: no idle motion
  controls.addEventListener('change', () => { dirty = true; });
  controls.addEventListener('start', () => { sway = false; });
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-120, 260, 160); sun.castShadow = true;
  sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -220, right: 220, top: 160, bottom: -160, near: 10, far: 700 });
  sun.shadow.bias = -0.0004; scene.add(sun); scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x223344, dark ? 0.5 : 0.8));

  const D = await (await fetch(opts.data || 'assets/models/bridge.json')).json();
  const P = {}; for (const [k, v] of Object.entries(D.joints)) P[k] = new THREE.Vector3(v[0] - 134.4, v[1] - 26.75, v[2]);
  const steel = new THREE.Group(), staad = new THREE.Group(); scene.add(steel, staad);
  const mats = {}; const mat = r => mats[r] || (mats[r] = new THREE.MeshStandardMaterial({ color: (ROLE[r] || ROLE.other).c, metalness: 0.35, roughness: 0.42 }));
  // real hollow square tubes at their true size and wall; one batched mesh per tube size (a few draw calls in all)
  const secDims = (name, size) => { const m = /^T(\d{3})X(\d{3})/.exec(name || ''); return m ? { b: +m[1] / 100, t: +m[2] / 1000 } : { b: size, t: size * 0.06 }; };
  function hollow(b, t, hgt) {                       // b wide, hgt tall (rectangular tubes stand on their narrow side)
    hgt = hgt || b; const W2 = b / 2, H2 = hgt / 2;
    const sh = new THREE.Shape(); sh.moveTo(-W2, -H2); sh.lineTo(W2, -H2); sh.lineTo(W2, H2); sh.lineTo(-W2, H2); sh.closePath();
    const h = new THREE.Path(); h.moveTo(-W2 + t, -H2 + t); h.lineTo(-W2 + t, H2 - t); h.lineTo(W2 - t, H2 - t); h.lineTo(W2 - t, -H2 + t); h.closePath(); sh.holes.push(h);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: 1 }); g.rotateY(Math.PI / 2); g.translate(-0.5, 0, 0); return g;
  }
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.35, roughness: 0.42, side: THREE.DoubleSide });
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s3 = new THREE.Vector3(), _c = new THREE.Color();
  const memL = [], roleCol = [], tubeSets = [], pickMeshes = [];
  const bySec = {}; D.members.forEach((m, i) => { (bySec[m.sec] = bySec[m.sec] || []).push(i); });
  for (const [sec, ids] of Object.entries(bySec)) {
    const m0 = D.members[ids[0]], d = m0.wall ? { b: m0.size, t: m0.wall } : secDims(sec, m0.size), dm = m0.dims || [d.b, d.b];
    const im = new THREE.InstancedMesh(hollow(Math.min(dm[0], dm[1]), d.t, Math.max(dm[0], dm[1])), steelMat, ids.length); im.castShadow = true; im.receiveShadow = true;
    ids.forEach((i, k) => {
      const m = D.members[i], a = P[m.a], b = P[m.b], L = a.distanceTo(b), dir = b.clone().sub(a).normalize();
      _q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
      im.setMatrixAt(k, _m4.compose(a.clone().add(b).multiplyScalar(0.5), _q, _s3.set(L, 1, 1)));
      roleCol[i] = new THREE.Color((ROLE[m.role] || ROLE.other).c); im.setColorAt(k, roleCol[i]); memL[i] = L;
    });
    im.computeBoundingSphere(); im.userData.ids = ids; steel.add(im); tubeSets.push(im); pickMeshes.push(im);
  }
  // ground: soft shadow and a faint grid
  const groundY = -26.75;
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(900, 600), new THREE.ShadowMaterial({ opacity: dark ? 0.35 : 0.18 }));
  shadowPlane.rotation.x = -Math.PI / 2; shadowPlane.position.y = groundY; shadowPlane.receiveShadow = true; scene.add(shadowPlane);
  const grid = new THREE.GridHelper(720, 60, dark ? 0x3d5f8c : 0xc7ced8, dark ? 0x23436c : 0xe3e7ec);
  grid.position.y = groundY + 0.02; grid.material.transparent = true; grid.material.opacity = dark ? 0.55 : 0.7; scene.add(grid);

  // STAAD view: deformed line model colored by displacement, nodes, supports, deck loads
  const CASES = { v: { id: String(D.worst_case), amp: opts.exaggerate || 40 }, h: { id: '2', amp: 150 } };
  let caseKey = 'v', dsp = D.cases[CASES.v.id].d, dmax = 0, showLoad = true;
  // the load bar works like a video: the load rises once to its level and holds; Play, Pause, Continue; drag to any level
  let seen = false, running = false, fNow = 0, fFrom = 0, fGoal = 1, dur = 1;
  const FULL = 3000, smooth = x => x * x * (3 - 2 * x);  // ms for zero to the full load
  function loadUI() {
    if (!opts.loadPlay) return; const mid = showLoad && fNow > 0.005 && fNow < 0.995;
    opts.loadPlay.innerHTML = running ? '&#10074;&#10074; Pause' : mid ? '&#9654; Continue' : '&#9654; Play';
    opts.loadPlay.classList.toggle('on', running);
  }
  function runTo(goal) { fFrom = fNow; fGoal = goal; dur = Math.max(300, FULL * Math.abs(goal - fFrom)); t0 = performance.now(); running = true; dirty = true; loadUI(); }
  // deflection = vertical movement (2,600 lb case), sway = movement across the bridge (50 lb case), as the rules measure them
  let comp = 1; const dv = v => Math.abs((v || [0, 0, 0])[comp]);
  const dmaxOf = d => { let m = 0; for (const v of Object.values(d)) m = Math.max(m, dv(v)); return m; };
  dmax = dmaxOf(dsp);
  const linePos = [], lineCol = [], lineIdx = [];
  for (const m of D.members) for (const j of [m.a, m.b]) { linePos.push(0, 0, 0); const c = heat(dv(dsp[j]) / dmax); lineCol.push(c.r, c.g, c.b); lineIdx.push(String(j)); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(lineCol, 3));
  // deformed members: one batched mesh, colored per member by its movement
  const defMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1.25, 1.25), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), D.members.length);
  defMesh.frustumCulled = false; staad.add(defMesh);
  const defo = D.members.map((m, i) => { const da = dsp[m.a] || [0, 0, 0], db = dsp[m.b] || [0, 0, 0];
    defMesh.setColorAt(i, heat(0.5 * (dv(da) + dv(db)) / dmax)); return { a: String(m.a), b: String(m.b) }; });
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _x = new THREE.Vector3(1, 0, 0), _d = new THREE.Vector3(), _mid = new THREE.Vector3();
  const ghost = new THREE.LineSegments(lg.clone(), new THREE.LineBasicMaterial({ color: dark ? 0x6f86a6 : 0xb8c0cc, transparent: true, opacity: 0.55 })); staad.add(ghost);
  const nodeKeys = Object.keys(D.joints); const npos = new Float32Array(nodeKeys.length * 3);
  const nodes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(npos, 3)),
    new THREE.PointsMaterial({ color: dark ? 0xffffff : 0x1b2330, size: 1.6, sizeAttenuation: true })); staad.add(nodes);
  for (const s of D.supports) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(3.2, 5, 4), new THREE.MeshStandardMaterial({ color: 0xf2a541 }));
    cone.position.copy(P[s]).add(new THREE.Vector3(0, -2.5, 0)); staad.add(cone);
  }
  // deck and pull heights from the model: decking sits on the stringer tops (rule 11.5.1.1)
  const strM = D.members.find(m => m.role === 'stringer'), strP = strM ? D.joints[String(strM.a)] : [0, 21, 18.5];
  const yTop = strP[1] + (strM ? Math.max(...(strM.dims || [strM.size])) / 2 : 1), zStr = Math.abs(strP[2]);
  const yDeck = yTop + 0.6;
  const Lft = parseFloat((D.cases[String(D.worst_case)].title.match(/L ([\d.]+) FT/) || [0, 6.5])[1]);   // D2 spot of the worst case
  const loads = [[120, 156, '1,550 lb'], [Lft * 12, Lft * 12 + 36, '1,050 lb']];  // decking units (rule 11.5): D1 at 10 ft, D2 at L
  const labels = [], vLoad = new THREE.Group(), hLoad = new THREE.Group(); staad.add(vLoad, hLoad);
  // everything that rests on the stringers moves with them: stringer movement at x on one side (sd -1 or 1), between its joints
  const strIds = [...new Set(D.members.filter(m => m.role === 'stringer').flatMap(m => [String(m.a), String(m.b)]))].sort((a, b) => D.joints[a][0] - D.joints[b][0]);
  function strMove(x, sd, out) {
    const ids = strIds.filter(j => D.joints[j][2] * sd > 0); if (!ids.length) return out.set(0, 0, 0);
    let i = 0; while (i < ids.length - 2 && D.joints[ids[i + 1]][0] < x) i++;
    const a = ids[i], b = ids[Math.min(i + 1, ids.length - 1)], xa = D.joints[a][0], xb = D.joints[b][0];
    const u = xb > xa ? Math.max(0, Math.min(1, (x - xa) / (xb - xa))) : 0, da = dsp[a] || [0, 0, 0], db = dsp[b] || [0, 0, 0];
    return out.set(da[0] + (db[0] - da[0]) * u, da[1] + (db[1] - da[1]) * u, da[2] + (db[2] - da[2]) * u);
  }
  const riders = [];                                 // each one: place(scale) puts a load at the bent shape
  for (const [x0, x1, txt, k] of loads.map((l, i) => [...l, i])) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 1.2, 42), new THREE.MeshStandardMaterial({ color: 0x9aa7b8, transparent: true, opacity: 0.55 }));
    vLoad.add(deck);
    const arrows = [-12, 12].map(z => { const a = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 20, 0xd7191c, 5, 3); a.userData.z = z; vLoad.add(a); return a; });
    const label = { p: new THREE.Vector3(), text: txt, mode: 'staad', cs: 'v' }; labels.push(label);
    // a stiff plate on the two stringers: its four corners go down with the steel, the load arrows stay vertical
    const c = [[x0, -1], [x0, 1], [x1, -1], [x1, 1]].map(([x, sd]) => ({ x, sd, v: new THREE.Vector3() }));
    const ex = new THREE.Vector3(), ey = new THREE.Vector3(), ez = new THREE.Vector3(), o = new THREE.Vector3(), basis = new THREE.Matrix4();
    riders.push(s => {
      for (const q of c) strMove(q.x, q.sd, q.v).multiplyScalar(s).add(o.set(q.x - 134.4, yDeck - 26.75, q.sd * zStr));
      ex.copy(c[2].v).add(c[3].v).sub(c[0].v).sub(c[1].v).normalize();          // west to east
      ez.copy(c[1].v).add(c[3].v).sub(c[0].v).sub(c[2].v).normalize();          // stringer to stringer
      ey.crossVectors(ez, ex).normalize(); ez.crossVectors(ex, ey);
      deck.quaternion.setFromRotationMatrix(basis.makeBasis(ex, ey, ez));
      deck.position.set(0, 0, 0); for (const q of c) deck.position.addScaledVector(q.v, 0.25);
      for (const a of arrows) { a.position.copy(deck.position).addScaledVector(ez, a.userData.z); a.position.y += 22; }
      label.p.copy(deck.position); label.p.y += 25 + (box.clientWidth < 600 ? 38 : 26) * k;   // phones: the two load labels stay apart
    });
  }
  // sideways pull: 50 lb at 11 ft 6 in from the west end, on the south stringer (rule 11.4)
  const pull = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(), 56, 0xffffff, 28, 7); hLoad.add(pull);   // white: the steel around it is red; long: it points away from the viewer
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 30, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); shaft.position.y = 15; pull.add(shaft);
  const pullLab = { p: new THREE.Vector3(), text: '50 lb sideways', mode: 'staad', cs: 'h' }; labels.push(pullLab);
  riders.push(s => {                                 // the pull stays on the stringer it pulls
    strMove(138, 1, pull.position).multiplyScalar(s); pull.position.x += 138 - 134.4; pull.position.y += yTop - 26.75; pull.position.z += zStr + 1;
    pullLab.p.copy(pull.position); pullLab.p.y += 5; pullLab.p.z += 58;
  });
  function recolor() {
    defo.forEach((t, i) => { const m = D.members[i], da = dsp[m.a] || [0, 0, 0], db = dsp[m.b] || [0, 0, 0];
      defMesh.setColorAt(i, heat(0.5 * (dv(da) + dv(db)) / dmax)); });
    defMesh.instanceColor.needsUpdate = true;
    dirty = true;
  }
  function setCase(k) {
    caseKey = k; comp = k === 'v' ? 1 : 2; dsp = D.cases[CASES[k].id].d; dmax = dmaxOf(dsp); recolor();
    vLoad.visible = k === 'v'; hLoad.visible = k === 'h'; fNow = 0; runTo(showLoad ? 1 : 0);   // a new load starts from zero
    (opts.caseButtons || []).forEach(b => b.classList.toggle('on', b.dataset.case === k));
    if (opts.legend) opts.legend.innerHTML = (k === 'v' ? 'Shape x40' : 'Shape x150') +
      `<span class="scale"></span>0 to ${dmax.toFixed(2)} in`;
  }
  function deform(s) {
    const pa = lg.attributes.position.array, ga = ghost.geometry.attributes.position.array;
    lineIdx.forEach((j, i) => { const p = P[j], d = dsp[j] || [0, 0, 0];
      pa[3 * i] = p.x + s * d[0]; pa[3 * i + 1] = p.y + s * d[1]; pa[3 * i + 2] = p.z + s * d[2];
      ga[3 * i] = p.x; ga[3 * i + 1] = p.y; ga[3 * i + 2] = p.z; });
    nodeKeys.forEach((j, i) => { const p = P[j], d = dsp[j] || [0, 0, 0]; npos[3 * i] = p.x + s * d[0]; npos[3 * i + 1] = p.y + s * d[1]; npos[3 * i + 2] = p.z + s * d[2]; });
    lg.attributes.position.needsUpdate = true; ghost.geometry.attributes.position.needsUpdate = true; nodes.geometry.attributes.position.needsUpdate = true;
    defo.forEach((t, i) => {
      const pa = P[t.a], pb = P[t.b], da = dsp[t.a] || [0, 0, 0], db = dsp[t.b] || [0, 0, 0];
      _a.set(pa.x + s * da[0], pa.y + s * da[1], pa.z + s * da[2]); _b.set(pb.x + s * db[0], pb.y + s * db[1], pb.z + s * db[2]);
      const L = _a.distanceTo(_b); _q.setFromUnitVectors(_x, _d.copy(_b).sub(_a).normalize());
      defMesh.setMatrixAt(i, _m4.compose(_mid.copy(_a).add(_b).multiplyScalar(0.5), _q, _s3.set(L, 1, 1)));
    });
    defMesh.instanceMatrix.needsUpdate = true;
    for (const place of riders) place(s);            // plates, arrows and load labels go with the steel
  }
  deform(0);

  // joint links (e.g. the bottom joint build guide)
  for (const j of (opts.joints || [])) labels.push({ p: new THREE.Vector3(j.x - 134.4, j.y - 26.75, j.z), text: j.label, href: j.href, mode: 'steel', ring: true });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(5, 0.6, 12, 48), new THREE.MeshBasicMaterial({ color: 0xf2a541 }));
  if (opts.joints && opts.joints.length) { const j = opts.joints[0]; ring.position.set(j.x - 134.4, j.y - 26.75, j.z - 2); steel.add(ring); }
  const labDivs = labels.map(L => {
    const d = document.createElement(L.href ? 'a' : 'div'); d.className = 'blab'; d.textContent = L.text;
    if (L.href) d.href = L.href;
    Object.assign(d.style, { position: 'absolute', transform: 'translate(-50%, -100%)', whiteSpace: 'nowrap', fontSize: '13px', fontWeight: '700',
      padding: '4px 9px', borderRadius: '999px', zIndex: 3, textDecoration: 'none',
      background: L.href ? '#f2a541' : (dark ? 'rgba(255,255,255,.92)' : '#fff'), color: L.href ? '#0b2545' : '#b0201a',
      boxShadow: '0 2px 8px rgba(0,0,0,.18)', pointerEvents: L.href ? 'auto' : 'none' });
    box.appendChild(d); return d;
  });

  // modes
  let mode = opts.mode || 'steel', t0 = performance.now();
  function setMode(m) {
    mode = m; steel.visible = m === 'steel'; staad.visible = m === 'staad';
    (opts.modeButtons || []).forEach(b => b.classList.toggle('on', b.dataset.mode === m));
    if (opts.legend) opts.legend.style.display = m === 'staad' ? '' : 'none';
    t0 = performance.now(); dirty = true;
  }
  (opts.modeButtons || []).forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  (opts.caseButtons || []).forEach(b => b.addEventListener('click', () => { if (mode !== 'staad') setMode('staad'); setCase(b.dataset.case); }));
  const stateOn = st => (opts.stateButtons || []).forEach(x => x.classList.toggle('on', x.dataset.state === st));
  const setState = st => { showLoad = st === 'after'; stateOn(st); runTo(showLoad ? 1 : 0); };
  (opts.stateButtons || []).forEach(b => b.addEventListener('click', () => setState(b.dataset.state)));
  if (opts.slider) opts.slider.addEventListener('input', () => { running = false; showLoad = true; fNow = +opts.slider.value / 100; dirty = true; stateOn('after'); loadUI(); });
  if (opts.loadPlay) opts.loadPlay.addEventListener('click', () => {
    if (running) { running = false; dirty = true; loadUI(); return; }            // pause at this load
    if (!showLoad || fNow >= 0.995) fNow = 0;                                      // play again from zero
    showLoad = true; stateOn('after'); runTo(1);
  });
  setMode(mode); setCase('v');

  // tooltip
  const tip = opts.tip; const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let hover = null;
  function onMove(e) {
    if (!tip || mode !== 'steel') return;
    const r = canvas.getBoundingClientRect();
    const cast = (dx, dy) => { mouse.set(((e.clientX + dx - r.left) / r.width) * 2 - 1, -((e.clientY + dy - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(mouse, camera); return ray.intersectObjects(pickMeshes, false)[0]; };
    let hit = cast(0, 0);                              // a finger is wider than a tube: take the nearest tube around it
    if (!hit && e.pointerType === 'touch') for (const d of [5, 10, 15, 20]) { for (let i = 0; i < 12 && !hit; i++) hit = cast(d * Math.cos(i * Math.PI / 6), d * Math.sin(i * Math.PI / 6)); if (hit) break; }
    const id = hit ? hit.object.userData.ids[hit.instanceId] : null;
    const setCol = (i, col) => { for (const im of tubeSets) { const k = im.userData.ids.indexOf(i); if (k >= 0) { im.setColorAt(k, col); im.instanceColor.needsUpdate = true; } } };
    if (hover !== null && hover !== id) { setCol(hover, roleCol[hover]); hover = null; dirty = true; }
    if (hit) {
      if (hover !== id) { hover = id; setCol(id, _c.copy(roleCol[id]).lerp(new THREE.Color(0xffc040), 0.6)); dirty = true; }
      const m = D.members[id], L = memL[id];
      tip.innerHTML = `<b>${(ROLE[m.role] || ROLE.other).name}</b>${SEC[m.sec] || m.sec}, ${ftin(L)} between joints${m.role === 'diagonal' ? ', one bolt at each end' : ''}`;
      tip.style.display = 'block'; tip.style.left = '0px';   // measure at the edge, then keep the whole card on screen
      const tw = tip.offsetWidth, th = tip.offsetHeight, x = e.clientX - r.left, y = e.clientY - r.top, touch = e.pointerType === 'touch';
      tip.style.left = Math.max(8, Math.min(touch ? x - tw / 2 : x + 12, r.width - tw - 8)) + 'px';
      tip.style.top = Math.max(8, touch ? y - th - 22 : y - th / 2) + 'px';   // above the finger
    } else tip.style.display = 'none';
  }
  canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerdown', onMove);
  // a finger lifting off also fires pointerleave: keep the card up on phones until the next tap elsewhere
  canvas.addEventListener('pointerleave', e => { if (tip && e.pointerType === 'mouse') tip.style.display = 'none'; });

  // camera
  const view = opts.view || [0.62, 0.42, -0.78];
  const isWide = (w, h) => w > 900 || w / h > 1.7;     // a phone held sideways gets the wide layout too
  function fitDist(w, h) {                           // camera distance that fits the bridge in a w x h view
    const r = 150, fovV = camera.fov * Math.PI / 180, fovH = 2 * Math.atan(Math.tan(fovV / 2) * w / h);
    return r / Math.sin(Math.min(fovV, fovH) / 2) * (isWide(w, h) ? (opts.zoom || 1.0) : (opts.zoomMobile || opts.zoom || 1.0));
  }
  let fitted = 0;
  function refit() {                                 // the device turned: same angle and zoom, new distance
    const d = fitDist(box.clientWidth, box.clientHeight); if (!fitted || Math.abs(d / fitted - 1) < 0.02) return;
    camera.position.sub(controls.target).multiplyScalar(d / fitted).add(controls.target); fitted = d; controls.update();
  }
  function fit() {
    const w = box.clientWidth, h = box.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const dist = fitted = fitDist(w, h);
    const v = new THREE.Vector3(...view).normalize(); controls.target.set(0, opts.targetY ?? -4, 0);
    camera.position.copy(controls.target).addScaledVector(v, dist);
  }
  function offset() {                                // push the bridge right (and down) on wide screens, under the title
    const w = box.clientWidth, h = box.clientHeight, wide = isWide(w, h);
    const sx = wide ? (opts.shiftX || 0) : 0, sy = h < 320 && opts.shiftYShort ? opts.shiftYShort : wide ? (opts.shiftY || 0) : (opts.shiftYMobile || 0);
    if (sx || sy) camera.setViewOffset(w, h, -sx * w, -sy * h, w, h); else camera.clearViewOffset();
  }
  let W = box.clientWidth, H = box.clientHeight;
  new ResizeObserver(() => { W = box.clientWidth; H = box.clientHeight; if (!W || !H) return; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); refit(); offset(); dirty = true; }).observe(box);
  fit(); offset();
  const vis = interaction(box, canvas, controls, { wheelZoom: !!opts.wheelZoom });
  let nRender = 0, ema = 16, lastDraw = 0, lastAdj = 0;
  if (location.search.includes('debug')) (window.__viewers = window.__viewers || []).push({ id: box.id, camera, controls, scene, renders: () => nRender, calls: () => renderer.info.render.calls, frameCalls: () => { renderer.info.reset(); renderer.render(scene, camera); return renderer.info.render.calls; } });
  const v3 = new THREE.Vector3();
  const amp = opts.exaggerate || 40; let base = null;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!vis.visible || !W || !H) return;
    if (mode === 'staad' && !seen) { seen = true; fNow = 0; runTo(showLoad ? 1 : 0); t0 = now; }   // first time on screen: apply the load once
    const animLoad = mode === 'staad' && running;
    if (mode === 'staad' && (animLoad || dirty)) {   // the load eases to its level, then holds
      if (running) { const u = Math.min(1, (now - t0) / dur); fNow = fFrom + (fGoal - fFrom) * smooth(u); if (u >= 1) { running = false; loadUI(); } }
      const f = fNow;
      deform(CASES[caseKey].amp * f);
      if (opts.slider) opts.slider.value = Math.round(f * 100);
      if (opts.readout) opts.readout.innerHTML = `<b>${(dmax * f).toFixed(2)} in</b> ${caseKey === 'v' ? 'deflection' : 'sway'} at ${Math.round(f * 100)}% of the ${caseKey === 'v' ? '2,600 lb load' : '50 lb pull'}`;
    }
    if (sway) {                                       // slow look left and right around the start view
      const off = camera.position.clone().sub(controls.target), sp = new THREE.Spherical().setFromVector3(off);
      if (base === null) base = sp.theta;
      sp.theta = base + 0.42 * Math.sin(now / 5200); camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sp));
    }
    const moved = controls.update();
    if (!(dirty || moved || animLoad || sway)) return;   // nothing changed: no drawing, no work
    dirty = false; nRender++;
    // keep it smooth: if frames take long while moving, draw fewer pixels (like model-viewer); raise again when fast
    if (lastDraw && now - lastDraw < 120) { ema = 0.85 * ema + 0.15 * (now - lastDraw);
      if (now - lastAdj > 900) { if (ema > 26 && pr > 0.6) { pr = Math.max(0.6, pr * 0.8); lastAdj = now; renderer.setPixelRatio(pr); renderer.setSize(W, H, false); }
        else if (ema < 17 && pr < prMax) { pr = Math.min(prMax, pr * 1.15); lastAdj = now; renderer.setPixelRatio(pr); renderer.setSize(W, H, false); } } }
    lastDraw = now;
    ring.scale.setScalar(1 + 0.18 * Math.sin(now / 300)); ring.lookAt(camera.position);
    renderer.render(scene, camera);
    labels.forEach((L, i) => { const d = labDivs[i]; if (L.mode !== mode || (L.cs && L.cs !== caseKey)) { d.style.display = 'none'; return; }
      v3.copy(L.p).project(camera); d.style.display = v3.z < 1 ? '' : 'none';
      d.style.left = ((v3.x + 1) / 2 * W) + 'px'; d.style.top = ((1 - v3.y) / 2 * H - 8) + 'px'; });
  }
  requestAnimationFrame(frame);
  return { setMode, data: D, dmax };
}
