/* ==========================================================================
   ClickAstra Studio & Films — Lanterna-Style Package Spotlight
   Interactive showcase for the 3 flagship packages:
     - Premium (₹75,000/-, MRP ₹85,000/-, Save ₹10,000)
     - Elite (₹95,000/-, MRP ₹1,05,000/-, Save ₹10,000)
     - Super Elite (₹1,20,000/-, MRP ₹1,40,000/-, Save ₹20,000)
   Features: Tap-to-illuminate shelf + 3 Light Tone Swatches + Smooth Dimmer
   + real deliverables accordions + booking modal prefill.
   Zero external images, zero hash hijacking, zero blocking dialogs.
   ========================================================================== */

(() => {
  const root = document.getElementById("pkgSpotlight");
  if (!root) return;

  const PACKAGES = [
    {
      id: "premium",
      targetCardId: "pkg-premium",
      cat: "Most Popular",
      name: "Premium",
      bookingValue: "Premium Wedding Package (₹75,000)",
      price: "₹75,000/-",
      mrp: "₹85,000/-",
      save: "Save ₹10,000",
      img: "./assets/bridal-mirror.jpg",
      objPos: "45% 42%",
      alt: "Indian bride editorial mirror reflection for Premium wedding package",
      desc: "Our most-booked collection balancing candid storytelling, 4K teaser & highlight film, drone aerials, 2 Instagram Reels, and a 45-sheet luxury leather-box album across Haldi, Mehndi & Wedding.",
      services: [
        "Photography + Videography",
        "Candid Shoot",
        "Cinematic Shoot",
        "Minibook + Table Calendar",
        "Video Film within 64GB Pendrive",
        "Drone Shoot",
        "2 Instagram Reels",
        "45 Sheet Album & Design + Printing",
        "Luxury Album with Leather Box",
        "4K Video Film (Teaser + Highlight)",
        "50 Edited Pics for Social Media"
      ],
      gifts: [
        "20×30 Couple Photo Frame",
        "Pillow + Mug"
      ]
    },
    {
      id: "elite",
      targetCardId: "pkg-elite",
      cat: "Flagship",
      name: "Elite",
      bookingValue: "Elite Wedding Package (₹95,000)",
      price: "₹95,000/-",
      mrp: "₹1,05,000/-",
      save: "Save ₹10,000",
      img: "./assets/kanyadaan-ritual.jpg",
      objPos: "48% 50%",
      alt: "Sacred Kanyadaan wedding ritual for Elite flagship package",
      desc: "Stepping into grand wedding production with multi-cam cinema, drone coverage, 3 Instagram Reels, a 60-sheet heirloom album, 4K highlight film, plus LED Wall screen & crane setup.",
      services: [
        "Photography + Videography",
        "Candid Shoot",
        "Cinematic Shoot",
        "Drone Shoot",
        "Minibook + Table Calendar",
        "Video Film within 64GB Pendrive",
        "3 Instagram Reels",
        "60 Sheet Album & Design + Printing",
        "4K Video Film (Teaser + Highlight)",
        "LED Wall (Screen) + Crane"
      ],
      gifts: [
        "20×30 Couple Photo Frame",
        "Pillow + Mug",
        "Invitation Card + Video"
      ]
    },
    {
      id: "super-elite",
      targetCardId: "pkg-super-elite",
      cat: "Grand Cinema",
      name: "Super Elite",
      bookingValue: "Super Elite Wedding Package (₹1,20,000)",
      price: "₹1,20,000/-",
      mrp: "₹1,40,000/-",
      save: "Save ₹20,000",
      img: "./assets/hero-wedding.jpg",
      objPos: "64% 40%",
      alt: "Royal heritage pre-wedding couple frame for Super Elite cinema package",
      desc: "Our ultimate cinematic experience — full Haldi, Mehndi & Wedding crew with LED Wall + crane, drone, 4K teaser & highlight film, 60-sheet album, and 5 Instagram Reels crafted for viral reach.",
      services: [
        "Photography + Videography",
        "Candid Shoot",
        "Cinematic Shoot",
        "Drone Shoot",
        "Minibook + Table Calendar",
        "Video Film within 64GB Pendrive",
        "5 Instagram Reels",
        "60 Sheet Album & Design + Printing",
        "4K Video Film (Teaser + Highlight)",
        "LED Wall (Screen) + Crane"
      ],
      gifts: [
        "20×30 Couple Photo Frame",
        "Pillow + Mug",
        "Invitation Card + Video"
      ]
    }
  ];

  const TONES = [
    { name: "Champagne Gold", hex: "#F2B260", filterHue: "sepia(0.18)" },
    { name: "Candle Amber", hex: "#FFCF7A", filterHue: "sepia(0.28)" },
    { name: "Moon White", hex: "#DDE6FF", filterHue: "saturate(0.86)" }
  ];

  const q = (sel) => root.querySelector(sel);
  const qa = (sel) => Array.from(root.querySelectorAll(sel));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isHorizSlider = () => window.innerWidth <= 920;

  const shelfView = q("#psShelfView");
  const labView = q("#psLabView");
  const sliderEl = q("#psSlider");
  const fillEl = q("#psFill");
  const knobEl = q("#psKnob");
  const pctEl = q("#psPct");
  const haloEl = q("#psLabHalo");
  const glazeEl = q("#psLabGlaze");
  const labImg = q("#psLabImg");
  const labBadge = q("#psLabBadge");
  const toneNameEl = q("#psToneName");

  const state = {
    activeIdx: 1, // Elite starts featured in center
    toneIdx: 0,
    target: 0.72,
    shown: 0.72,
    raf: 0,
    last: 0
  };

  /* View 1: Tap-to-illuminate shelf (center Elite starts lit so visitors immediately notice the glow!) */
  const shelfItems = qa(".ps-item");
  shelfItems.forEach((item, idx) => {
    const lanternBtn = item.querySelector(".ps-lantern");
    const tip = item.querySelector(".ps-tip");
    if (lanternBtn) {
      lanternBtn.addEventListener("click", () => {
        const lit = item.classList.toggle("is-lit");
        lanternBtn.setAttribute("aria-pressed", String(lit));
        if (tip) tip.textContent = lit ? "Tap to dim · or inspect below" : "Tap to illuminate";
      });
    }
    item.querySelectorAll("[data-ps-open]").forEach((btn) => {
      btn.addEventListener("click", () => openLab(idx));
    });
  });

  const heroInspectBtn = q("#psHeroInspect");
  if (heroInspectBtn) {
    heroInspectBtn.addEventListener("click", () => openLab(state.activeIdx));
  }

  /* View 2: Package switcher & back button */
  const backBtn = q("#psBack");
  if (backBtn) {
    backBtn.addEventListener("click", () => {
      labView.classList.remove("is-on");
      shelfView.classList.add("is-on");
    });
  }

  qa(".ps-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const idx = Number(tab.dataset.idx);
      if (!Number.isNaN(idx)) renderPackage(idx);
    });
  });

  function renderPackage(idx) {
    state.activeIdx = idx;
    const pkg = PACKAGES[idx];
    if (!pkg) return;

    qa(".ps-tab").forEach((t, i) => t.classList.toggle("is-on", i === idx));
    labImg.src = pkg.img;
    labImg.style.objectPosition = pkg.objPos || "50% 45%";
    labImg.alt = pkg.alt;
    q("#psInfoCat").textContent = `${pkg.cat} · Haldi · Mehndi · Wedding`;
    q("#psInfoName").textContent = pkg.name;
    q("#psInfoPrice").textContent = pkg.price;
    q("#psInfoMrp").textContent = pkg.mrp;
    q("#psInfoSave").textContent = pkg.save;
    q("#psInfoDesc").textContent = pkg.desc;
    q("#psBookBtn").textContent = `Book ${pkg.name} — ${pkg.price}`;
    q("#psBookBtn").dataset.targetCard = pkg.targetCardId;
    q("#psBookBtn").dataset.bookingValue = pkg.bookingValue;

    const svcList = q("#psServicesList");
    svcList.textContent = "";
    pkg.services.forEach((s) => {
      const li = document.createElement("li");
      li.textContent = s;
      svcList.appendChild(li);
    });

    const giftList = q("#psGiftsList");
    giftList.textContent = "";
    pkg.gifts.forEach((g) => {
      const li = document.createElement("li");
      li.textContent = g;
      giftList.appendChild(li);
    });
  }

  function openLab(idx) {
    renderPackage(idx);
    shelfView.classList.remove("is-on");
    labView.classList.add("is-on");
    setTarget(0.76);
    kick();
  }

  /* Booking CTA triggers the existing site booking modal pre-filled cleanly */
  const bookBtn = q("#psBookBtn");
  if (bookBtn) {
    bookBtn.addEventListener("click", () => {
      const cardId = bookBtn.dataset.targetCard;
      const cardCta = cardId ? document.querySelector(`#${cardId} .package-cta`) : null;
      if (cardCta) {
        cardCta.click();
        return;
      }
      const fallback = document.querySelector("[data-open-book]");
      if (fallback) fallback.click();
    });
  }

  /* Accordions */
  qa(".ps-acc-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const panel = document.getElementById(btn.getAttribute("aria-controls"));
      const expanded = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!expanded));
      if (panel) panel.hidden = expanded;
    });
  });

  /* Tone swatches */
  qa(".ps-sw").forEach((sw) => {
    sw.addEventListener("click", () => {
      const t = Number(sw.dataset.t);
      if (Number.isNaN(t) || !TONES[t]) return;
      state.toneIdx = t;
      qa(".ps-sw").forEach((el) => el.classList.toggle("sel", Number(el.dataset.t) === t));
      root.style.setProperty("--ps-tone", TONES[t].hex);
      if (toneNameEl) toneNameEl.textContent = TONES[t].name;
      applyLighting();
    });
  });

  /* Vertical (desktop) / horizontal (mobile) dimmer slider */
  function syncSliderVisual() {
    const pct = Math.round(state.target * 100);
    sliderEl.setAttribute("aria-valuenow", String(pct));
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (isHorizSlider()) {
      fillEl.style.width = `${pct}%`;
      fillEl.style.height = "3px";
      knobEl.style.left = `${pct}%`;
      knobEl.style.bottom = "auto";
    } else {
      fillEl.style.height = `${pct}%`;
      fillEl.style.width = "3px";
      knobEl.style.bottom = `${pct}%`;
      knobEl.style.left = "50%";
    }
  }

  function setTarget(val) {
    state.target = Math.min(1, Math.max(0, val));
    syncSliderVisual();
    kick();
  }

  function applyLighting() {
    const p = state.shown;
    const tone = TONES[state.toneIdx];
    const bright = 0.28 + 0.88 * (p / (0.65 + 0.35 * p));
    const sat = 0.35 + 0.8 * p;
    haloEl.style.opacity = (0.04 + p * p * 0.96).toFixed(3);
    glazeEl.style.opacity = (p * p * 0.86).toFixed(3);
    labImg.style.filter = `brightness(${bright.toFixed(3)}) saturate(${sat.toFixed(3)}) contrast(1.04) ${tone.filterHue}`;
    if (labBadge) {
      labBadge.textContent = `${tone.name} · ${Math.round(p * 100)}%`;
    }
  }

  function kick() {
    if (state.raf) return;
    state.last = performance.now();
    state.raf = window.requestAnimationFrame(tick);
  }

  function tick(now) {
    const dt = Math.min(64, now - state.last);
    state.last = now;
    if (reduce) {
      state.shown = state.target;
    } else {
      state.shown += (state.target - state.shown) * (1 - Math.pow(0.75, dt / 16.67));
      if (Math.abs(state.target - state.shown) < 0.002) state.shown = state.target;
    }
    applyLighting();
    if (state.shown !== state.target) state.raf = window.requestAnimationFrame(tick);
    else state.raf = 0;
  }

  const pointerToVal = (e) => {
    const r = sliderEl.getBoundingClientRect();
    if (isHorizSlider()) return (e.clientX - r.left) / Math.max(1, r.width);
    return (r.bottom - e.clientY) / Math.max(1, r.height);
  };

  sliderEl.addEventListener("pointerdown", (e) => {
    sliderEl.setPointerCapture(e.pointerId);
    sliderEl.classList.add("drag");
    setTarget(pointerToVal(e));
  });
  sliderEl.addEventListener("pointermove", (e) => {
    if (sliderEl.classList.contains("drag")) setTarget(pointerToVal(e));
  });
  const endDrag = () => sliderEl.classList.remove("drag");
  sliderEl.addEventListener("pointerup", endDrag);
  sliderEl.addEventListener("pointercancel", endDrag);
  sliderEl.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowRight") {
      setTarget(state.target + 0.05);
      e.preventDefault();
    } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
      setTarget(state.target - 0.05);
      e.preventDefault();
    }
  });

  window.addEventListener("resize", syncSliderVisual);

  renderPackage(1);
  syncSliderVisual();
  applyLighting();
})();
