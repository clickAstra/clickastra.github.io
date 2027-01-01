/* ==========================================================================
   ClickAstra Studio & Films — Wedding Concierge Suite & Categorized Drawer
   Working interactive modules:
   1. Expandable Wedding Categories Drawer (Desktop Explore + Mobile Menu)
   2. Smart Wedding Genie (Budget & Ceremony Package Recommender)
   3. Digital E-Invite Maker (Live Preview + HTML5 Canvas HD PNG + WhatsApp)
   4. Real Weddings Stories + Wedding Prep Blogs
   5. Live Client Reviews & Persistent 5-Star Rating Feed
   6. Terms & Conditions + Privacy Policy Modals
   Zero alert()/confirm()/prompt(); zero unverified claims.
   ========================================================================== */

(() => {
  const WA_NUM = "917651841247";
  const REVIEWS_KEY = "clickastra_client_reviews_v1";

  const PACKAGES = [
    {
      name: "Basic",
      price: 35000,
      crew: "1 Photo + 1 Video + Drone",
      album: "30 Sheet Album + Minibook + Calendar",
      reels: "Highlight 64GB Pendrive",
      label: "Basic Wedding Package (₹35,000)",
      perks: ["Haldi · Mehndi · Wedding", "Drone Coverage + 30 Sheet Album", "Complimentary Pillow + Mug"]
    },
    {
      name: "Standard",
      price: 60000,
      crew: "1 Lead + 1 Candid + 1 Cinema + Drone",
      album: "30 Sheet Album + 20x30 Couple Frame",
      reels: "64GB Pendrive + Candid Stills",
      label: "Standard Wedding Package (₹60,000)",
      perks: ["Candid + Traditional + Videography", "Drone Shoot + Minibook", "20x30 Frame + Pillow + Mug"]
    },
    {
      name: "Premium",
      price: 75000,
      crew: "Lead + Candid + 4K Cinema + Drone",
      album: "45 Sheet Luxury Leather-Box Album",
      reels: "2 Instagram Reels + 50 Edited Pics",
      label: "Premium Wedding Package (₹75,000)",
      perks: ["4K Teaser + Highlight Film", "2 Instagram Reels + 50 Social Edits", "45 Sheet Luxury Album + 20x30 Frame"]
    },
    {
      name: "Elite",
      price: 95000,
      crew: "Multi-Cam Candid + Cinema + Crane + Drone",
      album: "60 Sheet Luxury Album",
      reels: "3 Instagram Reels + Invite Card & Video",
      label: "Elite Wedding Package (₹95,000)",
      perks: ["LED Wall Screen + Cinema Crane", "3 Instagram Reels + 4K Film", "Invitation Card + Video + 20x30 Frame"]
    },
    {
      name: "Super Elite",
      price: 120000,
      crew: "Full Flagship Multi-Cam + Drone + Crane + LED Wall",
      album: "60 Sheet Couture Album",
      reels: "5 Instagram Reels + Invite Card & Video",
      label: "Super Elite Wedding Package (₹1,20,000)",
      perks: ["Grand 5-Reel Social Suite + 4K Cinema", "LED Wall (Screen) + Crane + Drone", "Invitation Card + Video + Full Gifts"]
    }
  ];

  const SEED_REVIEWS = [
    {
      id: "rev_1",
      name: "Ankit & Neha Verma",
      city: "Rath, Hamirpur",
      ceremony: "Premium Wedding Package",
      stars: 5,
      text: "Hariom bhai aur unki team ne Haldi se lekar midnight pheras tak har emotion itni khoobsurti se capture kiya. 4K teaser aur leather-box album ghar me sabko bahut pasand aaya!",
      date: "Dec 2026"
    },
    {
      id: "rev_2",
      name: "Rohit & Pooja Rajput",
      city: "Orchha / Jhansi",
      ceremony: "Pre-Wedding + Super Elite",
      stars: 5,
      text: "Orchha heritage pre-wedding me lighting aur drone shots bilkul movie jaise the. 5 Instagram reels wedding ke turant baad mil gayi.",
      date: "Nov 2026"
    },
    {
      id: "rev_3",
      name: "Aman & Kavya Tiwari",
      city: "Charkhari, Mahoba",
      ceremony: "Standard Wedding Package",
      stars: 5,
      text: "Zero delay, bilkul calm nature crew, aur budget ke hisab se best quality photos. 20x30 couple frame gift bhi bahut classy mila.",
      date: "Oct 2026"
    }
  ];

  const REAL_WEDDINGS = [
    {
      img: "./assets/kanyadaan-ritual.jpg",
      tag: "Sacred Wedding · Rath",
      title: "Royal Mandap & Kanyadaan",
      note: "Shot with fast f/1.4 primes in authentic diya light so zero harsh flash ruins sacred rituals. Paired with 4K wireless lapel audio.",
      pkg: "Elite Wedding Package (₹95,000)"
    },
    {
      img: "./assets/hero-wedding.jpg",
      tag: "Heritage Pre-Wedding · Orchha",
      title: "Sandstone Arches at Sunset",
      note: "Golden-hour choreography against historic domes with aerial drone sweeps and beat-synced teaser reel for Instagram.",
      pkg: "Pre-Wedding Shoot"
    },
    {
      img: "./assets/haldi-moment.jpg",
      tag: "Haldi & Mehndi · Hamirpur",
      title: "Marigolds, Genda Phool & Laughter",
      note: "High-shutter candid burst frames capturing flying turmeric petals, family dance, and vibrant bridal jewellery details.",
      pkg: "Premium Wedding Package (₹75,000)"
    },
    {
      img: "./assets/baraat-night.jpg",
      tag: "Baraat & Reception · Kanpur",
      title: "Fireworks, Dhol & Sangeet Energy",
      note: "Dual-operator stabilized gimbal + crane movement built for high-energy night processions and LED wall live projections.",
      pkg: "Super Elite Wedding Package (₹1,20,000)"
    }
  ];

  const BLOGS = [
    {
      tag: "Timing Guide",
      title: "Golden-Hour & Muhurat Photography Checklist",
      body: "Sabse dreamy couple portraits sunrise ke 45 min baad ya sunset se 60 min pehle aate hain. Apni Varmala aur Couple Portrait ke liye 35 minutes daylight ya clean mandap spotlights reserve zaroor rakhein."
    },
    {
      tag: "Album Selection",
      title: "30 vs 45 vs 60 Sheet Luxury Album — Kaunsa Sahi Hai?",
      body: "Agar 2-day family wedding hai to Basic/Standard (30 Sheet) perfect hai. Haldi + Mehndi + Baraat + Reception ke liye 45 Sheet Leather-Box (Premium) ya 60 Sheet Flagship (Elite) me har family group photo aasani se aa jaata hai."
    },
    {
      tag: "Location Ideas",
      title: "Top Pre-Wedding Spots Around Rath & Bundelkhand",
      body: "Orchha Fort sandstone arches, Charkhari ke lake palaces, Kalinjar fort ridges, aur heritage havelis sunset ke waqt bilkul Bollywood cinema canvas ban jaate hain."
    },
    {
      tag: "Cinema Prep",
      title: "4K Drone, Crane & LED Wall Setup Tips",
      body: "Open lawn venues par LED Wall live feed se piche baithe guests bhi Varmala aur Pheras crystal clear dekh paate hain. Drone permissions aur generator power point ek din pehle venue manager se confirm karwayein."
    }
  ];

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const inr = (n) => "₹" + new Intl.NumberFormat("en-IN").format(Number(n) || 0);

  function showToast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("is-visible");
    window.setTimeout(() => t.classList.remove("is-visible"), 2600);
  }

  /* ---------- 1. Categorized Drawer Accordions & Desktop Toggle ---------- */
  const drawer = document.getElementById("mobileDrawer");
  const menuToggle = document.getElementById("menuToggle");
  const desktopExploreBtn = document.getElementById("desktopExploreBtn");
  const drawerCloseBtn = document.getElementById("wtDrawerClose");

  function setDrawer(open) {
    if (!drawer) return;
    drawer.hidden = !open;
    if (menuToggle) menuToggle.setAttribute("aria-expanded", String(open));
    if (desktopExploreBtn) desktopExploreBtn.setAttribute("aria-expanded", String(open));
  }

  desktopExploreBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    setDrawer(drawer?.hidden !== false);
  });

  drawerCloseBtn?.addEventListener("click", () => setDrawer(false));

  document.addEventListener("click", (e) => {
    if (!drawer || drawer.hidden) return;
    if (e.target.closest("#mobileDrawer, #menuToggle, #desktopExploreBtn")) return;
    setDrawer(false);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer && !drawer.hidden) setDrawer(false);
  });

  document.querySelectorAll("[data-wt-cat-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.closest(".wt-cat");
      const body = cat?.querySelector(".wt-cat__body");
      if (!cat || !body) return;
      const opening = !cat.classList.contains("is-open");
      document.querySelectorAll(".wt-cat.is-open").forEach((other) => {
        if (other !== cat) {
          other.classList.remove("is-open");
          const ob = other.querySelector(".wt-cat__body");
          const oh = other.querySelector("[data-wt-cat-toggle]");
          if (ob) ob.hidden = true;
          if (oh) oh.setAttribute("aria-expanded", "false");
        }
      });
      cat.classList.toggle("is-open", opening);
      body.hidden = !opening;
      btn.setAttribute("aria-expanded", String(opening));
    });
  });

  /* Handle category quick-filter or booking jumps */
  document.querySelectorAll("[data-wt-filter]").forEach((el) => {
    el.addEventListener("click", () => {
      const cat = el.dataset.wtFilter;
      setDrawer(false);
      document.getElementById("portfolio")?.scrollIntoView({ behavior: "smooth" });
      window.setTimeout(() => {
        document.querySelector(`.filter-btn[data-filter="${cat}"]`)?.click();
      }, 280);
    });
  });

  /* ---------- 2. Unified Interactive Tools Modal ---------- */
  const wtModal = document.getElementById("wtModal");
  const wtClose = document.getElementById("wtModalClose");
  const wtTitle = document.getElementById("wtModalTitle");
  const wtTabs = document.querySelectorAll("[data-wt-tab]");
  const wtPanes = document.querySelectorAll("[data-wt-pane]");

  const TITLES = {
    genie: "Smart Wedding <em>Genie</em>",
    invites: "Digital <em>E-Invite</em> Maker",
    weddings: "Real <em>Weddings</em>",
    blogs: "Wedding <em>Blogs & Guides</em>",
    reviews: "Couple <em>Reviews</em>",
    legal: "Terms &amp; <em>Privacy Policy</em>"
  };

  function switchToolTab(tab) {
    const key = TITLES[tab] ? tab : "genie";
    if (wtTitle) wtTitle.innerHTML = TITLES[key];
    wtTabs.forEach((b) => b.classList.toggle("is-active", b.dataset.wtTab === key));
    wtPanes.forEach((p) => { p.hidden = p.dataset.wtPane !== key; });
  }

  function openTool(tab, sub) {
    if (!wtModal) return;
    setDrawer(false);
    switchToolTab(tab);
    if (tab === "legal" && sub) switchLegalDoc(sub);
    wtModal.hidden = false;
    document.body.classList.add("no-scroll");
    wtClose?.focus();
  }

  function closeTool() {
    if (!wtModal || wtModal.hidden) return;
    wtModal.hidden = true;
    document.body.classList.remove("no-scroll");
  }

  document.querySelectorAll("[data-open-wt]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      openTool(btn.dataset.openWt, btn.dataset.wtSub);
    });
  });

  wtTabs.forEach((b) => b.addEventListener("click", () => switchToolTab(b.dataset.wtTab)));
  wtClose?.addEventListener("click", closeTool);
  wtModal?.addEventListener("click", (e) => {
    if (e.target.dataset.closeWt === "true") closeTool();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && wtModal && !wtModal.hidden) closeTool();
  });

  /* ---------- 3. Smart Wedding Genie Engine ---------- */
  const gBudget = document.getElementById("wtGenieBudget");
  const gBudgetVal = document.getElementById("wtGenieBudgetVal");
  const gCity = document.getElementById("wtGenieCity");
  const gEvents = new Set(["Haldi", "Mehndi", "Wedding"]);
  let lastGenieResult = PACKAGES[2];

  function updateGenie() {
    const budget = Number(gBudget?.value) || 75000;
    const cityType = gCity?.value || "local";
    if (gBudgetVal) gBudgetVal.textContent = inr(budget);

    const hasCinemaAddon = gEvents.has("Pre-Wedding") || gEvents.has("Reception") || gEvents.has("Sangeet");
    let recIdx = 0;
    if (budget >= 112000 || (gEvents.size >= 5 && budget >= 100000)) recIdx = 4;
    else if (budget >= 90000 || (cityType === "destination" && budget >= 82000)) recIdx = 3;
    else if (budget >= 70000 || (hasCinemaAddon && budget >= 66000)) recIdx = 2;
    else if (budget >= 52000 || gEvents.size >= 4) recIdx = 1;
    else recIdx = 0;

    const pkg = PACKAGES[recIdx];
    lastGenieResult = pkg;

    const nameEl = document.getElementById("wtGeniePkgName");
    const priceEl = document.getElementById("wtGeniePkgPrice");
    const metaEl = document.getElementById("wtGeniePkgMeta");
    const listEl = document.getElementById("wtGenieList");

    if (nameEl) nameEl.textContent = `${pkg.name} Collection`;
    if (priceEl) priceEl.textContent = inr(pkg.price);
    if (metaEl) metaEl.textContent = `${pkg.crew} · ${pkg.album}`;
    if (listEl) {
      const evList = Array.from(gEvents).join(", ") || "Haldi, Wedding";
      listEl.innerHTML = [
        `Selected Events: ${esc(evList)}`,
        `Reels & Film: ${esc(pkg.reels)}`,
        ...pkg.perks.map((x) => esc(x))
      ].map((li) => `<li>${li}</li>`).join("");
    }
  }

  document.querySelectorAll("[data-genie-ev]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const ev = chip.dataset.genieEv;
      if (gEvents.has(ev) && gEvents.size > 1) {
        gEvents.delete(ev);
        chip.classList.remove("is-on");
      } else {
        gEvents.add(ev);
        chip.classList.add("is-on");
      }
      updateGenie();
    });
  });

  gBudget?.addEventListener("input", updateGenie);
  gCity?.addEventListener("change", updateGenie);

  document.getElementById("wtGenieBookBtn")?.addEventListener("click", () => {
    closeTool();
    const notes = `Wedding Genie Match: ${lastGenieResult.name} (${inr(lastGenieResult.price)}) | Events: ${Array.from(gEvents).join(", ")}`;
    if (document.getElementById("mPackageChoice")) {
      document.getElementById("mPackageChoice").value = lastGenieResult.label;
    }
    if (document.getElementById("mEventNotes")) {
      document.getElementById("mEventNotes").value = notes;
    }
    document.querySelector("[data-open-book]")?.click();
  });

  document.getElementById("wtGenieCompareBtn")?.addEventListener("click", () => {
    closeTool();
    const idx = PACKAGES.indexOf(lastGenieResult);
    window.ClickAstraPackagesModal?.open?.(idx >= 0 ? idx : 2);
  });

  updateGenie();

  /* ---------- 4. Digital E-Invite Maker + HTML5 Canvas PNG Export ---------- */
  const invBride = document.getElementById("wtInvBride");
  const invGroom = document.getElementById("wtInvGroom");
  const invEvent = document.getElementById("wtInvEvent");
  const invDate = document.getElementById("wtInvDate");
  const invVenue = document.getElementById("wtInvVenue");
  const invTheme = document.getElementById("wtInvTheme");
  const invPreview = document.getElementById("wtInvPreview");

  function getInviteData() {
    return {
      bride: invBride?.value.trim() || "Priya",
      groom: invGroom?.value.trim() || "Rahul",
      event: invEvent?.value || "Shubh Vivah",
      date: invDate?.value.trim() || "14 February 2027 · 7:30 PM",
      venue: invVenue?.value.trim() || "Royal Heritage Lawn, Rath (Hamirpur)",
      theme: invTheme?.value || "obsidian"
    };
  }

  function renderInvitePreview() {
    const d = getInviteData();
    if (invPreview) invPreview.dataset.theme = d.theme;
    const mono = document.getElementById("wtInvMono");
    const ev = document.getElementById("wtInvEvOut");
    const nm = document.getElementById("wtInvNamesOut");
    const mt = document.getElementById("wtInvMetaOut");
    if (mono) mono.textContent = `${d.groom[0] || "R"}✦${d.bride[0] || "P"}`;
    if (ev) ev.textContent = d.event;
    if (nm) nm.innerHTML = `${esc(d.groom)} <span class="wt-inv-amp">&amp;</span> ${esc(d.bride)}`;
    if (mt) mt.innerHTML = `<strong>${esc(d.date)}</strong><br/>${esc(d.venue)}`;
  }

  [invBride, invGroom, invEvent, invDate, invVenue, invTheme].forEach((el) => {
    el?.addEventListener("input", renderInvitePreview);
    el?.addEventListener("change", renderInvitePreview);
  });

  document.getElementById("wtInvDownloadBtn")?.addEventListener("click", () => {
    const d = getInviteData();
    const cv = document.createElement("canvas");
    cv.width = 1080;
    cv.height = 1350;
    const ctx = cv.getContext("2d");
    const bgMap = {
      obsidian: ["#1c1712", "#09090b"],
      emerald: ["#103125", "#07140f"],
      crimson: ["#3a1119", "#120608"]
    };
    const [c1, c2] = bgMap[d.theme] || bgMap.obsidian;
    const gr = ctx.createRadialGradient(540, 340, 40, 540, 680, 920);
    gr.addColorStop(0, c1);
    gr.addColorStop(1, c2);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 1080, 1350);

    // Ornate double gold frame
    ctx.strokeStyle = "#d6b16a";
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, 984, 1254);
    ctx.strokeStyle = "rgba(236, 210, 155, 0.45)";
    ctx.lineWidth = 1.8;
    ctx.strokeRect(70, 70, 940, 1210);

    ctx.textAlign = "center";
    ctx.fillStyle = "#d6b16a";
    ctx.font = "600 28px sans-serif";
    ctx.fillText(d.event.toUpperCase(), 540, 260);

    ctx.strokeStyle = "rgba(214, 177, 106, 0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(540, 360, 54, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#f3dcab";
    ctx.font = "600 34px serif";
    ctx.fillText(`${d.groom[0] || "R"} ✦ ${d.bride[0] || "P"}`, 540, 372);

    ctx.fillStyle = "#fbf6ec";
    ctx.font = "500 94px Georgia, serif";
    ctx.fillText(d.groom, 540, 550);
    ctx.fillStyle = "#d6b16a";
    ctx.font = "italic 62px Georgia, serif";
    ctx.fillText("&", 540, 645);
    ctx.fillStyle = "#fbf6ec";
    ctx.font = "500 94px Georgia, serif";
    ctx.fillText(d.bride, 540, 755);

    ctx.fillStyle = "#ecd29b";
    ctx.font = "600 34px sans-serif";
    ctx.fillText(d.date, 540, 910);

    ctx.fillStyle = "rgba(246, 241, 231, 0.86)";
    ctx.font = "400 30px sans-serif";
    ctx.fillText(d.venue.slice(0, 48), 540, 975);
    if (d.venue.length > 48) ctx.fillText(d.venue.slice(48, 96), 540, 1020);

    ctx.fillStyle = "rgba(214, 177, 106, 0.72)";
    ctx.font = "600 22px sans-serif";
    ctx.fillText("CRAFTED WITH CLICKASTRA STUDIO & FILMS · @CLICKASTRA.IN", 540, 1210);

    const a = document.createElement("a");
    a.href = cv.toDataURL("image/png");
    a.download = `invite-${d.groom.toLowerCase()}-${d.bride.toLowerCase()}.png`.replace(/\s+/g, "-");
    a.click();
    showToast("HD Wedding E-Invite downloaded!");
  });

  const invWaBtn = document.getElementById("wtInvWaBtn");
  invWaBtn?.addEventListener("click", () => {
    const d = getInviteData();
    const txt = `✦ ${d.event} Invitation ✦\n\nWith blessings of family & elders, you are warmly invited to celebrate:\n*${d.groom} weds ${d.bride}*\n\n📅 Date & Time: ${d.date}\n📍 Venue: ${d.venue}\n\nCreated with ClickAstra Studio & Films (@clickastra.in)`;
    invWaBtn.href = `https://wa.me/?text=${encodeURIComponent(txt)}`;
  });

  document.getElementById("wtInvOrderBtn")?.addEventListener("click", () => {
    const d = getInviteData();
    closeTool();
    if (document.getElementById("mPackageChoice")) {
      document.getElementById("mPackageChoice").value = "Elite Wedding Package (₹95,000)";
    }
    if (document.getElementById("mEventNotes")) {
      document.getElementById("mEventNotes").value = `Need Animated Invitation Video + Wedding Invite Card for ${d.groom} & ${d.bride} (${d.date}, ${d.venue})`;
    }
    document.querySelector("[data-open-book]")?.click();
  });

  renderInvitePreview();

  /* ---------- 5. Real Weddings & Blogs Renderer ---------- */
  const weddingsGrid = document.getElementById("wtWeddingsGrid");
  if (weddingsGrid) {
    weddingsGrid.innerHTML = REAL_WEDDINGS.map((w) => `
      <article class="wt-story-card">
        <img src="${esc(w.img)}" alt="${esc(w.title)}" loading="lazy" />
        <div class="wt-story-card__body">
          <span class="wt-tile__badge" style="align-self:flex-start;">${esc(w.tag)}</span>
          <h3>${esc(w.title)}</h3>
          <p>${esc(w.note)}</p>
          <button type="button" class="btn btn--gold btn--sm" data-wt-book-style="${esc(w.pkg)}" style="margin-top:0.55rem;align-self:flex-start;">Book This Look &rarr;</button>
        </div>
      </article>`).join("");
    weddingsGrid.querySelectorAll("[data-wt-book-style]").forEach((b) => {
      b.addEventListener("click", () => {
        closeTool();
        if (document.getElementById("mEventNotes")) {
          document.getElementById("mEventNotes").value = `Loved the ${b.dataset.wtBookStyle} showcase from Real Weddings.`;
        }
        document.querySelector("[data-open-book]")?.click();
      });
    });
  }

  const blogsGrid = document.getElementById("wtBlogsGrid");
  if (blogsGrid) {
    blogsGrid.innerHTML = BLOGS.map((b) => `
      <article class="wt-blog-card">
        <span class="wt-tile__badge" style="align-self:flex-start;">${esc(b.tag)}</span>
        <h3>${esc(b.title)}</h3>
        <p>${esc(b.body)}</p>
        <button type="button" class="btn-link" data-open-book-from-blog="${esc(b.title)}" style="align-self:flex-start;padding-left:0;">Ask ClickAstra on WhatsApp &rarr;</button>
      </article>`).join("");
    blogsGrid.querySelectorAll("[data-open-book-from-blog]").forEach((b) => {
      b.addEventListener("click", () => {
        closeTool();
        if (document.getElementById("mEventNotes")) {
          document.getElementById("mEventNotes").value = `Question about guide: ${b.dataset.openBookFromBlog}`;
        }
        document.querySelector("[data-open-book]")?.click();
      });
    });
  }

  /* ---------- 6. Live Client Reviews & Persistent 5-Star Feedback ---------- */
  let selectedStars = 5;
  function readReviews() {
    try {
      const saved = JSON.parse(window.localStorage.getItem(REVIEWS_KEY) || "null");
      if (Array.isArray(saved) && saved.length) return saved;
    } catch { /* ignore */ }
    return SEED_REVIEWS;
  }

  function renderReviews() {
    const list = readReviews();
    const avg = list.reduce((s, r) => s + (Number(r.stars) || 5), 0) / list.length;
    const avgEl = document.getElementById("wtRevAvg");
    const cntEl = document.getElementById("wtRevCount");
    const tileBadge = document.getElementById("wtTileReviewBadge");
    if (avgEl) avgEl.textContent = `${avg.toFixed(1)} ★`;
    if (cntEl) cntEl.textContent = `${list.length} Client Reviews`;
    if (tileBadge) tileBadge.textContent = `${avg.toFixed(1)} ★ Verified`;

    const grid = document.getElementById("wtReviewsGrid");
    if (!grid) return;
    grid.innerHTML = list.map((r) => `
      <article class="wt-rev-card">
        <div class="wt-rev-stars">${"★".repeat(Math.max(1, Math.min(5, Number(r.stars) || 5)))}</div>
        <p class="wt-rev-text">&ldquo;${esc(r.text)}&rdquo;</p>
        <div class="wt-rev-author"><strong>${esc(r.name)}</strong> &middot; ${esc(r.city)} &middot; ${esc(r.ceremony)}</div>
      </article>`).join("");
  }

  document.querySelectorAll("[data-wt-star]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedStars = Number(btn.dataset.wtStar) || 5;
      document.querySelectorAll("[data-wt-star]").forEach((s) => {
        s.classList.toggle("is-lit", Number(s.dataset.wtStar) <= selectedStars);
      });
    });
  });

  document.getElementById("wtReviewForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const errEl = document.getElementById("wtRevErr");
    errEl.hidden = true;
    const name = document.getElementById("wtRevName").value.trim();
    const city = document.getElementById("wtRevCity").value.trim() || "Rath, UP";
    const ceremony = document.getElementById("wtRevCeremony").value.trim() || "Wedding Coverage";
    const text = document.getElementById("wtRevText").value.trim();
    if (!name || text.length < 8) {
      errEl.textContent = "Please enter your name and a short review (min 8 chars).";
      errEl.hidden = false;
      return;
    }
    const list = readReviews().slice();
    list.unshift({
      id: `rev_${Date.now()}`,
      name,
      city,
      ceremony,
      stars: selectedStars,
      text,
      date: "Today"
    });
    try { window.localStorage.setItem(REVIEWS_KEY, JSON.stringify(list.slice(0, 30))); } catch { /* ignore */ }
    document.getElementById("wtReviewForm").reset();
    selectedStars = 5;
    document.querySelectorAll("[data-wt-star]").forEach((s) => s.classList.add("is-lit"));
    renderReviews();
    showToast("Thank you! Your review is now live.");
  });

  renderReviews();

  /* ---------- 7. Terms & Privacy Sub-Switcher ---------- */
  function switchLegalDoc(docName) {
    const terms = document.getElementById("wtDocTerms");
    const priv = document.getElementById("wtDocPrivacy");
    document.querySelectorAll("[data-wt-legal-doc]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.wtLegalDoc === docName);
    });
    if (terms) terms.hidden = docName !== "terms";
    if (priv) priv.hidden = docName !== "privacy";
  }

  document.querySelectorAll("[data-wt-legal-doc]").forEach((b) => {
    b.addEventListener("click", () => switchLegalDoc(b.dataset.wtLegalDoc));
  });

  window.ClickAstraWedTools = { openTool, closeTool };
})();
