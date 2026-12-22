/* Film D, MSP white-label, as a particle-cloud cinematic.
   The MSP is the cloud every customer connects to. VALO works behind it.
   Story (22 s loop):
   request   - the cloud assembles from scattered particles, light rays reach out to every customer,
               then one customer's request travels in to the MSP;
   engineer  - an orange stream arrives from VALO behind the cloud, spreads through it and carries the change
               out to that customer's firewall;
   test      - at the customer: staff traffic passes the firewall, a guest device is blocked, rollback is ready;
   hand over - the documents travel back into the cloud, the cloud flares white: delivered under the MSP's name.
   All data is illustrative. Every animated value is a function of t. */
import { smooth } from './stage.js';
import { canvasTex, rand, pulseMaterial, pointsMaterial, shaftMaterial, shotCamera, shotFade } from './lib.js';

const L = 22;
const SHOTS = [0, 5.5, 11, 16.5, L];
const ORANGE = 0xff6a1f, ICE = 0x9cc8ff;
const CLOUD = { x: 0, y: 1.7, z: 0, s: 1.25 };          // cloud centre and scale
const ENTRY = [0.15, 0.05, -0.42];                        // where VALO's stream enters (cloud-local)
const CUST = [2.45, 1.3, 2.2];                          // the customer from this story ("Customer C")
const VALO = [2.9, 2.5, -9.0];                            // VALO, far behind the cloud
const SHOT_LIST = [
  // request: wide and frontal, the cloud gathers out of its own network
  [[0.0, 2.0, 8.6], [0.3, 1.95, 7.7], [0.0, 1.5, 0.0], [0.15, 1.5, 0.2], 38, 0.0],
  // engineer: round to the side; VALO's stream comes in from behind the cloud
  [[-6.4, 2.9, 2.4], [-5.6, 2.6, 0.9], [0.6, 1.8, -2.4], [0.4, 1.75, -1.4], 38, 0.0],
  // test (wide screens): three-quarter view, the MSP's cloud on the left and the customer's firewall test,
  // enlarged for this step, on the right
  [[-3.23, 2.82, 6.49], [-3.25, 2.77, 5.86], [1.71, 1.62, 1.54], [1.71, 1.62, 1.54], 36, 0.0],
  // hand over: the grand wide shot, every customer connected to the MSP
  [[0.0, 1.6, 10.6], [0.0, 1.7, 9.5], [0.0, 1.55, 0.0], [0.0, 1.55, 0.0], 40, 0.0]
];
// Tall screens: a tighter lens from the customer's side, so the firewall test reads on a phone,
// with the cloud stacked above and behind it (found by a search like the wide shot's, over phone and tablet sizes)
const SHOT_LIST_TALL = SHOT_LIST.map((s, i) => i !== 2 ? s
  : [[6.66, 1.68, 3.47], [6.25, 1.67, 3.67], [1.96, 1.38, 1.76], [1.96, 1.38, 1.76], 22, 0.0]);
// On wide screens the customer's test cluster grows by this much for the test step, so it reads beside the cloud.
const TEST_SCALE = 1.7;

