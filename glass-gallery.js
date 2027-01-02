/* ==========================================================================
   ClickAstra — 3D Champagne Gold Wedding Glass Gallery (Three.js ES Module)
   - Lightweight, zero external brand assets (10 local ./assets/ wedding photos)
   - Scroll / gauge drains the golden champagne liquid smoothly down the glass
   - Horizontal drag spins 360° around the curved polaroid frames inside
   - Tap/Click any frame to open the full-screen lightbox viewer
   - Graceful flat grid fallback if WebGL is unavailable or context is lost
   ========================================================================== */

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";

const FRAMES = [
  {
    kicker: "Haldi Ceremony",
    title: "Marigold Joy",
    caption: "Turmeric laughter wrapped in bright yellow and morning sunshine.",
    image: "./assets/haldi-moment.jpg",
    alt: "Joyful bride and groom smiling during Haldi ceremony"
  },
  {
    kicker: "Mehndi Details",
    title: "Henna Art",
    caption: "Intricate bridal palms painted for a lifetime of celebration.",
    image: "./assets/mehndi-details.jpg",
    alt: "Intricate bridal henna palms with bangles"
  },
  {
    kicker: "Bridal Couture",
    title: "Crimson Grace",
    caption: "Golden hour light draped across embroidered red and gold.",
    image: "./assets/bridal-portrait.jpg",
    alt: "Sunset portrait of an Indian bride in red and gold lehenga"
  },
  {
    kicker: "Bridal Editorial",
    title: "Antique Gold",
    caption: "Quiet poise reflected through a carved heritage mirror.",
    image: "./assets/bridal-mirror.jpg",
    alt: "Indian bride reflected in ornate antique gold mirror"
  },
  {
    kicker: "Sacred Ritual",
    title: "Kanyadaan",
    caption: "Hennaed palms, red bangles, and a father's quiet blessing.",
    image: "./assets/kanyadaan-ritual.jpg",
    alt: "Kanyadaan ritual close-up with henna hands and sacred water"
  },
  {
    kicker: "Sacred Pheras",
    title: "Eternal Flame",
    caption: "Seven vows whispered above the warm glow of the havan.",
    image: "./assets/pheras-fire.jpg",
    alt: "Sacred havan fire glowing beneath clasped hands"
  },
  {
    kicker: "Sacred Night",
    title: "Royal Mandap",
    caption: "Fresh florals and glowing brass diyas waiting for the vows.",
    image: "./assets/mandap-decor.jpg",
    alt: "Traditional floral wedding mandap lit with diyas"
  },
  {
    kicker: "Heritage Pre-Wedding",
    title: "Twilight Arches",
    caption: "Timeless sandstone symmetry bathed in evening golden haze.",
    image: "./assets/hero-wedding.jpg",
    alt: "Couple embracing before heritage arch at twilight"
  },
  {
    kicker: "Griha Pravesh",
    title: "First Steps",
    caption: "Marigold petals and a copper kalash welcoming her home.",
    image: "./assets/grihapravesh-ritual.jpg",
    alt: "Bride tipping copper kalash of marigold petals"
  },
  {
    kicker: "Behind the Lens",
    title: "The Vision",
    caption: "Calm direction and cinema optics framing every heartbeat.",
    image: "./assets/behind-the-lens.jpg",
    alt: "Photographer silhouette framing sunset shot with cinema camera"
  }
];

const GLASS_R = 5.4;
const GLASS_H = 15.2;
const PHOTO_R = 5.14;
const N = FRAMES.length;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const pad2 = (n) => (n < 10 ? "0" + n : String(n));

/* ---------- DOM ---------- */
const canvas = document.getElementById("ggCanvas");
const loadingEl = document.getElementById("ggLoading");
const hintEl = document.getElementById("ggHint");
const trackEl = document.getElementById("ggTrack");
const fillEl = document.getElementById("ggFill");
const knobEl = document.getElementById("ggKnob");
const pctEl = document.getElementById("ggPct");
const kickerEl = document.getElementById("ggCardKicker");
const titleEl = document.getElementById("ggCardTitle");
const capEl = document.getElementById("ggCardCap");
const viewBtn = document.getElementById("ggViewBtn");
const refillBtn = document.getElementById("ggRefillBtn");
const gridToggleBtn = document.getElementById("ggGridToggle");
const backTo3dBtn = document.getElementById("ggBackTo3dBtn");
const fallbackEl = document.getElementById("ggFallback");
const fallbackNote = document.getElementById("ggFallbackNote");
const gridEl = document.getElementById("ggGrid");

