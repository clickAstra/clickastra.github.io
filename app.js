/* ==========================================================================
   ClickAstra — Interactive Experience Script
   Zero external dependencies, zero blocking browser dialogs.
   ========================================================================== */

(() => {
  const WHATSAPP_NUMBER = "917651841247";

  /* ---------- Toast Notification ---------- */
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 2400);
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const helper = document.createElement("textarea");
        helper.value = text;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        document.body.removeChild(helper);
      }
      showToast(successMsg);
    } catch {
      showToast("Copy unavailable — long-press to copy.");
    }
  }

  /* ---------- Header Scroll State & Progress Rail ---------- */
  const siteHeader = document.getElementById("siteHeader");
  const scrollProgress = document.getElementById("scrollProgress");

  function onScroll() {
    const scrollY = window.scrollY || window.pageYOffset;
    if (siteHeader) {
      siteHeader.classList.toggle("is-scrolled", scrollY > 36);
    }
    if (scrollProgress) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, (scrollY / docHeight) * 100) : 0;
      scrollProgress.style.width = `${pct.toFixed(1)}%`;
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile & Desktop Explore Drawer ---------- */
  const menuToggle = document.getElementById("menuToggle");
  const desktopExploreBtn = document.getElementById("desktopExploreBtn");
  const mobileDrawer = document.getElementById("mobileDrawer");

  function closeDrawer() {
    if (!mobileDrawer) return;
    if (menuToggle) menuToggle.setAttribute("aria-expanded", "false");
    if (desktopExploreBtn) desktopExploreBtn.setAttribute("aria-expanded", "false");
    mobileDrawer.hidden = true;
  }

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const expanded = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!expanded));
      if (desktopExploreBtn) desktopExploreBtn.setAttribute("aria-expanded", String(!expanded));
      mobileDrawer.hidden = expanded;
    });

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeDrawer);
    });
  }

  /* ---------- Subtle Golden Ember Particles (Hero Canvas) ---------- */
  const canvas = document.getElementById("emberCanvas");
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (canvas && !prefersReduced) {
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let particles = [];
    let animId = null;

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = width < 640 ? 22 : 42;
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.8 + 0.5,
        vy: -(Math.random() * 0.28 + 0.1),
        vx: (Math.random() - 0.5) * 0.2,
        a: Math.random() * 0.5 + 0.18,
        phase: Math.random() * Math.PI * 2
      }));
    }

    function drawEmbers() {
      ctx.clearRect(0, 0, width, height);
      const now = performance.now() * 0.001;
      for (const p of particles) {
        p.x += p.vx + Math.sin(now + p.phase) * 0.12;
        p.y += p.vy;
        if (p.y < -12) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        const twinkle = 0.65 + 0.35 * Math.sin(now * 2 + p.phase);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(236, 206, 138, ${(p.a * twinkle).toFixed(3)})`;
        ctx.fill();
      }
      animId = window.requestAnimationFrame(drawEmbers);
    }

    resizeCanvas();
    drawEmbers();
    window.addEventListener("resize", resizeCanvas);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && animId) {
        cancelAnimationFrame(animId);
        animId = null;
      } else if (!document.hidden && !animId) {
        drawEmbers();
      }
    });
  }

  /* ---------- Reveal on Scroll (Synced for 3D Scroll Scrubbing) ---------- */
  const revealEls = document.querySelectorAll(".reveal");
  function syncRevealsInView() {
    const thresholdY = (window.innerHeight || 800) * 0.96;
    revealEls.forEach((el) => {
      if (el.classList.contains("is-visible")) return;
      if (el.getBoundingClientRect().top <= thresholdY) {
        el.classList.add("is-visible");
      }
    });
  }

  if ("IntersectionObserver" in window && !prefersReduced) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.04, rootMargin: "40px 0px -12px 0px" }
    );
    revealEls.forEach((el) => observer.observe(el));
    window.addEventListener("scroll", syncRevealsInView, { passive: true });
    syncRevealsInView();
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- Portfolio Filtering & Category Cards (Works for Static + Live Uploaded Photos & Albums) ---------- */
  const filterButtons = document.querySelectorAll(".filter-btn");
  const catCards = Array.from(document.querySelectorAll(".cat-card[data-cat-jump]"));
  const galleryGrid = document.getElementById("galleryGrid");
  const albumsWrap = document.getElementById("portfolioAlbumsWrap");
  let activePortfolioFilter = "all";

  function getGalleryCards() {
    return galleryGrid ? Array.from(galleryGrid.querySelectorAll(".gallery-card")) : [];
  }

  function applyPortfolioFilter(filter) {
    activePortfolioFilter = filter || "all";
    filterButtons.forEach((b) => {
      const active = b.dataset.filter === activePortfolioFilter;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });
    catCards.forEach((c) => c.classList.toggle("is-active", c.dataset.catJump === activePortfolioFilter));

    const isAlbumView = activePortfolioFilter === "album";
    getGalleryCards().forEach((card) => {
      const cat = card.dataset.category || "";
      const match = !isAlbumView && (activePortfolioFilter === "all" || cat === activePortfolioFilter);
      card.classList.toggle("is-hidden", !match);
      if (match) card.classList.add("is-visible");
    });

    if (albumsWrap) {
      const hasAlbums = Boolean(albumsWrap.querySelector(".album-card"));
      albumsWrap.hidden = !hasAlbums || (activePortfolioFilter !== "all" && activePortfolioFilter !== "album");
    }
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!btn.dataset.filter) return;
      applyPortfolioFilter(btn.dataset.filter);
    });
  });

  catCards.forEach((card) => {
    card.addEventListener("click", () => {
      const cat = card.dataset.catJump;
      if (!cat) return;
      applyPortfolioFilter(cat);
      const target = cat === "album" ? (albumsWrap || galleryGrid) : galleryGrid;
      target?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  });

  /* ---------- Lightbox Viewer ---------- */
  const lightbox = document.getElementById("lightbox");
  const lbImage = document.getElementById("lbImage");
  const lbTag = document.getElementById("lbTag");
  const lbTitle = document.getElementById("lbTitle");
  const lbCounter = document.getElementById("lbCounter");
  const lbBookLink = document.getElementById("lbBookLink");
  const lbClose = document.getElementById("lbClose");
  const lbPrev = document.getElementById("lbPrev");
  const lbNext = document.getElementById("lbNext");

  let activeCards = [];
  let currentIndex = 0;

  function renderLightbox() {
    if (!activeCards.length) return;
    const card = activeCards[currentIndex];
    const img = card.querySelector("img");
    const tag = card.querySelector(".gallery-card__tag")?.textContent || "ClickAstra";
    const title = card.querySelector(".gallery-card__title")?.textContent || "Signature Frame";

    lbImage.src = img.currentSrc || img.src;
    lbImage.alt = img.alt;
    lbTag.textContent = tag;
    lbTitle.textContent = title;
    lbCounter.textContent = `${currentIndex + 1} / ${activeCards.length}`;

    if (lbBookLink) {
      lbBookLink.onclick = (e) => {
        e.preventDefault();
        closeLightbox();
        openBookModal({
          notes: `Interested in the "${title}" (${tag}) style from your portfolio.`
        });
      };
    }
  }

  function openLightbox(card) {
    activeCards = getGalleryCards().filter((c) => !c.classList.contains("is-hidden"));
    currentIndex = Math.max(0, activeCards.indexOf(card));
    renderLightbox();
    lightbox.hidden = false;
    document.body.classList.add("no-scroll");
    lbClose?.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.classList.remove("no-scroll");
  }

  function stepLightbox(dir) {
    if (!activeCards.length) return;
    currentIndex = (currentIndex + dir + activeCards.length) % activeCards.length;
    renderLightbox();
  }

  galleryGrid?.addEventListener("click", (e) => {
    const card = e.target.closest(".gallery-card");
    if (card) openLightbox(card);
  });

  galleryGrid?.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const card = e.target.closest(".gallery-card");
    if (card) {
      e.preventDefault();
      openLightbox(card);
    }
  });

  lbClose?.addEventListener("click", closeLightbox);
  lbPrev?.addEventListener("click", () => stepLightbox(-1));
  lbNext?.addEventListener("click", () => stepLightbox(1));

  lightbox?.addEventListener("click", (e) => {
    if (e.target.dataset.close === "true") closeLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });

  let touchStartX = 0;
  lightbox?.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  lightbox?.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 48) stepLightbox(dx < 0 ? 1 : -1);
  }, { passive: true });

  /* ---------- Popup Booking Modal & Shared Form Logic ---------- */
  const bookModal = document.getElementById("bookModal");
  const bookModalClose = document.getElementById("bookModalClose");
  const bookModalFormWrap = document.getElementById("bookModalFormWrap");
  const bookModalSuccess = document.getElementById("bookModalSuccess");
  const bookModalChip = document.getElementById("bookModalChip");
  const modalBookingForm = document.getElementById("modalBookingForm");
  const mPackageSelect = document.getElementById("mPackageChoice");
  const mEventTypeSelect = document.getElementById("mEventType");
  const mEventNotes = document.getElementById("mEventNotes");
  const mFormError = document.getElementById("mFormError");
  const mMessagePreview = document.getElementById("mMessagePreview");
  const mWaSendLink = document.getElementById("mWaSendLink");
  const mCopyBtn = document.getElementById("mCopyBtn");
  const mEditBtn = document.getElementById("mEditBtn");

  const packageSelect = document.getElementById("packageChoice");
  const eventTypeSelect = document.getElementById("eventType");
  let latestModalMessage = "";

  function openBookModal({ pkg, eventType, notes } = {}) {
    if (!bookModal) return;
    closeDrawer();
    closePackagesModal();
    window.ClickAstraWedTools?.closeTool?.();
    if (mFormError) mFormError.hidden = true;
    if (bookModalSuccess) bookModalSuccess.hidden = true;
    if (bookModalFormWrap) bookModalFormWrap.hidden = false;

    if (pkg && mPackageSelect) {
      mPackageSelect.value = pkg;
      if (packageSelect) packageSelect.value = pkg;
      if (bookModalChip) {
        bookModalChip.textContent = `Selected: ${pkg}`;
        bookModalChip.hidden = false;
      }
    } else if (bookModalChip) {
      bookModalChip.hidden = true;
    }

    if (eventType && mEventTypeSelect) {
      mEventTypeSelect.value = eventType;
      if (eventTypeSelect) eventTypeSelect.value = eventType;
    }

    if (notes && mEventNotes) {
      mEventNotes.value = notes;
    }

    bookModal.hidden = false;
    document.body.classList.add("no-scroll");
    window.setTimeout(() => document.getElementById("mClientName")?.focus(), 80);
  }

  function closeBookModal() {
    if (!bookModal) return;
    bookModal.hidden = true;
    document.body.classList.remove("no-scroll");
  }

  document.querySelectorAll("[data-open-book]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      openBookModal();
    });
  });

  document.querySelectorAll(".package-cta").forEach((cta) => {
    cta.addEventListener("click", (e) => {
      e.preventDefault();
      openBookModal({ pkg: cta.dataset.package, eventType: cta.dataset.eventType });
    });
  });

  /* ---------- Interactive Packages Modal (Wedding Packages + Music & DJ Booking) ---------- */
  const pkgModal = document.getElementById("packagesModal");
  const pkgModalClose = document.getElementById("packagesModalClose");
  const pkgModalEyebrow = document.getElementById("pkgModalEyebrow");
  const pkgModalTitle = document.getElementById("pkgModalTitle");
  const pkgCategorySwitch = document.getElementById("pkgCategorySwitch");
  const pkgModalTabs = document.getElementById("pkgModalTabs");
  const pkgModalControls = document.getElementById("pkgModalControls");
  const pkgModalPrev = document.getElementById("pkgModalPrev");
  const pkgModalNext = document.getElementById("pkgModalNext");
  const pkgModalCounter = document.getElementById("pkgModalCounter");
  const pkgModalCompareBtn = document.getElementById("pkgModalCompareBtn");
  const pkgModalViewport = document.getElementById("pkgModalViewport");
  let pkgIdx = 0;
  let pkgCat = "all";
  let pkgCompareAll = false;

  function isDjPackage(p) {
    const f = String(p?.functions_text || "").trim().toLowerCase();
    const b = String(p?.badge || "").trim().toLowerCase();
    return /^dj\b|^music\b|\bdj\s*&\s*music\b|\bdj booking\b/.test(f) || b === "dj & music" || b === "dj package";
  }

  function getAllCards() {
    const grid = document.getElementById("packagesGrid");
    return grid ? Array.from(grid.querySelectorAll(".package-card")) : [];
  }

  function getModalCards() {
    const all = getAllCards();
    if (pkgCat === "all") return all;
    return all.filter((c) => (c.dataset.pkgCat || "photo") === pkgCat);
  }

  function renderPackagesModal(idx) {
    const all = getAllCards();
    all.forEach((c) => {
      const cat = c.dataset.pkgCat || "photo";
      c.classList.toggle("is-cat-hidden", pkgCat !== "all" && cat !== pkgCat);
    });
    const cards = getModalCards();
    const n = cards.length;
    if (!n) return;
    pkgIdx = ((idx % n) + n) % n;
    all.forEach((c) => c.classList.remove("is-modal-active"));
    cards.forEach((c, i) => c.classList.toggle("is-modal-active", i === pkgIdx));

    if (pkgModalTabs) {
      pkgModalTabs.hidden = n <= 1;
      Array.from(pkgModalTabs.children).forEach((tab, i) => {
        const active = i === pkgIdx;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", String(active));
        if (active && typeof tab.scrollIntoView === "function") {
          tab.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
        }
      });
    }

    if (pkgModalControls) {
      pkgModalControls.hidden = n <= 1;
    }

    if (pkgModalCounter) {
      const pad = (v) => (v < 10 ? "0" + v : String(v));
      pkgModalCounter.textContent = `${pad(pkgIdx + 1)} / ${pad(n)}`;
    }
  }

  function syncModalHeading() {
    if (pkgModalEyebrow) {
      pkgModalEyebrow.innerHTML = `<span class="eyebrow__dot" aria-hidden="true"></span>${
        pkgCat === "dj" ? "Music &amp; DJ Division &middot; ClickAstra" : (pkgCat === "photo" ? "Official Rate List &middot; ClickAstra" : "Wedding &amp; Music Booking &middot; ClickAstra")
      }`;
    }
    if (pkgModalTitle) {
      pkgModalTitle.innerHTML = pkgCat === "dj"
        ? "Music &amp; <em>DJ Booking</em>"
        : (pkgCat === "photo" ? "Wedding <em>Packages</em>" : "All <em>Packages</em>");
    }
    pkgCategorySwitch?.querySelectorAll("[data-pkg-cat]").forEach((b) => {
      const active = b.dataset.pkgCat === pkgCat;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });
  }

  function syncPackagesModal(preferredIdx, category) {
    if (category === "dj" || category === "photo" || category === "all") pkgCat = category;
    syncModalHeading();
    const cards = getModalCards();
    if (!cards.length) return;
    if (pkgModalTabs) {
      pkgModalTabs.innerHTML = cards
        .map((c, i) => {
          const nm = c.querySelector(".package-card__name")?.textContent?.trim() || `Plan ${i + 1}`;
          const rawPr = c.querySelector(".package-card__price")?.textContent?.replace("/-", "").trim() || "";
          const pr = /custom/i.test(rawPr) ? "" : rawPr;
          return `<button type="button" class="pkg-modal__tab" role="tab" aria-selected="false" data-pkg-idx="${i}">${escHtml(nm)}${pr ? ` <span>${escHtml(pr)}</span>` : ""}</button>`;
        })
        .join("");
    }
    const defIdx =
      typeof preferredIdx === "number"
        ? preferredIdx
        : Math.max(0, cards.findIndex((c) => c.classList.contains("package-card--featured")));
    renderPackagesModal(defIdx);
  }

  function openPackagesModal(idxOrCat) {
    if (!pkgModal) return;
    closeDrawer();
    let idx = null;
    if (idxOrCat === "dj" || idxOrCat === "photo" || idxOrCat === "all") {
      pkgCat = idxOrCat;
    } else if (typeof idxOrCat === "number") {
      pkgCat = "all";
      idx = idxOrCat;
    } else {
      pkgCat = "all";
    }
    pkgCompareAll = false;
    pkgModal.classList.remove("is-compare-all");
    if (pkgModalCompareBtn) {
      pkgModalCompareBtn.classList.remove("is-active");
      pkgModalCompareBtn.textContent = "Compare All";
    }
    const cards = getModalCards();
    const targetIdx =
      typeof idx === "number"
        ? idx
        : Math.max(0, cards.findIndex((c) => c.classList.contains("package-card--featured")));
    syncPackagesModal(targetIdx, pkgCat);
    pkgModal.hidden = false;
    document.body.classList.add("no-scroll");
    pkgModalClose?.focus();
  }

  function closePackagesModal() {
    if (!pkgModal || pkgModal.hidden) return;
    pkgModal.hidden = true;
    document.body.classList.remove("no-scroll");
  }

  document.querySelectorAll("[data-open-packages]").forEach((trigger) => {
    trigger.addEventListener("click", (e) => {
      e.preventDefault();
      const mode = trigger.dataset.openPackages;
      openPackagesModal(mode === "dj" || mode === "photo" ? mode : "all");
    });
  });

  pkgCategorySwitch?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-pkg-cat]");
    if (!btn) return;
    const mode = btn.dataset.pkgCat;
    openPackagesModal(mode === "dj" || mode === "photo" ? mode : "all");
  });

  document.getElementById("rateStrip")?.addEventListener("click", (e) => {
    const chip = e.target.closest(".rate-chip");
    if (!chip) return;
    e.preventDefault();
    const strip = document.getElementById("rateStrip");
    const idx = strip ? Array.from(strip.querySelectorAll(".rate-chip")).indexOf(chip) : 0;
    openPackagesModal(idx >= 0 ? idx : 0);
  });

  pkgModalTabs?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-pkg-idx]");
    if (!btn) return;
    if (pkgCompareAll && pkgModalCompareBtn) {
      pkgCompareAll = false;
      pkgModal.classList.remove("is-compare-all");
      pkgModalCompareBtn.classList.remove("is-active");
      pkgModalCompareBtn.textContent = "Compare All";
    }
    renderPackagesModal(Number(btn.dataset.pkgIdx) || 0);
  });

  pkgModalPrev?.addEventListener("click", () => renderPackagesModal(pkgIdx - 1));
  pkgModalNext?.addEventListener("click", () => renderPackagesModal(pkgIdx + 1));
  pkgModalCompareBtn?.addEventListener("click", () => {
    pkgCompareAll = !pkgCompareAll;
    pkgModal?.classList.toggle("is-compare-all", pkgCompareAll);
    pkgModalCompareBtn.classList.toggle("is-active", pkgCompareAll);
    pkgModalCompareBtn.textContent = pkgCompareAll ? "Single Card" : "Compare All";
  });

  pkgModalClose?.addEventListener("click", closePackagesModal);
  pkgModal?.addEventListener("click", (e) => {
    if (e.target.dataset.closePackages === "true") closePackagesModal();
  });

  let pkgSwipeX = 0;
  let pkgSwipeY = 0;
  pkgModalViewport?.addEventListener("touchstart", (e) => {
    pkgSwipeX = e.changedTouches[0].clientX;
    pkgSwipeY = e.changedTouches[0].clientY;
  }, { passive: true });
  pkgModalViewport?.addEventListener("touchend", (e) => {
    if (pkgCompareAll) return;
    const dx = e.changedTouches[0].clientX - pkgSwipeX;
    const dy = e.changedTouches[0].clientY - pkgSwipeY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      renderPackagesModal(pkgIdx + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  document.addEventListener("keydown", (e) => {
    if (!pkgModal || pkgModal.hidden) return;
    if (e.key === "Escape") closePackagesModal();
    if (!pkgCompareAll && e.key === "ArrowLeft") renderPackagesModal(pkgIdx - 1);
    if (!pkgCompareAll && e.key === "ArrowRight") renderPackagesModal(pkgIdx + 1);
  });

  syncPackagesModal();
  window.ClickAstraPackagesModal = { sync: syncPackagesModal, open: openPackagesModal };

  document.querySelectorAll("[data-prefill]").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const ev = link.dataset.prefill;
      openBookModal({
        eventType: ev,
        pkg: ev === "DJ & Music Booking" ? "DJ & Music Booking" : undefined
      });
    });
  });

  bookModalClose?.addEventListener("click", closeBookModal);
  bookModal?.addEventListener("click", (e) => {
    if (e.target.dataset.closeBook === "true") closeBookModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && bookModal && !bookModal.hidden) closeBookModal();
  });

  function buildBookingMessage({ name, phone, date, city, eventType, pkg, notes }) {
    if (!name) return { error: "Please enter your name." };
    if (phone.replace(/\D/g, "").length < 10) {
      return { error: "Please enter a valid 10-digit WhatsApp/mobile number." };
    }
    if (!date) return { error: "Please select your wedding or event date." };
    if (!city) return { error: "Please enter your city or venue." };

    const formattedDate = new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });

    const text = [
      `Namaste ClickAstra Studio & Films! ✦`,
      `I would like to check availability & confirm my booking:`,
      ``,
      `• Name: ${name}`,
      `• Phone: ${phone}`,
      `• Event Date: ${formattedDate}`,
      `• City / Venue: ${city}`,
      `• Event Type: ${eventType}`,
      `• Package Interest: ${pkg}`,
      notes ? `• Notes: ${notes}` : null,
      ``,
      `Sent via ClickAstra Website (@clickastra.in)`
    ]
      .filter((line) => line !== null)
      .join("\n");

    return { text };
  }

  modalBookingForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (mFormError) mFormError.hidden = true;
    const res = buildBookingMessage({
      name: document.getElementById("mClientName").value.trim(),
      phone: document.getElementById("mClientPhone").value.replace(/[^\d+]/g, "").trim(),
      date: document.getElementById("mEventDate").value,
      city: document.getElementById("mEventCity").value.trim(),
      eventType: mEventTypeSelect.value,
      pkg: mPackageSelect.value,
      notes: mEventNotes.value.trim()
    });
    if (res.error) {
      mFormError.textContent = res.error;
      mFormError.hidden = false;
      return;
    }
    latestModalMessage = res.text;
    mMessagePreview.textContent = latestModalMessage;
    mWaSendLink.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(latestModalMessage)}`;
    bookModalFormWrap.hidden = true;
    bookModalSuccess.hidden = false;
  });

  mCopyBtn?.addEventListener("click", () => {
    if (latestModalMessage) copyText(latestModalMessage, "Booking message copied!");
  });

  mEditBtn?.addEventListener("click", () => {
    bookModalSuccess.hidden = true;
    bookModalFormWrap.hidden = false;
  });

  /* ---------- FAQ Accordion ---------- */
  document.querySelectorAll(".faq-q").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const answer = item.querySelector(".faq-a");
      const isOpen = btn.getAttribute("aria-expanded") === "true";

      document.querySelectorAll(".faq-item").forEach((other) => {
        const ob = other.querySelector(".faq-q");
        const oa = other.querySelector(".faq-a");
        if (other !== item) {
          other.classList.remove("is-open");
          ob.setAttribute("aria-expanded", "false");
          oa.hidden = true;
        }
      });

      item.classList.toggle("is-open", !isOpen);
      btn.setAttribute("aria-expanded", String(!isOpen));
      answer.hidden = isOpen;
    });
  });

  /* ---------- Copy Contact Buttons ---------- */
  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = btn.dataset.copy;
      if (val) copyText(val, `Copied ${val}`);
    });
  });

  /* ---------- Booking Form → WhatsApp Message Builder ---------- */
  const bookingForm = document.getElementById("bookingForm");
  const formError = document.getElementById("formError");
  const bookingSuccess = document.getElementById("bookingSuccess");
  const messagePreview = document.getElementById("messagePreview");
  const waSendLink = document.getElementById("waSendLink");
  const copyMessageBtn = document.getElementById("copyMessageBtn");
  const resetFormBtn = document.getElementById("resetFormBtn");

  let latestMessage = "";

  function showError(msg) {
    if (!formError) return;
    formError.textContent = msg;
    formError.hidden = false;
  }

  bookingForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (formError) formError.hidden = true;

    const res = buildBookingMessage({
      name: document.getElementById("clientName").value.trim(),
      phone: document.getElementById("clientPhone").value.replace(/[^\d+]/g, "").trim(),
      date: document.getElementById("eventDate").value,
      city: document.getElementById("eventCity").value.trim(),
      eventType: eventTypeSelect.value,
      pkg: packageSelect.value,
      notes: document.getElementById("eventNotes").value.trim()
    });

    if (res.error) return showError(res.error);

    latestMessage = res.text;
    messagePreview.textContent = latestMessage;
    waSendLink.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(latestMessage)}`;

    bookingForm.hidden = true;
    bookingSuccess.hidden = false;
    bookingSuccess.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  copyMessageBtn?.addEventListener("click", () => {
    if (latestMessage) copyText(latestMessage, "Booking message copied!");
  });

  resetFormBtn?.addEventListener("click", () => {
    bookingSuccess.hidden = true;
    bookingForm.hidden = false;
  });

  /* ---------- Live Dynamic Packages Sync from Supabase ---------- */
  function escHtml(val) {
    return String(val ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function formatINR(num) {
    return "₹" + new Intl.NumberFormat("en-IN").format(Number(num) || 0);
  }

  function getSupabaseClient() {
    const cfg = window.CLICKASTRA_CONFIG || {};
    if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY || !window.supabase?.createClient) return null;
    if (!window.__CLICKASTRA_SB) {
      window.__CLICKASTRA_SB = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    }
    return window.__CLICKASTRA_SB;
  }

  async function syncLivePackages() {
    const sb = getSupabaseClient();
    if (!sb) return;
    const grid = document.getElementById("packagesGrid");
    const strip = document.getElementById("rateStrip");
    if (!grid || !strip) return;

    try {
      const { data: pkgs, error } = await sb
        .from("packages")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (error || !pkgs?.length) return;

      const photoPkgs = pkgs.filter((p) => !isDjPackage(p));
      const djPkgs = pkgs.filter((p) => isDjPackage(p));

      function renderPackageCardHtml(p, idx, cat) {
        const isDj = cat === "dj";
        const slug = `pkg-${cat}-${idx + 1}`;
        const services = Array.isArray(p.services) ? p.services : [];
        const gifts = Array.isArray(p.gifts) ? p.gifts : [];
        const mrpNum = Number(p.mrp) || 0;
        const priceNum = Number(p.price) || 0;
        const saveAmt = mrpNum > priceNum ? mrpNum - priceNum : 0;
        const labelVal = isDj
          ? `${p.name} DJ Package (${formatINR(priceNum)})`
          : `${p.name} Wedding Package (${formatINR(priceNum)})`;
        const cardCls = [
          "package-card",
          isDj ? "pkg-card--dj" : "",
          p.is_featured && !p.is_wide ? "package-card--featured" : "",
          p.is_wide ? "package-card--wide" : "",
          p.is_featured && p.is_wide ? "package-card--super" : "",
          pkgCat !== "all" && cat !== pkgCat ? "is-cat-hidden" : "",
          "reveal",
          "is-visible"
        ].filter(Boolean).join(" ");
        const eventTypeAttr = isDj ? ' data-event-type="DJ &amp; Music Booking"' : "";
        const funcsFallback = isDj ? "DJ &amp; Music · Baraat · Sangeet" : "Haldi · Mehndi · Wedding";

        return `
          <article class="${cardCls}" id="${slug}" data-pkg-cat="${cat}">
            ${p.badge ? `<span class="package-card__badge">${escHtml(p.badge)}</span>` : ""}
            <div class="package-card__head">
              <span class="package-card__tier">${isDj ? "DJ Package" : "Package"} ${String(idx + 1).padStart(2, "0")}</span>
              <h3 class="package-card__name">${escHtml(p.name)}</h3>
              ${mrpNum > priceNum ? `
                <p class="package-card__mrp">
                  <span class="package-card__mrp-label">Package Price:</span>
                  <s>${escHtml(formatINR(mrpNum))}/-</s>
                  <span class="package-card__save">Save ${escHtml(formatINR(saveAmt))}</span>
                </p>
                <p class="package-card__offer-label">Special Offer</p>
              ` : ""}
              <p class="package-card__price">${escHtml(formatINR(priceNum))}<span class="package-card__slash">/-</span></p>
              <span class="package-card__funcs">${escHtml(p.functions_text || funcsFallback)}</span>
            </div>
            <p class="package-card__group-label">${isDj ? "DJ &amp; Sound Setup Included" : "Services Included"}</p>
            <ul class="package-card__list${p.is_wide ? " package-card__list--cols" : ""}">
              ${services.map((item) => `<li>${escHtml(item)}</li>`).join("")}
            </ul>
            ${gifts.length ? `
              <div class="package-card__gifts">
                <p class="package-card__gifts-title">Complimentary Add-ons</p>
                <ul${p.is_wide ? ' class="package-card__gifts-row"' : ""}>
                  ${gifts.map((g) => `<li>${escHtml(g)}</li>`).join("")}
                </ul>
              </div>
            ` : ""}
            <a
              href="#contact"
              class="btn ${p.is_featured || isDj ? "btn--gold" : "btn--ghost"} btn--block package-cta"
              data-package="${escHtml(labelVal)}"${eventTypeAttr}
            >
              Book ${escHtml(p.name)} &mdash; ${escHtml(formatINR(priceNum))}
            </a>
          </article>`;
      }

      /* Rebuild quick-jump strip from Wedding Photography + DJ Music packages */
      if (photoPkgs.length || djPkgs.length) {
        strip.innerHTML = [
          ...photoPkgs.map((p, idx) => `<a href="#pkg-photo-${idx + 1}" class="rate-chip${p.is_featured ? " rate-chip--gold" : ""}">${escHtml(p.name)} <span>${escHtml(formatINR(p.price))}</span></a>`),
          ...djPkgs.map((p, idx) => `<a href="#pkg-dj-${idx + 1}" class="rate-chip">${escHtml(p.name)} <span>${escHtml(formatINR(p.price))}</span></a>`)
        ].join("");
      }

      /* Rebuild Wedding + DJ package cards */
      const existingStaticPhotoHtml = !photoPkgs.length
        ? Array.from(grid.querySelectorAll('.package-card:not([data-pkg-cat="dj"])')).map((el) => el.outerHTML).join("")
        : photoPkgs.map((p, i) => renderPackageCardHtml(p, i, "photo")).join("");

      const djEmptyEl = document.getElementById("pkgDjEmptyCard");
      const djHtml = djPkgs.length
        ? djPkgs.map((p, i) => renderPackageCardHtml(p, i, "dj")).join("")
        : (djEmptyEl ? djEmptyEl.outerHTML : "");

      grid.innerHTML = existingStaticPhotoHtml + djHtml;

      /* Sync both booking form dropdowns */
      const photoOpts = photoPkgs.map((p) => {
        const labelVal = `${p.name} Wedding Package (${formatINR(p.price)})`;
        return `<option value="${escHtml(labelVal)}"${p.is_featured ? " selected" : ""}>${escHtml(p.name)} — ${escHtml(formatINR(p.price))}${p.badge ? ` (${escHtml(p.badge)})` : ""}</option>`;
      }).join("");
      const djOpts = djPkgs.map((p) => {
        const labelVal = `${p.name} DJ Package (${formatINR(p.price)})`;
        return `<option value="${escHtml(labelVal)}">${escHtml(p.name)} — ${escHtml(formatINR(p.price))}</option>`;
      }).join("");

      const optsHtml =
        (photoOpts ? `<optgroup label="Wedding Photography Packages">${photoOpts}</optgroup>` : "") +
        `<optgroup label="Music & DJ Booking">${djOpts}<option value="DJ & Music Booking">DJ & Music Booking (Custom Quote)</option></optgroup>` +
        `<option value="Custom / Pre-Wedding Package">Custom / Pre-Wedding Quote</option>`;
      if (packageSelect) packageSelect.innerHTML = optsHtml;
      if (mPackageSelect) mPackageSelect.innerHTML = optsHtml;

      /* Re-bind Book buttons to popup modal */
      grid.querySelectorAll(".package-cta").forEach((cta) => {
        cta.addEventListener("click", (e) => {
          e.preventDefault();
          openBookModal({ pkg: cta.dataset.package, eventType: cta.dataset.eventType });
        });
      });

      window.ClickAstraDecks?.refreshPackages?.();
      window.ClickAstraPackagesModal?.sync?.();
      window.CLICKASTRA_LIVE_PACKAGES = photoPkgs.length ? photoPkgs : undefined;
      window.ClickAstraWedTools?.refreshGenie?.();
    } catch {
      /* Gracefully retain static fallback packages if offline */
    }
  }

  const CATEGORY_NAMES = {
    haldi: "Haldi Ceremony",
    mehndi: "Mehndi Details",
    jaymaala: "Jaymaala & Pheras",
    kanyadaan: "Kanyadaan Ritual",
    vidai: "Vidai & Griha Pravesh",
    prewedding: "Pre-Wedding",
    bridal: "Bridal Portraits",
    bts: "Behind the Lens",
    album: "Wedding Album PDF"
  };

  async function syncPortfolioMedia() {
    const sb = getSupabaseClient();
    if (!sb || !galleryGrid) return;

    try {
      const { data: items, error } = await sb
        .from("portfolio_media")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error || !Array.isArray(items) || !items.length) return;

      const photos = items.filter((m) => m.media_type === "photo" && /^https?:\/\//i.test(m.file_url || ""));
      const pdfs = items.filter((m) => (m.media_type === "pdf" || m.category === "album") && /^https?:\/\//i.test(m.file_url || ""));

      /* Prepend Admin-uploaded real wedding photos into their exact categories */
      if (photos.length) {
        const uploadedHtml = photos.map((m, idx) => {
          const cat = m.category || "haldi";
          const catLabel = m.ceremony_tag || CATEGORY_NAMES[cat] || "Wedding Moment";
          const spanCls = idx === 0 ? " gallery-card--wide" : (idx === 1 ? " gallery-card--tall" : "");
          return `
            <article class="gallery-card${spanCls} is-live-upload reveal is-visible" data-category="${escHtml(cat)}" tabindex="0" role="button" aria-label="Open ${escHtml(m.title)}">
              <img src="${escHtml(m.file_url)}" alt="${escHtml(m.title)}" loading="lazy" />
              <div class="viewfinder" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
              <div class="gallery-card__overlay">
                <span class="gallery-card__tag">${escHtml(catLabel)}</span>
                <h3 class="gallery-card__title">${escHtml(m.title)}</h3>
              </div>
            </article>`;
        }).join("");

        galleryGrid.querySelectorAll(".is-live-upload").forEach((el) => el.remove());
        galleryGrid.insertAdjacentHTML("afterbegin", uploadedHtml);

        /* Automatically refresh Category Card cover photo with latest uploaded work */
        const latestByCat = {};
        photos.forEach((m) => {
          if (m.category && !latestByCat[m.category]) latestByCat[m.category] = m;
        });
        catCards.forEach((card) => {
          const hit = latestByCat[card.dataset.catJump];
          const thumbImg = card.querySelector(".cat-card__thumb img");
          if (hit && thumbImg) {
            thumbImg.src = hit.file_url;
            thumbImg.alt = hit.title;
          }
        });

        /* Sync show_in_3d photos into Curved Lens Carousel */
        const featured3d = photos.filter((m) => m.show_in_3d);
        if (featured3d.length) {
          window.ClickAstraLensCarousel?.setCustomSlides(
            featured3d.map((m) => ({
              kicker: m.ceremony_tag || CATEGORY_NAMES[m.category] || "ClickAstra Work",
              title: m.title,
              caption: "ClickAstra Studio & Films · Rath, Hamirpur",
              image: m.file_url,
              alt: m.title
            }))
          );
        }
      }

      /* Render uploaded Wedding Album PDFs cleanly inside Portfolio */
      const albumsGrid = document.getElementById("portfolioAlbumsGrid");
      if (albumsGrid && albumsWrap) {
        if (pdfs.length) {
          albumsGrid.innerHTML = pdfs.map((pdf) => {
            const safePdfUrl = escHtml(pdf.file_url);
            return `
              <article class="album-card">
                <span class="album-card__badge">${escHtml(pdf.ceremony_tag || "Wedding Album PDF")}</span>
                <h4 class="album-card__title">${escHtml(pdf.title)}</h4>
                <div class="album-card__actions">
                  <a href="${safePdfUrl}" target="_blank" rel="noopener noreferrer" class="btn btn--gold btn--sm">Open Album PDF &nearr;</a>
                  <a href="${safePdfUrl}" download class="btn btn--ghost btn--sm">Download</a>
                </div>
              </article>`;
          }).join("");
        } else {
          albumsGrid.innerHTML = "";
        }
      }

      applyPortfolioFilter(activePortfolioFilter);
      window.ClickAstraDecks?.refreshPortfolio?.();
    } catch {
      /* Retain curated fallback portfolio seamlessly */
    }
  }

  /* ---------- Dynamic Auth State: Show Profile when Logged In, Sign In / Sign Up when Logged Out ---------- */
  const DEFAULT_PERSON_SVG =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4" /><path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" /></svg>';

  function safeAvatarUrl(raw) {
    try {
      const u = new URL(String(raw || ""));
      return u.protocol === "https:" ? u.href : "";
    } catch {
      return "";
    }
  }

  function makeInitials(name, fallback) {
    const clean = String(name || "").trim();
    if (!clean) return String(fallback || "CA").slice(0, 2).toUpperCase();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase();
  }

  function setFreshText(el, text) {
    if (!el) return;
    el.textContent = "";
    el.appendChild(document.createTextNode(text));
  }

  function readCachedAuthProfile() {
    const cfg = window.CLICKASTRA_CONFIG || {};
    if (cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY) {
      try {
        const refMatch = cfg.SUPABASE_URL.match(/^https:\/\/([a-z0-9-]+)\.supabase\.co/i);
        const ref = refMatch ? refMatch[1] : "";
        if (ref) {
          const raw = window.localStorage.getItem(`sb-${ref}-auth-token`);
          if (raw) {
            const parsed = JSON.parse(raw);
            const sess = parsed?.currentSession || parsed;
            const user = sess?.user;
            if (user && sess?.access_token) {
              const name =
                user.user_metadata?.full_name ||
                user.user_metadata?.name ||
                (user.email ? user.email.split("@")[0] : "") ||
                user.phone ||
                "My Account";
              return {
                id: user.id,
                fullName: name,
                email: user.email || "",
                avatarUrl: safeAvatarUrl(user.user_metadata?.avatar_url || user.user_metadata?.picture),
                role: "client"
              };
            }
          }
        }
      } catch {
        /* ignore malformed local session */
      }
      return null;
    }

    try {
      const sid = window.localStorage.getItem("clickastra_portal_session_id");
      if (!sid) return null;
      if (sid === "__demo_admin__") {
        const stored = JSON.parse(window.localStorage.getItem("clickastra_demo_admin_profile") || "null");
        return {
          id: sid,
          fullName: stored?.full_name || "Hariom Shakhya",
          email: "admin-preview@clickastra.local",
          avatarUrl: "",
          role: "admin"
        };
      }
      const users = JSON.parse(window.localStorage.getItem("clickastra_portal_users") || "[]");
      const found = Array.isArray(users) ? users.find((u) => u.id === sid) : null;
      if (!found) return null;
      return {
        id: found.id,
        fullName: found.full_name || found.email?.split("@")[0] || found.phone || "My Account",
        email: found.email || "",
        avatarUrl: "",
        role: found.role || "client"
      };
    } catch {
      return null;
    }
  }

  let latestResolvedAuthProfile = null;

  function renderAuthNavState(profile) {
    latestResolvedAuthProfile = profile || null;
    const drawerLink = document.getElementById("drawerAuthLink");
    const drawerIcon = document.getElementById("drawerAuthIcon");
    const drawerName = document.getElementById("drawerAuthName");
    const drawerSub = document.getElementById("drawerAuthSub");
    const drawerPortalItem = document.getElementById("drawerPortalItem");
    const drawerPortalLabel = document.getElementById("drawerPortalLabel");
    const navPortalLink = document.getElementById("navPortalLink");
    const heroPortalChip = document.getElementById("heroPortalChip");
    const heroSidebarPortal = document.getElementById("heroSidebarPortal");
    const heroSidebarPortalLabel = document.getElementById("heroSidebarPortalLabel");
    const footerPortalLink = document.getElementById("footerPortalLink");
    const drawerLogoutBtn = document.getElementById("drawerLogoutBtn");

    if (!profile) {
      if (drawerLogoutBtn) drawerLogoutBtn.hidden = true;
      if (drawerLink) drawerLink.href = "./portal.html";
      if (drawerIcon) drawerIcon.innerHTML = DEFAULT_PERSON_SVG;
      setFreshText(drawerName, "Sign In / Sign Up");
      if (drawerSub) drawerSub.hidden = true;
      if (drawerPortalItem) drawerPortalItem.href = "./portal.html";
      setFreshText(drawerPortalLabel, "My Bookings / Sign In");
      if (navPortalLink) {
        navPortalLink.href = "./portal.html";
        navPortalLink.classList.remove("is-auth-profile");
        setFreshText(navPortalLink, "Sign In / Sign Up");
      }
      if (heroPortalChip) {
        heroPortalChip.href = "./portal.html";
        setFreshText(heroPortalChip, "Sign In / Sign Up");
      }
      if (heroSidebarPortal) heroSidebarPortal.href = "./portal.html";
      setFreshText(heroSidebarPortalLabel, "Account Portal");
      if (footerPortalLink) {
        footerPortalLink.href = "./portal.html";
        setFreshText(footerPortalLink, "Sign In / Sign Up");
      }
      return;
    }

    if (drawerLogoutBtn) drawerLogoutBtn.hidden = false;
    const isAdmin = profile.role === "admin";
    const dest = isAdmin ? "./admin.html" : "./portal.html";
    const fullName = String(profile.fullName || "My Profile").trim();
    const firstName = fullName.split(/\s+/)[0] || fullName;

    if (drawerLink) drawerLink.href = dest;
    if (drawerIcon) {
      drawerIcon.textContent = "";
      const initials = makeInitials(fullName, "CA");
      const showInitials = () => {
        const span = document.createElement("span");
        span.className = "wt-drawer-auth__initials";
        span.textContent = initials;
        drawerIcon.appendChild(span);
      };
      if (profile.avatarUrl) {
        const img = document.createElement("img");
        img.className = "wt-drawer-auth__img";
        img.alt = "";
        img.referrerPolicy = "no-referrer";
        img.src = profile.avatarUrl;
        img.addEventListener("error", () => {
          img.remove();
          showInitials();
        }, { once: true });
        drawerIcon.appendChild(img);
      } else {
        showInitials();
      }
      const dot = document.createElement("span");
      dot.className = "wt-drawer-auth__dot";
      drawerIcon.appendChild(dot);
    }

    setFreshText(drawerName, fullName);
    if (drawerSub) {
      setFreshText(drawerSub, isAdmin ? "Admin Profile · Console" : "My Profile · Bookings");
      drawerSub.hidden = false;
    }
    if (drawerPortalItem) drawerPortalItem.href = dest;
    setFreshText(drawerPortalLabel, isAdmin ? `Admin Profile (${firstName})` : `My Profile (${firstName})`);

    if (navPortalLink) {
      navPortalLink.href = dest;
      navPortalLink.classList.add("is-auth-profile");
      setFreshText(navPortalLink, `${firstName} · Profile`);
    }
    if (heroPortalChip) {
      heroPortalChip.href = dest;
      setFreshText(heroPortalChip, `My Profile (${firstName})`);
    }
    if (heroSidebarPortal) heroSidebarPortal.href = dest;
    setFreshText(heroSidebarPortalLabel, isAdmin ? "Admin Profile" : "My Profile");
    if (footerPortalLink) {
      footerPortalLink.href = dest;
      setFreshText(footerPortalLink, `My Profile (${firstName})`);
    }
  }

  let authListenerBound = false;

  async function hydrateAuthProfileFromUser(sb, user) {
    if (!user) {
      renderAuthNavState(null);
      return;
    }
    const baseName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      (user.email ? user.email.split("@")[0] : "") ||
      user.phone ||
      "My Account";
    const baseProfile = {
      id: user.id,
      fullName: baseName,
      email: user.email || "",
      avatarUrl: safeAvatarUrl(user.user_metadata?.avatar_url || user.user_metadata?.picture),
      role: "client"
    };
    renderAuthNavState(baseProfile);

    try {
      const { data: row } = await sb
        .from("profiles")
        .select("full_name, role, email, phone")
        .eq("id", user.id)
        .maybeSingle();
      if (row) {
        renderAuthNavState({
          ...baseProfile,
          fullName: row.full_name || baseProfile.fullName,
          role: row.role || "client"
        });
      }
    } catch {
      /* retain session metadata name smoothly */
    }
  }

  async function syncAuthNavState() {
    renderAuthNavState(readCachedAuthProfile());
    const sb = getSupabaseClient();
    if (!sb) return;
    if (!authListenerBound && sb.auth?.onAuthStateChange) {
      authListenerBound = true;
      sb.auth.onAuthStateChange((_event, sess) => {
        hydrateAuthProfileFromUser(sb, sess?.user || null);
      });
    }
    try {
      const { data } = await sb.auth.getSession();
      await hydrateAuthProfileFromUser(sb, data?.session?.user || null);
    } catch {
      /* preserve cached view silently */
    }
  }

  window.addEventListener("pageshow", () => {
    syncAuthNavState();
  });
  window.addEventListener("focus", () => {
    syncAuthNavState();
  });
  window.addEventListener("storage", (e) => {
    if (!e.key || e.key.includes("auth-token") || e.key.includes("clickastra_portal")) {
      syncAuthNavState();
    }
  });
  window.addEventListener("clickastra:langchange", () => {
    if (latestResolvedAuthProfile) renderAuthNavState(latestResolvedAuthProfile);
  });
  window.addEventListener("clickastra:forced-logout", () => {
    latestResolvedAuthProfile = null;
    renderAuthNavState(null);
  });
  document.getElementById("menuToggle")?.addEventListener("click", () => {
    renderAuthNavState(latestResolvedAuthProfile || readCachedAuthProfile());
  });
  document.getElementById("desktopExploreBtn")?.addEventListener("click", () => {
    renderAuthNavState(latestResolvedAuthProfile || readCachedAuthProfile());
  });
  document.getElementById("drawerLogoutBtn")?.addEventListener("click", async () => {
    const btn = document.getElementById("drawerLogoutBtn");
    if (btn) btn.disabled = true;
    try {
      const sb = getSupabaseClient();
      window.ClickAstraSessionGuard?.clearLocal?.();
      if (sb) {
        await sb.auth.signOut();
      }
      try {
        window.localStorage.removeItem("clickastra_portal_session_id");
      } catch {
        /* ignore */
      }
      renderAuthNavState(null);
      showToast("Signed out.");
    } catch {
      showToast("Could not sign out — try again.");
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  syncAuthNavState();
  syncLivePackages();
  syncPortfolioMedia();
  window.ClickAstraOpenBooking = openBookModal;
})();
