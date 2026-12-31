/* ==========================================================================
   ClickAstra Studio & Films — Site-Wide 3D Tilt, Glare & Scroll Depth Engine
   - Zero WebGL overhead (pure GPU-composited CSS custom properties)
   - Desktop: smooth pointer-tracked perspective tilt + champagne specular glare
   - Mobile/Touch: gentle scroll-linked 3D tilt wave across visible cards
   - MutationObserver: auto-enhances dynamically rendered Supabase/Portal cards
   - Strictly respects prefers-reduced-motion and skips forms/modals
   ========================================================================== */

(() => {
  const RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CAN_HOVER = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const CARD_RULES = [
    { sel: ".gallery-card", max: 6.5, lift: 18, preserve: false },
    { sel: ".service-card", max: 7.0, lift: 20, preserve: true },
    { sel: ".chapter__media", max: 5.5, lift: 16, preserve: false },
    { sel: ".package-card", max: 5.0, lift: 18, preserve: true },
    { sel: ".about-media", max: 5.5, lift: 14, preserve: true },
    { sel: ".process-step", max: 6.5, lift: 14, preserve: true },
    { sel: ".contact-card", max: 4.5, lift: 12, preserve: true },
    { sel: ".booking-panel", max: 2.2, lift: 8, preserve: true },
    { sel: ".auth-card", max: 2.2, lift: 8, preserve: true },
    { sel: ".kpi-card", max: 5.5, lift: 14, preserve: true },
    { sel: ".panel-card", max: 1.8, lift: 6, preserve: true },
    { sel: ".pkg-mgr-card", max: 4.0, lift: 12, preserve: true },
    { sel: ".booking-item", max: 3.0, lift: 10, preserve: true }
  ];

  const tracked = [];

  function enhanceCard(el, rule) {
    if (!el || el.dataset.s3dInit === "1") return;
    if (el.closest(".modal, .rp-modal, #ahStage, #pkgSpotlight")) return;
    el.dataset.s3dInit = "1";
    el.classList.add("s3d-card", "is-settled");
    if (rule.preserve) el.classList.add("s3d-depth");

    if (!el.querySelector(":scope > .s3d-glare")) {
      const glare = document.createElement("span");
      glare.className = "s3d-glare";
      glare.setAttribute("aria-hidden", "true");
      el.appendChild(glare);
    }

    if (RM) return;

    tracked.push({ el, rule });

    if (!CAN_HOVER) return;

    let leaveTimer = null;

    el.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      if (el.classList.contains("reveal") && !el.classList.contains("is-visible")) return;
      window.clearTimeout(leaveTimer);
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
      const rx = (-cy * rule.max).toFixed(2);
      const ry = (cx * rule.max).toFixed(2);

      el.style.setProperty("--tilt-x", `${rx}deg`);
      el.style.setProperty("--tilt-y", `${ry}deg`);
      el.style.setProperty("--tilt-z", `${rule.lift}px`);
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
      leaveTimer = window.setTimeout(() => {
        el.style.removeProperty("--glare-x");
        el.style.removeProperty("--glare-y");
      }, 400);
    });
  }

  function scan(root = document) {
    CARD_RULES.forEach((rule) => {
      root.querySelectorAll(rule.sel).forEach((el) => enhanceCard(el, rule));
    });
  }

  /* Subtle scroll-linked 3D perspective tilt (especially noticeable on mobile!) */
  let scrollRaf = 0;
  function updateScrollDepth() {
    scrollRaf = 0;
    if (RM || !tracked.length) return;
    const vh = window.innerHeight || 1;
    const maxAngle = CAN_HOVER ? 1.8 : 3.2;

    for (let i = 0; i < tracked.length; i++) {
      const { el, rule } = tracked[i];
      if (!el.isConnected || el.classList.contains("is-tilting")) continue;
      if (el.classList.contains("reveal") && !el.classList.contains("is-visible")) continue;
      if (rule.max <= 2.5) continue; // Keep forms/panels rock-steady while scrolling

      const rect = el.getBoundingClientRect();
      if (rect.bottom < -40 || rect.top > vh + 40) continue;

      const center = rect.top + rect.height * 0.5;
      const norm = Math.max(-1, Math.min(1, (center - vh * 0.5) / (vh * 0.65)));
      const angle = (norm * maxAngle).toFixed(2);
      const liftY = (norm * (CAN_HOVER ? 4 : 6)).toFixed(1);

      el.style.setProperty("--scroll-rx", `${angle}deg`);
      el.style.setProperty("--scroll-y", `${liftY}px`);
    }
  }

  function onScroll() {
    if (scrollRaf) return;
    scrollRaf = window.requestAnimationFrame(updateScrollDepth);
  }

  scan(document);

  if (!RM) {
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    window.setTimeout(updateScrollDepth, 250);
  }

  /* Auto-enhance dynamically injected cards (Supabase packages, bookings, KPIs) */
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
          if (n.classList && n.classList.contains("s3d-glare")) continue;
          if (n.closest && n.closest("#ghStage, #ahStage, #pkgSpotlight, .rp-modal")) continue;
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
        onScroll();
      }, 80);
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }
})();
