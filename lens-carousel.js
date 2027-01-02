/* ==========================================================================
   ClickAstra — 3D Curved Lens WebGL Photo Carousel (Vanilla JS Port)
   - Curved lens vertex bending + velocity warp + RGB chromatic rim split
   - Critically damped spring physics, drag/flick, keyboard arrows & buttons
   - Zero external dependencies; uses real local ./assets/ wedding photos
   ========================================================================== */

(() => {
  const root = document.getElementById("curvedLensCarousel");
  if (!root) return;

  const SLIDES = [
    {
      kicker: "Sacred Ritual",
      title: "Kanyadaan",
      caption: "Hennaed palms, red bangles, and a father's quiet blessing.",
      image: "./assets/kanyadaan-ritual.jpg",
      alt: "Indian wedding Kanyadaan ritual close-up with henna hands and sacred water"
    },
    {
      kicker: "Bridal Couture",
      title: "Crimson Grace",
      caption: "Golden hour light draped across embroidered red and gold.",
      image: "./assets/bridal-portrait.jpg",
      alt: "Sunset portrait of an Indian bride in red and gold lehenga"
    },
    {
      kicker: "Sacred Pheras",
      title: "Eternal Flame",
      caption: "Seven vows whispered above the warm glow of the havan.",
      image: "./assets/pheras-fire.jpg",
      alt: "Sacred Indian wedding havan fire beneath clasped hands"
    },
    {
      kicker: "Bridal Editorial",
      title: "Antique Gold",
      caption: "Quiet poise reflected through a carved heritage mirror.",
      image: "./assets/bridal-mirror.jpg",
      alt: "Indian bride reflected in an ornate antique gold mirror"
    },
    {
      kicker: "Mehndi Details",
      title: "Henna Art",
      caption: "Intricate bridal palms painted for a lifetime of luck.",
      image: "./assets/mehndi-details.jpg",
      alt: "Fine-art close-up of bridal henna palms with bangles"
    },
    {
      kicker: "Haldi Ceremony",
      title: "Marigold Joy",
      caption: "Turmeric laughter wrapped in bright yellow and sunshine.",
      image: "./assets/haldi-moment.jpg",
      alt: "Joyful bride and groom smiling during Haldi ceremony"
    },
    {
      kicker: "Heritage Pre-Wedding",
      title: "Twilight Arches",
      caption: "Timeless sandstone symmetry bathed in evening gold haze.",
      image: "./assets/hero-wedding.jpg",
      alt: "Couple embracing softly before a heritage arch at twilight"
    },
    {
      kicker: "Sacred Night",
      title: "Royal Mandap",
      caption: "Fresh florals and glowing diyas waiting for the vows.",
      image: "./assets/mandap-decor.jpg",
      alt: "Traditional floral Indian wedding mandap lit with diyas"
    },
    {
      kicker: "Griha Pravesh",
      title: "First Steps",
      caption: "Marigold petals and a copper kalash welcoming her home.",
      image: "./assets/grihapravesh-ritual.jpg",
      alt: "Indian bride tipping copper kalash of marigold petals at home entrance"
    },
    {
      kicker: "Behind the Lens",
      title: "The Vision",
      caption: "Calm direction and cinema optics framing every heartbeat.",
      image: "./assets/behind-the-lens.jpg",
      alt: "Photographer silhouette framing a sunset shot with a cinema camera"
    }
  ];

  const BEND = 0.55;
  const n = SLIDES.length;

  /* ---------- Motion Math ---------- */
  function wrap(i, len) {
    return len > 0 ? ((i % len) + len) % len : 0;
  }

  function offsetOf(i, pos, len) {
    if (len <= 0) return 0;
    return wrap(i - pos + len / 2, len) - len / 2;
  }

  function restFor(pos, velocity, max = 3) {
    const throwTo = pos + Math.max(-max, Math.min(max, velocity * 0.18));
    return Math.round(throwTo);
  }

  function springStep(pos, vel, target, dt, omega = 11) {
    const a = (target - pos) * omega * omega - vel * 2 * omega;
    const v = vel + a * dt;
    return [pos + v * dt, v];
  }

  function cardSize(w, h) {
    const cw = Math.min(w < 640 ? w * 0.58 : w * 0.24, h * 0.40);
    return [Math.round(cw), Math.round(cw * 1.25)];
  }

  function pad2(num) {
    return num < 10 ? "0" + num : String(num);
  }

  /* ---------- GLSL Shaders ---------- */
  const VERT =
    "attribute vec2 aPos;" +
    "uniform vec2 uRes;uniform vec2 uSize;uniform float uX;uniform float uBend;uniform float uVel;uniform float uIntro;uniform float uLift;" +
    "varying vec2 vUv;varying float vX;" +
    "void main(){" +
    "vec2 p=vec2(uX+(aPos.x-.5)*uSize.x,(aPos.y-.5)*uSize.y);" +
    "p.y-=(1.-uIntro)*uSize.y*.9;" +
    "vec2 n=p/(uRes*.5);" +
    "float x=clamp(n.x,-1.4,1.4);" +
    "n.y*=1.+uBend*x*x;" +
    "n.y+=uVel*.05*sin(aPos.x*3.14159)*(aPos.y-.5);" +
    "n.x*=1.-.06*uBend*x*x;n.y+=uLift;" +
    "vUv=aPos;vX=x;" +
    "gl_Position=vec4(n,0.,1.);}";

  const FRAG =
    "precision highp float;" +
    "uniform sampler2D uTex;uniform vec2 uSize;uniform float uAspect;uniform float uVel;uniform float uIntro;uniform float uShift;uniform float uReady;" +
    "varying vec2 vUv;varying float vX;" +
    "float box(vec2 q,vec2 b,float r){vec2 d=abs(q)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}" +
    "void main(){" +
    "float a=uSize.x/uSize.y;vec2 uv=vUv-.5;" +
    "if(uAspect>a)uv.x*=a/uAspect;else uv.y*=uAspect/a;" +
    "uv=uv/1.12+.5;uv.x+=uShift;" +
    "float ca=(.0012+.0045*vX*vX)*(1.+abs(uVel)*1.2);" +
    "vec3 c=vec3(texture2D(uTex,uv+vec2(ca,0.)).r,texture2D(uTex,uv).g,texture2D(uTex,uv-vec2(ca,0.)).b);" +
    "c=mix(vec3(.09,.085,.08),c,uReady);" +
    "c*=1.-.42*min(1.,vX*vX);" +
    "float d=box((vUv-.5)*uSize,uSize*.5,14.);" +
    "float rim=smoothstep(-5.,0.,d);" +
    "c+=rim*vec3(.12,.10,.07);" +
    "c+=.07*smoothstep(.55,1.,vUv.y)*(1.-abs(vX));" +
    "float al=smoothstep(.75,-.75,d)*uIntro;" +
    "gl_FragColor=vec4(c*al,al);}";

  function makeShader(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  }

  function makeGrid(segX, segY) {
    const out = [];
    for (let y = 0; y < segY; y++) {
      for (let x = 0; x < segX; x++) {
        const x0 = x / segX;
        const x1 = (x + 1) / segX;
        const y0 = y / segY;
        const y1 = (y + 1) / segY;
        out.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
      }
    }
    return new Float32Array(out);
  }

  /* ---------- DOM Refs ---------- */
  const canvas = document.getElementById("clcCanvas");
  const fallbackImg = document.getElementById("clcFallback");
  const copyEl = document.getElementById("clcCopy");
  const kickerEl = document.getElementById("clcKicker");
  const titleLineEl = document.getElementById("clcTitleLine");
  const capEl = document.getElementById("clcCap");
  const countEl = document.getElementById("clcCount");
  const barFillEl = document.getElementById("clcBarFill");
  const prevBtn = document.getElementById("clcPrev");
  const nextBtn = document.getElementById("clcNext");

  if (!canvas || !copyEl || !kickerEl || !titleLineEl || !capEl) return;

  let current = 0;
  let shown = false;
  let noGL = false;

  function renderCopy(idx, animate) {
    const slide = SLIDES[idx] || SLIDES[0];
    if (kickerEl) kickerEl.textContent = slide.kicker || "";
    if (capEl) capEl.textContent = slide.caption || "";
    if (countEl) {
      countEl.innerHTML = `${pad2(idx + 1)} <i>/ ${pad2(n)}</i>`;
    }
    if (barFillEl) {
      barFillEl.style.transform = `scaleX(${(idx + 1) / n})`;
    }
    if (noGL && fallbackImg) {
      fallbackImg.src = slide.image;
      fallbackImg.alt = slide.alt || slide.title;
      fallbackImg.hidden = false;
    }

    titleLineEl.textContent = "";
    const words = slide.title.split(" ");
    let charOffset = 0;
    words.forEach((word, wIdx) => {
      const span = document.createElement("span");
      span.className = "clc-word";
      for (let i = 0; i < word.length; i++) {
        const ch = document.createElement("span");
        ch.className = "clc-ch";
        ch.textContent = word[i];
        ch.style.transitionDelay = `${60 + (charOffset + i) * 24}ms`;
        span.appendChild(ch);
      }
      charOffset += word.length + 1;
      titleLineEl.appendChild(span);
      if (wIdx < words.length - 1) {
        titleLineEl.appendChild(document.createTextNode(" "));
      }
    });

    copyEl.classList.remove("clc-in");
    if (shown && animate) {
      void copyEl.offsetWidth;
      requestAnimationFrame(() => requestAnimationFrame(() => copyEl.classList.add("clc-in")));
    } else if (shown) {
      copyEl.classList.add("clc-in");
    }
  }

  function enableFallback() {
    noGL = true;
    shown = true;
    canvas.hidden = true;
    if (fallbackImg) fallbackImg.hidden = false;
    renderCopy(current, true);
  }

  /* ---------- Init WebGL ---------- */
  const gl = canvas.getContext("webgl", {
    premultipliedAlpha: true,
    antialias: true,
    alpha: true
  });

  let goFn = (dir) => {
    current = wrap(current + dir, n);
    renderCopy(current, true);
  };

  prevBtn?.addEventListener("click", () => goFn(-1));
  nextBtn?.addEventListener("click", () => goFn(1));
  root.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goFn(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goFn(-1);
    }
  });

  renderCopy(0, false);

  if (!gl) {
    enableFallback();
    return;
  }

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const prog = gl.createProgram();
  gl.attachShader(prog, makeShader(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, makeShader(gl, gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    enableFallback();
    return;
  }
  gl.useProgram(prog);

  const mesh = makeGrid(36, 12);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
  const posLoc = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const u = {};
  ["uRes", "uSize", "uX", "uBend", "uVel", "uIntro", "uTex", "uAspect", "uShift", "uReady", "uLift"].forEach((k) => {
    u[k] = gl.getUniformLocation(prog, k);
  });

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  let disposed = false;
  let W = 1;
  let H = 1;
  let dpr = 1;
  let cw = 1;
  let ch = 1;
  let gap = 1;
  let pos = 0;
  let vel = 0;
  let target = 0;
  let intro = reduced.matches ? 1 : 0;
  let introStart = -1;
  let dragging = false;
  let dragX = 0;
  let dragPos = 0;
  let lastX = 0;
  let lastT = 0;
  let flick = 0;
  let raf = 0;
  let last = 0;
  let visible = false;

  const tex = SLIDES.map((s) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([22, 20, 18, 255])
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const entry = { t, aspect: 0.8, ready: false };
    const img = new Image();
    if (/^https?:\/\//i.test(s.image)) img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      if (disposed) return;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      entry.aspect = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 0.8;
      entry.ready = true;
      kick();
    };
    img.src = s.image;
    return entry;
  });

  function resize(w, h) {
    W = Math.max(1, w);
    H = Math.max(1, h);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    [cw, ch] = cardSize(W, H);
    gap = cw * 0.14;
    gl.viewport(0, 0, canvas.width, canvas.height);
    kick();
  }

  function draw() {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.uRes, W, H);
    gl.uniform2f(u.uSize, cw, ch);
    gl.uniform1f(u.uBend, BEND);
    gl.uniform1f(u.uVel, reduced.matches ? 0 : Math.max(-1, Math.min(1, vel * 0.12)));
    gl.uniform1f(u.uLift, W < 640 ? 0.24 : 0.14);

    const step = cw + gap;
    for (let i = 0; i < n; i++) {
      const d = offsetOf(i, pos, n);
      const x = d * step;
      if (Math.abs(x) > W * 0.5 + step * 1.5) continue;
      const order = Math.abs(d);
      const t = Math.max(0, Math.min(1, (intro - order * 0.12) / 0.6));
      const e = 1 - Math.pow(1 - t, 3);
      gl.bindTexture(gl.TEXTURE_2D, tex[i].t);
      gl.uniform1f(u.uX, x);
      gl.uniform1f(u.uIntro, e);
      gl.uniform1f(u.uAspect, tex[i].aspect);
      gl.uniform1f(u.uReady, tex[i].ready ? 1 : 0);
      gl.uniform1f(u.uShift, Math.max(-0.05, Math.min(0.05, -d * 0.035)));
      gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 2);
    }
  }

  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;

    if (intro < 1.6) {
      if (introStart < 0) introStart = now;
      intro = Math.min(1.6, (now - introStart) / 1100);
    }

    if (!dragging) {
      if (reduced.matches) {
        pos = target;
        vel = 0;
      } else {
        [pos, vel] = springStep(pos, vel, target, dt);
      }
    }

    const idx = wrap(Math.round(pos), n);
    if (idx !== current) {
      current = idx;
      renderCopy(idx, true);
    }

    draw();

    const settled =
      !dragging &&
      Math.abs(target - pos) < 0.0005 &&
      Math.abs(vel) < 0.001 &&
      (intro >= 1.6 || reduced.matches);

    if (settled) {
      pos = target;
      draw();
      last = 0;
    } else if (visible) {
      raf = requestAnimationFrame(frame);
    }
  }

  function kick() {
    if (!raf && visible && !disposed && !noGL) {
      raf = requestAnimationFrame(frame);
    }
  }

  goFn = (dir) => {
    if (noGL) {
      current = wrap(current + dir, n);
      renderCopy(current, true);
      return;
    }
    target = Math.round(target) + dir;
    kick();
  };

  /* ---------- Pointer Drag & Flick ---------- */
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || noGL) return;
    dragging = true;
    dragX = lastX = e.clientX;
    lastT = e.timeStamp;
    dragPos = pos;
    flick = 0;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* ignore if synthetic pointer event */
    }
    kick();
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const step = cw + gap;
    const p = dragPos - (e.clientX - dragX) / step;
    const dts = Math.max(1, e.timeStamp - lastT) / 1000;
    flick = flick * 0.6 + (-(e.clientX - lastX) / step / dts) * 0.4;
    vel = flick;
    lastX = e.clientX;
    lastT = e.timeStamp;
    pos = p;
    kick();
  });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    target = restFor(pos, flick);
    vel = flick;
    kick();
  }

  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    disposed = true;
    cancelAnimationFrame(raf);
    enableFallback();
  });

  /* ---------- Resize & Visibility Observers ---------- */
  const ro = new ResizeObserver((entries) => {
    const r = entries[0]?.contentRect;
    if (r) resize(r.width, r.height);
  });
  ro.observe(root);

  const io = new IntersectionObserver(
    (entries) => {
      visible = Boolean(entries[0]?.isIntersecting);
      if (visible) {
        if (!shown) {
          shown = true;
          renderCopy(current, true);
        }
        kick();
      }
    },
    { threshold: 0.1 }
  );
  io.observe(root);

  /* Initial safety measure in case IO fires late in WebViews */
  resize(root.clientWidth, root.clientHeight);
  window.setTimeout(() => {
    if (!shown) {
      shown = true;
      visible = true;
      renderCopy(current, true);
      kick();
    }
  }, 1500);

  reduced.addEventListener?.("change", () => kick());

  window.ClickAstraLensCarousel = {
    setCustomSlides(customList) {
      if (!Array.isArray(customList) || !customList.length) return;
      const limit = Math.min(customList.length, SLIDES.length);
      for (let i = 0; i < limit; i++) {
        const srcSlide = customList[i];
        if (!srcSlide?.image) continue;
        SLIDES[i] = {
          kicker: srcSlide.kicker || SLIDES[i].kicker,
          title: srcSlide.title || SLIDES[i].title,
          caption: srcSlide.caption || SLIDES[i].caption,
          image: srcSlide.image,
          alt: srcSlide.alt || srcSlide.title || SLIDES[i].alt
        };
        const img = new Image();
        if (/^https?:\/\//i.test(srcSlide.image)) img.crossOrigin = "anonymous";
        img.decoding = "async";
        const idxCopy = i;
        img.onload = () => {
          if (disposed) return;
          gl.bindTexture(gl.TEXTURE_2D, tex[idxCopy].t);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          tex[idxCopy].aspect = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 0.8;
          tex[idxCopy].ready = true;
          kick();
        };
        img.src = srcSlide.image;
      }
      if (current < limit) renderCopy(current, true);
      kick();
    }
  };
})();
