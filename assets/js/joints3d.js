// The team's connections at true size (FreeCAD model of their connection packet, 16 gauge tubes): one view, one joint
// at a time. Data: assets/models/connections.json (7 Scripts/fc_team_joints.py). Draws only when something moves.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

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
  'tc west': ['Top chord', [['Tube', '2 x 2 in, ' + G], ['Pieces', '6 per side, longest 40.90 in']]],
  'tc east': ['Top chord', [['Tube', '2 x 2 in, ' + G], ['Carries', 'the two splice plates, welded on']]],
  'c3 plate': ['Splice plate', [['Plate', '2 1/2 x 1 1/4 x 1/8 in'], ['Per splice', '2, one each side'], ['Welded to', 'the east piece'], ['Laps', '1 1/4 in over the west piece']]],
  'c3 bolt': ['Splice bolt', [['Bolt', '7/16 in, 2 3/4 in long'], ['Through', 'both plates and the tube'], ['Per splice', '1']]],
  'c4 gusset': ['Top gusset', [['Plate', '1/8 in, 3 in wide, 1 1/4 in deep'], ['Welded', 'under the top chord, both faces'], ['Holes', '2, 1 31/32 in apart, 3/4 in below the chord']]],
  'c5 gusset': ['Bottom gusset', [['Plate', '1/8 in, 2 1/2 in wide, 1 1/4 in tall'], ['Welded', 'on the bottom chord, both faces'], ['Holes', '2, 1 9/16 in apart, 3/4 in above the chord']]],
  'diag 1': ['Diagonal', [['Tube', '1 x 1 in, ' + G], ['Ends', 'one 1/4 in bolt each']]],
  'diag 075': ['Diagonal', [['Tube', '3/4 x 3/4 in, ' + G], ['Ends', 'one 1/4 in bolt each']]],
  'clevis': ['Clevis plates', [['Plates', 'two per diagonal end, 1/8 in'], ['Hold', 'the gusset between them'], ['Size', 'set by the team']]],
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