/* Lightbox DOM */
const lbEl = document.getElementById("ggLb");
const lbImg = document.getElementById("ggLbImg");
const lbTag = document.getElementById("ggLbTag");
const lbTitle = document.getElementById("ggLbTitle");
const lbText = document.getElementById("ggLbText");
const lbCount = document.getElementById("ggLbCount");
const lbPrev = document.getElementById("ggLbPrev");
const lbNext = document.getElementById("ggLbNext");

let activeIdx = 0;
let lbIdx = 0;
let progress = 0; // 0 = full glass (top), 1 = empty glass (bottom)
let targetProgress = 0;
let userInteracted = false;
let webglAlive = true;

/* ---------- Build Flat Grid (always ready for toggle/fallback) ---------- */
gridEl.innerHTML = FRAMES.map(
  (f, i) => `
    <button type="button" class="gg-tile" data-idx="${i}" aria-label="Open ${f.title}">
      <img src="${f.image}" alt="${f.alt}" loading="lazy" />
      <span class="gg-tile__cap">
        <span class="gg-tile__tag">${pad2(i + 1)} &middot; ${f.kicker}</span>
        <span class="gg-tile__title">${f.title}</span>
      </span>
    </button>
  `
).join("");
gridEl.querySelectorAll(".gg-tile").forEach((btn) => {
  btn.addEventListener("click", () => openLightbox(Number(btn.dataset.idx)));
});

function showGridMode(isFallback = false, msg = "") {
  document.body.classList.add("is-grid");
  fallbackEl.hidden = false;
  loadingEl.classList.add("is-hidden");
  backTo3dBtn.hidden = isFallback || !webglAlive;
  if (msg) fallbackNote.textContent = msg;
}

function hideGridMode() {
  document.body.classList.remove("is-grid");
  fallbackEl.hidden = true;
}

gridToggleBtn?.addEventListener("click", () => {
  if (document.body.classList.contains("is-grid") && webglAlive) hideGridMode();
  else showGridMode(false, "Tap any wedding frame to open the full-screen viewer.");
});
backTo3dBtn?.addEventListener("click", hideGridMode);

/* ---------- Lightbox ---------- */
function renderLightbox() {
  const f = FRAMES[lbIdx] || FRAMES[0];
  lbImg.src = f.image;
  lbImg.alt = f.alt;
  lbTag.textContent = `${pad2(lbIdx + 1)} / ${pad2(N)} · ${f.kicker}`;
  lbTitle.textContent = f.title;
  lbText.textContent = f.caption;
  lbCount.textContent = `${pad2(lbIdx + 1)} / ${pad2(N)}`;
}

function openLightbox(idx) {
  lbIdx = ((idx % N) + N) % N;
  renderLightbox();
  lbEl.hidden = false;
}

function closeLightbox() {
  lbEl.hidden = true;
}

lbPrev?.addEventListener("click", () => {
  lbIdx = (lbIdx - 1 + N) % N;
  renderLightbox();
});
lbNext?.addEventListener("click", () => {
  lbIdx = (lbIdx + 1) % N;
  renderLightbox();
});
lbEl.querySelectorAll("[data-gg-close]").forEach((el) => el.addEventListener("click", closeLightbox));
viewBtn?.addEventListener("click", () => openLightbox(activeIdx));

document.addEventListener("keydown", (e) => {
  if (!lbEl.hidden) {
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") { lbIdx = (lbIdx - 1 + N) % N; renderLightbox(); }
    if (e.key === "ArrowRight") { lbIdx = (lbIdx + 1) % N; renderLightbox(); }
  } else if (e.key === "ArrowDown") {
    targetProgress = clamp(targetProgress + 0.11, 0, 1);
    markInteracted();
  } else if (e.key === "ArrowUp") {
    targetProgress = clamp(targetProgress - 0.11, 0, 1);
    markInteracted();
  }
});

