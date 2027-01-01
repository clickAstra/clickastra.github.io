/* ==========================================================================
   ClickAstra Studio & Films — Lanterna-Illuminated 3D Horizontal Stage Decks
   Turns Portfolio (#galleryGrid), Arsenal (.service-grid), Chapters (#stories),
   and Packages (#packagesGrid) into compact, swipeable 3D Illuminated Decks.
   Zero layout break; preserves Lightbox, Filter Bar & live Supabase sync.
   ========================================================================== */

(() => {
  const RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const instances = {};

  function wrapIndex(idx, len) {
    return len > 0 ? ((idx % len) + len) % len : 0;
  }

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  /**
   * Builds a 3D Horizontal Illuminated Stage around an existing container element.
   */
  function createDeck(opts) {
    const {
      key,
      track,
      itemSel,
      getItems,
      initialIndex = 0,
      captureSideClicks = true,
      allowExpandToggle = false,
      expandLabel = "View All",
      collapseLabel = "3D Stage",
      spreadDesktop = 0.58,
      spreadMobile = 0.54,
      minHeight = 280,
      tabs = null,
      rateStrip = null,
      onActiveChange = null
    } = opts;

    if (!track || track.dataset.dkInit === "1") return null;
    track.dataset.dkInit = "1";

    /* Build .dk-stage wrapper around track */
    const stage = document.createElement("div");
    stage.className = "dk-stage";
    stage.tabIndex = -1;

    const beam = document.createElement("div");
    beam.className = "dk-beam";
    beam.setAttribute("aria-hidden", "true");

    const halo = document.createElement("div");
    halo.className = "dk-halo";
    halo.setAttribute("aria-hidden", "true");

    track.parentNode.insertBefore(stage, track);
    if (tabs) stage.appendChild(tabs.el);
    stage.appendChild(beam);
    stage.appendChild(halo);
    stage.appendChild(track);
    track.classList.add("dk-track");
    if (key === "stories") track.classList.add("dk-track--stories");

    /* Bottom compact HUD (Prev / Dots / Counter / Next / Toggle) */
    const hud = document.createElement("div");
    hud.className = "dk-hud";
    hud.innerHTML = `
      <div class="dk-hud__nav">
        <button type="button" class="s3d-deck-nav dk-prev" aria-label="Previous item">&#8249;</button>
        <div class="dk-dots" role="tablist" aria-label="Choose item"></div>
        <span class="dk-counter">01 / 01</span>
        <button type="button" class="s3d-deck-nav dk-next" aria-label="Next item">&#8250;</button>
      </div>
      ${allowExpandToggle ? `<button type="button" class="s3d-deck-pill-txt dk-toggle">${expandLabel}</button>` : ""}
    `;
    stage.appendChild(hud);

    const prevBtn = hud.querySelector(".dk-prev");
    const nextBtn = hud.querySelector(".dk-next");
    const dotsWrap = hud.querySelector(".dk-dots");
    const counterEl = hud.querySelector(".dk-counter");
    const toggleBtn = hud.querySelector(".dk-toggle");

    let items = [];
    let current = 0;
    let expandedAll = false;
    let dragX = 0;
    let suppressNextClickUntil = 0;
    let ro = null;

    function resolveItems() {
      const list = getItems ? getItems(track) : Array.from(track.querySelectorAll(itemSel));
      items = list.filter((el) => !el.classList.contains("is-hidden"));
      Array.from(track.querySelectorAll(itemSel)).forEach((el) => {
        el.classList.add("dk-item", "is-visible");
        el.dataset.s3dDeckManaged = "1";
      });
    }

    function syncHeight() {
      if (expandedAll || !items.length) {
        track.style.height = "";
        return;
      }
      const active = items[wrapIndex(current, items.length)];
      if (!active) return;
      const topPad = active.classList.contains("package-card") ? 26 : 16;
      const h = Math.max(minHeight, active.offsetHeight + topPad + 14);
      track.style.height = `${Math.round(h)}px`;
    }

    function buildDots() {
      dotsWrap.innerHTML = "";
      items.forEach((_, idx) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "s3d-deck-pill";
        dot.setAttribute("aria-label", `Show item ${idx + 1}`);
        dot.addEventListener("click", () => goTo(idx));
        dotsWrap.appendChild(dot);
      });
    }

    function applyTransforms(dragFraction = 0) {
      const n = items.length;
      if (!n || expandedAll) return;

      const stageW = stage.clientWidth || window.innerWidth || 360;
      const active = items[wrapIndex(current, n)];
      const cardW = active ? active.offsetWidth || Math.min(stageW * 0.84, 420) : Math.min(stageW * 0.84, 420);
      const isNarrow = window.innerWidth < 760;
      const stepPx = Math.max(150, cardW * (isNarrow ? spreadMobile : spreadDesktop));

      items.forEach((el, idx) => {
        let d = idx - current - dragFraction;
        if (n > 2) {
          if (d > n / 2) d -= n;
          if (d < -n / 2) d += n;
        }
        const absD = Math.abs(d);
        const sign = d >= 0 ? 1 : -1;

        const isStories = key === "stories";
        const tx = isStories ? d * Math.min(stageW * 0.72, 620) : sign * Math.min(absD, 2.2) * stepPx;
        const ty = absD > 0.2 ? Math.min(18, absD * 9) : 0;
        const tz = 68 - Math.min(absD, 2.5) * 145;
        const ry = isStories ? -d * 18 : -sign * Math.min(absD * 22, 38);
        const sc = Math.max(0.62, 1 - Math.min(absD, 2.2) * 0.185);
        const op = absD > 2.25 ? 0 : absD > 1.35 ? 0.36 : absD > 0.35 ? 0.8 : 1;
        const vis = absD > 2.35 ? "hidden" : "visible";
        const zIdx = Math.round(30 - absD * 10);

        el.style.setProperty("--dk-x", `${tx.toFixed(1)}px`);
        el.style.setProperty("--dk-y", `${ty.toFixed(1)}px`);
        el.style.setProperty("--dk-z", `${tz.toFixed(1)}px`);
        el.style.setProperty("--dk-ry", `${ry.toFixed(2)}deg`);
        el.style.setProperty("--dk-rx", "0deg");
        el.style.setProperty("--dk-s", sc.toFixed(4));
        el.style.setProperty("--dk-o", op.toFixed(2));
        el.style.setProperty("--dk-vis", vis);
        el.style.setProperty("--dk-z-idx", String(zIdx));
        el.style.setProperty("--dk-pe", absD > 2.1 ? "none" : "auto");
        el.classList.toggle("is-center", idx === wrapIndex(current, n) && Math.abs(dragFraction) < 0.35);
      });
    }

    function updateMeta() {
      const n = items.length;
      if (!n) {
        counterEl.textContent = "00 / 00";
        return;
      }
      const cur = wrapIndex(current, n);
      counterEl.textContent = `${pad2(cur + 1)} / ${pad2(n)}`;
      Array.from(dotsWrap.children).forEach((d, i) => d.classList.toggle("is-active", i === cur));

      if (tabs?.buttons) {
        tabs.buttons.forEach((b, i) => {
          b.classList.toggle("is-active", i === cur);
          b.setAttribute("aria-selected", String(i === cur));
        });
      }

      if (rateStrip) {
        const chips = Array.from(rateStrip.querySelectorAll(".rate-chip"));
        chips.forEach((chip, i) => {
          chip.classList.toggle("is-active", i === cur);
        });
      }

      if (typeof onActiveChange === "function") {
        onActiveChange(cur, items[cur], items);
      }
    }

    function goTo(idx) {
      if (!items.length) return;
      current = wrapIndex(idx, items.length);
      applyTransforms(0);
      updateMeta();
      syncHeight();
    }

    function refresh(keepCurrentId) {
      resolveItems();
      if (!items.length) {
        track.style.height = "";
        updateMeta();
        return;
      }
      let nextIdx = typeof initialIndex === "function" ? initialIndex(items) : initialIndex;
      if (keepCurrentId) {
        const found = items.findIndex((el) => el.id === keepCurrentId);
        if (found >= 0) nextIdx = found;
      }
      current = wrapIndex(nextIdx, items.length);
      buildDots();
      applyTransforms(0);
      updateMeta();
      syncHeight();
      if (ro) items.forEach((el) => ro.observe(el));
    }

    /* Capture click on side wing cards -> center them first instead of firing lightbox / CTA */
    if (captureSideClicks) {
      track.addEventListener(
        "click",
        (e) => {
          if (expandedAll) return;
          if (performance.now() < suppressNextClickUntil) {
            e.preventDefault();
            e.stopImmediatePropagation();
            return;
          }
          const card = e.target.closest(itemSel);
          if (!card || !track.contains(card)) return;
          const idx = items.indexOf(card);
          if (idx >= 0 && idx !== current) {
            e.preventDefault();
            e.stopImmediatePropagation();
            goTo(idx);
          }
        },
        true
      );
    }

    /* Swipe & Drag Physics (strictly preserves vertical page scroll) */
    let swipe = null;
    track.addEventListener("pointerdown", (e) => {
      if (expandedAll || items.length < 2) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (e.target.closest("button, a, input, select, textarea")) return;
      swipe = {
        id: e.pointerId,
        sx: e.clientX,
        sy: e.clientY,
        active: false,
        aborted: false
      };
    });

    track.addEventListener("pointermove", (e) => {
      if (!swipe || swipe.id !== e.pointerId || swipe.aborted) return;
      const dx = e.clientX - swipe.sx;
      const dy = e.clientY - swipe.sy;
      if (!swipe.active) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
          swipe.aborted = true;
          return;
        }
        if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.15) {
          swipe.active = true;
          track.classList.add("is-dragging");
        }
        return;
      }
      const w = items[current]?.offsetWidth || 320;
      dragX = dx;
      applyTransforms(dx / Math.max(180, w * 0.65));
    });

    function finishSwipe(e) {
      if (!swipe || swipe.id !== e.pointerId) return;
      const wasActive = swipe.active;
      const dx = dragX;
      swipe = null;
      dragX = 0;
      track.classList.remove("is-dragging");
      if (!wasActive) return;
      suppressNextClickUntil = performance.now() + 220;
      if (Math.abs(dx) > 42) {
        goTo(current + (dx < 0 ? 1 : -1));
      } else {
        applyTransforms(0);
      }
    }

    track.addEventListener("pointerup", finishSwipe);
    track.addEventListener("pointercancel", finishSwipe);

    prevBtn?.addEventListener("click", () => goTo(current - 1));
    nextBtn?.addEventListener("click", () => goTo(current + 1));

    if (toggleBtn) {
      toggleBtn.classList.add("dk-toggle");
      toggleBtn.addEventListener("click", () => {
        expandedAll = !expandedAll;
        stage.classList.toggle("is-all", expandedAll);
        track.classList.toggle("dk-all", expandedAll);
        toggleBtn.textContent = expandedAll ? collapseLabel : expandLabel;
        toggleBtn.classList.toggle("is-active", expandedAll);
        if (expandedAll) {
          track.style.height = "";
          items.forEach((el) => {
            el.style.removeProperty("--dk-x");
            el.style.removeProperty("--dk-y");
            el.style.removeProperty("--dk-z");
            el.style.removeProperty("--dk-ry");
            el.style.removeProperty("--dk-rx");
            el.style.removeProperty("--dk-s");
            el.style.removeProperty("--dk-o");
            el.style.removeProperty("--dk-vis");
            el.style.removeProperty("--dk-z-idx");
            el.style.removeProperty("--dk-pe");
            el.classList.add("is-center");
          });
        } else {
          goTo(current);
        }
      });
    }

    /* Rate-strip sync for Packages */
    function bindRateStrip(stripEl) {
      if (!stripEl) return;
      stripEl.addEventListener("click", (e) => {
        const chip = e.target.closest(".rate-chip");
        if (!chip) return;
        e.preventDefault();
        const chips = Array.from(stripEl.querySelectorAll(".rate-chip"));
        const idx = chips.indexOf(chip);
        if (idx >= 0) {
          if (expandedAll) toggleBtn?.click();
          goTo(idx);
          stage.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "nearest" });
        }
      });
    }
    if (rateStrip) bindRateStrip(rateStrip);

    /* ResizeObserver keeps stage height synced cleanly across font load & resizes */
    if ("ResizeObserver" in window) {
      ro = new ResizeObserver(() => {
        if (!expandedAll) {
          applyTransforms(0);
          syncHeight();
        }
      });
      ro.observe(stage);
      items.forEach((el) => ro.observe(el));
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!expandedAll) {
          applyTransforms(0);
          syncHeight();
        }
      });
    }
    window.addEventListener("load", () => {
      applyTransforms(0);
      syncHeight();
    });

    const api = { goTo, refresh, bindRateStrip, stage, track };
    refresh();
    instances[key] = api;
    return api;
  }

  /* ------------------------------------------------------------------------
     1. Signature Archive (#portfolio -> #galleryGrid)
     ------------------------------------------------------------------------ */
  const galleryGrid = document.getElementById("galleryGrid");
  if (galleryGrid) {
    const deck = createDeck({
      key: "portfolio",
      track: galleryGrid,
      itemSel: ".gallery-card",
      allowExpandToggle: true,
      expandLabel: "Grid View",
      collapseLabel: "3D Stage",
      spreadDesktop: 0.62,
      spreadMobile: 0.56,
      minHeight: 270
    });

    const filterBtns = document.querySelectorAll(".filter-btn");
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        window.setTimeout(() => deck?.refresh(), 10);
      });
    });
  }

  /* ------------------------------------------------------------------------
     2. ClickAstra Arsenal (#experience -> .service-grid)
     ------------------------------------------------------------------------ */
  const serviceGrid = document.querySelector("#experience .service-grid");
  if (serviceGrid) {
    const cards = Array.from(serviceGrid.querySelectorAll(".service-card"));
    const tabBar = document.createElement("div");
    tabBar.className = "dk-tabs";
    tabBar.setAttribute("role", "tablist");
    tabBar.setAttribute("aria-label", "Choose ClickAstra capability");
    const SHORT_LABELS = ["01 Cinema Films", "02 Candid Stills", "03 Pre-Wedding", "04 Albums & Drone"];
    const buttons = cards.map((card, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "s3d-tab-btn" + (i === 0 ? " is-active" : "");
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(i === 0));
      const label = SHORT_LABELS[i] || `0${i + 1}`;
      const [num, ...rest] = label.split(" ");
      b.innerHTML = `<em>${num}</em><span>${rest.join(" ")}</span>`;
      tabBar.appendChild(b);
      return b;
    });

    const deck = createDeck({
      key: "experience",
      track: serviceGrid,
      itemSel: ".service-card",
      spreadDesktop: 0.62,
      spreadMobile: 0.55,
      minHeight: 276,
      tabs: { el: tabBar, buttons }
    });
    buttons.forEach((b, i) => b.addEventListener("click", () => deck?.goTo(i)));
  }

  /* ------------------------------------------------------------------------
     3. Signature Chapters (#stories -> .chapter cards)
     ------------------------------------------------------------------------ */
  const storiesContainer = document.querySelector("#stories .container");
  const chapters = storiesContainer ? Array.from(storiesContainer.querySelectorAll(":scope > .chapter")) : [];
  if (storiesContainer && chapters.length >= 2) {
    const storiesTrack = document.createElement("div");
    storiesContainer.appendChild(storiesTrack);
    chapters.forEach((ch) => storiesTrack.appendChild(ch));

    const tabBar = document.createElement("div");
    tabBar.className = "dk-tabs";
    tabBar.setAttribute("role", "tablist");
    tabBar.setAttribute("aria-label", "Choose Wedding Chapter");
    const CH_LABELS = ["Chapter 01 Pre-Wedding", "Chapter 02 Sacred Night"];
    const buttons = chapters.map((_, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "s3d-tab-btn" + (i === 0 ? " is-active" : "");
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(i === 0));
      const parts = (CH_LABELS[i] || `Chapter 0${i + 1}`).split(" ");
      b.innerHTML = `<em>${parts.slice(0, 2).join(" ")}</em><span>${parts.slice(2).join(" ")}</span>`;
      tabBar.appendChild(b);
      return b;
    });

    const deck = createDeck({
      key: "stories",
      track: storiesTrack,
      itemSel: ".chapter",
      spreadDesktop: 0.72,
      spreadMobile: 0.72,
      minHeight: 340,
      captureSideClicks: false,
      tabs: { el: tabBar, buttons }
    });
    buttons.forEach((b, i) => b.addEventListener("click", () => deck?.goTo(i)));
  }

  /* ------------------------------------------------------------------------
     4. Official Wedding Packages (#packagesGrid + #rateStrip)
     ------------------------------------------------------------------------ */
  const packagesGrid = document.getElementById("packagesGrid");
  const rateStrip = document.getElementById("rateStrip");
  if (packagesGrid) {
    createDeck({
      key: "packages",
      track: packagesGrid,
      itemSel: ".package-card",
      allowExpandToggle: true,
      expandLabel: "Compare All",
      collapseLabel: "3D Deck",
      spreadDesktop: 0.58,
      spreadMobile: 0.54,
      minHeight: 490,
      rateStrip,
      initialIndex: (items) => {
        const feat = items.findIndex((c) => c.classList.contains("package-card--featured"));
        return feat >= 0 ? feat : 0;
      }
    });
  }

  /* Global refresh hook (called by app.js after live Supabase package sync) */
  window.ClickAstraDecks = {
    refreshPackages() {
      const pkgDeck = instances.packages;
      if (!pkgDeck) return;
      pkgDeck.refresh();
    }
  };
})();
