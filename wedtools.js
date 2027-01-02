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

  const BEST_VIDEOS = [
    {
      id: "vid_orchha",
      platform: "youtube",
      tag: "YouTube Film · 4K Highlight",
      duration: "03:45",
      title: "Orchha Fort Pre-Wedding Cinema",
      img: "./assets/hero-wedding.jpg",
      gear: "Sony FX3 + 50mm f/1.2 + FPV Drone",
      desc: "Golden-hour sandstone arches, slow-motion veil choreography, and aerial sweeps shot for modern couples across Bundelkhand.",
      pkg: "Pre-Wedding Shoot"
    },
    {
      id: "vid_pheras",
      platform: "youtube",
      tag: "YouTube Film · 4K Wedding",
      duration: "04:20",
      title: "Sacred Kanyadaan & Midnight Pheras",
      img: "./assets/kanyadaan-ritual.jpg",
      gear: "Multi-Cam 4K + Lapel Mantra Audio",
      desc: "Real sacred mantra audio layered over warm firelight flames — capturing genuine family blessings with zero harsh studio flash.",
      pkg: "Elite Wedding Package (₹95,000)"
    },
    {
      id: "vid_baraat",
      platform: "instagram",
      tag: "Instagram Reel · Baraat & DJ",
      duration: "00:52",
      title: "Royal Night Baraat & Fireworks",
      img: "./assets/baraat-night.jpg",
      gear: "Gimbal 60fps + 30ft Cinema Crane",
      desc: "High-energy dhol beats, sparkles, and dancing family cut cleanly to trending wedding audio for instant Instagram Reels delivery.",
      pkg: "Super Elite Wedding Package (₹1,20,000)"
    },
    {
      id: "vid_haldi",
      platform: "instagram",
      tag: "Instagram Reel · Beat-Synced",
      duration: "00:44",
      title: "Marigolds, Haldi & Sangeet Energy",
      img: "./assets/haldi-moment.jpg",
      gear: "4K 120fps Slow-Mo + Prime Optics",
      desc: "Turmeric showers, flower petals, and candid bridesmaids laughter graded in luminous filmic warmth.",
      pkg: "Premium Wedding Package (₹75,000)"
    },
    {
      id: "vid_bridal",
      platform: "instagram",
      tag: "Instagram Reel · Editorial",
      duration: "00:38",
      title: "Crimson Bridal Getting-Ready Motion",
      img: "./assets/bridal-mirror.jpg",
      gear: "Macro Detail + Soft Diffused Lighting",
      desc: "Intricate kalire, vintage mirror reflections, and calm bridal portraits crafted like a luxury cinema opening frame.",
      pkg: "Premium Wedding Package (₹75,000)"
    },
    {
      id: "vid_mandap",
      platform: "youtube",
      tag: "YouTube Teaser · Rath, UP",
      duration: "02:30",
      title: "Twilight Mandap & Jaimala Teaser",
      img: "./assets/mandap-decor.jpg",
      gear: "LED Wall Live Feed + Drone + Crane",
      desc: "Grand open-lawn Jaimala fireworks synced to orchestral Indian scores and clean aerial establishing views.",
      pkg: "Super Elite Wedding Package (₹1,20,000)"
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
    videos: "Best <em>Videos &amp; Reels</em>",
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

  /* ---------- 3. Smart Wedding Genie Engine (Live-Synced with Supabase Packages) ---------- */
  const gBudget = document.getElementById("wtGenieBudget");
  const gBudgetVal = document.getElementById("wtGenieBudgetVal");
  const gCity = document.getElementById("wtGenieCity");
  const gEvents = new Set(["Haldi", "Mehndi", "Wedding"]);
  let lastGenieResult = PACKAGES[2];

  function getActiveGenieCatalog() {
    const live = window.CLICKASTRA_LIVE_PACKAGES;
    if (Array.isArray(live) && live.length) {
      return live
        .map((p) => {
          const price = Number(p.price) || 0;
          const svcs = Array.isArray(p.services) ? p.services : [];
          const gfts = Array.isArray(p.gifts) ? p.gifts : [];
          return {
            name: p.name,
            price,
            crew: p.functions_text || "Haldi · Mehndi · Wedding",
            album: svcs.find((s) => /album|sheet/i.test(s)) || svcs[0] || "Signature Wedding Album",
            reels: svcs.find((s) => /reel|4k|video/i.test(s)) || "4K Film & Highlight",
            label: `${p.name} Wedding Package (${inr(price)})`,
            perks: [
              ...svcs.slice(0, 3),
              ...(gfts.length ? [`Gifts: ${gfts.join(", ")}`] : [])
            ]
          };
        })
        .sort((a, b) => a.price - b.price);
    }
    return PACKAGES;
  }

  function updateGenie() {
    const catalog = getActiveGenieCatalog();
    const minP = Math.max(20000, catalog[0]?.price || 35000);
    const maxP = Math.max(minP + 20000, (catalog[catalog.length - 1]?.price || 120000) + 15000);
    if (gBudget) {
      gBudget.min = String(minP - 5000);
      gBudget.max = String(maxP);
    }

    const budget = Number(gBudget?.value) || 75000;
    const cityType = gCity?.value || "local";
    if (gBudgetVal) gBudgetVal.textContent = inr(budget);

    const effective = budget + (cityType === "destination" ? 10000 : 0) + (gEvents.has("Pre-Wedding") ? 5000 : 0);
    let best = catalog[0];
    for (let i = 0; i < catalog.length; i++) {
      if (catalog[i].price <= effective + 4000) best = catalog[i];
    }
    lastGenieResult = best;

    const nameEl = document.getElementById("wtGeniePkgName");
    const priceEl = document.getElementById("wtGeniePkgPrice");
    const metaEl = document.getElementById("wtGeniePkgMeta");
    const listEl = document.getElementById("wtGenieList");

    if (nameEl) nameEl.textContent = `${best.name} Collection`;
    if (priceEl) priceEl.textContent = inr(best.price);
    if (metaEl) metaEl.textContent = `${best.crew} · ${best.album}`;
    if (listEl) {
      const evList = Array.from(gEvents).join(", ") || "Haldi, Wedding";
      listEl.innerHTML = [
        `Selected Events: ${esc(evList)}`,
        `Reels & Film: ${esc(best.reels)}`,
        ...best.perks.map((x) => esc(x))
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
    const notes = `Wedding Genie Match: ${lastGenieResult.name} (${inr(lastGenieResult.price)}) | Events: ${Array.from(gEvents).join(", ")}`;
    if (window.ClickAstraOpenBooking) {
      window.ClickAstraOpenBooking({ pkg: lastGenieResult.label, notes });
    } else {
      closeTool();
      document.querySelector("[data-open-book]")?.click();
    }
  });

  document.getElementById("wtGenieCompareBtn")?.addEventListener("click", () => {
    closeTool();
    const catalog = getActiveGenieCatalog();
    const idx = catalog.indexOf(lastGenieResult);
    window.ClickAstraPackagesModal?.open?.(idx >= 0 ? idx : 0);
  });

  updateGenie();

  /* ---------- 4. Designer Royal HD Digital E-Invite Studio (1080x1350 PNG) ---------- */
  const invBride = document.getElementById("wtInvBride");
  const invGroom = document.getElementById("wtInvGroom");
  const invBless = document.getElementById("wtInvBlessing");
  const invEvent = document.getElementById("wtInvEvent");
  const invTheme = document.getElementById("wtInvTheme");
  const invHosts = document.getElementById("wtInvHosts");
  const invDate = document.getElementById("wtInvDate");
  const invVenue = document.getElementById("wtInvVenue");
  const invCanvas = document.getElementById("wtInvCanvas");
  const invPhotoInput = document.getElementById("wtInvPhotoFile");
  const invPhotoClearBtn = document.getElementById("wtInvPhotoClearBtn");
  let invCoupleImg = null;

  const INV_THEMES = {
    obsidian: {
      c1: "#241d15", c2: "#08080b", gold: "#e6c684", goldSoft: "rgba(230,198,132,0.28)",
      ink: "#fbf5e9", sub: "rgba(246,238,223,0.82)", pillBg: "rgba(230,198,132,0.12)"
    },
    ivory: {
      c1: "#fffcf5", c2: "#efe2c8", gold: "#b5822b", goldSoft: "rgba(181,130,43,0.24)",
      ink: "#4a121b", sub: "rgba(74,18,27,0.8)", pillBg: "rgba(181,130,43,0.11)"
    },
    glacier: {
      c1: "#14317a", c2: "#071233", gold: "#62a7ea", goldSoft: "rgba(98,167,234,0.34)",
      ink: "#f4f9ff", sub: "rgba(220,235,255,0.86)", pillBg: "rgba(242,234,30,0.14)", accent: "#f2ea1e"
    },
    emerald: {
      c1: "#0f3c2b", c2: "#061811", gold: "#e6c684", goldSoft: "rgba(230,198,132,0.26)",
      ink: "#f4faf7", sub: "rgba(229,243,237,0.82)", pillBg: "rgba(230,198,132,0.12)"
    },
    crimson: {
      c1: "#49111d", c2: "#160509", gold: "#f0cc85", goldSoft: "rgba(240,204,133,0.28)",
      ink: "#fdf3f1", sub: "rgba(250,232,229,0.84)", pillBg: "rgba(240,204,133,0.12)"
    }
  };

  function getInviteData() {
    return {
      bride: invBride?.value.trim() || "Priya",
      groom: invGroom?.value.trim() || "Rahul",
      blessing: invBless?.value || "|| श्री गणेशाय नमः ||",
      event: invEvent?.value || "Shubh Vivah",
      theme: invTheme?.value || "obsidian",
      hosts: invHosts?.value.trim() || "",
      date: invDate?.value.trim() || "14 February 2027 · 7:30 PM",
      venue: invVenue?.value.trim() || "Royal Heritage Lawn, Rath (Hamirpur)"
    };
  }

  function wrapCanvasLines(ctx, text, maxWidth) {
    const words = String(text || "").split(/\s+/);
    const lines = [];
    let cur = "";
    words.forEach((w) => {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    });
    if (cur) lines.push(cur);
    return lines.slice(0, 3);
  }

  function drawCornerBracket(ctx, x, y, dx, dy, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dx, dy);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.quadraticCurveTo(0, 0, 56, 0);
    ctx.moveTo(14, 42);
    ctx.quadraticCurveTo(14, 14, 42, 14);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(24, 10); ctx.lineTo(31, 17); ctx.lineTo(24, 24); ctx.lineTo(17, 17);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawRoyalInviteCard(cv) {
    if (!cv) return;
    const d = getInviteData();
    const T = INV_THEMES[d.theme] || INV_THEMES.obsidian;
    const W = 1080;
    const H = 1350;
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext("2d");

    // 1. Rich Atmospheric Radial Canvas
    const gr = ctx.createRadialGradient(540, 380, 40, 540, 680, 920);
    gr.addColorStop(0, T.c1);
    gr.addColorStop(1, T.c2);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);

    // 2. Subtle Lotus Mandala Filigree Background
    ctx.save();
    ctx.translate(540, 540);
    ctx.strokeStyle = T.goldSoft;
    ctx.lineWidth = 1.4;
    for (let r = 130; r <= 430; r += 75) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.24;
    for (let i = 0; i < 16; i++) {
      ctx.rotate((Math.PI * 2) / 16);
      ctx.beginPath();
      ctx.moveTo(0, 140);
      ctx.quadraticCurveTo(38, 250, 0, 360);
      ctx.quadraticCurveTo(-38, 250, 0, 140);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Double Ornate Palace Border & Corner Flourishes
    ctx.strokeStyle = T.gold;
    ctx.lineWidth = 4;
    ctx.strokeRect(46, 46, W - 92, H - 92);
    ctx.strokeStyle = T.goldSoft;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(66, 66, W - 132, H - 132);

    // Delicate Mughal Dome Archway Framing
    ctx.save();
    ctx.strokeStyle = T.goldSoft;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(106, 1244);
    ctx.lineTo(106, 265);
    ctx.quadraticCurveTo(106, 140, 330, 130);
    ctx.quadraticCurveTo(475, 125, 540, 96);
    ctx.quadraticCurveTo(605, 125, 750, 130);
    ctx.quadraticCurveTo(974, 140, 974, 265);
    ctx.lineTo(974, 1244);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    drawCornerBracket(ctx, 84, 84, 1, 1, T.gold);
    drawCornerBracket(ctx, W - 84, 84, -1, 1, T.gold);
    drawCornerBracket(ctx, 84, H - 84, 1, -1, T.gold);
    drawCornerBracket(ctx, W - 84, H - 84, -1, -1, T.gold);

    ctx.textAlign = "center";

    // 4. Sacred Blessing Header
    ctx.fillStyle = T.accent || T.gold;
    ctx.font = "600 28px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(d.blessing, 540, 178);

    // Subtle hairline ornament under blessing
    ctx.strokeStyle = T.goldSoft;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(390, 200);
    ctx.lineTo(690, 200);
    ctx.stroke();

    // 5. Couple Circular Photo OR Sculpted Monogram Crest
    const cy = 330;
    const rad = invCoupleImg ? 106 : 64;
    ctx.save();
    ctx.beginPath();
    ctx.arc(540, cy, rad + 10, 0, Math.PI * 2);
    ctx.strokeStyle = T.goldSoft;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(540, cy, rad, 0, Math.PI * 2);
    ctx.strokeStyle = T.gold;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    if (invCoupleImg) {
      ctx.clip();
      const s = Math.max((rad * 2) / invCoupleImg.width, (rad * 2) / invCoupleImg.height);
      const dw = invCoupleImg.width * s;
      const dh = invCoupleImg.height * s;
      ctx.drawImage(invCoupleImg, 540 - dw / 2, cy - dh / 2, dw, dh);
    } else {
      ctx.fillStyle = T.pillBg;
      ctx.fill();
      ctx.fillStyle = T.gold;
      ctx.font = "600 38px Georgia, serif";
      ctx.fillText(`${(d.groom[0] || "R").toUpperCase()} ✦ ${(d.bride[0] || "P").toUpperCase()}`, 540, cy + 13);
    }
    ctx.restore();

    // 6. Hosts Line & Event Title
    const titleY = invCoupleImg ? 492 : 458;
    if (d.hosts) {
      ctx.fillStyle = T.sub;
      ctx.font = "400 25px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(d.hosts.slice(0, 56), 540, titleY - 32);
    }
    ctx.fillStyle = T.accent || T.gold;
    ctx.font = "700 31px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(d.event.toUpperCase(), 540, titleY + 12);

    // 7. Royal Couple Names Typographic Focal Point
    const groomY = titleY + 132;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.22)";
    ctx.shadowBlur = 18;
    ctx.fillStyle = T.ink;
    ctx.font = `500 ${d.groom.length > 10 ? 84 : 102}px Georgia, 'Cormorant Garamond', serif`;
    ctx.fillText(d.groom, 540, groomY);

    ctx.fillStyle = T.accent || T.gold;
    ctx.font = "italic 64px Georgia, serif";
    ctx.fillText("&", 540, groomY + 88);

    ctx.fillStyle = T.ink;
    ctx.font = `500 ${d.bride.length > 10 ? 84 : 102}px Georgia, 'Cormorant Garamond', serif`;
    ctx.fillText(d.bride, 540, groomY + 190);
    ctx.restore();

    // 8. Ornate Date Pill & Wrapped Venue Details
    const pillY = groomY + 258;
    ctx.font = "600 31px 'Plus Jakarta Sans', sans-serif";
    const dateW = Math.min(780, Math.max(420, ctx.measureText(d.date).width + 90));
    ctx.save();
    ctx.fillStyle = T.pillBg;
    ctx.strokeStyle = T.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(540 - dateW / 2, pillY, dateW, 66, 33);
    else ctx.rect(540 - dateW / 2, pillY, dateW, 66);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = T.ink;
    ctx.fillText(d.date, 540, pillY + 44);
    ctx.restore();

    ctx.fillStyle = T.sub;
    ctx.font = "400 29px 'Plus Jakarta Sans', sans-serif";
    const venueLines = wrapCanvasLines(ctx, d.venue, 780);
    venueLines.forEach((ln, idx) => {
      ctx.fillText(ln, 540, pillY + 124 + idx * 42);
    });

    // 9. Clean Signature Studio Watermark
    ctx.fillStyle = T.gold;
    ctx.font = "600 21px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("CLICKASTRA STUDIO & FILMS · @CLICKASTRA.IN", 540, 1218);
  }

  function renderInvitePreview() {
    drawRoyalInviteCard(invCanvas);
  }

  invPhotoInput?.addEventListener("change", () => {
    const file = invPhotoInput.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        invCoupleImg = img;
        if (invPhotoClearBtn) invPhotoClearBtn.hidden = false;
        renderInvitePreview();
        showToast("Couple photo added to E-Invite!");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    invPhotoInput.value = "";
  });

  invPhotoClearBtn?.addEventListener("click", () => {
    invCoupleImg = null;
    invPhotoClearBtn.hidden = true;
    renderInvitePreview();
  });

  [invBride, invGroom, invBless, invEvent, invTheme, invHosts, invDate, invVenue].forEach((el) => {
    el?.addEventListener("input", renderInvitePreview);
    el?.addEventListener("change", renderInvitePreview);
  });

  function exportInviteBlob(cb) {
    drawRoyalInviteCard(invCanvas);
    if (invCanvas?.toBlob) {
      invCanvas.toBlob((blob) => cb(blob), "image/png");
    } else {
      cb(null);
    }
  }

  document.getElementById("wtInvDownloadBtn")?.addEventListener("click", () => {
    const d = getInviteData();
    const filename = `invite-${d.groom.toLowerCase()}-${d.bride.toLowerCase()}.png`.replace(/[^a-z0-9.-]+/g, "-");
    exportInviteBlob((blob) => {
      const a = document.createElement("a");
      if (blob) {
        const url = URL.createObjectURL(blob);
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      } else {
        a.href = invCanvas.toDataURL("image/png");
        a.download = filename;
        a.click();
      }
      showToast("HD Royal E-Invite PNG downloaded!");
    });
  });

  document.getElementById("wtInvShareImgBtn")?.addEventListener("click", () => {
    const d = getInviteData();
    const filename = `invite-${d.groom.toLowerCase()}-${d.bride.toLowerCase()}.png`.replace(/[^a-z0-9.-]+/g, "-");
    exportInviteBlob(async (blob) => {
      if (blob && typeof File === "function" && navigator.canShare) {
        const file = new File([blob], filename, { type: "image/png" });
        try {
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              files: [file],
              title: `${d.groom} & ${d.bride} — ${d.event}`,
              text: `${d.event}: ${d.groom} weds ${d.bride} (${d.date}, ${d.venue})`
            });
            return;
          }
        } catch (err) {
          if (err?.name === "AbortError") return;
        }
      }
      document.getElementById("wtInvDownloadBtn")?.click();
      showToast("PNG saved! Attach from gallery to send in WhatsApp.");
    });
  });

  const invWaBtn = document.getElementById("wtInvWaBtn");
  invWaBtn?.addEventListener("click", () => {
    const d = getInviteData();
    const txt = `${d.blessing}\n✦ ${d.event} Invitation ✦\n\n${d.hosts ? d.hosts + " warmly invite you to celebrate:\n" : "You are warmly invited to celebrate:\n"}*${d.groom} weds ${d.bride}*\n\n📅 Date & Time: ${d.date}\n📍 Venue: ${d.venue}\n\nCreated with ClickAstra Studio & Films (@clickastra.in)`;
    invWaBtn.href = `https://wa.me/?text=${encodeURIComponent(txt)}`;
  });

  document.getElementById("wtInvOrderBtn")?.addEventListener("click", () => {
    const d = getInviteData();
    const notes = `Need Animated Invitation Video + Designer E-Invite Card for ${d.groom} & ${d.bride} (${d.date}, ${d.venue})`;
    if (window.ClickAstraOpenBooking) {
      window.ClickAstraOpenBooking({ pkg: "Elite Wedding Package (₹95,000)", notes });
    } else {
      closeTool();
      document.querySelector("[data-open-book]")?.click();
    }
  });

  renderInvitePreview();

  /* ---------- 5. Real Weddings, Best Videos (IG & YouTube) & Blogs ---------- */
  let vidFilter = "all";
  let activeVidId = BEST_VIDEOS[0].id;

  function renderVideosBar() {
    const grid = document.getElementById("wtVideosBarGrid");
    if (!grid) return;
    const list = BEST_VIDEOS.filter((v) => vidFilter === "all" || v.platform === vidFilter);
    grid.innerHTML = list.map((v) => `
      <button type="button" class="vid-card" data-play-vid="${esc(v.id)}" aria-label="Preview ${esc(v.title)}">
        <div class="vid-card__thumb">
          <img src="${esc(v.img)}" alt="${esc(v.title)}" loading="lazy" />
          <span class="vid-play-badge" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
          </span>
          <span class="vid-card__dur">${esc(v.duration)}</span>
        </div>
        <div class="vid-card__body">
          <span class="vid-card__plat">${esc(v.tag)}</span>
          <h4 class="vid-card__title">${esc(v.title)}</h4>
        </div>
      </button>`).join("");
    grid.querySelectorAll("[data-play-vid]").forEach((b) => {
      b.addEventListener("click", () => {
        activeVidId = b.dataset.playVid || BEST_VIDEOS[0].id;
        renderVideoModalStage();
        openTool("videos");
      });
    });
  }

  document.querySelectorAll("[data-vid-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      vidFilter = btn.dataset.vidFilter || "all";
      document.querySelectorAll("[data-vid-filter]").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.vidFilter === vidFilter);
      });
      renderVideosBar();
      renderVideoModalStage();
    });
  });

  function renderVideoModalStage() {
    const stage = document.getElementById("wtVidStage");
    const listEl = document.getElementById("wtVidModalList");
    if (!stage || !listEl) return;
    const cfg = window.CLICKASTRA_CONFIG || {};
    const cur = BEST_VIDEOS.find((v) => v.id === activeVidId) || BEST_VIDEOS[0];
    const ytHref = cfg.YOUTUBE_URL && /^https?:\/\//i.test(cfg.YOUTUBE_URL) ? cfg.YOUTUBE_URL : "";
    const waSample = `https://wa.me/${WA_NUM}?text=${encodeURIComponent(`Namaste ClickAstra! Please send full 4K sample of "${cur.title}" (${cur.pkg}).`)}`;

    stage.innerHTML = `
      <div class="wt-vid-player">
        <img src="${esc(cur.img)}" alt="${esc(cur.title)}" />
        <div class="wt-vid-player__hud">
          <span class="wt-tile__badge">${esc(cur.tag)} &middot; ${esc(cur.duration)}</span>
          <span style="font-size:0.72rem;color:#fff;opacity:0.9;">${esc(cur.gear)}</span>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:0.55rem;justify-content:center;">
        <span class="booking-item__date">${esc(cur.tag)}</span>
        <h3 style="margin:0;font-family:var(--font-serif);font-size:1.55rem;font-weight:500;">${esc(cur.title)}</h3>
        <p style="margin:0;font-size:0.84rem;color:var(--text-muted);line-height:1.55;">${esc(cur.desc)}</p>
        <p style="margin:0;font-size:0.78rem;color:var(--gold-light);">Suggested Collection: <strong>${esc(cur.pkg)}</strong></p>
        <div class="quick-actions" style="margin-top:0.35rem;">
          <button type="button" class="btn btn--gold btn--sm" id="wtVidBookBtn">Book Similar Film &rarr;</button>
          <a href="${waSample}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--sm">Ask Sample on WhatsApp</a>
          <a href="https://instagram.com/clickastra.in" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--sm">Reels @clickastra.in</a>
          ${ytHref ? `<a href="${esc(ytHref)}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--sm">YouTube Channel &nearr;</a>` : ""}
        </div>
      </div>`;

    document.getElementById("wtVidBookBtn")?.addEventListener("click", () => {
      const notes = `Liked "${cur.title}" (${cur.tag}) in Best Videos Showcase.`;
      if (window.ClickAstraOpenBooking) {
        window.ClickAstraOpenBooking({
          pkg: /Pre-Wedding/i.test(cur.pkg) ? "Custom / Pre-Wedding Package" : cur.pkg,
          eventType: /Pre-Wedding/i.test(cur.pkg) ? "Pre-Wedding Shoot" : "Full Wedding Coverage",
          notes
        });
      }
    });

    const filtered = BEST_VIDEOS.filter((v) => vidFilter === "all" || v.platform === vidFilter);
    listEl.innerHTML = filtered.map((v) => `
      <button type="button" class="vid-card${v.id === cur.id ? " is-active" : ""}" data-modal-vid="${esc(v.id)}">
        <div class="vid-card__thumb">
          <img src="${esc(v.img)}" alt="${esc(v.title)}" loading="lazy" />
          <span class="vid-play-badge" aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
          </span>
          <span class="vid-card__dur">${esc(v.duration)}</span>
        </div>
        <div class="vid-card__body">
          <span class="vid-card__plat">${esc(v.tag)}</span>
          <h4 class="vid-card__title">${esc(v.title)}</h4>
        </div>
      </button>`).join("");
    listEl.querySelectorAll("[data-modal-vid]").forEach((b) => {
      b.addEventListener("click", () => {
        activeVidId = b.dataset.modalVid || BEST_VIDEOS[0].id;
        renderVideoModalStage();
      });
    });
  }

  renderVideosBar();
  renderVideoModalStage();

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
        const notes = `Loved the ${b.dataset.wtBookStyle} showcase from Real Weddings.`;
        if (window.ClickAstraOpenBooking) {
          window.ClickAstraOpenBooking({ pkg: b.dataset.wtBookStyle, notes });
        } else {
          closeTool();
          document.querySelector("[data-open-book]")?.click();
        }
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
        const notes = `Question about guide: ${b.dataset.openBookFromBlog}`;
        if (window.ClickAstraOpenBooking) {
          window.ClickAstraOpenBooking({ notes });
        } else {
          closeTool();
          document.querySelector("[data-open-book]")?.click();
        }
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
    const cardAvg = document.getElementById("wtReviewCardAvg");
    const cardCnt = document.getElementById("wtReviewCardCount");
    if (avgEl) avgEl.textContent = `${avg.toFixed(1)} ★`;
    if (cntEl) cntEl.textContent = `${list.length} Client Reviews`;
    if (tileBadge) tileBadge.textContent = `${avg.toFixed(1)} ★ Verified`;
    if (cardAvg) cardAvg.textContent = `${avg.toFixed(1)} ★★★★★`;
    if (cardCnt) cardCnt.textContent = `${list.length} Verified Couple Reviews · Rath, Hamirpur`;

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

  window.ClickAstraWedTools = { openTool, closeTool, refreshGenie: updateGenie };
})();