function markInteracted() {
  if (userInteracted) return;
  userInteracted = true;
  hintEl?.classList.add("is-gone");
}

function updateHud(p) {
  const pctLeft = Math.round((1 - p) * 100);
  fillEl.style.height = `${(1 - p) * 100}%`;
  knobEl.style.top = `${p * 100}%`;
  pctEl.textContent = `${pctLeft}%`;
  trackEl.setAttribute("aria-valuenow", String(Math.round(p * 100)));

  const idx = clamp(Math.round(p * (N - 1)), 0, N - 1);
  if (idx !== activeIdx) {
    activeIdx = idx;
    const f = FRAMES[idx];
    kickerEl.textContent = `${pad2(idx + 1)} / ${pad2(N)} · ${f.kicker}`;
    titleEl.textContent = f.title;
    capEl.textContent = f.caption;
  }
  refillBtn.hidden = p < 0.88;
}

refillBtn?.addEventListener("click", () => {
  targetProgress = 0;
  markInteracted();
});

/* Gauge Scrubber Interaction */
let gaugeDragging = false;
function scrubGauge(clientY) {
  const rect = trackEl.getBoundingClientRect();
  targetProgress = clamp((clientY - rect.top) / rect.height, 0, 1);
  markInteracted();
}
trackEl.addEventListener("pointerdown", (e) => {
  gaugeDragging = true;
  try { trackEl.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  scrubGauge(e.clientY);
});
trackEl.addEventListener("pointermove", (e) => {
  if (gaugeDragging) scrubGauge(e.clientY);
});
trackEl.addEventListener("pointerup", () => { gaugeDragging = false; });
trackEl.addEventListener("pointercancel", () => { gaugeDragging = false; });

/* ---------- Build Curved Cylinder Patch Geometry ---------- */
function createCurvedCardGeo(radius, arcW, height, inward = true, segX = 16, segY = 4) {
  const geo = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];
  const angSpan = arcW / radius;

  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY;
    const y = (v - 0.5) * height;
    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const a = (u - 0.5) * angSpan;
      const x = Math.sin(a) * radius;
      const z = -Math.cos(a) * radius;
      positions.push(x, y, z);
      uvs.push(inward ? u : 1 - u, v);
    }
  }
  const stride = segX + 1;
  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      if (inward) indices.push(a, b, c, c, b, d);
      else indices.push(a, c, b, c, d, b);
    }
  }
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/* ---------- Init Three.js Scene ---------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
} catch {
  webglAlive = false;
  showGridMode(true, "3D WebGL is turned off on this browser — enjoy the full gallery grid.");
}

if (webglAlive && renderer) {
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x09090b, 0.022);

  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 120);

  /* Lights */
  scene.add(new THREE.AmbientLight(0xfff0d4, 0.55));
  const keyLight = new THREE.DirectionalLight(0xffdca0, 1.35);
  keyLight.position.set(10, 22, 12);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xd6b16a, 0.85);
  rimLight.position.set(-12, 14, -10);
  scene.add(rimLight);

  const liquidLight = new THREE.PointLight(0xffb84d, 18, 22, 1.6);
  liquidLight.position.set(0, 13, 0);
  scene.add(liquidLight);

  /* Studio Ground & Subtle Gold Ring */
  const floorGeo = new THREE.CircleGeometry(36, 72);
  floorGeo.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(
    floorGeo,
    new THREE.MeshStandardMaterial({ color: 0x0c0b09, roughness: 0.42, metalness: 0.35 })
  );
  scene.add(floor);

  const floorRing = new THREE.Mesh(
    new THREE.RingGeometry(GLASS_R + 0.55, GLASS_R + 0.65, 96),
    new THREE.MeshBasicMaterial({ color: 0xd6b16a, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
  );
  floorRing.rotation.x = -Math.PI / 2;
  floorRing.position.y = 0.02;
  scene.add(floorRing);

  const floorGlowRing = new THREE.Mesh(
    new THREE.RingGeometry(GLASS_R + 1.8, GLASS_R + 1.86, 96),
    new THREE.MeshBasicMaterial({ color: 0xd6b16a, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
  );
  floorGlowRing.rotation.x = -Math.PI / 2;
  floorGlowRing.position.y = 0.015;
  scene.add(floorGlowRing);

  /* Heavy Crystal & Gold Base */
  const baseGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(GLASS_R + 0.06, GLASS_R + 0.12, 0.48, 72),
    new THREE.MeshStandardMaterial({ color: 0x1b1610, roughness: 0.18, metalness: 0.72 })
  );
  baseGlass.position.y = 0.24;
  scene.add(baseGlass);

  const baseRim = new THREE.Mesh(
    new THREE.TorusGeometry(GLASS_R + 0.09, 0.08, 16, 96),
    new THREE.MeshStandardMaterial({ color: 0xd6b16a, roughness: 0.22, metalness: 0.92 })
  );
  baseRim.rotation.x = Math.PI / 2;
  baseRim.position.y = 0.46;
  scene.add(baseRim);

  /* Outer Smoked-Champagne Glass Cylinder */
  const glassMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0xe8c98a) }
    },
    vertexShader: `
      varying vec3 vNorm;
      varying vec3 vView;
      varying float vY;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNorm = normalize(normalMatrix * normal);
        vec4 mv = viewMatrix * wp;
        vView = normalize(-mv.xyz);
        vY = wp.y / ${GLASS_H.toFixed(1)};
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec3 vNorm;
      varying vec3 vView;
      varying float vY;
      void main() {
        float fres = pow(1.0 - abs(dot(normalize(vNorm), normalize(vView))), 2.6);
        float verticalSheen = smoothstep(0.0, 0.15, vY) * (0.28 + 0.72 * smoothstep(0.2, 0.98, vY));
        float streak = smoothstep(0.92, 0.99, abs(sin(vNorm.x * 5.0 + vNorm.z * 2.0)));
        float alpha = clamp(0.04 + fres * 0.28 + streak * 0.08, 0.0, 0.36) * verticalSheen;
        gl_FragColor = vec4(mix(vec3(0.08, 0.07, 0.05), uColor, fres * 0.8 + streak * 0.4), alpha);
      }
    `
  });
  const glassWall = new THREE.Mesh(
    new THREE.CylinderGeometry(GLASS_R, GLASS_R, GLASS_H, 80, 1, true),
    glassMat
  );
  glassWall.position.y = GLASS_H / 2 + 0.36;
  glassWall.renderOrder = 4;
  scene.add(glassWall);

  /* Burnished Champagne Gold Top Rim */
  const topRim = new THREE.Mesh(
    new THREE.TorusGeometry(GLASS_R, 0.11, 20, 112),
    new THREE.MeshStandardMaterial({ color: 0xecd29b, roughness: 0.18, metalness: 0.95 })
  );
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = GLASS_H + 0.36;
  scene.add(topRim);

  /* ---------- Draining Golden Champagne Liquid ---------- */
  const liquidMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color(0xe6b655) },
      uDeepColor: { value: new THREE.Color(0x52300b) }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNorm;
      varying vec3 vView;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNorm = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uDeepColor;
      varying vec2 vUv;
      varying vec3 vNorm;
      varying vec3 vView;
      void main() {
        float fres = pow(1.0 - abs(dot(normalize(vNorm), normalize(vView))), 2.1);
        float swirl = sin(vUv.x * 24.0 + uTime * 1.1) * 0.5 + 0.5;
        vec3 col = mix(uDeepColor, uTopColor, smoothstep(0.0, 1.0, vUv.y));
        col += uTopColor * fres * 0.36;
        col *= 0.88 + 0.12 * swirl;
        float alpha = mix(0.46, 0.28, vUv.y) + fres * 0.20;
        gl_FragColor = vec4(col, clamp(alpha, 0.22, 0.68));
      }
    `
  });

  const liquidCylGeo = new THREE.CylinderGeometry(GLASS_R - 0.16, GLASS_R - 0.16, 1, 72, 1, true);
  liquidCylGeo.translate(0, 0.5, 0);
  const liquidCyl = new THREE.Mesh(liquidCylGeo, liquidMat);
  liquidCyl.position.y = 0.42;
  liquidCyl.renderOrder = 2;
  scene.add(liquidCyl);

  /* Animated Liquid Surface Meniscus Shader */
  const surfaceMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uGold: { value: new THREE.Color(0xf5d68a) },
      uAmber: { value: new THREE.Color(0xa66b1e) }
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vLocal;
      varying float vWave;
      void main() {
        vLocal = position.xz / ${(GLASS_R - 0.16).toFixed(2)};
        float r = length(vLocal);
        float w = sin(r * 14.0 - uTime * 2.4) * 0.045 + cos(vLocal.x * 9.0 + uTime * 1.5) * 0.025;
        float meniscus = smoothstep(0.84, 1.0, r) * 0.16;
        vWave = w;
        vec3 p = position + vec3(0.0, w + meniscus, 0.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uGold;
      uniform vec3 uAmber;
      uniform float uTime;
      varying vec2 vLocal;
      varying float vWave;
      void main() {
        float r = length(vLocal);
        if (r > 1.0) discard;
        float ring = smoothstep(0.85, 0.99, r);
        float spark = smoothstep(0.65, 1.0, sin(vLocal.x * 18.0 + uTime * 2.0) * cos(vLocal.y * 18.0 - uTime * 1.6));
        vec3 col = mix(uAmber, uGold, 0.35 + vWave * 4.5 + ring * 0.55);
        col += vec3(1.0, 0.95, 0.82) * spark * 0.25;
        float alpha = mix(0.42, 0.78, ring);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
  const surfaceGeo = new THREE.CircleGeometry(GLASS_R - 0.16, 72);
  surfaceGeo.rotateX(-Math.PI / 2);
  const liquidSurface = new THREE.Mesh(surfaceGeo, surfaceMat);
  liquidSurface.renderOrder = 3;
  scene.add(liquidSurface);

  /* Rising Golden Champagne Bubbles / Bokeh Sparks */
  const BUBBLE_COUNT = 84;
  const bubPos = new Float32Array(BUBBLE_COUNT * 3);
  const bubSpd = new Float32Array(BUBBLE_COUNT);
  for (let i = 0; i < BUBBLE_COUNT; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(Math.random()) * (GLASS_R - 0.5);
    bubPos[i * 3] = Math.cos(ang) * rad;
    bubPos[i * 3 + 1] = 0.6 + Math.random() * 12;
    bubPos[i * 3 + 2] = Math.sin(ang) * rad;
    bubSpd[i] = 0.6 + Math.random() * 1.4;
  }
  const bubGeo = new THREE.BufferGeometry();
  bubGeo.setAttribute("position", new THREE.BufferAttribute(bubPos, 3));
  const bubMat = new THREE.PointsMaterial({
    color: 0xf6dca0,
    size: 0.14,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const bubbles = new THREE.Points(bubGeo, bubMat);
  bubbles.renderOrder = 3;
  scene.add(bubbles);

  /* ---------- Load 10 Curved Real Wedding Photo Frames ---------- */
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin("anonymous");
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 4);
  const photoMeshes = [];
  const frameGroups = [];
  const frameHolders = [];
  let loadedCount = 0;

  FRAMES.forEach((f, idx) => {
    const yTop = GLASS_H - 2.3;
    const yBot = 2.6;
    const t = N > 1 ? idx / (N - 1) : 0;
    const yPos = yTop - t * (yTop - yBot);
    const angle = idx * ((Math.PI * 2) / 4.2); // smooth spiral around cylinder

    const group = new THREE.Group();
    group.rotation.y = angle;
    group.position.y = yPos;
    scene.add(group);
    frameGroups.push({ group, yPos, angle, idx });

    const borderW = 3.55;
    const borderH = 4.35;

    const backMat = new THREE.MeshStandardMaterial({
      color: 0xf5efe2,
      roughness: 0.68,
      metalness: 0.04,
      side: THREE.DoubleSide
    });
    const backMesh = new THREE.Mesh(createCurvedCardGeo(PHOTO_R + 0.05, borderW + 0.24, borderH + 0.34, true), backMat);
    backMesh.renderOrder = 1;
    group.add(backMesh);

    const goldPin = new THREE.Mesh(
      createCurvedCardGeo(PHOTO_R - 0.02, borderW * 0.42, 0.08, true, 8, 1),
      new THREE.MeshBasicMaterial({ color: 0xd6b16a, side: THREE.DoubleSide })
    );
    goldPin.position.y = (borderH + 0.34) / 2 - 0.09;
    group.add(goldPin);

    const photoMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide
    });
    const photoMesh = new THREE.Mesh(createCurvedCardGeo(PHOTO_R, borderW, borderH, true), photoMat);
    photoMesh.userData = { frameIdx: idx };
    photoMesh.renderOrder = 1;
    group.add(photoMesh);
    photoMeshes.push(photoMesh);
    frameHolders.push({ photoMesh, backMesh, goldPin, photoMat });

    function loadFrameTexture(imgSrc) {
      loader.load(
      f.image,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAniso;
        photoMat.map = tex;
        photoMat.needsUpdate = true;

        /* Fit each photo nicely to its natural ratio inside the curved frame */
        const img = tex.image;
        if (img && img.width && img.height) {
          const aspect = img.width / img.height;
          let pw = 3.55;
          let ph = pw / aspect;
          if (ph > 4.2) {
            ph = 4.2;
            pw = ph * aspect;
          }
          if (pw > 4.15) {
            pw = 4.15;
            ph = pw / aspect;
          }
          photoMesh.geometry.dispose();
          photoMesh.geometry = createCurvedCardGeo(PHOTO_R, pw, ph, true);
          backMesh.geometry.dispose();
          backMesh.geometry = createCurvedCardGeo(PHOTO_R + 0.05, pw + 0.24, ph + 0.36, true);
          goldPin.geometry.dispose();
          goldPin.geometry = createCurvedCardGeo(PHOTO_R - 0.02, pw * 0.42, 0.075, true, 8, 1);
          goldPin.position.y = (ph + 0.36) / 2 - 0.085;
        }

        loadedCount++;
        if (loadedCount === 1) {
          canvas.classList.add("is-ready");
          loadingEl.classList.add("is-hidden");
        }
      },
      undefined,
        () => {
          loadedCount++;
          if (loadedCount >= N) {
            canvas.classList.add("is-ready");
            loadingEl.classList.add("is-hidden");
          }
        }
      );
    }
    frameHolders[idx].reload = loadFrameTexture;
    loadFrameTexture(f.image);
  });

  /* Live sync Admin-uploaded show_in_3d wedding photos into the 3D Glass Cylinder */
  (async () => {
    try {
      const cfg = window.CLICKASTRA_CONFIG || {};
      if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY || !window.supabase?.createClient) return;
      const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
      const { data: rows, error } = await sb
        .from("portfolio_media")
        .select("*")
        .eq("is_active", true)
        .eq("media_type", "photo")
        .eq("show_in_3d", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false })
        .limit(N);
      if (error || !Array.isArray(rows) || !rows.length) return;
      rows.forEach((m, i) => {
        if (!/^https?:\/\//i.test(m.file_url || "") || !frameHolders[i]) return;
        FRAMES[i] = {
          kicker: m.ceremony_tag || (m.category || "Wedding").toUpperCase(),
          title: m.title,
          caption: "ClickAstra Studio & Films · Rath, Hamirpur",
          image: m.file_url,
          alt: m.title
        };
        frameHolders[i].reload(m.file_url);
        const tile = gridEl?.querySelector(`.gg-tile[data-idx="${i}"]`);
        if (tile) {
          const im = tile.querySelector("img");
          const tg = tile.querySelector(".gg-tile__tag");
          const tt = tile.querySelector(".gg-tile__title");
          if (im) { im.src = m.file_url; im.alt = m.title; }
          if (tg) tg.innerHTML = `${pad2(i + 1)} &middot; ${FRAMES[i].kicker}`;
          if (tt) tt.textContent = m.title;
        }
      });
      updateCard(activeIdx);
    } catch { /* retain curated fallback smoothly */ }
  })();

  /* Safety reveal if local cache loads differently */
  window.setTimeout(() => {
    canvas.classList.add("is-ready");
    loadingEl.classList.add("is-hidden");
  }, 1600);

  /* ---------- Controls: Wheel + Drag Orbit + Raycast Tap ---------- */
  let userYaw = 0.25;
  let yawVel = 0;
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let movedDist = 0;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  canvas.addEventListener("wheel", (e) => {
    if (document.body.classList.contains("is-grid") || !lbEl.hidden) return;
    e.preventDefault();
    targetProgress = clamp(targetProgress + e.deltaY * 0.00055, 0, 1);
    markInteracted();
  }, { passive: false });

  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !lbEl.hidden) return;
    dragging = true;
    startX = lastX = e.clientX;
    startY = lastY = e.clientY;
    movedDist = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    movedDist += Math.hypot(dx, dy);

    /* Horizontal drag spins 360°; vertical drag pours liquid down/up */
    userYaw -= dx * 0.0065;
    yawVel = -dx * 0.003;
    targetProgress = clamp(targetProgress + dy * 0.0022, 0, 1);
    if (movedDist > 6) markInteracted();
  });

  canvas.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    if (movedDist < 8) {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(photoMeshes, false);
      if (hits.length) {
        markInteracted();
        openLightbox(hits[0].object.userData.frameIdx);
      }
    }
  });
  canvas.addEventListener("pointercancel", () => { dragging = false; });

  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    webglAlive = false;
    showGridMode(true, "Graphics context paused — browse all 10 wedding frames below.");
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  /* ---------- Animation Loop ---------- */
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const clock = new THREE.Clock();

  function animate() {
    if (!webglAlive) return;
    requestAnimationFrame(animate);
    if (document.body.classList.contains("is-grid")) return;

    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;

    progress += (targetProgress - progress) * (reduced?.matches ? 1 : Math.min(1, dt * 6.5));
    if (!dragging) {
      userYaw += yawVel * (reduced?.matches ? 0 : 1);
      yawVel *= Math.exp(-dt * 4.5);
      if (!reduced?.matches && Math.abs(yawVel) < 0.0005) {
        userYaw += dt * 0.08; // gentle ambient gallery rotation
      }
    }

    /* Update liquid height (drains from 14.2 down to 0.55) */
    const liquidH = 14.1 - progress * 13.55;
    liquidCyl.scale.set(1, Math.max(0.05, liquidH), 1);
    liquidSurface.position.y = 0.42 + liquidH;
    liquidLight.position.y = 0.42 + liquidH + 1.1;
    liquidLight.intensity = 10 + (1 - progress) * 14;
    liquidMat.uniforms.uTime.value = t;
    surfaceMat.uniforms.uTime.value = t;

    /* Animate rising champagne bubbles capped inside current liquid level */
    const arr = bubGeo.attributes.position.array;
    const maxY = 0.35 + liquidH;
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      arr[i * 3 + 1] += bubSpd[i] * dt * (reduced?.matches ? 0 : 1);
      if (arr[i * 3 + 1] > maxY) {
        arr[i * 3 + 1] = 0.5 + Math.random() * 0.4;
      }
    }
    bubGeo.attributes.position.needsUpdate = true;
    bubMat.opacity = clamp((1 - progress) * 0.9, 0.08, 0.72);

    /* Camera descends gracefully outside-angled so you see rim, wave, & photos inside */
    const isMobile = window.innerWidth < 640;
    const camDist = isMobile ? 16.4 : 13.6;
    const camY = 17.8 - progress * 11.4;
    const lookY = 11.6 - progress * 9.0;
    const spiralYaw = userYaw + progress * 4.4;

    camera.position.set(Math.sin(spiralYaw) * camDist, camY, Math.cos(spiralYaw) * camDist);
    camera.lookAt(0, lookY, 0);

    updateHud(progress);
    renderer.render(scene, camera);
  }

  updateHud(0);
  animate();
}