/* ---------- textures ---------- */
function texGlow(THREE) {
  return canvasTex(THREE, 256, 256, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.18, 'rgba(255,255,255,0.55)');
    grd.addColorStop(0.45, 'rgba(255,255,255,0.12)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  }, { srgb: false });
}
const ICONS = ['laptop', 'monitor', 'wifi', 'pin', 'phone', 'server', 'cloudlet', 'lock'];
function texIcon(THREE, kind) {
  return canvasTex(THREE, 128, 128, (g) => {
    g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
    const R = (x, y, w, h, r = 6) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); };
    switch (kind) {
      case 'laptop': R(30, 34, 68, 46, 5); g.beginPath(); g.moveTo(18, 92); g.lineTo(110, 92); g.stroke(); break;
      case 'monitor': R(24, 28, 80, 54, 5); g.beginPath(); g.moveTo(64, 82); g.lineTo(64, 98); g.moveTo(46, 100); g.lineTo(82, 100); g.stroke(); break;
      case 'wifi': [44, 30, 16].forEach((r) => { g.beginPath(); g.arc(64, 90, r, Math.PI * 1.22, Math.PI * 1.78); g.stroke(); }); g.beginPath(); g.arc(64, 90, 5, 0, 7); g.fill(); break;
      case 'pin': g.beginPath(); g.arc(64, 50, 22, Math.PI * 0.85, Math.PI * 2.15); g.lineTo(64, 104); g.closePath(); g.stroke(); g.beginPath(); g.arc(64, 50, 7, 0, 7); g.fill(); break;
      case 'phone': R(44, 20, 40, 88, 8); g.beginPath(); g.arc(64, 96, 3, 0, 7); g.fill(); break;
      case 'server': [22, 50, 78].forEach((y) => { R(24, y, 80, 22, 4); g.beginPath(); g.arc(38, y + 11, 3, 0, 7); g.fill(); }); break;
      case 'cloudlet': g.beginPath(); g.arc(46, 70, 18, Math.PI * 0.5, Math.PI * 1.5); g.arc(66, 50, 22, Math.PI * 1.05, Math.PI * 1.95); g.arc(88, 70, 18, Math.PI * 1.5, Math.PI * 0.5); g.closePath(); g.stroke(); break;
      case 'lock': R(36, 58, 56, 44, 6); g.beginPath(); g.arc(64, 58, 18, Math.PI, 0); g.stroke(); break;
      case 'shield': g.beginPath(); g.moveTo(64, 16); g.lineTo(104, 30); g.lineTo(100, 70); g.quadraticCurveTo(92, 98, 64, 112); g.quadraticCurveTo(36, 98, 28, 70); g.lineTo(24, 30); g.closePath(); g.stroke();
        g.beginPath(); g.moveTo(46, 64); g.lineTo(60, 78); g.lineTo(84, 50); g.stroke(); break;
      case 'globe': g.beginPath(); g.arc(64, 64, 40, 0, 7); g.stroke(); g.beginPath(); g.ellipse(64, 64, 16, 40, 0, 0, 7); g.stroke();
        g.beginPath(); g.moveTo(24, 64); g.lineTo(104, 64); g.stroke(); break;
      case 'doc': g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(30, 16, 68, 96); g.strokeRect(30, 16, 68, 96);
        g.fillStyle = '#f26b1f'; g.fillRect(30, 16, 68, 12); g.fillStyle = '#ffffff';
        [46, 60, 74, 88].forEach((y, i) => g.fillRect(42, y, i === 3 ? 26 : 44, 5)); break;
      default: break;
    }
  });
}

/* ---------- the cloud: a point cloud in the shape of a cloud icon ---------- */
function cloudShape(n, r) {
  const lobes = [[-0.78, -0.04, 0.47], [-0.22, 0.28, 0.66], [0.48, 0.12, 0.56], [0.98, -0.12, 0.34]];
  const ZS = 0.62, BOTTOM = -0.42;
  const depth = (x, y, z) => {
    if (y < BOTTOM) return -1;
    let d = -1;
    for (const [cx, cy, cr] of lobes) d = Math.max(d, cr - Math.hypot(x - cx, y - cy, (z / ZS)));
    // fill the flat base between the lobes
    const bx = Math.min(x + 1.12, 1.22 - x), by = Math.min(y - BOTTOM, -0.02 - y), bz = Math.min(z + 0.3, 0.3 - z);
    d = Math.max(d, Math.min(bx, by + 0.02, bz));
    return d;
  };
  const pts = [];
  let guard = 0;
  while (pts.length < n && guard++ < n * 60) {
    const x = -1.3 + r() * 2.6, y = -0.45 + r() * 1.42, z = (r() - 0.5) * 0.9;
    const d = depth(x, y, z);
    if (d < 0) continue;
    // crisp silhouette: keep every point near the surface, a fraction of the interior
    if (d > 0.09 && r() > 0.2) continue;
    pts.push([x, y, z]);
  }
  return pts;
}

function cloudPointsMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 }, uForm: { value: 0 }, uScale: { value: 10 }, uOrangeR: { value: 0 }, uOrangeAmt: { value: 0 },
      uWhite: { value: 0 }, uBright: { value: 1 }, uEntry: { value: new THREE.Vector3(...ENTRY) }
    },
    vertexShader: `
      attribute vec3 aStart; attribute float aSeed; attribute float aBig;
      uniform float uTime, uForm, uScale, uOrangeR, uOrangeAmt, uWhite, uBright; uniform vec3 uEntry;
      varying vec3 vC; varying float vA;
      void main(){
        float k = clamp((uForm - aSeed * 0.45) / 0.55, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
        vec3 p = mix(aStart, position, k);
        p += vec3(sin(uTime * 0.7 + aSeed * 61.0), sin(uTime * 0.55 + aSeed * 37.0), sin(uTime * 0.63 + aSeed * 17.0)) * 0.007 * k;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float d = distance(position, uEntry) + (fract(aSeed * 13.7) - 0.5) * 0.35;
        float o = (1.0 - smoothstep(uOrangeR - 0.3, uOrangeR + 0.05, d)) * uOrangeAmt;
        vec3 col = mix(vec3(0.46, 0.70, 1.0), vec3(1.0, 0.40, 0.10), o);
        col = mix(col, vec3(1.0, 1.0, 1.0), uWhite * 0.7);
        float tw = 0.72 + 0.28 * sin(uTime * (1.3 + aSeed * 3.0) + aSeed * 50.0);
        vC = col * uBright * tw * (1.0 + aBig * 1.3);
        vA = mix(0.85, 1.0, k);
        gl_PointSize = uScale * (0.5 + aSeed * 0.7) * (1.0 + aBig * 1.5) / max(-mv.z, 0.2);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec3 vC; varying float vA;
      void main(){ float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, r);
        gl_FragColor = vec4(vC * (a * a * 0.75 + smoothstep(0.16, 0.0, r) * 0.7) * vA, 1.0); }`
  });
}

function meshLinesMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uOn: { value: 0 }, uOrangeR: { value: 0 }, uOrangeAmt: { value: 0 }, uWhite: { value: 0 }, uEntry: { value: new THREE.Vector3(...ENTRY) } },
    vertexShader: `uniform float uOrangeR, uOrangeAmt, uWhite; uniform vec3 uEntry; varying vec3 vC;
      void main(){ float o = (1.0 - smoothstep(uOrangeR - 0.3, uOrangeR + 0.05, distance(position, uEntry))) * uOrangeAmt;
        vC = mix(mix(vec3(0.42, 0.66, 1.0), vec3(1.0, 0.42, 0.12), o), vec3(1.0), uWhite * 0.6);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uOn; varying vec3 vC; void main(){ gl_FragColor = vec4(vC * 0.16 * uOn, 1.0); }`
  });
}

/* Radiating rays from the cloud to every customer: one line each, lit per fragment, with data pulses. */
function raysMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uReach: { value: 0 }, uPulse: { value: 0 }, uBase: { value: 1 }, uColor: { value: new THREE.Color(ICE) } },
    vertexShader: `attribute float aT; attribute float aSeed; varying float vT; varying float vS;
      void main(){ vT = aT; vS = aSeed; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uTime, uReach, uPulse, uBase; uniform vec3 uColor; varying float vT; varying float vS;
      void main(){
        float vis = 1.0 - smoothstep(uReach - 0.06, uReach, vT);
        float base = (0.03 + 0.3 * smoothstep(0.0, 0.1, vT) * pow(1.0 - vT, 2.0)) * uBase;
        float p = fract(uTime * (0.08 + vS * 0.1) + vS * 7.0);
        float pulse = exp(-pow((vT - p) * 16.0, 2.0)) * uPulse * (0.35 + 0.65 * fract(vS * 3.3));
        gl_FragColor = vec4(uColor * (base + pulse * 1.6) * vis, 1.0);
      }`
  });
}

