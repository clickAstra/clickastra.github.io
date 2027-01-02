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

  /* ---------- Portfolio Filtering ---------- */
  const filterButtons = document.querySelectorAll(".filter-btn");
  const galleryCards = Array.from(document.querySelectorAll(".gallery-card"));

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;
      filterButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      galleryCards.forEach((card) => {
        const match = filter === "all" || card.dataset.category === filter;
        card.classList.toggle("is-hidden", !match);
        if (match) card.classList.add("is-visible");
      });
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
    activeCards = galleryCards.filter((c) => !c.classList.contains("is-hidden"));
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

  galleryCards.forEach((card) => {
    card.addEventListener("click", () => openLightbox(card));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLightbox(card);
      }
    });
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
      openBookModal({ pkg: cta.dataset.package });
    });
  });

  /* ---------- Interactive Packages Modal (Opens on Packages / Chip Tap) ---------- */
  const pkgModal = document.getElementById("packagesModal");
  const pkgModalClose = document.getElementById("packagesModalClose");
  const pkgModalTabs = document.getElementById("pkgModalTabs");
  const pkgModalPrev = document.getElementById("pkgModalPrev");
  const pkgModalNext = document.getElementById("pkgModalNext");
  const pkgModalCounter = document.getElementById("pkgModalCounter");
  const pkgModalCompareBtn = document.getElementById("pkgModalCompareBtn");
  const pkgModalViewport = document.getElementById("pkgModalViewport");
  let pkgIdx = 0;
  let pkgCompareAll = false;

  function getModalCards() {
    const grid = document.getElementById("packagesGrid");
    return grid ? Array.from(grid.querySelectorAll(".package-card")) : [];
  }

  function renderPackagesModal(idx) {
    const cards = getModalCards();
    const n = cards.length;
    if (!n) return;
    pkgIdx = ((idx % n) + n) % n;
    cards.forEach((c, i) => c.classList.toggle("is-modal-active", i === pkgIdx));

    if (pkgModalTabs) {
      Array.from(pkgModalTabs.children).forEach((tab, i) => {
        const active = i === pkgIdx;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", String(active));
        if (active && typeof tab.scrollIntoView === "function") {
          tab.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
        }
      });
    }

    if (pkgModalCounter) {
      const pad = (v) => (v < 10 ? "0" + v : String(v));
      pkgModalCounter.textContent = `${pad(pkgIdx + 1)} / ${pad(n)}`;
    }
  }

  function syncPackagesModal(preferredIdx) {
    const cards = getModalCards();
    if (!cards.length) return;
    if (pkgModalTabs) {
      pkgModalTabs.innerHTML = cards
        .map((c, i) => {
          const nm = c.querySelector(".package-card__name")?.textContent?.trim() || `Plan ${i + 1}`;
          const pr = c.querySelector(".package-card__price")?.textContent?.replace("/-", "").trim() || "";
          return `<button type="button" class="pkg-modal__tab" role="tab" aria-selected="false" data-pkg-idx="${i}">${escHtml(nm)} <span>${escHtml(pr)}</span></button>`;
        })
        .join("");
    }
    const defIdx =
      typeof preferredIdx === "number"
        ? preferredIdx
        : Math.max(0, cards.findIndex((c) => c.classList.contains("package-card--featured")));
    renderPackagesModal(defIdx);
  }

  function openPackagesModal(idx) {
    if (!pkgModal) return;
    closeDrawer();
    const cards = getModalCards();
    const targetIdx =
      typeof idx === "number"
        ? idx
        : Math.max(0, cards.findIndex((c) => c.classList.contains("package-card--featured")));
    syncPackagesModal(targetIdx);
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
      openPackagesModal();
    });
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
      openBookModal({ eventType: link.dataset.prefill });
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

  async function syncLivePackages() {
    const cfg = window.CLICKASTRA_CONFIG || {};
    if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY || !window.supabase?.createClient) return;
    const grid = document.getElementById("packagesGrid");
    const strip = document.getElementById("rateStrip");
    if (!grid || !strip) return;

    try {
      const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
      const { data: pkgs, error } = await sb
        .from("packages")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (error || !pkgs?.length) return;

      /* Rebuild quick-jump strip */
      strip.innerHTML = pkgs
        .map((p, idx) => {
          const slug = `pkg-live-${idx + 1}`;
          return `<a href="#${slug}" class="rate-chip${p.is_featured ? " rate-chip--gold" : ""}">${escHtml(p.name)} <span>${escHtml(formatINR(p.price))}</span></a>`;
        })
        .join("");

      /* Rebuild package cards */
      grid.innerHTML = pkgs
        .map((p, idx) => {
          const slug = `pkg-live-${idx + 1}`;
          const services = Array.isArray(p.services) ? p.services : [];
          const gifts = Array.isArray(p.gifts) ? p.gifts : [];
          const mrpNum = Number(p.mrp) || 0;
          const priceNum = Number(p.price) || 0;
          const saveAmt = mrpNum > priceNum ? mrpNum - priceNum : 0;
          const labelVal = `${p.name} Wedding Package (${formatINR(priceNum)})`;
          const cardCls = [
            "package-card",
            p.is_featured && !p.is_wide ? "package-card--featured" : "",
            p.is_wide ? "package-card--wide" : "",
            p.is_featured && p.is_wide ? "package-card--super" : "",
            "reveal",
            "is-visible"
          ].filter(Boolean).join(" ");

          return `
            <article class="${cardCls}" id="${slug}">
              ${p.badge ? `<span class="package-card__badge">${escHtml(p.badge)}</span>` : ""}
              <div class="package-card__head">
                <span class="package-card__tier">Package ${String(idx + 1).padStart(2, "0")}</span>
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
                <span class="package-card__funcs">${escHtml(p.functions_text || "Haldi · Mehndi · Wedding")}</span>
              </div>
              <p class="package-card__group-label">Services Included</p>
              <ul class="package-card__list${p.is_wide ? " package-card__list--cols" : ""}">
                ${services.map((item) => `<li>${escHtml(item)}</li>`).join("")}
              </ul>
              ${gifts.length ? `
                <div class="package-card__gifts">
                  <p class="package-card__gifts-title">Complimentary Gifts</p>
                  <ul${p.is_wide ? ' class="package-card__gifts-row"' : ""}>
                    ${gifts.map((g) => `<li>${escHtml(g)}</li>`).join("")}
                  </ul>
                </div>
              ` : ""}
              <a
                href="#contact"
                class="btn ${p.is_featured ? "btn--gold" : "btn--ghost"} btn--block package-cta"
                data-package="${escHtml(labelVal)}"
              >
                Book ${escHtml(p.name)} &mdash; ${escHtml(formatINR(priceNum))}
              </a>
            </article>`;
        })
        .join("");

      /* Sync both booking form dropdowns */
      const optsHtml =
        pkgs
          .map((p) => {
            const labelVal = `${p.name} Wedding Package (${formatINR(p.price)})`;
            return `<option value="${escHtml(labelVal)}"${p.is_featured ? " selected" : ""}>${escHtml(p.name)} — ${escHtml(formatINR(p.price))}${p.badge ? ` (${escHtml(p.badge)})` : ""}</option>`;
          })
          .join("") + `<option value="Custom / Pre-Wedding Package">Custom / Pre-Wedding Quote</option>`;
      if (packageSelect) packageSelect.innerHTML = optsHtml;
      if (mPackageSelect) mPackageSelect.innerHTML = optsHtml;

      /* Re-bind Book buttons to popup modal */
      grid.querySelectorAll(".package-cta").forEach((cta) => {
        cta.addEventListener("click", (e) => {
          e.preventDefault();
          openBookModal({ pkg: cta.dataset.package });
        });
      });

      window.ClickAstraDecks?.refreshPackages?.();
      window.ClickAstraPackagesModal?.sync?.();
      window.CLICKASTRA_LIVE_PACKAGES = pkgs;
      window.ClickAstraWedTools?.refreshGenie?.();
    } catch {
      /* Gracefully retain static fallback packages if offline */
    }
  }

  syncLivePackages();
  window.ClickAstraOpenBooking = openBookModal;
})();