export async function jointsViewer(box, opts = {}) {
  const canvas = box.querySelector('canvas');
  const coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const prMax = Math.min(window.devicePixelRatio, coarse ? 1.5 : 2); let pr = prMax; renderer.setPixelRatio(pr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(-3, 8, 6); scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.6));
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 500);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.screenSpacePanning = true;
  let dirty = true; controls.addEventListener('change', () => { dirty = true; });
  canvas.style.touchAction = 'pan-y';
  box.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) e.stopPropagation(); }, { capture: true });
  let visible = true; new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0.01 }).observe(box);

  const D = await (await fetch(opts.data || 'assets/models/connections.json')).json();
  const groups = {}, picks = {}, labels = {}, notes = {}, dims = {};
  const mats = {}; const mat = c => mats[c] || (mats[c] = new THREE.MeshStandardMaterial({ color: c, metalness: 0.3, roughness: 0.5, side: THREE.DoubleSide }));
  for (const [key, S] of Object.entries(D.scenes)) {
    const g = new THREE.Group(); g.visible = false; scene.add(g); groups[key] = g; picks[key] = [];
    for (const p of S.parts) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p.mesh.v, 3)); geo.setIndex(p.mesh.f);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat(colorOf(p))); m.userData = p; g.add(m); picks[key].push(m);
    }
    const mk = (t, cls) => { const d = document.createElement('div'); d.className = cls; d.textContent = t; d.style.display = 'none'; box.appendChild(d); return d; };
    labels[key] = S.labels.map(L => ({ p: new THREE.Vector3(...L.p), d: mk(L.t, 'jlab') }));
    notes[key] = (S.notes || []).map(N => ({ step: N.step, p: new THREE.Vector3(...N.p), d: mk(N.t, 'jlab') }));
    dims[key] = (S.dims || []).map(M => ({ step: M.step, a: new THREE.Vector3(...M.a), b: new THREE.Vector3(...M.b), o: new THREE.Vector3(...M.o), d: mk(M.t, 'jlab jdim') }));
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
    const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(picks[cur], false)[0]; select(hit ? hit.object : null);
  });

  // put together: the parts arrive in the team's assembly order, one step at a time (data: step, from)
  const STEP_T = 3.0, MOVE_T = 1.1; let playing = false, tPlay = 0;   // each step: move, then hold so its note can be read
  const ease = x => x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3);
  function pose(tt) {                                     // tt seconds into the animation; returns the current step
    const n = (D.scenes[cur].steps || ['']).length, k = Math.floor(tt / STEP_T), f = ease((tt - k * STEP_T) / MOVE_T);
    for (const m of picks[cur]) { const p = m.userData, fr = p.from || [0, 0, 0];
      const st = p.step || 0; m.visible = st <= k; const s = st < k ? 0 : 1 - f; m.position.set(fr[0] * s, fr[1] * s, fr[2] * s); }
    return Math.min(k, n - 1);
  }
  function stopPlay() {
    if (!playing || !cur) return; playing = false; pose(1e6);
    if (opts.play) opts.play.classList.remove('on');
    if (opts.caption) opts.caption.textContent = VIEW[cur]?.caption || '';
  }
  function play() {
    if (!(D.scenes[cur].steps || []).length) return;
    select(null); playing = true; tPlay = performance.now(); opts.play.classList.add('on'); dirty = true;
  }
  if (opts.play) opts.play.addEventListener('click', play);
  let labelsOn = true;                                    // Labels button: hides every label, note and dimension
  if (opts.labelsBtn) opts.labelsBtn.addEventListener('click', () => {
    labelsOn = !labelsOn; opts.labelsBtn.classList.toggle('on', labelsOn); opts.labelsBtn.setAttribute('aria-pressed', String(labelsOn)); dirty = true;
  });

  // one joint at a time
  const VIEW = opts.views || {};
  let cur = null, W = 0, H = 0;
  function show(key) {
    if (cur) { groups[cur].visible = false; allOver(cur).forEach(L => { L.d.style.display = 'none'; }); gsv.innerHTML = ''; }
    select(null); stopPlay(); cur = key; groups[key].visible = true;
    const b = D.scenes[key].bbox, c = new THREE.Vector3((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2);
    const narrow = box.clientWidth < 600;                 // phones: portrait frame, step back so the joint and its labels fit
    const rad = 0.5 * Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) * (VIEW[key]?.zoom || 0.62) * (narrow ? 1.45 : 1);
    const fovV = camera.fov * Math.PI / 180, fovH = 2 * Math.atan(Math.tan(fovV / 2) * (camera.aspect || 1));
    const dist = rad / Math.sin(Math.min(fovV, fovH) / 2);
    const v = new THREE.Vector3(...(VIEW[key]?.dir || [0.6, 0.5, 1])).normalize();
    if (VIEW[key]?.target) c.set(...VIEW[key].target);
    controls.target.copy(c); camera.position.copy(c).addScaledVector(v, dist); controls.update();
    (opts.buttons || []).forEach(x => x.classList.toggle('on', x.dataset.joint === key));
    if (opts.play) opts.play.style.display = (D.scenes[key].steps || []).length ? '' : 'none';
    if (opts.caption) opts.caption.textContent = VIEW[key]?.caption || '';
    dirty = true;
  }
  (opts.buttons || []).forEach(x => x.addEventListener('click', () => show(x.dataset.joint)));
  new ResizeObserver(() => { W = box.clientWidth; H = box.clientHeight; if (!W || !H) return; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); dirty = true; }).observe(box);
  W = box.clientWidth; H = box.clientHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  show(opts.start || Object.keys(D.scenes)[0]);
  if (opts.play && opts.play.dataset.pending) { delete opts.play.dataset.pending; play(); }   // pressed while still loading

  let nRender = 0, ema = 16, lastDraw = 0, lastAdj = 0; const v3 = new THREE.Vector3();
  let stepNow = 0, holdNow = false, frozen = null;   // frozen: a fixed time in Put together (?debug only, for tests)

  // overlay after each render: labels sit beside the parts (never on them) with a leader line to a dot on the part;
  // during Put together each step shows its own note or dimension once the parts have arrived
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'jsvg');
  svg.innerHTML = '<defs><marker id="jarr" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,1.5 L10,5 L0,8.5 z" fill="#9b1c10"/></marker></defs><g></g>';
  box.appendChild(svg); const gsv = svg.lastChild;
  const OW = 200; let OH = 100, occ = new Uint8Array(OW * OH * 4), ocx = 0, ocy = 0;
  const occRT = new THREE.WebGLRenderTarget(OW, OH), occMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  function occupancy() {                                  // which screen cells the parts cover (tiny render, read back)
    const oh = Math.max(30, Math.round(OW * H / W)); if (oh !== OH) { OH = oh; occRT.setSize(OW, OH); occ = new Uint8Array(OW * OH * 4); }
    scene.overrideMaterial = occMat; renderer.setRenderTarget(occRT); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera);
    renderer.readRenderTargetPixels(occRT, 0, 0, OW, OH, occ); renderer.setRenderTarget(null); scene.overrideMaterial = null;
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
  const hits = (r, placed) => placed.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
  const size = L => { if (!L.w) { L.w = L.d.offsetWidth; L.h = L.d.offsetHeight; } return [L.w, L.h]; };
  const DIRS = [0, 1, -1, 2, -2, 3, -3, 4].map(k => k * Math.PI / 4), DISTS = [26, 46, 70, 98, 132, 175, 225, 280];
  let top0 = 0;
  function callouts(list, placed, svgOut) {
    for (const L of list) {
      const [ax, ay, az] = scr(L.p); if (az >= 1) continue;
      L.d.style.display = ''; const [w, h] = size(L); const base = Math.atan2(ay - ocy, ax - ocx); let best = null;
      for (const dist of DISTS) for (const da of DIRS) {
        const a = base + da, x = ax + Math.cos(a) * (dist + w / 2), y = ay + Math.sin(a) * (dist + h / 2);
        const r = [x - w / 2 - 3, y - h / 2 - 3, x + w / 2 + 3, y + h / 2 + 3];
        if (r[0] < 2 || r[2] > W - 2 || r[1] < top0 || r[3] > H - 2) continue;
        let sc = (hits(r, placed) ? 1e6 : 0) + cover(r) * 400 + dist + Math.abs(da) * 14;
        if (L.last && L.last[0] === dist && L.last[1] === da) sc -= 40;     // keep its place while the view turns
        if (!best || sc < best.sc) best = { sc, x, y, r, key: [dist, da] };
      }
      if (!best) { const x = Math.min(Math.max(ax, w / 2 + 4), W - w / 2 - 4), y = Math.min(Math.max(ay - 36, top0 + h / 2 + 3), H - h / 2 - 4);
        best = { x, y, r: [x - w / 2 - 3, y - h / 2 - 3, x + w / 2 + 3, y + h / 2 + 3], key: null }; }
      L.last = best.key; placed.push(best.r); L.d.style.left = best.x + 'px'; L.d.style.top = best.y + 'px';
      const ex = Math.min(Math.max(ax, best.x - w / 2), best.x + w / 2), ey = Math.min(Math.max(ay, best.y - h / 2), best.y + h / 2);
      svgOut.push(`<line class="ld" x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}"/><circle class="dot" cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.8"/>`);
    }
  }
  function dimensions(list, placed, svgOut) {
    for (const M of list) {
      const a = scr(M.a), b = scr(M.b), a2 = scr(M.a.clone().add(M.o)), b2 = scr(M.b.clone().add(M.o));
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
      M.last = best.key; const px = mx + lx * best.key[1], py = my + ly * best.key[1];
      const ex = Math.min(Math.max(px, best.x - w / 2), best.x + w / 2), ey = Math.min(Math.max(py, best.y - h / 2), best.y + h / 2);
      if (Math.hypot(ex - px, ey - py) > 10) svgOut.push(`<line class="ld" x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}"/>`);
      placed.push(best.r); M.d.style.left = best.x + 'px'; M.d.style.top = best.y + 'px';
    }
  }
  function overlay() {
    for (const L of allOver(cur)) L.d.style.display = 'none';
    const want = !labelsOn ? null : playing ? (holdNow ? 'step' : null) : 'rest';
    if (!want) { gsv.innerHTML = ''; return; }
    const md = box.querySelector('.modes'); top0 = md ? md.offsetTop + md.offsetHeight + 6 : 8;
    occupancy(); const placed = [], out = [];
    if (want === 'rest') callouts(labels[cur], placed, out);
    else { dimensions(dims[cur].filter(m => m.step === stepNow), placed, out); callouts(notes[cur].filter(n => n.step === stepNow), placed, out); }
    gsv.innerHTML = out.join('');
  }
  if (location.search.includes('debug')) (window.__viewers = window.__viewers || []).push({ id: box.id, renders: () => nRender, view: (k, o) => { VIEW[k] = Object.assign(VIEW[k] || {}, o); show(k); },
    seek: t => { if (t == null) { frozen = null; stopPlay(); return; } select(null); frozen = t; playing = true; dirty = true; } });
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || !W || !H) return;
    const moved = controls.update();
    if (playing) {
      const tt = frozen ?? (now - tPlay) / 1000, S = D.scenes[cur], k = pose(tt);
      stepNow = k; holdNow = tt - k * STEP_T > MOVE_T + 0.05;
      if (tt > S.steps.length * STEP_T + 0.6) stopPlay();
      else if (opts.caption) opts.caption.textContent = `Step ${k + 1} of ${S.steps.length}: ${S.steps[k]}`;
      dirty = true;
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