export function mspScene(ctx) {
  const { THREE, scene, renderer, small } = ctx;
  scene.fog.density = 0.03;
  scene.background = new THREE.Color(0x02050c);
  const r = rand(77);
  const glowTex = texGlow(THREE);
  const iconTex = {}; [...ICONS, 'shield', 'globe', 'doc'].forEach((k) => { iconTex[k] = texIcon(THREE, k); });
  const C = new THREE.Vector3(CLOUD.x, CLOUD.y, CLOUD.z);
  const sprite = (tex, color, scale) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.scale.set(scale, scale, 1); scene.add(m); return m; };

  /* the cloud */
  const pts = cloudShape(small ? 5200 : 9000, r);
  const n = pts.length;
  const pos = new Float32Array(n * 3), start = new Float32Array(n * 3), seed = new Float32Array(n), big = new Float32Array(n);
  pts.forEach(([x, y, z], i) => {
    pos.set([x, y, z], i * 3);
    // scattered start: out along the radiating directions, so the cloud gathers in from its network
    const a = r() * Math.PI * 2, e = (r() - 0.3) * 1.1, rad = 1.6 + r() * 3.6;
    start.set([Math.cos(a) * Math.cos(e) * rad, Math.sin(e) * rad, Math.sin(a) * Math.cos(e) * rad], i * 3);
    seed[i] = r(); big[i] = r() < 0.035 ? 1 : 0;
  });
  const cGeo = new THREE.BufferGeometry();
  cGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  cGeo.setAttribute('aStart', new THREE.BufferAttribute(start, 3));
  cGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  cGeo.setAttribute('aBig', new THREE.BufferAttribute(big, 1));
  const cMat = cloudPointsMaterial(THREE);
  const cloud = new THREE.Points(cGeo, cMat);
  cloud.frustumCulled = false;
  const cloudGroup = new THREE.Group(); cloudGroup.position.copy(C); cloudGroup.scale.setScalar(CLOUD.s); cloudGroup.add(cloud); scene.add(cloudGroup);

  // a fine mesh between neighbouring points gives the cloud its network texture
  const sub = []; for (let i = 0; i < n; i += small ? 4 : 5) sub.push(pts[i]);
  const seg = [];
  for (let i = 0; i < sub.length; i++) {
    let best = [[9, -1], [9, -1]];
    for (let j = 0; j < sub.length; j++) {
      if (j === i) continue;
      const d = Math.hypot(sub[i][0] - sub[j][0], sub[i][1] - sub[j][1], sub[i][2] - sub[j][2]);
      if (d < best[1][0]) { best[1] = [d, j]; if (best[1][0] < best[0][0]) best = [best[1], best[0]]; }
    }
    best.forEach(([d, j]) => { if (j >= 0 && d < 0.16 && j > i) seg.push(...sub[i], ...sub[j]); });
  }
  const mGeo = new THREE.BufferGeometry(); mGeo.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
  const mMat = meshLinesMaterial(THREE);
  cloudGroup.add(new THREE.LineSegments(mGeo, mMat));

  const core = sprite(glowTex, new THREE.Color(ICE), 5.2); core.position.copy(C);
  const halo = sprite(glowTex, new THREE.Color(ICE), 9.5); halo.position.copy(C);

  /* holographic platform under the cloud */
  const ringMat = (color, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const flat = (geo, mat, y = 0.02) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; scene.add(m); return m; };
  const rings = [
    flat(new THREE.RingGeometry(0.98, 1.02, 160), ringMat(0xdff0ff, 1.6), 0.03),
    flat(new THREE.RingGeometry(1.38, 1.4, 160), ringMat(ICE, 0.9), 0.025),
    flat(new THREE.RingGeometry(2.45, 2.47, 200), ringMat(ICE, 0.35), 0.02)
  ];
  const dashes = new THREE.Group(); dashes.position.y = 0.022; scene.add(dashes);
  const dashMat = ringMat(ICE, 0.75);
  for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.RingGeometry(1.82, 1.9, 6, 1, (k / 40) * Math.PI * 2, (Math.PI * 2 / 40) * 0.55), dashMat); m.rotation.x = -Math.PI / 2; dashes.add(m); }
  const ticks = new THREE.Group(); ticks.position.y = 0.021; scene.add(ticks);
  const tickMat = ringMat(ICE, 0.45);
  for (let k = 0; k < 120; k++) { const m = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.2, 2, 1, (k / 120) * Math.PI * 2, 0.008), tickMat); m.rotation.x = -Math.PI / 2; ticks.add(m); }
  const arcMat = ringMat(ORANGE, 1.4);
  const arc = new THREE.Mesh(new THREE.RingGeometry(1.36, 1.42, 64, 1, 0, Math.PI * 0.45), arcMat); arc.rotation.x = -Math.PI / 2; arc.position.y = 0.03; scene.add(arc);
  const pad = flat(new THREE.PlaneGeometry(5.6, 5.6), new THREE.MeshBasicMaterial({ map: glowTex, color: new THREE.Color(ICE).multiplyScalar(0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 0.012);
  const beamMat = shaftMaterial(THREE, ICE); beamMat.uniforms.uH.value = 1.2;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 1.2, 48, 1, true), beamMat); beam.position.set(0, 0.62, 0); scene.add(beam);

  /* rays out to customers, with an icon at many of the ends */
  const RAYS = small ? 110 : 160;
  const rPos = [], rT = [], rSeed = [], endpoints = [];
  for (let i = 0; i < RAYS; i++) {
    const az = r() * Math.PI * 2, el = -0.32 + r() * 1.05;
    const dir = new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).normalize();
    const a = C.clone().addScaledVector(dir, 1.55), len = 4.2 + r() * 6.5, b = C.clone().addScaledVector(dir, len);
    if (b.y < 0.15) b.y = 0.15 + r() * 0.2;
    if (b.z > 4.2) b.multiplyScalar(4.2 / b.z);   // nothing ends in front of the camera
    const s = r();
    rPos.push(a.x, a.y, a.z, b.x, b.y, b.z); rT.push(0, 1); rSeed.push(s, s);
    if (r() < 0.5) endpoints.push(b);
  }
  const rGeo = new THREE.BufferGeometry();
  rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
  rGeo.setAttribute('aT', new THREE.Float32BufferAttribute(rT, 1));
  rGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(rSeed, 1));
  const rMat = raysMaterial(THREE);
  // the rays stay out of the floor's mirror pass (layer 1 is seen by the main camera only): from some
  // low camera angles their mirror image smeared into a bright sheet across the floor
  const rays = new THREE.LineSegments(rGeo, rMat); rays.layers.set(1); ctx.camera.layers.enable(1); scene.add(rays);
  const icons = endpoints.map((p, i) => { const s = sprite(iconTex[ICONS[i % ICONS.length]], new THREE.Color(0xcfe6ff), 0.2 + r() * 0.12); s.position.copy(p); s.userData.base = 0.35 + r() * 0.5; return s; });

  /* the customer in this story, with its firewall, a staff laptop, a guest phone and the internet */
  const cust = new THREE.Vector3(...CUST);
  const fw = sprite(iconTex.shield, new THREE.Color(0xffffff), 0.34); fw.position.copy(cust);
  const lap = sprite(iconTex.laptop, new THREE.Color(0xffffff), 0.26); lap.position.copy(cust).add(new THREE.Vector3(0.62, 0.28, 0.32));
  const phn = sprite(iconTex.phone, new THREE.Color(0xffffff), 0.24); phn.position.copy(cust).add(new THREE.Vector3(0.58, -0.2, 0.38));
  const net = sprite(iconTex.globe, new THREE.Color(0xffffff), 0.28); net.position.copy(cust).add(new THREE.Vector3(-0.28, 0.44, 0.5));
  const custGlow = sprite(glowTex, new THREE.Color(ORANGE), 1.1); custGlow.position.copy(cust);
  // the customer's site scales about the firewall: site sits at the firewall, siteInner undoes that offset,
  // so everything inside keeps its world coordinates at scale 1
  const site = new THREE.Group(), siteInner = new THREE.Group();
  site.position.copy(cust); siteInner.position.copy(cust).negate(); site.add(siteInner); scene.add(site);
  [fw, lap, phn, net, custGlow].forEach((m) => siteInner.add(m));

  // points the stage keeps in view: the cloud's outline, and the test cluster around the firewall
  const keepCloud = [];
  for (let k = 0; k < 26; k++) {
    const d = new THREE.Vector3(Math.cos(k * 2.4) * Math.sqrt(1 - ((k + 0.5) / 26 * 2 - 1) ** 2), (k + 0.5) / 26 * 2 - 1, Math.sin(k * 2.4) * Math.sqrt(1 - ((k + 0.5) / 26 * 2 - 1) ** 2));
    let best = pts[0], bd = -Infinity;
    for (let i = 0; i < n; i += 3) { const p = pts[i], q = p[0] * d.x + p[1] * d.y + p[2] * d.z; if (q > bd) { bd = q; best = p; } }
    keepCloud.push(new THREE.Vector3(...best).multiplyScalar(CLOUD.s).add(C));
  }
  const clusterPts = (k) => [fw, lap, phn, net].flatMap((s) => [0.6, -0.6].map((e) => s.position.clone().sub(cust).multiplyScalar(k).add(cust).add(new THREE.Vector3(0, s.scale.y * e * k, 0))));
  const keepTest = [...keepCloud, ...clusterPts(1)], keepTestWide = [...keepCloud, ...clusterPts(TEST_SCALE)];
  let tall = false;

  const tube = (pointsArr, color, s, radius = 0.006, speed = 1.4) => {
    const curve = new THREE.CatmullRomCurve3(pointsArr); const len = curve.getLength();
    const mat = pulseMaterial(THREE, color, s, len); mat.uniforms.uSpeed.value = speed;
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, radius, 6, false), mat); scene.add(mesh); return { mesh, mat, len, curve };
  };
  const toCloud = C.clone().add(new THREE.Vector3(0.55, -0.1, 0.45));
  const mid = (a, b, lift) => a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, lift, 0));
  const request = tube([cust.clone(), mid(cust, toCloud, 0.35), toCloud], 0xdff0ff, 0.2, 0.007, 1.8);
  const change = tube([toCloud, mid(toCloud, cust, 0.35), cust.clone()], ORANGE, 0.6, 0.008, 1.6);
  const valo = new THREE.Vector3(...VALO);
  const entryWorld = new THREE.Vector3(...ENTRY).multiplyScalar(CLOUD.s).add(C);
  const stream = tube([valo.clone(), new THREE.Vector3(2.0, 2.4, -5.5), new THREE.Vector3(0.9, 2.05, -2.6), entryWorld.clone()], ORANGE, 0.1, 0.012, 2.4);
  const valoCore = sprite(glowTex, new THREE.Color(ORANGE).multiplyScalar(1.6), 1.6); valoCore.position.copy(valo);
  const valoMark = sprite(iconTex.server, new THREE.Color(0xffd2b8), 0.42); valoMark.position.copy(valo);
  const head = sprite(glowTex, new THREE.Color(ORANGE).multiplyScalar(2.2), 0.7);
  const allowed = tube([lap.position.clone(), fw.position.clone(), net.position.clone()], 0xdff0ff, 0.3, 0.006, 1.2);
  const blocked = tube([phn.position.clone(), mid(phn.position, fw.position, 0.05), fw.position.clone()], ORANGE, 0.5, 0.006, 1.0);
  blocked.mat.uniforms.uStop.value = 0.86;
  const ripple = flat(new THREE.RingGeometry(0.97, 1.0, 96), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0);
  [allowed.mesh, blocked.mesh, ripple].forEach((m) => siteInner.add(m));
  const docs = [0, 1, 2].map(() => sprite(iconTex.doc, new THREE.Color(0xffffff), 0.3));

  /* deep-space dust for depth */
  const dp = [], dc = [], ds = [], dr = rand(9);
  for (let i = 0; i < 420; i++) { const a = dr() * Math.PI * 2, rad = 6 + dr() * 14; dp.push(Math.cos(a) * rad, 0.2 + dr() * 7, Math.sin(a) * rad); const c = dr() < 0.9 ? [0.4, 0.62, 1.2] : [1.4, 0.55, 0.2]; dc.push(...c); ds.push(dr()); }
  const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3)); dGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(dc, 3)); dGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(ds, 1));
  const dMat = pointsMaterial(THREE); dMat.uniforms.uFog.value = 0.02; scene.add(new THREE.Points(dGeo, dMat));

  const size = new THREE.Vector2(), tmp = new THREE.Vector3();
  // Anchor a label beside an icon on screen (side 1 = right, -1 = left), clear of the icon at any size.
  // halfW is half the label's width in CSS pixels; the label hangs from its anchor, so it drops by half its height.
  // With a `flip` state object, the label moves to the icon's other side when its own side has no room
  // inside the site's 16px gutter (narrow phones), and moves back once there is room again.
  const EDGE = 16;
  const camRight = new THREE.Vector3(), camUp = new THREE.Vector3(), ndc = new THREE.Vector3();
  const beside = (icon, side, halfW, v, flip) => {
    const cam = ctx.camera; icon.getWorldPosition(v);
    const W = renderer.domElement.clientWidth, H = Math.max(1, renderer.domElement.clientHeight);
    const px = 2 * v.distanceTo(cam.position) * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) / H;
    camRight.setFromMatrixColumn(cam.matrixWorld, 0); camUp.setFromMatrixColumn(cam.matrixWorld, 1);
    const iconHalf = icon.scale.y * site.scale.x * 0.5 / px;
    const off = iconHalf * 0.7 + 10 + halfW;
    if (flip) {
      const cx = (ndc.copy(v).project(cam).x + 1) / 2 * W;
      const room = (s) => s < 0 ? cx - off - halfW : W - (cx + off + halfW);
      if (room(flip.side) < EDGE && room(-flip.side) > room(flip.side)) flip.side = -flip.side;
      else if (flip.side !== side && room(side) > EDGE + 8) flip.side = side;
      side = flip.side;
    }
    return v.addScaledVector(camRight, side * off * px).addScaledVector(camUp, -13 * px);
  };
  // On tall screens the cloud sits to the right of the test cluster: the screen x of its left edge,
  // so a label above the cluster can stay clear of it.
  const cloudLeftPx = () => {
    if (!tall) return Infinity;
    const cam = ctx.camera, W = renderer.domElement.clientWidth;
    let m = Infinity;
    for (const p of keepCloud) m = Math.min(m, (ndc.copy(p).project(cam).x + 1) / 2 * W);
    return m;
  };
  const phoneMQ = window.matchMedia('(max-width:600px)'); // two-line labels on phones (see home.css)
  const rollbackSide = { side: -1 }; // reset outside the test step, so each pass decides afresh
  const cam = { pos: new THREE.Vector3(), target: new THREE.Vector3(), fov: 36, shift: 0 };
  const showTube = (tb, a) => { tb.mat.uniforms.uActive.value = a; tb.mesh.visible = a > 0.01; };

  return {
    duration: L,
    floor: { tile: 1.2, base: 0x03060d, reflect: 0.55 },
    chapters: [{ start: 0, label: 'Scope' }, { start: 5.5, label: 'Engineer' }, { start: 11, label: 'Validate' }, { start: 16.5, label: 'Hand over' }],
    labels: [
      { text: 'Your MSP', at: (t, v) => v.set(C.x, C.y - 0.78, C.z + 0.5), alpha: (t) => smooth(2.6, 3.4, t) * (1 - smooth(5.0, 5.4, t)) + smooth(18.4, 19.0, t) * (1 - smooth(21.3, 21.7, t)) },
      { text: 'Your customer', at: (t, v) => v.copy(cust).add(tmp.set(0, 0.42, 0)), alpha: (t) => smooth(3.4, 4.0, t) * (1 - smooth(5.0, 5.4, t)) },
      { text: 'VALO engineering', tone: 'accent', at: (t, v) => v.copy(head.position).add(tmp.set(0, 0.35, 0)), alpha: (t) => smooth(6.2, 6.8, t) * (1 - smooth(8.4, 8.9, t)) },
      { text: 'Inside your process', tone: 'accent', at: (t, v) => v.set(C.x, C.y - 0.8, C.z + 0.3), alpha: (t) => smooth(9.0, 9.6, t) * (1 - smooth(10.6, 11.0, t)) },
      { text: 'Staff traffic:\nallowed', tone: 'ok', at: (t, v) => lap.getWorldPosition(v).add(tmp.set(0.1, 0.3, 0).multiplyScalar(site.scale.x)), alpha: (t) => smooth(12.0, 12.6, t) * (1 - smooth(16.0, 16.4, t)), maxRight: () => cloudLeftPx() - 12 },
      { text: 'Guest: blocked', tone: 'stop', at: (t, v) => beside(phn, 1, 74, v), alpha: (t) => smooth(13.0, 13.6, t) * (1 - smooth(16.0, 16.4, t)) },
      { text: 'Rollback\nready', at: (t, v) => { if (t < 14 || t > 16.5) rollbackSide.side = -1; return beside(fw, -1, phoneMQ.matches ? 46 : 70, v, rollbackSide); }, alpha: (t) => smooth(14.5, 15.1, t) * (1 - smooth(16.0, 16.4, t)) },
      { text: 'Handed to your team', tone: 'ok', at: (t, v) => v.set(C.x + 0.9, C.y - 1.0, C.z + 0.9), alpha: (t) => smooth(17.9, 18.4, t) * (1 - smooth(20.6, 21.1, t)) }
    ],
    fade: (t) => shotFade(SHOTS, t),
    update(t) {
      renderer.getDrawingBufferSize(size);
      tall = size.x < size.y;
      // the cut into the test step hides the switch to the enlarged site, and the cut out of it hides the switch back
      site.scale.setScalar(!tall && t >= SHOTS[2] && t < SHOTS[3] ? TEST_SCALE : 1);
      const u = cMat.uniforms;
      u.uTime.value = t; u.uScale.value = size.y * (small ? 0.018 : 0.0145);
      u.uForm.value = 0.08 + 0.92 * smooth(0.0, 2.9, t);
      // engineering: orange spreads from where VALO's stream enters, then hands back to the MSP's white
      const orangeAmt = smooth(7.6, 8.4, t) * (1 - smooth(18.0, 19.6, t));
      u.uOrangeR.value = 3.2 * smooth(7.8, 10.2, t); u.uOrangeAmt.value = orangeAmt * 0.85;
      const flare = Math.exp(-Math.pow((t - 18.9) * 1.6, 2));
      u.uWhite.value = flare;
      u.uBright.value = 1.25 + 0.5 * flare + 0.15 * Math.exp(-Math.pow((t - 4.9) * 2.5, 2));
      mMat.uniforms.uOn.value = smooth(2.6, 4.2, t); mMat.uniforms.uOrangeR.value = u.uOrangeR.value; mMat.uniforms.uOrangeAmt.value = u.uOrangeAmt.value; mMat.uniforms.uWhite.value = flare;
      core.material.color.set(ICE).lerp(new THREE.Color(ORANGE), orangeAmt * 0.6).multiplyScalar((0.22 + 0.3 * flare) * smooth(1.0, 3.6, t));
      halo.material.color.set(ICE).multiplyScalar((0.07 + 0.12 * flare) * smooth(1.0, 3.6, t));

      // rays reach out once the cloud has formed; pulses carry the MSP's service, brighter at handover
      rMat.uniforms.uTime.value = t; rMat.uniforms.uReach.value = 1.08 * smooth(1.6, 4.4, t);
      rMat.uniforms.uPulse.value = 0.55 + 1.1 * smooth(19.0, 20.0, t);
      rMat.uniforms.uBase.value = 1 + 0.6 * flare;
      const reach = smooth(3.6, 4.6, t);
      shotCamera(SHOTS, tall ? SHOT_LIST_TALL : SHOT_LIST, t, cam);
      // the test shot keeps the edge icons quiet so the firewall reads first
      const quiet = 1 - 0.85 * smooth(10.6, 11.4, t) * (1 - smooth(16.0, 16.8, t));
      icons.forEach((s, i) => { s.material.opacity = reach * quiet * s.userData.base * (0.85 + 0.15 * Math.sin(t * 1.3 + i)) * (1 + 0.8 * smooth(19.0, 20.0, t)) * smooth(5.0, 9.0, s.position.distanceTo(cam.pos)); });

      // platform turns slowly; VALO's orange arc on the inner ring
      dashes.rotation.y = t * 0.12; ticks.rotation.y = -t * 0.05; arc.rotation.z = t * 0.35;
      const plat = 0.25 + 0.75 * smooth(0.2, 2.2, t);
      rings.forEach((m, i) => { m.material.opacity = plat * (i === 0 ? 1 : 0.85); });
      dashMat.opacity = plat; tickMat.opacity = plat * 0.8; pad.material.opacity = plat * (0.75 + 0.25 * flare);
      arcMat.opacity = plat * (0.25 + 0.75 * smooth(6.0, 7.0, t) * (1 - smooth(18.5, 20, t)));
      beamMat.uniforms.uI.value = 0.06 * plat + 0.05 * flare;

      // 1. the customer's request travels in to the MSP
      request.mat.uniforms.uTime.value = t; showTube(request, smooth(3.7, 4.1, t) * (1 - smooth(5.1, 5.4, t)));
      fw.material.opacity = reach; lap.material.opacity = reach * 0.85; phn.material.opacity = reach * 0.85; net.material.opacity = reach * 0.7;

      // 2. VALO's stream arrives from behind and enters the cloud; the change goes out to the customer's firewall
      stream.mat.uniforms.uTime.value = t; showTube(stream, smooth(5.7, 6.2, t) * (1 - smooth(9.6, 10.4, t)));
      const hu = smooth(5.9, 8.0, t);
      stream.curve.getPoint(hu, head.position);
      head.material.opacity = smooth(5.8, 6.1, t) * (1 - smooth(7.8, 8.2, t));
      valoCore.material.opacity = valoMark.material.opacity = smooth(5.6, 6.2, t) * (1 - smooth(10.0, 10.8, t)) + 0.0;
      change.mat.uniforms.uTime.value = t; showTube(change, smooth(9.3, 9.8, t) * (1 - smooth(11.8, 12.3, t)));
      custGlow.material.opacity = 0.6 * smooth(10.2, 10.9, t) * (1 - smooth(16.2, 16.9, t));

      // 3. test at the customer: staff traffic passes, the guest device stops at the firewall, rollback is ready
      allowed.mat.uniforms.uTime.value = t; showTube(allowed, smooth(11.8, 12.3, t) * (1 - smooth(16.0, 16.5, t)));
      blocked.mat.uniforms.uTime.value = t; showTube(blocked, smooth(12.8, 13.3, t) * (1 - smooth(16.0, 16.5, t)));
      const bs = blocked.mat.uniforms.uSpeed.value / blocked.len, bseed = blocked.mat.uniforms.uSeed.value;
      let flash = 0; for (let k = 0; k < 4; k++) { const since = (((t * bs + bseed + k * 0.25 - 0.86) % 1) + 1) % 1 / bs; flash = Math.max(flash, Math.exp(-since * 4)); }
      blocked.mat.uniforms.uFlash.value = flash;
      const ru = (t - 14.4) / 1.8;
      ripple.position.set(cust.x, cust.y - 0.02, cust.z);
      if (ru > 0 && ru < 1) { const s = 0.15 + ru * 0.75; ripple.scale.set(s, s, 1); ripple.material.color.set(0xdff0ff).multiplyScalar(1.6 * Math.sin(ru * Math.PI)); } else ripple.material.color.setRGB(0, 0, 0);
      ripple.rotation.x = -Math.PI / 2 + 0.35;

      // 4. hand over: three documents travel back into the cloud, then the cloud flares white under the MSP's name
      docs.forEach((d, k) => {
        const du = smooth(16.9 + k * 0.35, 18.6 + k * 0.35, t);
        change.curve.getPoint(1 - du, d.position);
        d.position.y += Math.sin(du * Math.PI) * 0.25 + k * 0.04;
        d.material.opacity = smooth(16.8 + k * 0.35, 17.1 + k * 0.35, t) * (1 - smooth(18.4 + k * 0.35, 18.8 + k * 0.35, t));
      });

      dMat.uniforms.uTime.value = t; dMat.uniforms.uScale.value = size.y * 0.01;
    },
    camera(t, out) {
      tall = out.aspect < 1;
      shotCamera(SHOTS, tall ? SHOT_LIST_TALL : SHOT_LIST, t, out);
      // the whole cloud stays below the navigation bar; in the test, the firewall stays above the headline too
      const testing = t >= SHOTS[2] && t < SHOTS[3];
      out.keep = testing ? (tall ? keepTest : keepTestWide) : keepCloud;
      out.keepMode = testing ? 'band' : 'top';
    }
  };
}
