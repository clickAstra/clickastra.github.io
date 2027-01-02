/* ==========================================================================
   ClickAstra Studio & Films — Full-Page Continuous 3D Scroll Engine
   1. Ambient fixed WebGL 3D champagne-gold starfield & wire-ribbon horizon
      behind scrolling sections (auto-pauses inside hero/showcase/hall so
      only one WebGL renderer runs at a time — crisp 60 FPS on Android & PC)
   2. Continuous scroll-scrubbed 3D perspective transforms (rotateX / rotateY /
      translateZ / scale) + internal photo parallax + automatic scroll glare
      sweep on every section & card as you scroll down
   3. Desktop cursor 3D tilt + MutationObserver for dynamic Supabase cards
   ========================================================================== */

(() => {
  const RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CAN_HOVER = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const CARD_RULES = [
    { sel: ".section-head", max: 0, rx: 12, ry: 0, z: 48, preserve: false, glare: false },
    { sel: ".gallery-card", max: 6.5, rx: 17, ry: 5.5, z: 92, preserve: false, glare: true },
    { sel: ".cat-card", max: 6.0, rx: 13, ry: 4.0, z: 74, preserve: true, glare: true },
    { sel: ".vid-card", max: 6.0, rx: 13, ry: 4.0, z: 74, preserve: true, glare: true },
    { sel: ".service-card", max: 7.0, rx: 18, ry: 6.0, z: 105, preserve: true, glare: true },
    { sel: ".chapter__media", max: 5.5, rx: 14, ry: 7.5, z: 95, preserve: false, glare: true },
    { sel: ".chapter__body", max: 0, rx: 10, ry: -4.5, z: 54, preserve: false, glare: false },
    { sel: ".package-card", max: 4.5, rx: 11, ry: 4.0, z: 75, preserve: true, glare: true },
    { sel: ".about-media", max: 5.5, rx: 13, ry: 5.5, z: 80, preserve: true, glare: true },
    { sel: ".about-body", max: 0, rx: 10, ry: -3.5, z: 50, preserve: false, glare: false },
    { sel: ".process-step", max: 6.5, rx: 16, ry: 4.5, z: 85, preserve: true, glare: true },
    { sel: ".faq-item", max: 0, rx: 11, ry: 2.0, z: 58, preserve: false, glare: true },
    { sel: ".contact-card", max: 4.5, rx: 12, ry: 4.0, z: 70, preserve: true, glare: true },
    { sel: ".map-card", max: 2.2, rx: 7, ry: 2.0, z: 42, preserve: true, glare: true },
    { sel: ".review-banner-card", max: 3.5, rx: 9, ry: 3.0, z: 54, preserve: true, glare: true },
    { sel: ".booking-panel", max: 2.0, rx: 7, ry: 0, z: 45, preserve: true, glare: false },
    { sel: ".auth-card", max: 2.2, rx: 6, ry: 0, z: 36, preserve: true, glare: false },
    { sel: ".kpi-card", max: 5.5, rx: 13, ry: 4.0, z: 68, preserve: true, glare: true },
    { sel: ".panel-card", max: 1.6, rx: 5, ry: 0, z: 30, preserve: true, glare: false },
    { sel: ".pkg-mgr-card", max: 4.0, rx: 11, ry: 3.5, z: 64, preserve: true, glare: true },
    { sel: ".booking-item", max: 2.8, rx: 8, ry: 2.0, z: 48, preserve: true, glare: true },
    { sel: ".wt-tile", max: 6.5, rx: 14, ry: 4.5, z: 82, preserve: true, glare: true },
    { sel: ".wt-story-card", max: 4.5, rx: 9, ry: 3.0, z: 54, preserve: true, glare: true },
    { sel: ".wt-blog-card", max: 4.0, rx: 8, ry: 2.5, z: 46, preserve: true, glare: true },
    { sel: ".wt-rev-card", max: 4.0, rx: 8, ry: 2.5, z: 44, preserve: true, glare: true },
    { sel: ".ig-post-card", max: 2.2, rx: 5, ry: 1.5, z: 32, preserve: true, glare: false }
  ];

  const tracked = [];

  function enhanceCard(el, rule, idxInGroup) {
    if (!el || el.dataset.s3dInit === "1") return;
    if (el.closest(".modal, .book-modal, .pkg-modal, .rp-modal, .wt-modal, #ahStage, #pkgSpotlight")) return;
    el.dataset.s3dInit = "1";
    el.classList.add("s3d-card", "is-settled");
    if (rule.preserve) el.classList.add("s3d-depth");

    if (rule.glare && !el.querySelector(":scope > .s3d-glare")) {
      const glare = document.createElement("span");
      glare.className = "s3d-glare";
      glare.setAttribute("aria-hidden", "true");
      el.appendChild(glare);
    }

    if (RM) return;

    const side = idxInGroup % 2 === 0 ? 1 : -1;
    tracked.push({ el, rule, side });

    if (!CAN_HOVER || rule.max <= 0) return;

    el.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      if (el.classList.contains("reveal") && !el.classList.contains("is-visible")) return;
      el.classList.remove("is-settled");
      el.classList.add("is-tilting");
    });

    el.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      if (el.classList.contains("reveal") && !el.classList.contains("is-visible")) return;
      const r = el.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return;
      const nx = (e.clientX - r.left) / r.width;
      const ny = (e.clientY - r.top) / r.height;
      const cx = Math.max(-1, Math.min(1, (nx - 0.5) * 2));
      const cy = Math.max(-1, Math.min(1, (ny - 0.5) * 2));
      el.style.setProperty("--tilt-x", `${(-cy * rule.max).toFixed(2)}deg`);
      el.style.setProperty("--tilt-y", `${(cx * rule.max).toFixed(2)}deg`);
      el.style.setProperty("--tilt-z", `${Math.min(20, rule.max * 3)}px`);
      el.style.setProperty("--glare-x", `${(nx * 100).toFixed(1)}%`);
      el.style.setProperty("--glare-y", `${(ny * 100).toFixed(1)}%`);
      el.style.setProperty("--glare-a", "0.95");
    });

    el.addEventListener("pointerleave", () => {
      el.classList.remove("is-tilting");
      el.classList.add("is-settled");
      el.style.setProperty("--tilt-x", "0deg");
      el.style.setProperty("--tilt-y", "0deg");
      el.style.setProperty("--tilt-z", "0px");
      el.style.setProperty("--glare-a", "0");
    });
  }

  function scan(root = document) {
    CARD_RULES.forEach((rule) => {
      const nodes = root.querySelectorAll(rule.sel);
      nodes.forEach((el, i) => enhanceCard(el, rule, i));
    });
  }

  /* ---------- Continuous Scroll-Scrubbed 3D Camera Perspective Engine ---------- */
  let lastScrollY = window.scrollY || 0;
  let scrollVel = 0;

  function updateScrollDepth() {
    if (RM || !tracked.length) return;
    const vh = window.innerHeight || 800;

    for (let i = 0; i < tracked.length; i++) {
      const { el, rule, side } = tracked[i];
      if (!el.isConnected || el.classList.contains("is-tilting")) continue;
      if (el.dataset.s3dDeckManaged === "1" && !el.closest(".dk-stage.is-all")) continue;

      const rect = el.getBoundingClientRect();
      if (rect.bottom < -160 || rect.top > vh + 160) continue;

      if (el.classList.contains("reveal") && rect.top <= vh * 0.96) {
        el.classList.add("is-visible");
      }

      const isTall = rect.height > vh * 0.68;
      const center = rect.top + rect.height * 0.5;
      // Normalized screen position: +1 below center, 0 dead center, -1 above center
      const raw = Math.max(-1.25, Math.min(1.25, (center - vh * 0.5) / (vh * (isTall ? 0.78 : 0.58))));
      const plateau = isTall ? 0.34 : 0.14;
      const absMag = Math.max(0, Math.abs(raw) - plateau) / (1.25 - plateau);
      const shaped = Math.pow(Math.min(1, absMag), 1.15);
      const dir = raw >= 0 ? 1 : -1;

      // Entering from bottom tilts cleanly forward (+rx), exiting top tilts away (-rx)
      const rxMult = isTall ? 0.52 : 1.0;
      const rx = (dir * shaped * rule.rx * rxMult).toFixed(2);
      const ry = (shaped * rule.ry * side * dir * 0.85).toFixed(2);
      const z = ((1 - shaped) * 16 - shaped * rule.z * rxMult).toFixed(1);
      const sc = (1 - shaped * (isTall ? 0.035 : 0.075)).toFixed(4);
      const liftY = (dir * shaped * (isTall ? 10 : 18)).toFixed(1);

      el.style.setProperty("--scroll-rx", `${rx}deg`);
      el.style.setProperty("--scroll-ry", `${ry}deg`);
      el.style.setProperty("--scroll-z", `${z}px`);
      el.style.setProperty("--scroll-s", sc);
      el.style.setProperty("--scroll-y", `${liftY}px`);

      // Photo internal 3D window parallax (max ±9px safely inside 1.10 scale)
      const shift = Math.max(-9, Math.min(9, -raw * 8.5)).toFixed(1);
      el.style.setProperty("--img-shift", `${shift}px`);

      // Automatic champagne-gold glare streak as cards glide through screen center
      if (rule.glare) {
        const focus = Math.max(0, 1 - Math.abs(raw) * 1.15);
        el.style.setProperty("--glare-x", `${(50 + raw * -32 * side).toFixed(1)}%`);
        el.style.setProperty("--glare-y", `${(50 - raw * 38).toFixed(1)}%`);
        el.style.setProperty("--glare-a", (focus * 0.65).toFixed(2));
      }
    }
  }

  /* ---------- Global Ambient WebGL 3D Gold Stardust & Ribbon Backdrop ---------- */
  let bgCv = null;
  let gl = null;
  let bgReady = false;
  let bgTimerRaf = 0;
  let bgActive = false;
  let bgTime = 0;
  let bgLastNow = 0;
  let heroEl = null;
  let showcaseEl = null;
  let hallEl = null;

  function setupBgCanvas() {
    if (RM || document.getElementById("ggCanvas")) return;
    bgCv = document.createElement("canvas");
    bgCv.id = "s3dBgCanvas";
    bgCv.setAttribute("aria-hidden", "true");
    document.body.prepend(bgCv);

    try {
      gl = bgCv.getContext("webgl", { alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch {
      gl = null;
    }
    if (!gl) return;

    const VS_PT = `
      attribute vec4 aPt;
      uniform float uScroll, uTime, uAspect, uVel;
      varying float vAlpha;
      void main() {
        float z = mod(aPt.z + uScroll, 18.0) - 18.0;
        float driftX = sin(uTime * 0.25 + aPt.w * 6.283) * 0.35;
        float driftY = cos(uTime * 0.2 + aPt.w * 4.7) * 0.25;
        vec3 p = vec3(aPt.x + driftX, aPt.y + driftY, z);
        float invZ = 1.0 / max(0.6, -p.z);
        gl_Position = vec4((p.x * invZ * 1.45) / uAspect, p.y * invZ * 1.45, 0.0, 1.0);
        float depthFade = smoothstep(-18.0, -9.0, z) * smoothstep(0.0, -2.2, z);
        vAlpha = depthFade * (0.35 + 0.55 * aPt.w);
        gl_PointSize = clamp((3.2 + 6.5 * aPt.w) * invZ * (1.0 + uVel * 0.3), 1.5, 16.0);
      }
    `;
    const FS_PT = `
      precision mediump float;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float glow = smoothstep(1.0, 0.0, d);
        glow = glow * glow;
        vec3 gold = mix(vec3(0.84, 0.69, 0.41), vec3(0.97, 0.90, 0.77), glow);
        gl_FragColor = vec4(gold * glow * vAlpha, glow * vAlpha);
      }
    `;
    const VS_LN = `
      attribute float aU;
      uniform float uScroll, uTime, uPhase, uYOff;
      varying float vU;
      void main() {
        float x = aU * 2.4 - 1.2;
        float z = 3.6 + cos(aU * 4.2 + uTime * 0.32 + uPhase) * 1.3;
        float y = uYOff + sin(aU * 5.0 - uScroll * 0.55 + uTime * 0.45 + uPhase) * 0.38;
        float inv = 1.0 / max(1.2, z);
        gl_Position = vec4(x * inv * 2.4, y * inv * 2.4, 0.0, 1.0);
        vU = aU;
      }
    `;
    const FS_LN = `
      precision mediump float;
      varying float vU;
      uniform float uAlpha;
      void main() {
        float edge = sin(vU * 3.14159265);
        float a = edge * edge * uAlpha;
        gl_FragColor = vec4(0.91, 0.74, 0.39, a);
      }
    `;

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "bg shader err");
      return s;
    }
    function makeProg(vs, fs) {
      const p = gl.createProgram();
      gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "bg link err");
      return p;
    }

    let pPt, pLn, ptBuf, lnBuf;
    const N_PT = window.innerWidth < 768 ? 100 : 150;
    const N_LN = 72;

    try {
      pPt = makeProg(VS_PT, FS_PT);
      pLn = makeProg(VS_LN, FS_LN);
    } catch {
      gl = null;
      return;
    }

    const locPt = {
      aPt: gl.getAttribLocation(pPt, "aPt"),
      uScroll: gl.getUniformLocation(pPt, "uScroll"),
      uTime: gl.getUniformLocation(pPt, "uTime"),
      uAspect: gl.getUniformLocation(pPt, "uAspect"),
      uVel: gl.getUniformLocation(pPt, "uVel")
    };
    const locLn = {
      aU: gl.getAttribLocation(pLn, "aU"),
      uScroll: gl.getUniformLocation(pLn, "uScroll"),
      uTime: gl.getUniformLocation(pLn, "uTime"),
      uPhase: gl.getUniformLocation(pLn, "uPhase"),
      uYOff: gl.getUniformLocation(pLn, "uYOff"),
      uAlpha: gl.getUniformLocation(pLn, "uAlpha")
    };

    const ptData = new Float32Array(N_PT * 4);
    for (let i = 0; i < N_PT; i++) {
      const ang = i * 2.39996;
      const rad = 1.3 + ((i * 7) % 19) * 0.42;
      ptData[i * 4] = Math.cos(ang) * rad;
      ptData[i * 4 + 1] = Math.sin(ang) * rad * 0.72;
      ptData[i * 4 + 2] = (i / N_PT) * 18.0;
      ptData[i * 4 + 3] = ((i * 13) % 97) / 97;
    }
    ptBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, ptBuf);
    gl.bufferData(gl.ARRAY_BUFFER, ptData, gl.STATIC_DRAW);

    const lnData = new Float32Array(N_LN);
    for (let i = 0; i < N_LN; i++) lnData[i] = i / (N_LN - 1);
    lnBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, lnBuf);
    gl.bufferData(gl.ARRAY_BUFFER, lnData, gl.STATIC_DRAW);

    function resizeBg() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.4);
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      bgCv.width = Math.round(w * dpr);
      bgCv.height = Math.round(h * dpr);
    }
    resizeBg();
    window.addEventListener("resize", resizeBg, { passive: true });

    bgReady = true;
    heroEl = document.getElementById("top");
    showcaseEl = document.getElementById("showcase");
    hallEl = document.getElementById("ahStage");

    bgCv.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      bgReady = false;
      bgActive = false;
    });

    function shouldShowBg() {
      if (document.hidden || !bgReady || gl.isContextLost()) return false;
      const vh = window.innerHeight || 800;
      if (heroEl && heroEl.classList.contains("gh-track")) {
        const hr = heroEl.getBoundingClientRect();
        if (hr.bottom > vh * 0.65) return false;
      }
      if (showcaseEl) {
        const sr = showcaseEl.getBoundingClientRect();
        if (sr.top < vh * 0.12 && sr.bottom > vh * 0.88) return false;
      }
      if (hallEl) {
        const ar = hallEl.getBoundingClientRect();
        if (ar.top < vh * 0.12 && ar.bottom > vh * 0.88) return false;
      }
      return true;
    }

    function drawBgFrame(now) {
      bgTimerRaf = 0;
      const want = shouldShowBg();
      if (!want) {
        bgCv.style.opacity = "0";
        bgActive = false;
        return;
      }
      bgCv.style.opacity = "1";
      const dt = bgLastNow ? Math.min(0.05, (now - bgLastNow) / 1000) : 0.016;
      bgLastNow = now;
      bgTime += dt;
      scrollVel *= Math.pow(0.08, dt);

      const scrollZ = (window.scrollY || 0) * 0.0085;
      const aspect = Math.max(0.4, (bgCv.width || 1) / Math.max(1, bgCv.height || 1));

      gl.viewport(0, 0, bgCv.width, bgCv.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);

      // 5 flowing 3D champagne-gold perspective horizon ribbons
      gl.useProgram(pLn);
      gl.bindBuffer(gl.ARRAY_BUFFER, lnBuf);
      gl.enableVertexAttribArray(locLn.aU);
      gl.vertexAttribPointer(locLn.aU, 1, gl.FLOAT, false, 0, 0);
      gl.uniform1f(locLn.uScroll, scrollZ);
      gl.uniform1f(locLn.uTime, bgTime);
      const phases = [0.0, 1.3, 2.5, 3.8, 5.1];
      const yOffs = [-0.72, -0.34, 0.04, 0.42, 0.78];
      const alphas = [0.14, 0.2, 0.24, 0.19, 0.13];
      for (let k = 0; k < 5; k++) {
        gl.uniform1f(locLn.uPhase, phases[k]);
        gl.uniform1f(locLn.uYOff, yOffs[k]);
        gl.uniform1f(locLn.uAlpha, alphas[k]);
        gl.drawArrays(gl.LINE_STRIP, 0, N_LN);
      }

      // 3D floating gold stardust tunnel
      gl.useProgram(pPt);
      gl.bindBuffer(gl.ARRAY_BUFFER, ptBuf);
      gl.enableVertexAttribArray(locPt.aPt);
      gl.vertexAttribPointer(locPt.aPt, 4, gl.FLOAT, false, 0, 0);
      gl.uniform1f(locPt.uScroll, scrollZ);
      gl.uniform1f(locPt.uTime, bgTime);
      gl.uniform1f(locPt.uAspect, aspect);
      gl.uniform1f(locPt.uVel, Math.min(3.5, Math.abs(scrollVel)));
      gl.drawArrays(gl.POINTS, 0, N_PT);

      bgTimerRaf = window.requestAnimationFrame(drawBgFrame);
    }

    function kickBg() {
      if (!bgReady) return;
      const want = shouldShowBg();
      if (!want) {
        bgCv.style.opacity = "0";
        return;
      }
      bgCv.style.opacity = "1";
      if (!bgActive) {
        bgActive = true;
        bgLastNow = 0;
        bgTimerRaf = window.requestAnimationFrame(drawBgFrame);
      }
    }

    window.addEventListener("scroll", kickBg, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && bgTimerRaf) {
        window.cancelAnimationFrame(bgTimerRaf);
        bgTimerRaf = 0;
        bgActive = false;
      } else {
        kickBg();
      }
    });
    window.setTimeout(kickBg, 150);
  }

  /* ---------- Unified Scroll Coordinator ---------- */
  let scrollRaf = 0;
  function onScroll() {
    const curY = window.scrollY || 0;
    scrollVel = (curY - lastScrollY) * 0.08;
    lastScrollY = curY;
    if (scrollRaf) return;
    scrollRaf = window.requestAnimationFrame(() => {
      scrollRaf = 0;
      updateScrollDepth();
    });
  }

  /* ---------- Universal Tactile 3D Button / Option Motion & Gold Glow ---------- */
  function setupTactileControls() {
    const SELF_HOST_SEL = [
      ".btn", ".filter-btn", ".rate-chip", ".faq-q", ".social-pill", ".copy-btn",
      ".gh-btn", ".gh-mi", ".gh-banner__btn", ".gh-chip", ".gh-founder",
      ".clc-btn", ".ps-tab", ".ps-sw", ".ps-back", ".ps-nm", ".ps-inspect",
      ".ah-dock button", ".ah-acts button", "#ahFront",
      ".gg-pill", ".gg-btn", ".tab-btn", ".s3d-tab-btn", ".s3d-deck-nav",
      ".s3d-deck-pill", ".dk-toggle", ".menu-toggle",
      ".pkg-modal__tab", ".pkg-modal__nav", ".pkg-modal__compare",
      ".i18n-btn", ".i18n-choice", ".i18n-drawer-btn",
      ".ca-theme-btn", ".ca-theme-drawer-btn",
      ".nav-explore-btn", ".wt-drawer-item", ".wt-cat__head", ".wt-sub-link",
      ".wt-tile", ".wt-tab-btn", ".wt-chip", ".wt-star-btn", ".btn-google",
      ".ig-action-btn", ".btn-follow", ".exp-story-btn", ".exp-mosaic-tile", ".exp-user-pill",
      ".cat-card", ".vid-card", ".vid-filter-btn", ".social-circle-btn", ".header-home-pill"
    ].join(",");

    const TACTILE_SEL = SELF_HOST_SEL + ", .nav-link, .mobile-drawer__link, .link-arrow, .contact-card, .gh-news a, .gh-chapters a, .brand, .header-avatar";

    function spawnRipple(host, clientX, clientY) {
      if (RM || !host) return;
      const r = host.getBoundingClientRect();
      if (r.width < 12 || r.height < 12) return;
      const sp = document.createElement("span");
      sp.className = "s3d-ripple";
      const x = clientX ? clientX - r.left : r.width * 0.5;
      const y = clientY ? clientY - r.top : r.height * 0.5;
      sp.style.left = `${x.toFixed(1)}px`;
      sp.style.top = `${y.toFixed(1)}px`;
      host.appendChild(sp);
      const cleanup = () => { if (sp.parentNode) sp.remove(); };
      sp.addEventListener("animationend", cleanup, { once: true });
      window.setTimeout(cleanup, 620);
    }

    function tagControls(root = document) {
      root.querySelectorAll(TACTILE_SEL).forEach((el) => {
        if (el.dataset.s3dTac === "1") return;
        el.dataset.s3dTac = "1";
        el.classList.add("s3d-tactile");
        if (el.matches(SELF_HOST_SEL)) {
          el.classList.add("s3d-ripple-host");
        }
      });
    }

    let pressedEl = null;
    let springTimer = 0;

    function releasePress() {
      if (!pressedEl) return;
      const el = pressedEl;
      pressedEl = null;
      el.classList.remove("is-pressing-3d");
      if (!RM) {
        el.classList.add("is-spring-3d");
        window.clearTimeout(springTimer);
        springTimer = window.setTimeout(() => {
          el.classList.remove("is-spring-3d");
        }, 300);
      }
    }

    document.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const target = e.target.closest(TACTILE_SEL);
      const card = e.target.closest(".s3d-card");

      if (card) {
        const glare = card.querySelector(":scope > .s3d-glare");
        if (glare) spawnRipple(glare, e.clientX, e.clientY);
      }

      if (!target) return;
      if (!target.dataset.s3dTac) tagControls(target.parentElement || document);

      const r = target.getBoundingClientRect();
      if (r.width > 8 && r.height > 8) {
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        target.style.setProperty("--tap-rx", `${(-ny * 14).toFixed(2)}deg`);
        target.style.setProperty("--tap-ry", `${(nx * 14).toFixed(2)}deg`);
      }

      target.classList.remove("is-spring-3d");
      target.classList.add("is-pressing-3d");
      pressedEl = target;

      if (target.classList.contains("s3d-ripple-host")) {
        spawnRipple(target, e.clientX, e.clientY);
      }
    }, { passive: true });

    document.addEventListener("pointerup", releasePress, { passive: true });
    document.addEventListener("pointercancel", releasePress, { passive: true });

    tagControls(document);
    return { tagControls };
  }

  scan(document);
  const tactileApi = setupTactileControls();
  setupBgCanvas();

  if (!RM) {
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    window.setTimeout(updateScrollDepth, 160);
  }

  if ("MutationObserver" in window) {
    let mutTimer = 0;
    const relevantSel = CARD_RULES.map((r) => r.sel).join(",");
    const mo = new MutationObserver((mutations) => {
      let found = false;
      for (let i = 0; i < mutations.length; i++) {
        const added = mutations[i].addedNodes;
        for (let j = 0; j < added.length; j++) {
          const n = added[j];
          if (n.nodeType !== 1) continue;
          if (n.id === "s3dBgCanvas" || (n.classList && n.classList.contains("s3d-glare"))) continue;
          if (n.closest && n.closest("#ghStage, #ahStage, #pkgSpotlight, .rp-modal, .pkg-modal")) continue;
          if ((n.matches && n.matches(relevantSel)) || (n.querySelector && n.querySelector(relevantSel))) {
            found = true;
            break;
          }
        }
        if (found) break;
      }
      if (!found) return;
      window.clearTimeout(mutTimer);
      mutTimer = window.setTimeout(() => {
        scan(document);
        tactileApi.tagControls(document);
        updateScrollDepth();
      }, 80);
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }
})();
