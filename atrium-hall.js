/* ==========================================================================
   ClickAstra Studio & Films — Atrium Interactive Wedding Exhibition Hall
   Pure vanilla Canvas 2D interactive gallery with:
   - 10 local wedding photos (zero external museum/video assets)
   - Accurate aspect-aware rendering (ambient blurred backdrop for portraits)
   - Pulsing story hotspot pins locked to real photo coordinates
   - Close-up zoom loupe, audio narration, search, floor plan, glass settings
   - localStorage Favorites + direct WhatsApp sharing (+91 7651841247)
   - Visibility-aware rAF loop (zero off-screen GPU drain)
   ========================================================================== */

(() => {
  const stage = document.getElementById("ahStage");
  const cv = document.getElementById("ahCanvas");
  if (!stage || !cv) return;

  const cx = cv.getContext("2d", { alpha: false });
  if (!cx) return;

  const WHATSAPP_NUMBER = "917651841247";
  const SAVE_KEY = "clickastra_saved_hall_shots";

  const ITEMS = [
    {
      t: "Sacred Kanyadaan",
      by: "Ritual Close-Up · Rath, Hamirpur",
      meta: ["Wedding", "50mm f/1.8", "Room I"],
      img: "./assets/kanyadaan-ritual.jpg",
      ar: 1.5,
      d: "Henna-draped palms, crimson bangles, and holy water poured over kush grass — a quiet blessing framed at arm's length so every gesture feels timeless.",
      crop: [0.44, 0.46, 2.0],
      th: [0.42, 0.46, 1.5],
      pins: [
        { x: 0.16, y: 0.36, l: "Chooda & Gold", z: [0.16, 0.36, 3.2], d: "Stacked red bangles and carved gold kada catch warm tungsten light, grounding the left side of the frame in pure tradition." },
        { x: 0.50, y: 0.45, l: "Water Pour", z: [0.51, 0.44, 3.5], d: "A fast shutter freezes the delicate arc of sacred water descending from the vessel into the leaf cup right at the emotional peak." },
        { x: 0.37, y: 0.55, l: "Henna Palms", z: [0.37, 0.55, 3.1], d: "Rich bridal mehndi and the golden ring anchor the center, surrounded by gentle depth falloff across the elders' hands." }
      ]
    },
    {
      t: "Heritage Pre-Wedding",
      by: "Golden Hour · Orchha Style",
      meta: ["Pre-Wedding", "85mm f/2.0", "Room I"],
      img: "./assets/hero-wedding.jpg",
      ar: 1.5,
      d: "Soft twilight flare spills over a centuries-old monument arch while the couple shares a quiet breath in pastel lavender and ivory.",
      crop: [0.62, 0.58, 2.05],
      th: [0.62, 0.56, 1.6],
      pins: [
        { x: 0.35, y: 0.34, l: "Backlit Arch", z: [0.35, 0.36, 2.4], d: "Shooting directly toward the low sun lets natural haze bloom softly around the stone dome, creating a painterly movie-poster glow." },
        { x: 0.62, y: 0.54, l: "Quiet Embrace", z: [0.62, 0.52, 3.4], d: "Closed eyes and calm posture keep the story intimate instead of posed, balancing the massive heritage scale behind them." },
        { x: 0.72, y: 0.78, l: "Textured Ivory", z: [0.72, 0.75, 3.0], d: "Floral embroidery on the groom's Nehru jacket echoes the delicate lavender saree while keeping color harmony soft and refined." }
      ]
    },
    {
      t: "Golden Haldi",
      by: "Daylight Candid · Courtyard",
      meta: ["Haldi", "35mm f/2.2", "Room II"],
      img: "./assets/haldi-moment.jpg",
      ar: 1.5,
      d: "Sunlight, laughter, and yellow marigold rings frame a joyful Haldi moment as the bride places a gentle smear of turmeric on the groom's cheek.",
      crop: [0.49, 0.44, 2.0],
      th: [0.50, 0.44, 1.6],
      pins: [
        { x: 0.41, y: 0.37, l: "Bride's Smile", z: [0.41, 0.37, 3.3], d: "Fresh floral jewellery and pearl matha patti glow against bright yellow silk, lit cleanly by diffused open courtyard shade." },
        { x: 0.56, y: 0.43, l: "Turmeric Touch", z: [0.56, 0.43, 3.6], d: "Anticipating the unscripted cheek smear freezes genuine affection — the exact frame families print largest inside wedding albums." },
        { x: 0.24, y: 0.24, l: "Marigold Ring", z: [0.24, 0.24, 2.6], d: "Hand-woven yellow and white floral curtains wrap the couple naturally so the eye stays drawn straight to their faces." }
      ]
    },
    {
      t: "Mirror Reflection",
      by: "Bridal Editorial · Suite",
      meta: ["Bridal", "50mm f/1.4", "Room II"],
      img: "./assets/bridal-mirror.jpg",
      ar: 1.5,
      d: "A quiet bridal portrait framed inside an antique carved gold mirror, layered behind a soft magenta veil for cinematic editorial depth.",
      crop: [0.45, 0.47, 2.25],
      th: [0.45, 0.46, 1.8],
      pins: [
        { x: 0.45, y: 0.46, l: "Kundan Look", z: [0.45, 0.45, 3.8], d: "Focus locks straight onto the eyes inside the glass reflection, keeping the emerald choker, maang tikka, and nath razor sharp." },
        { x: 0.21, y: 0.26, l: "Antique Frame", z: [0.22, 0.28, 2.7], d: "Warm ornate brass curves act as a natural gilded frame-within-a-frame that elevates the entire portrait into heirloom art." },
        { x: 0.79, y: 0.45, l: "Foreground Veil", z: [0.76, 0.45, 2.5], d: "Leaving the bride's embroidered sheer dupatta blurred in the right foreground creates rich depth without heavy retouching." }
      ]
    },
    {
      t: "Sacred Mandap",
      by: "Evening Decor · Horizon",
      meta: ["Decor", "35mm f/2.8", "Room III"],
      img: "./assets/mandap-decor.jpg",
      ar: 1.5,
      d: "Layered jasmine curtains, tiny green parrot accents, and twin brass diyas stand quiet against dusk skies just before the ceremony begins.",
      crop: [0.50, 0.56, 1.9],
      th: [0.50, 0.54, 1.5],
      pins: [
        { x: 0.48, y: 0.58, l: "Floral Strands", z: [0.48, 0.58, 2.8], d: "Vertical jasmine lines lead the viewer straight down to the horizon, turning architectural wedding decor into calm symmetry." },
        { x: 0.16, y: 0.85, l: "Brass Diya", z: [0.16, 0.84, 3.2], d: "Traditional standing lamps anchor both bottom corners cleanly, balancing the delicate hanging florals above." },
        { x: 0.50, y: 0.22, l: "Canopy Blooms", z: [0.50, 0.24, 2.7], d: "Crimson marigold tufts punctuate soft white garlands so the palette stays warm, royal, and unmistakable." }
      ]
    },
    {
      t: "Griha Pravesh",
      by: "Homecoming · Threshold",
      meta: ["Ritual", "85mm f/1.8", "Room III"],
      img: "./assets/grihapravesh-ritual.jpg",
      ar: 1.5,
      d: "A henna-adorned foot gently tips the copper kalash at the threshold, releasing a wave of white rose and marigold petals.",
      crop: [0.60, 0.55, 2.0],
      th: [0.60, 0.55, 1.6],
      pins: [
        { x: 0.62, y: 0.44, l: "First Step", z: [0.62, 0.43, 3.4], d: "Fine bridal foot henna meets zardozi red borders right as she begins her new chapter across the doorway." },
        { x: 0.61, y: 0.68, l: "Petal Cascade", z: [0.61, 0.68, 3.1], d: "Cream rose petals layered over orange marigold break smoothly over cool marble tile with crisp low-angle focus." },
        { x: 0.17, y: 0.52, l: "Groom's Jutti", z: [0.17, 0.52, 3.0], d: "Framing the groom's ivory mojari softly in the background quietly tells both halves of the homecoming story." }
      ]
    },
    {
      t: "Bridal Couture",
      by: "Sunset Portrait · Garden",
      meta: ["Bridal", "85mm f/1.6", "Room IV"],
      img: "./assets/bridal-portrait.jpg",
      ar: 0.67,
      d: "Regal composure in crimson and gold zardozi embroidery as warm dusk light slips gently through deep garden foliage behind her.",
      crop: [0.55, 0.42, 1.75],
      th: [0.55, 0.38, 1.6],
      pins: [
        { x: 0.56, y: 0.34, l: "Kundan & Tikka", z: [0.56, 0.34, 3.2], d: "Clean hairline lighting wraps smoothly around her cheekbones while leaving subtle sparkle in the pearl necklace." },
        { x: 0.58, y: 0.57, l: "Zardozi & Chooda", z: [0.58, 0.57, 2.9], d: "Clasped hands show every bangle and gold thread stitch without competing with her calm gaze above." },
        { x: 0.10, y: 0.40, l: "Golden Flare", z: [0.12, 0.40, 2.3], d: "Positioning the setting sun low on the left washes the sky in warm peach cream to complement royal red silk." }
      ]
    },
    {
      t: "Henna Storytelling",
      by: "Mehndi Details · Natural Light",
      meta: ["Mehndi", "50mm f/1.8", "Room IV"],
      img: "./assets/mehndi-details.jpg",
      ar: 0.67,
      d: "Intricate jaali motifs and deep bridal henna stain take center stage against sunlit silk and softly blurred bangles.",
      crop: [0.52, 0.50, 1.75],
      th: [0.52, 0.50, 1.5],
      pins: [
        { x: 0.60, y: 0.47, l: "Symmetrical Jaali", z: [0.58, 0.48, 2.9], d: "Soft open window light brings out every swirling teardrop and lattice line with zero harsh specular glare." },
        { x: 0.72, y: 0.36, l: "Ivory Bangles", z: [0.70, 0.36, 2.7], d: "A shallow aperture melts the red-and-gold bangles into soft champagne sparkle behind her wrists." },
        { x: 0.34, y: 0.63, l: "Silver Rings", z: [0.34, 0.63, 3.0], d: "Tiny metallic rings add subtle highlights that balance the rich dark stain along the fingertips." }
      ]
    },
    {
      t: "Sacred Pheras",
      by: "Night Ceremony · Havan Glow",
      meta: ["Wedding", "50mm f/1.4", "Room V"],
      img: "./assets/pheras-fire.jpg",
      ar: 0.67,
      d: "Pure firelight paints the vows as twin hands join above the glowing havan kund, mirrored softly across hammered copper.",
      crop: [0.50, 0.58, 1.75],
      th: [0.50, 0.62, 1.6],
      pins: [
        { x: 0.49, y: 0.64, l: "Eternal Flame", z: [0.49, 0.64, 3.1], d: "Exposed strictly for the flame keeps deep ember golds rich instead of clipping the white glow of the fire." },
        { x: 0.76, y: 0.64, l: "Copper Kalash", z: [0.76, 0.64, 3.1], d: "Warm flickering reflections across the rounded copper pot echo the ritual warmth without any artificial flash." },
        { x: 0.22, y: 0.13, l: "Joined Hands", z: [0.22, 0.14, 2.8], d: "Even high in the shadow, the couple's clasped hennaed hands keep the human vow at the heart of the scene." }
      ]
    },
    {
      t: "Behind the Lens",
      by: "ClickAstra Crew · Twilight",
      meta: ["BTS", "Cinema Prime", "Room V"],
      img: "./assets/behind-the-lens.jpg",
      ar: 0.99,
      d: "Every royal frame starts with patience — silhouettes waiting quietly against dusk horizons for the exact second light turns golden.",
      crop: [0.55, 0.48, 1.85],
      th: [0.52, 0.47, 1.4],
      pins: [
        { x: 0.47, y: 0.45, l: "Quiet Focus", z: [0.47, 0.45, 2.8], d: "Minimal gear and steady anticipation let couples breathe naturally instead of feeling surrounded by studio lights." },
        { x: 0.70, y: 0.47, l: "Prime Optics", z: [0.70, 0.47, 3.2], d: "Fast cinema glass captures clean dusk detail long after golden hour drops below the treeline." },
        { x: 0.45, y: 0.78, l: "Amber Rim", z: [0.45, 0.76, 2.7], d: "Low evening flares peek softly through foreground foliage, closing ClickAstra's exhibition with the craft behind the scenes." }
      ]
    }
  ];

  const STOPS = [
    [34, 48], [76, 38], [118, 52], [160, 42], [202, 54],
    [244, 40], [286, 52], [326, 46], [356, 86], [344, 128]
  ];

  const q = (sel) => stage.querySelector(sel);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const cvEl = cv;
  const cardEl = q("#ahCard");
  const picEl = q("#ahPic");
  const picI = q("#ahPic i");
  const txtEl = q("#ahTxt");
  const descEl = q("#ahDesc");
  const tagEl = q("#ahTag");
  const turnEl = q("#ahTurn");
  const hintEl = q("#ahHint");
  const toastEl = q("#ahToast");
  const searchWrap = q("#ahSearch");
  const searchInput = q("#ahQuery");
  const resEl = q("#ahRes");
  const trackEl = q("#ahTrack");
  const dotsEl = q("#ahDots");
  const gridEl = q("#ahGrid");
  const listEl = q("#ahList");
  const waSavedBtn = q("#ahWaSaved");
  const cntEl = q("#ahCnt");

  let at = 0;
  let prevAt = -1;
  let trans = 1; // 0..1 crossfade when switching photos
  let pan = 0;   // -1..1 horizontal pan offset
  let vel = 0;
  let spin = null;
  let W = 1, H = 1, DPR = 1;
  let mx = 0, my = 0, mx0 = 0, my0 = 0, tmx = 0, tmy = 0;
  let idle = 0;
  let pinIdx = -1;
  let openPop = null;
  let dirty = true;
  let inView = false;
  let rafId = null;
  let dragging = false;
  let dragX = 0;
  let dragT = 0;
  let dragScale = 1;
  let V = { x: 0, y: 0, w: 1, h: 1, fit: "cover" };

  const opt = { pins: true, auto: false, par: true };
  let saved = new Set();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      JSON.parse(raw).forEach((i) => {
        if (Number.isInteger(i) && i >= 0 && i < ITEMS.length) saved.add(i);
      });
    }
  } catch {
    saved = new Set();
  }

  function persistSaved() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify([...saved]));
    } catch {
      /* ignore storage errors */
    }
  }

  /* Preload images cleanly */
  const imgs = ITEMS.map((it) => {
    const o = { el: null, ready: false };
    const im = new Image();
    im.decoding = "async";
    im.onload = () => {
      o.el = im;
      o.ready = true;
      dirty = true;
    };
    im.src = it.img;
    return o;
  });

  function size() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = Math.max(1, stage.clientWidth);
    H = Math.max(1, stage.clientHeight);
    cvEl.width = Math.round(W * DPR);
    cvEl.height = Math.round(H * DPR);
    dirty = true;
  }

  /* Draw one photo accurately into viewport box; returns photo rectangle for hotspot pins */
  function drawPhoto(idx, alpha, zoomAdd) {
    const rec = imgs[idx];
    const it = ITEMS[idx];
    if (!rec || !rec.ready) return null;
    const im = rec.el;
    const natR = im.naturalWidth / Math.max(1, im.naturalHeight);
    const stageR = W / Math.max(1, H);
    const isMobile = W <= 900;
    const parScale = opt.par ? 1.04 : 1.0;

    cx.save();
    cx.globalAlpha = alpha;

    // 1. Always paint soft blurred ambient backdrop behind portrait/square shots
    const covW = Math.max(W, H * natR) * 1.12;
    const covH = covW / natR;
    const covX = (W - covW) / 2;
    const covY = (H - covH) / 2;

    const useCover = natR >= 1.15 && (!isMobile || stageR < 1.25);

    if (useCover) {
      const z = (opt.par ? 1.12 : 1.06) + zoomAdd;
      const dw = Math.max(W, H * natR) * z;
      const dh = dw / natR;
      const extraX = Math.max(0, dw - W);
      const extraY = Math.max(0, dh - H);
      const baseOffY = isMobile ? -Math.min(extraY * 0.45, H * 0.14) : 0;
      let dx = (W - dw) / 2 - pan * (extraX * 0.42) - (opt.par ? mx * Math.min(18, extraX * 0.2) : 0);
      let dy = (H - dh) / 2 + baseOffY - (opt.par ? my * Math.min(10, extraY * 0.25) : 0);
      dx = clamp(dx, W - dw, 0);
      dy = clamp(dy, H - dh, 0);
      cx.imageSmoothingQuality = "high";
      cx.drawImage(im, dx * DPR, dy * DPR, dw * DPR, dh * DPR);
      cx.restore();
      return { x: dx, y: dy, w: dw, h: dh, fit: "cover" };
    }

    // Ambient backdrop for portrait/square shots so faces & mehndi are never cropped
    cx.filter = "blur(24px) brightness(0.42) saturate(0.9)";
    cx.drawImage(im, covX * DPR, covY * DPR, covW * DPR, covH * DPR);
    cx.filter = "none";

    // Dark obsidian vignette wash over ambient backdrop
    const grad = cx.createRadialGradient(W * 0.5, H * 0.45, W * 0.1, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    grad.addColorStop(0, "rgba(9,9,11,0.12)");
    grad.addColorStop(1, "rgba(9,9,11,0.72)");
    cx.fillStyle = grad;
    cx.fillRect(0, 0, cvEl.width, cvEl.height);

    // Sharp centered framed print
    const maxH = isMobile ? H * 0.54 : H * 0.76;
    const maxW = isMobile ? W * 0.86 : W * 0.44;
    let fh = maxH * (1 + zoomAdd * 0.4);
    let fw = fh * natR;
    if (fw > maxW) {
      fw = maxW * (1 + zoomAdd * 0.4);
      fh = fw / natR;
    }
    const maxShift = Math.min(54, W * 0.08);
    const fx = (W - fw) / 2 - pan * maxShift - (opt.par ? mx * 10 : 0);
    const fy = (isMobile ? H * 0.14 : (H - fh) / 2 - 14) - (opt.par ? my * 7 : 0);

    // Soft drop shadow + gold hairline border
    cx.save();
    cx.shadowColor = "rgba(0,0,0,0.62)";
    cx.shadowBlur = 32 * DPR;
    cx.shadowOffsetY = 14 * DPR;
    cx.fillStyle = "#110e0b";
    cx.fillRect(fx * DPR, fy * DPR, fw * DPR, fh * DPR);
    cx.restore();

    cx.imageSmoothingQuality = "high";
    cx.drawImage(im, fx * DPR, fy * DPR, fw * DPR, fh * DPR);

    cx.strokeStyle = "rgba(231, 189, 100, 0.46)";
    cx.lineWidth = Math.max(1, 1.2 * DPR);
    cx.strokeRect(fx * DPR, fy * DPR, fw * DPR, fh * DPR);

    cx.restore();
    void parScale;
    void it;
    return { x: fx, y: fy, w: fw, h: fh, fit: "contain" };
  }

  function draw() {
    cx.fillStyle = "#0b0907";
    cx.fillRect(0, 0, cvEl.width, cvEl.height);

    if (prevAt >= 0 && trans < 1) {
      drawPhoto(prevAt, 1 - trans, trans * 0.04);
      const box = drawPhoto(at, trans, (1 - trans) * 0.04);
      if (box) V = box;
    } else {
      const box = drawPhoto(at, 1, 0);
      if (box) V = box;
    }

    // Gentle top/bottom readability vignette for glass cards
    const topV = cx.createLinearGradient(0, 0, 0, H * 0.18 * DPR);
    topV.addColorStop(0, "rgba(9,9,11,0.52)");
    topV.addColorStop(1, "rgba(9,9,11,0)");
    cx.fillStyle = topV;
    cx.fillRect(0, 0, cvEl.width, H * 0.18 * DPR);

    const botV = cx.createLinearGradient(0, H * 0.72 * DPR, 0, cvEl.height);
    botV.addColorStop(0, "rgba(9,9,11,0)");
    botV.addColorStop(1, "rgba(9,9,11,0.68)");
    cx.fillStyle = botV;
    cx.fillRect(0, H * 0.72 * DPR, cvEl.width, H * 0.28 * DPR);
  }

  /* Hotspot pins */
  const pinEls = [];
  function buildPins() {
    pinEls.splice(0).forEach((p) => p.remove());
    ITEMS[at].pins.forEach((p, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ah-pin off";
      b.setAttribute("aria-label", p.l);
      const lbl = document.createElement("span");
      lbl.className = "ah-glass";
      lbl.textContent = p.l;
      b.appendChild(lbl);
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        if (pinIdx === i) closePin();
        else openPin(i);
      });
      stage.appendChild(b);
      pinEls.push(b);
    });
    pinIdx = -1;
    placePins();
  }

  function cropEl(el, [x, y, z], ar) {
    const inner = el.firstElementChild;
    if (!inner) return;
    const sq = el.clientHeight && el.clientWidth ? el.clientHeight / el.clientWidth : 1;
    inner.style.setProperty("--ar", String(ar));
    inner.style.width = `${(z * 100).toFixed(1)}%`;
    inner.style.left = `${(50 - x * z * 100).toFixed(2)}%`;
    inner.style.top = `${(50 - (y * z * 100) / (ar * sq)).toFixed(2)}%`;
  }

  function setPic(c) {
    cropEl(picEl, c, ITEMS[at].ar);
  }

  function openPin(i) {
    const p = ITEMS[at].pins[i];
    if (!p) return;
    pinIdx = i;
    idle = 0;
    cardEl.classList.remove("shut");
    q("#ahClose").classList.remove("on");
    pinEls.forEach((b, k) => b.classList.toggle("on", k === i));
    descEl.style.opacity = "0";
    window.setTimeout(() => {
      q("#ahDh").textContent = p.l;
      descEl.textContent = p.d;
      tagEl.textContent = "Close-Up";
      descEl.style.opacity = "1";
    }, 150);
    setPic(p.z);
  }

  function closePin() {
    if (pinIdx < 0) return;
    pinIdx = -1;
    pinEls.forEach((b) => b.classList.remove("on"));
    const x = ITEMS[at];
    q("#ahDh").textContent = "Craft Note";
    descEl.textContent = x.d;
    tagEl.textContent = x.meta[0];
    setPic(x.crop);
  }

  function placePins() {
    const show = opt.pins && trans >= 0.85;
    ITEMS[at].pins.forEach((p, i) => {
      const b = pinEls[i];
      if (!b) return;
      const px = V.x + p.x * V.w;
      const py = V.y + p.y * V.h;
      const maxY = W <= 900 ? H - 210 : H - 72;
      const inside = px > 14 && px < W - 14 && py > 46 && py < maxY;
      b.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
      b.classList.toggle("off", !show || !inside);
    });

    const deg = Math.round(pan * 100);
    q("#ahDeg").textContent = `${deg > 0 ? "+" : ""}${deg}%`;
    turnEl.setAttribute("aria-valuenow", String(deg));
    q("#ahRule i").style.transform = `translateX(${(-pan * 36 - 150).toFixed(1)}px)`;
    turnEl.classList.toggle("far", Math.abs(pan) > 0.14 && !dragging && !spin);

    const me = q("#ahMe");
    const route = q("#ahRoute");
    if (me && route && STOPS[at]) {
      me.setAttribute("cx", String(STOPS[at][0]));
      me.setAttribute("cy", String(STOPS[at][1]));
    }
  }

  /* Populate thumbnails, grid, journey map */
  function thumbHtml(i, cls) {
    const it = ITEMS[i];
    return `<span class="ah-crop ${cls || ""}" data-th="${i}"><i style="background-image:url('${it.img}');--ar:${it.ar}"></i></span>`;
  }

  function refreshThumbs() {
    stage.querySelectorAll("[data-th]").forEach((el) => {
      const idx = Number(el.dataset.th);
      if (ITEMS[idx]) cropEl(el, ITEMS[idx].th, ITEMS[idx].ar);
    });
  }

  trackEl.innerHTML = ITEMS.map((x, i) => `<button type="button" data-go="${i}" aria-label="${x.t}">${thumbHtml(i)}</button>`).join("");
  dotsEl.innerHTML = ITEMS.map(() => "<i></i>").join("");
  gridEl.innerHTML = ITEMS.map((x, i) => `<button type="button" data-go="${i}">${thumbHtml(i)}<b>${x.t}</b><small>${x.meta[0]} · ${x.meta[2]}</small></button>`).join("");

  const MAP_LABELS = ["Kanyadaan", "Pre-Wed", "Haldi", "Mirror", "Mandap", "Step In", "Couture", "Mehndi", "Pheras", "BTS"];
  const stsEl = q("#ahSts");
  if (stsEl) {
    stsEl.innerHTML = ITEMS.map((x, i) => {
      const [sx, sy] = STOPS[i];
      const ty = i === 8 ? sy + 4 : i % 2 ? sy - 11 : sy + 16;
      const anchor = i === 8 ? "end" : i === 0 ? "start" : "middle";
      const tx = i === 8 ? sx - 10 : i === 0 ? sx - 6 : sx;
      const shortName = MAP_LABELS[i] || x.meta[0];
      return `<g class="st" data-go="${i}"><circle cx="${sx}" cy="${sy}" r="5.5"/><text x="${tx}" y="${ty}" text-anchor="${anchor}">${shortName}</text></g>`;
    }).join("");
  }

  /* Detail panel & navigation */
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("on");
    window.clearTimeout(toast.t);
    toast.t = window.setTimeout(() => toastEl.classList.remove("on"), 1900);
  }

  function stopTalk() {
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* ignore */
      }
    }
    cardEl.classList.remove("talk");
    q("#ahSnd").classList.remove("on");
  }

  function fill(instant) {
    const x = ITEMS[at];
    const apply = () => {
      q("#ahTi").textContent = x.t;
      q("#ahMk").textContent = x.by;
      q("#ahMeta").innerHTML = x.meta.map((m) => `<span>${m}</span>`).join("");
      q("#ahDh").textContent = "Craft Note";
      descEl.textContent = x.d;
      tagEl.textContent = x.meta[0];
      picI.style.backgroundImage = `url('${x.img}')`;
      setPic(x.crop);
      searchInput.placeholder = `Search frames (e.g. "${x.meta[0]}")`;
      const isFav = saved.has(at);
      q("#ahSave").classList.toggle("on", isFav);
      q("#ahSave span").textContent = isFav ? "Saved" : "Save";
      q("#ahNextBtn span").textContent = at === ITEMS.length - 1 ? "First frame" : "Next frame";
      txtEl.classList.remove("swap");
    };
    buildPins();
    if (instant) {
      apply();
    } else {
      txtEl.classList.add("swap");
      window.setTimeout(apply, 180);
    }
  }

  function updateMarks() {
    stage.querySelectorAll("[data-go]").forEach((el) => {
      el.classList.toggle("on", Number(el.dataset.go) === at);
    });
    dotsEl.querySelectorAll("i").forEach((d, i) => d.classList.toggle("on", i === at));
    const offset = clamp(at - 1, 0, Math.max(0, ITEMS.length - 3));
    trackEl.style.transform = `translateX(calc(${-offset} * (100% + 6px) / 3))`;
    q("#ahHome").classList.toggle("on", at === 0 && !openPop);
  }

  function go(nextIdx) {
    const target = ((nextIdx % ITEMS.length) + ITEMS.length) % ITEMS.length;
    if (target === at) return;
    closePin();
    stopTalk();
    prevAt = at;
    at = target;
    trans = reduce ? 1 : 0;
    pan = 0;
    vel = 0;
    spin = null;
    dirty = true;
    fill(false);
    updateMarks();
  }

  /* Saved favorites + WhatsApp share */
  function savedUI() {
    cntEl.textContent = String(saved.size);
    cntEl.classList.toggle("on", saved.size > 0);
    if (!saved.size) {
      listEl.innerHTML = "<p>No favourite frames saved yet. Tap Save on any look you love.</p>";
      waSavedBtn.hidden = true;
      return;
    }
    const ids = [...saved];
    listEl.innerHTML = ids
      .map((i) => `<button type="button" data-go="${i}">${thumbHtml(i, "ah-th")}<span><b>${ITEMS[i].t}</b><small>${ITEMS[i].by}</small></span></button>`)
      .join("");
    const names = ids.map((i, n) => `${n + 1}. ${ITEMS[i].t} (${ITEMS[i].meta[0]})`).join("\n");
    const msg = `Hi ClickAstra! I loved these frames from your Wedding Exhibition Hall:\n\n${names}\n\nPlease share availability & package details.`;
    waSavedBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
    waSavedBtn.hidden = false;
    refreshThumbs();
  }

  q("#ahSave").addEventListener("click", () => {
    const adding = !saved.has(at);
    if (adding) saved.add(at);
    else saved.delete(at);
    persistSaved();
    q("#ahSave").classList.toggle("on", adding);
    q("#ahSave span").textContent = adding ? "Saved" : "Save";
    savedUI();
    toast(adding ? "Saved to your wedding shortlist" : "Removed from shortlist");
  });

  /* Popovers & dock */
  function setPop(key) {
    openPop = openPop === key ? null : key;
    stage.querySelectorAll(".ah-pop").forEach((p) => p.classList.toggle("open", p.id === `ahPop-${openPop}`));
    stage.querySelectorAll("#ahDock [data-p]").forEach((b) => b.classList.toggle("on", b.dataset.p === openPop));
    q("#ahHelpBtn").classList.toggle("on", openPop === "help");
    updateMarks();
  }

  stage.querySelectorAll("#ahDock [data-p]").forEach((b) => b.addEventListener("click", () => setPop(b.dataset.p)));
  q("#ahHelpBtn").addEventListener("click", () => setPop("help"));
  q("#ahHome").addEventListener("click", () => {
    setPop(null);
    if (at !== 0) go(0);
    else centerPan();
  });
  q("#ahSearchBtn").addEventListener("click", () => {
    setPop(null);
    searchInput.focus();
  });
  q("#ahClose").addEventListener("click", () => {
    const shut = cardEl.classList.toggle("shut");
    q("#ahClose").classList.toggle("on", shut);
  });

  stage.querySelectorAll(".ah-sw").forEach((sw) => {
    sw.addEventListener("click", () => {
      const k = sw.dataset.k;
      const val = sw.getAttribute("aria-checked") !== "true";
      sw.setAttribute("aria-checked", String(val));
      opt[k] = val;
      idle = 9;
      dirty = true;
      if (k === "par" && !val) {
        stage.style.setProperty("--ah-mx", "0");
        stage.style.setProperty("--ah-my", "0");
      }
      placePins();
    });
  });

  q("#ahGlassRange").addEventListener("input", (e) => {
    stage.style.setProperty("--ah-g", String(Number(e.target.value) / 100));
  });

  /* Audio guide */
  q("#ahSnd").addEventListener("click", () => {
    if (cardEl.classList.contains("talk")) return stopTalk();
    if (!("speechSynthesis" in window)) return toast("Audio guide is unavailable on this browser");
    try {
      const u = new SpeechSynthesisUtterance(`${q("#ahTi").textContent}. ${descEl.textContent}`);
      u.rate = 0.96;
      u.onend = stopTalk;
      u.onerror = stopTalk;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
      cardEl.classList.add("talk");
      q("#ahSnd").classList.add("on");
    } catch {
      toast("Audio guide unavailable");
    }
  });

  /* Search */
  let hits = [];
  let sel = 0;
  function runSearch() {
    const term = searchInput.value.trim().toLowerCase();
    hits = ITEMS.map((_, i) => i).filter((i) => {
      if (!term) return true;
      const hay = `${ITEMS[i].t} ${ITEMS[i].by} ${ITEMS[i].meta.join(" ")} ${ITEMS[i].pins.map((p) => p.l).join(" ")}`.toLowerCase();
      return hay.includes(term);
    });
    sel = 0;
    if (!hits.length) {
      resEl.textContent = "";
      const empty = document.createElement("div");
      empty.className = "none";
      empty.textContent = `No wedding frames match "${term}".`;
      resEl.appendChild(empty);
      return;
    }
    resEl.innerHTML = hits
      .map((i, k) => `<button type="button" data-go="${i}" class="${k ? "" : "on"}">${thumbHtml(i, "ah-th")}<span><b>${ITEMS[i].t}</b><small>${ITEMS[i].meta[0]} · ${ITEMS[i].meta[2]}</small></span></button>`)
      .join("");
    refreshThumbs();
  }

  searchInput.addEventListener("focus", () => {
    runSearch();
    searchWrap.classList.add("open");
  });
  searchInput.addEventListener("input", runSearch);
  searchInput.addEventListener("blur", () => window.setTimeout(() => searchWrap.classList.remove("open"), 170));
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!hits.length) return;
      sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length;
      [...resEl.children].forEach((b, k) => b.classList.toggle("on", k === sel));
    } else if (e.key === "Escape") {
      searchInput.blur();
    }
    e.stopPropagation();
  });
  searchWrap.addEventListener("submit", (e) => {
    e.preventDefault();
    if (hits.length) {
      go(hits[sel]);
      searchInput.value = "";
      searchInput.blur();
    }
  });

  /* Click delegates inside stage */
  stage.addEventListener("click", (e) => {
    const goEl = e.target.closest("[data-go]");
    if (goEl) {
      go(Number(goEl.dataset.go));
      setPop(null);
      return;
    }
    if (openPop && !e.target.closest(".ah-pop, #ahDock, #ahHelpBtn")) setPop(null);
  });

  q("#ahPrev").addEventListener("click", () => go(at - 1));
  q("#ahNext").addEventListener("click", () => go(at + 1));
  q("#ahNextBtn").addEventListener("click", () => go(at + 1));

  /* Pointer panning & ruler */
  function centerPan() {
    vel = 0;
    spin = { a: pan, b: 0, f: 0, dur: 0.42 };
  }
  q("#ahFront").addEventListener("click", (e) => {
    e.stopPropagation();
    centerPan();
  });

  function startPan(e, el, scale) {
    dragging = true;
    spin = null;
    vel = 0;
    dragX = e.clientX;
    dragT = performance.now();
    dragScale = scale;
    idle = 0;
    el.setPointerCapture(e.pointerId);
    cvEl.classList.add("drag");
    hintEl.classList.add("off");
    setPop(null);
  }

  function movePan(e) {
    if (!dragging) return;
    const dx = e.clientX - dragX;
    const now = performance.now();
    const dp = -dx / dragScale;
    pan = clamp(pan + dp, -1, 1);
    vel = mix(vel, dp / Math.max(0.004, (now - dragT) / 1000), 0.5);
    dragX = e.clientX;
    dragT = now;
    dirty = true;
  }

  function endPan() {
    if (!dragging) return;
    dragging = false;
    cvEl.classList.remove("drag");
    if (performance.now() - dragT > 90) vel = 0;
    vel = clamp(vel, -2.2, 2.2);
    idle = 0;
  }

  cvEl.addEventListener("pointerdown", (e) => {
    if (pinIdx >= 0) closePin();
    startPan(e, cvEl, Math.max(180, W * 0.36));
  });
  cvEl.addEventListener("pointermove", movePan);
  cvEl.addEventListener("pointerup", endPan);
  cvEl.addEventListener("pointercancel", endPan);

  turnEl.addEventListener("pointerdown", (e) => {
    if (e.target.id === "ahFront") return;
    startPan(e, turnEl, 110);
  });
  turnEl.addEventListener("pointermove", movePan);
  turnEl.addEventListener("pointerup", endPan);
  turnEl.addEventListener("pointercancel", endPan);
  turnEl.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      e.stopPropagation();
      pan = clamp(pan + (e.key === "ArrowRight" ? 0.08 : -0.08), -1, 1);
      dirty = true;
    }
  });

  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const r = stage.getBoundingClientRect();
    mx0 = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
    my0 = ((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1;
  });

  /* Loupe hover on detail thumbnail */
  picEl.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const r = picEl.getBoundingClientRect();
    const c = pinIdx >= 0 ? ITEMS[at].pins[pinIdx].z : ITEMS[at].crop;
    const z = c[2] * 1.48;
    const u = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
    const v = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
    picI.style.transitionDuration = "0.18s";
    setPic([clamp(c[0] + u / c[2] * 0.72, 0.05, 0.95), clamp(c[1] + v / c[2] * 0.72, 0.05, 0.95), z]);
  });
  picEl.addEventListener("pointerleave", () => {
    picI.style.transitionDuration = "";
    setPic(pinIdx >= 0 ? ITEMS[at].pins[pinIdx].z : ITEMS[at].crop);
  });

  /* Draggable desktop floating panels (double-click resets) */
  function makeMovable(handle, panel) {
    if (!handle || !panel) return;
    let origin = null;
    handle.addEventListener("pointerdown", (e) => {
      if (window.innerWidth <= 900) return;
      origin = { x: e.clientX - (panel._x || 0), y: e.clientY - (panel._y || 0) };
      handle.setPointerCapture(e.pointerId);
      panel.classList.add("moving");
      e.preventDefault();
    });
    handle.addEventListener("pointermove", (e) => {
      if (!origin) return;
      panel._x = e.clientX - origin.x;
      panel._y = e.clientY - origin.y;
      panel.style.setProperty("--dx", `${panel._x}px`);
      panel.style.setProperty("--dy", `${panel._y}px`);
    });
    const done = () => {
      origin = null;
      panel.classList.remove("moving");
    };
    handle.addEventListener("pointerup", done);
    handle.addEventListener("pointercancel", done);
    handle.addEventListener("dblclick", () => {
      panel._x = 0;
      panel._y = 0;
      panel.style.setProperty("--dx", "0px");
      panel.style.setProperty("--dy", "0px");
    });
  }
  makeMovable(q("#ahMove"), cardEl);
  makeMovable(q("#ahMoreHead"), q("#ahMore"));

  /* Scoped keyboard navigation (never hijacks inputs or main page when unfocused) */
  stage.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(at + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(at - 1);
    } else if (e.key === "/") {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === "g" || e.key === "G") {
      setPop("gal");
    } else if (e.key === "m" || e.key === "M") {
      setPop("map");
    } else if (e.key === "Escape") {
      setPop(null);
      closePin();
      stopTalk();
    }
  });

  /* Animation loop (pauses cleanly off-screen) */
  let lastT = null;
  function step(dt) {
    tmx += (mx0 - tmx) * Math.min(1, dt * 6);
    tmy += (my0 - tmy) * Math.min(1, dt * 6);
    if (Math.abs(tmx - mx) + Math.abs(tmy - my) > 0.0005) {
      mx = tmx;
      my = tmy;
      dirty = true;
      if (opt.par) {
        stage.style.setProperty("--ah-mx", mx.toFixed(4));
        stage.style.setProperty("--ah-my", my.toFixed(4));
      }
    }
    if (trans < 1) {
      trans = Math.min(1, trans + dt * 2.2);
      dirty = true;
    }
    if (spin) {
      spin.f += dt / spin.dur;
      const e = 1 - Math.pow(1 - clamp(spin.f), 3);
      pan = mix(spin.a, spin.b, e);
      dirty = true;
      if (spin.f >= 1) {
        pan = spin.b;
        spin = null;
      }
    } else if (!dragging && Math.abs(vel) > 0.003) {
      pan = clamp(pan + vel * dt, -1, 1);
      if (Math.abs(pan) === 1) vel = 0;
      else vel *= Math.pow(0.05, dt);
      dirty = true;
    } else if (opt.auto && !dragging && pinIdx < 0 && !reduce) {
      idle += dt;
      if (idle > 2.2) {
        pan = Math.sin(idle * 0.45) * 0.65;
        dirty = true;
      }
    }
  }

  function frame(now) {
    rafId = null;
    if (!inView) return;
    const dt = lastT === null ? 0.016 : Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    step(dt);
    if (dirty) {
      dirty = false;
      draw();
      placePins();
    }
    rafId = window.requestAnimationFrame(frame);
  }

  function startLoop() {
    if (rafId !== null || !inView) return;
    lastT = null;
    rafId = window.requestAnimationFrame(frame);
  }

  function stopLoop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  let rTimer = null;
  window.addEventListener("resize", () => {
    window.clearTimeout(rTimer);
    rTimer = window.setTimeout(() => {
      size();
      refreshThumbs();
      setPic(pinIdx >= 0 ? ITEMS[at].pins[pinIdx].z : ITEMS[at].crop);
      placePins();
    }, 100);
  });

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((e) => e.isIntersecting);
        if (inView) startLoop();
        else stopLoop();
      },
      { rootMargin: "120px 0px" }
    );
    io.observe(stage);
  } else {
    inView = true;
    startLoop();
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopLoop();
    else if (inView) startLoop();
  });

  size();
  refreshThumbs();
  savedUI();
  fill(true);
  updateMarks();
  window.setTimeout(() => hintEl.classList.add("off"), 6500);
})();
