/* ==========================================================================
   ClickAstra Global Logged-In Floating Bar (Instagram-Style)
   - Shows ONLY when user is logged in (across index.html, portal.html, glass-gallery.html)
   - 5 live working actions: Home | My Bookings (badge) | Book/Inquiry (badge) | Search | Profile
   - Includes real-time Search overlay (Bookings, Packages, Portfolio, Tools)
   - Includes Instagram Profile Quick-Manage sheet right from the Profile logo
   ========================================================================== */

(() => {
  if (document.body?.dataset?.portalMode === "admin") return;

  const CFG = window.CLICKASTRA_CONFIG || {};
  const STUDIO_WA = CFG.STUDIO_WHATSAPP || "917651841247";
  const PATH = (window.location.pathname || "").toLowerCase();
  const IS_PORTAL = PATH.endsWith("/portal.html") || PATH === "/portal.html";
  const IS_GALLERY = PATH.endsWith("/glass-gallery.html");
  const IS_HOME = !IS_PORTAL && !IS_GALLERY;

  const FALLBACK_PACKAGES = [
    { name: "Basic", price: 35000, functions_text: "Haldi · Mehndi · Wedding", badge: "" },
    { name: "Standard", price: 60000, functions_text: "Haldi · Mehndi · Wedding", badge: "" },
    { name: "Premium", price: 75000, functions_text: "Haldi · Mehndi · Wedding", badge: "Popular" },
    { name: "Elite", price: 95000, functions_text: "Haldi · Mehndi · Wedding", badge: "" },
    { name: "Super Elite", price: 120000, functions_text: "Haldi · Mehndi · Wedding", badge: "Grand Cinema" }
  ];

  const CATEGORY_ITEMS = [
    { key: "haldi", title: "Haldi Ceremony Photos", sub: "Golden sunlight & turmeric rituals" },
    { key: "mehndi", title: "Mehndi Details", sub: "Henna patterns & festive candid shots" },
    { key: "jaymaala", title: "Jaymaala & Pheras", sub: "Royal stage & sacred fire rituals" },
    { key: "kanyadaan", title: "Kanyadaan Ritual", sub: "Emotional family moments" },
    { key: "vidai", title: "Vidai & Griha Pravesh", sub: "Heartfelt farewell frames" },
    { key: "prewedding", title: "Pre-Wedding Shoots", sub: "Cinematic couple stories" },
    { key: "bridal", title: "Bridal Portraits", sub: "Couture lehenga & jewellery frames" },
    { key: "bts", title: "Behind the Lens", sub: "ClickAstra crew & camera craft" },
    { key: "album", title: "Wedding Album PDFs", sub: "Sample printed album layouts" }
  ];

  const FALLBACK_EXPLORE = [
    { title: "Royal Mandap Cinema", tag: "Wedding", src: "./assets/hero-wedding.jpg" },
    { title: "Golden Haldi Glow", tag: "Haldi", src: "./assets/haldi-moment.jpg" },
    { title: "Bridal Couture Portrait", tag: "Bridal", src: "./assets/bridal-portrait.jpg" },
    { title: "Mehndi Details", tag: "Mehndi", src: "./assets/mehndi-details.jpg" },
    { title: "Sacred Pheras Fire", tag: "Pheras", src: "./assets/pheras-fire.jpg" },
    { title: "Kanyadaan Emotion", tag: "Kanyadaan", src: "./assets/kanyadaan-ritual.jpg" },
    { title: "Vidai & Griha Pravesh", tag: "Vidai", src: "./assets/grihapravesh-ritual.jpg" },
    { title: "Mirror Bridal Frame", tag: "Bridal", src: "./assets/bridal-mirror.jpg" },
    { title: "Royal Mandap Decor", tag: "Mandap", src: "./assets/mandap-decor.jpg" },
    { title: "Behind the Lens", tag: "BTS", src: "./assets/behind-the-lens.jpg" },
    { title: "Founder Hariom Shakhya", tag: "Studio", src: "./assets/founder-hariom.jpg" },
    { title: "ClickAstra Films", tag: "ClickAstra", src: "./assets/founder-avatar.jpg" }
  ];

  const TOOL_ITEMS = [
    { title: "My Profile & Photo", sub: "Edit name, @username, bio & photo", href: "./portal.html#edit-profile", action: "editProfile" },
    { title: "My Bookings Diary", sub: "View dates, status & advance balance", href: "./portal.html#bookings", action: "bookings" },
    { title: "Delivered Galleries", sub: "Open delivered wedding drive links", href: "./portal.html#galleries", action: "galleries" },
    { title: "Settings & Profile Type", sub: "Account status, Personal / Studio mode & Log out", href: "./portal.html#settings", action: "settings" },
    { title: "3D Glass Gallery", sub: "Interactive 360° wedding glass showcase", href: "./glass-gallery.html" },
    { title: "Atrium Exhibition Hall", sub: "Walk-through 3D wedding hall", href: "./index.html#hall" },
    { title: "Best Videos & 4K Reels", sub: "Instagram reels & YouTube films", href: "./index.html#videos" },
    { title: "Wedding & DJ Packages", sub: "Compare all official photography & DJ rates", href: "./index.html#packages" },
    { title: "Digital E-Invite Maker", sub: "Create HD PNG wedding invitation cards", href: "./index.html#wedding-suite" },
    { title: "Smart Wedding Genie", sub: "Instant budget & ceremony package planner", href: "./index.html#wedding-suite" },
    { title: "WhatsApp Hariom Shakhya", sub: "+91 7651841247 · Direct booking chat", href: `https://wa.me/${STUDIO_WA}`, external: true }
  ];

  const esc = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const formatINR = (n) => "₹" + new Intl.NumberFormat("en-IN").format(Number(n) || 0);

  function safeUrl(raw) {
    try {
      const u = new URL(String(raw || "").trim());
      return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
    } catch {
      return "";
    }
  }

  function safeImgSrc(raw) {
    const s = String(raw || "").trim();
    if (/^\.\/assets\/[a-zA-Z0-9._-]+$/.test(s)) return s;
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s)) return s;
    return safeUrl(s);
  }

  function makeHandle(name, email) {
    const base = String(name || "").trim() || String(email || "").split("@")[0] || "member";
    const clean = base.toLowerCase().replace(/[^a-z0-9._]/g, "").replace(/^[._]+|[._]+$/g, "");
    return clean ? clean.slice(0, 28) : "member";
  }

  function makeInitials(name) {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return (parts[0] || "CA").slice(0, 2).toUpperCase();
  }

  function getSb() {
    if (!CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY || !window.supabase?.createClient) return null;
    if (!window.__CLICKASTRA_SB) {
      window.__CLICKASTRA_SB = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
    }
    return window.__CLICKASTRA_SB;
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    window.clearTimeout(window.__caDockToastTimer);
    window.__caDockToastTimer = window.setTimeout(() => el.classList.remove("is-visible"), 2400);
  }

  /* ---------- Build Shared Dock + Search Sheet + Profile Quick-Manage Sheet ---------- */
  const root = document.createElement("div");
  root.id = "caDockRoot";
  root.innerHTML = `
    <nav class="ca-dock" id="caDockBar" aria-label="Logged-in navigation" hidden>
      <a href="./index.html#top" class="ca-dock__btn${IS_HOME ? " is-active" : ""}" id="caDockHome" aria-label="Home" title="Home">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="${IS_HOME ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
          <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>
        </svg>
      </a>

      <button type="button" class="ca-dock__btn${IS_PORTAL ? " is-active" : ""}" id="caDockBookings" aria-label="My Bookings" title="My Bookings">
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="4" width="18" height="17" rx="3"/>
          <path d="M8 2v4M16 2v4M3 10h18"/>
          <path d="M9 15l2 2 4-4"/>
        </svg>
        <span class="ca-dock__badge ca-dock__badge--gold" id="caDockBookCount" hidden>0</span>
      </button>

      <button type="button" class="ca-dock__btn" id="caDockBook" aria-label="Direct Messages" title="Messages">
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
          <path d="M22 2L11 13"/>
          <polygon points="22 2 15 22 11 13 2 9 22 2"/>
        </svg>
        <span class="ca-dock__badge" id="caDockPendingCount" hidden>0</span>
      </button>

      <button type="button" class="ca-dock__btn" id="caDockSearch" aria-label="Search bookings, packages and gallery" title="Search">
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round">
          <circle cx="11" cy="11" r="7"/>
          <path d="M20 20l-3.6-3.6"/>
        </svg>
      </button>

      <button type="button" class="ca-dock__btn" id="caDockProfile" aria-label="Manage profile" title="Profile">
        <span class="ca-dock__avatar">
          <span class="ca-dock__avatar-inner" id="caDockAvatarInner">
            <span class="ca-dock__initials">CA</span>
          </span>
          <span class="ca-dock__online" aria-hidden="true"></span>
        </span>
      </button>
    </nav>

    <!-- Live Search & Instagram Explore Sheet -->
    <div class="ca-sheet" id="caDockSearchModal" role="dialog" aria-modal="true" aria-label="Search & Explore ClickAstra" hidden>
      <div class="ca-sheet__backdrop" data-ca-close="caDockSearchModal"></div>
      <div class="ca-sheet__card ca-explore-card">
        <div class="ca-sheet__handle" aria-hidden="true"></div>
        <div class="ca-sheet__head">
          <h2 class="ca-sheet__title">Explore &amp; Search</h2>
          <button type="button" class="ca-sheet__close" data-ca-close="caDockSearchModal" aria-label="Close search">&times;</button>
        </div>

        <div class="ca-search-box">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>
          </svg>
          <input type="search" id="caSearchInput" placeholder="Search studios, people, photos, packages&hellip;" autocomplete="off" />
          <button type="button" class="ca-search-clear" id="caSearchClear" aria-label="Clear search" hidden>&times;</button>
        </div>

        <div class="ca-search-chips" role="tablist" aria-label="Search filter">
          <button type="button" class="ca-chip is-active" data-ca-filter="all">Explore</button>
          <button type="button" class="ca-chip" data-ca-filter="people">People &amp; Studios</button>
          <button type="button" class="ca-chip" data-ca-filter="bookings">My Bookings</button>
          <button type="button" class="ca-chip" data-ca-filter="packages">Packages</button>
          <button type="button" class="ca-chip" data-ca-filter="gallery">Albums</button>
          <button type="button" class="ca-chip" data-ca-filter="tools">Tools</button>
        </div>

        <div class="ca-results" id="caSearchResults"></div>

        <!-- Lightbox Preview for Explore Grid Tile -->
        <div class="ca-exp-lightbox" id="caExpLightbox" hidden>
          <button type="button" class="ca-sheet__close ca-exp-lb-close" id="caExpLbClose" aria-label="Close preview">&times;</button>
          <img id="caExpLbImg" src="" alt="" />
          <div class="ca-exp-lb-meta">
            <span class="ca-result-item__tag" id="caExpLbTag">Photo</span>
            <strong id="caExpLbTitle">ClickAstra Frame</strong>
            <div class="ca-exp-lb-actions">
              <button type="button" class="btn btn--gold btn--sm" id="caExpLbBookBtn">Book Similar Shoot</button>
              <button type="button" class="btn btn--ghost btn--sm" id="caExpLbChatBtn">Message Studio</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Instagram Profile Quick-Manage Sheet -->
    <div class="ca-sheet" id="caDockProfileModal" role="dialog" aria-modal="true" aria-label="Manage profile" hidden>
      <div class="ca-sheet__backdrop" data-ca-close="caDockProfileModal"></div>
      <div class="ca-sheet__card">
        <div class="ca-sheet__handle" aria-hidden="true"></div>
        <div class="ca-sheet__head">
          <h2 class="ca-sheet__title" id="caPmTitle">@member</h2>
          <button type="button" class="ca-sheet__close" data-ca-close="caDockProfileModal" aria-label="Close profile menu">&times;</button>
        </div>

        <div class="ca-pm-head">
          <div class="ca-pm-avatar" id="caPmAvatar">
            <span class="ca-pm-avatar__initials">CA</span>
          </div>
          <div class="ca-pm-info">
            <h3 class="ca-pm-name" id="caPmName">Member</h3>
            <p class="ca-pm-handle" id="caPmHandle">@member</p>
            <p class="ca-pm-bio" id="caPmBio">ClickAstra Wedding Diary</p>
          </div>
        </div>

        <div class="ca-pm-stats">
          <div class="ca-pm-stat"><strong id="caPmTotal">0</strong><span>Bookings</span></div>
          <div class="ca-pm-stat"><strong id="caPmConf">0</strong><span>Confirmed</span></div>
          <div class="ca-pm-stat"><strong id="caPmGal">0</strong><span>Galleries</span></div>
        </div>

        <div class="ca-pm-list">
          <button type="button" class="ca-pm-row" data-pm-act="messages">
            <span>Messages (Studio DM Chat)</span><span class="ca-pm-pill" id="caPmDmPill">0</span>
          </button>
          <button type="button" class="ca-pm-row" data-pm-act="full">
            <span>Open Full Profile &amp; Diary</span><span>&rsaquo;</span>
          </button>
          <button type="button" class="ca-pm-row" data-pm-act="edit">
            <span>Edit Profile, Bio &amp; Photo</span><span>&rsaquo;</span>
          </button>
          <button type="button" class="ca-pm-row" data-pm-act="bookings">
            <span>My Bookings</span><span class="ca-pm-pill" id="caPmBookPill">0</span>
          </button>
          <button type="button" class="ca-pm-row" data-pm-act="galleries">
            <span>Delivered Galleries &amp; Reels</span><span>&rsaquo;</span>
          </button>
          <button type="button" class="ca-pm-row" data-pm-act="settings">
            <span>Settings &amp; Profile Type</span><span class="ca-pm-pill" id="caPmTypePill">Personal</span>
          </button>
          <button type="button" class="ca-pm-row" data-pm-act="share">
            <span>Share Profile Link</span><span>&#8599;</span>
          </button>
          <button type="button" class="ca-pm-row" id="caPmAdminBtn" data-pm-act="admin" hidden>
            <span>Open Super Admin Console</span><span class="ca-pm-pill">Admin</span>
          </button>
        </div>

        <div class="ca-pm-list">
          <button type="button" class="ca-pm-row ca-pm-row--link" data-pm-act="switch">
            <span>Add profile / Switch account</span><span>&rsaquo;</span>
          </button>
          <button type="button" class="ca-pm-row ca-pm-row--danger" data-pm-act="logout">
            <span>Log out</span><span>&#8617;</span>
          </button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(root);

  /* ---------- State ---------- */
  let stateProfile = null;
  let stateBookings = [];
  let statePackages = FALLBACK_PACKAGES.slice();
  let statePortfolio = [];
  let searchFilter = "all";
  let authBound = false;
  let catalogLoaded = false;

  const dockBar = document.getElementById("caDockBar");
  const searchModal = document.getElementById("caDockSearchModal");
  const profileModal = document.getElementById("caDockProfileModal");
  const searchInput = document.getElementById("caSearchInput");
  const searchClear = document.getElementById("caSearchClear");
  const searchResults = document.getElementById("caSearchResults");

  function openSheet(el) {
    if (!el) return;
    [searchModal, profileModal].forEach((m) => { if (m && m !== el) m.hidden = true; });
    el.hidden = false;
    document.body.classList.add("no-scroll");
  }

  function closeSheet(el) {
    if (!el) return;
    el.hidden = true;
    if (searchModal.hidden && profileModal.hidden) {
      document.body.classList.remove("no-scroll");
    }
  }

  root.querySelectorAll("[data-ca-close]").forEach((el) => {
    el.addEventListener("click", () => closeSheet(document.getElementById(el.dataset.caClose)));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!searchModal.hidden) closeSheet(searchModal);
      if (!profileModal.hidden) closeSheet(profileModal);
    }
  });

  /* ---------- Session Reading & Live Data ---------- */
  function readCachedProfile() {
    if (CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY) {
      try {
        const m = CFG.SUPABASE_URL.match(/^https:\/\/([a-z0-9-]+)\.supabase\.co/i);
        const raw = m ? window.localStorage.getItem(`sb-${m[1]}-auth-token`) : null;
        if (raw) {
          const parsed = JSON.parse(raw);
          const sess = parsed?.currentSession || parsed;
          const u = sess?.user;
          if (u && sess?.access_token) {
            const meta = u.user_metadata || {};
            const fullName = meta.full_name || meta.name || (u.email ? u.email.split("@")[0] : "") || u.phone || "Member";
            return {
              id: u.id,
              full_name: fullName,
              email: u.email || "",
              phone: u.phone || meta.phone || "",
              username: meta.username || makeHandle(fullName, u.email),
              bio: meta.bio || "",
              city: meta.city || "",
              avatar_url: meta.avatar_url || meta.picture || "",
              profile_type: meta.profile_type || "personal",
              role: "client"
            };
          }
        }
      } catch { /* ignore */ }
      return null;
    }

    try {
      const sid = window.localStorage.getItem("clickastra_local_session_v1");
      if (!sid) return null;
      if (sid === "__demo_admin__") {
        const stored = JSON.parse(window.localStorage.getItem("clickastra_demo_admin_profile") || "null");
        return {
          id: sid,
          full_name: stored?.full_name || "Hariom Shakhya",
          email: "admin-preview@clickastra.local",
          username: stored?.username || "clickastra.in",
          bio: stored?.bio || "Founder · ClickAstra Studio & Films",
          avatar_url: stored?.avatar_url || "",
          profile_type: stored?.profile_type || "personal",
          role: "admin"
        };
      }
      const users = JSON.parse(window.localStorage.getItem("clickastra_local_users_v1") || "[]");
      const found = Array.isArray(users) ? users.find((u) => u.id === sid) : null;
      if (!found) return null;
      return {
        ...found,
        username: found.username || makeHandle(found.full_name, found.email),
        bio: found.bio || "",
        avatar_url: found.avatar_url || "",
        profile_type: found.profile_type || "personal",
        role: "client"
      };
    } catch {
      return null;
    }
  }

  function paintAvatar(targetEl, avatarUrl, fullName, cls) {
    if (!targetEl) return;
    targetEl.textContent = "";
    const src = safeImgSrc(avatarUrl);
    const putInitials = () => {
      const sp = document.createElement("span");
      sp.className = cls;
      sp.textContent = makeInitials(fullName);
      targetEl.appendChild(sp);
    };
    if (src) {
      const img = document.createElement("img");
      img.alt = "";
      img.referrerPolicy = "no-referrer";
      img.src = src;
      img.addEventListener("error", () => { img.remove(); putInitials(); }, { once: true });
      targetEl.appendChild(img);
    } else {
      putInitials();
    }
  }

  function renderDock() {
    if (!stateProfile) {
      dockBar.hidden = true;
      document.body.classList.remove("has-ca-dock");
      closeSheet(searchModal);
      closeSheet(profileModal);
      return;
    }

    dockBar.hidden = false;
    document.body.classList.add("has-ca-dock");

    const fullName = stateProfile.full_name || "Member";
    const handle = makeHandle(stateProfile.username || fullName, stateProfile.email);

    paintAvatar(document.getElementById("caDockAvatarInner"), stateProfile.avatar_url, fullName, "ca-dock__initials");
    paintAvatar(document.getElementById("caPmAvatar"), stateProfile.avatar_url, fullName, "ca-pm-avatar__initials");

    const activeCount = stateBookings.filter((b) => b.status !== "cancelled").length;
    const pendingCount = stateBookings.filter((b) => b.status === "pending").length;
    const confirmedCount = stateBookings.filter((b) => b.status === "confirmed").length;
    const galleriesCount = stateBookings.filter((b) => safeUrl(b.gallery_url) || b.status === "completed").length;

    const bBadge = document.getElementById("caDockBookCount");
    if (bBadge) {
      bBadge.textContent = String(activeCount);
      bBadge.hidden = activeCount <= 0;
    }
    const dmUnread = window.ClickAstraDM?.getUnreadCount?.() || 0;
    const pBadge = document.getElementById("caDockPendingCount");
    if (pBadge) {
      pBadge.textContent = String(dmUnread);
      pBadge.hidden = dmUnread <= 0;
    }

    document.getElementById("caPmTitle").textContent = `@${handle}`;
    document.getElementById("caPmName").textContent = fullName;
    document.getElementById("caPmHandle").textContent = `@${handle}${stateProfile.city ? ` · ${stateProfile.city}` : ""}`;
    document.getElementById("caPmBio").textContent =
      stateProfile.bio || "ClickAstra Wedding Diary · Manage dates, galleries & profile.";
    document.getElementById("caPmTotal").textContent = String(stateBookings.length);
    document.getElementById("caPmConf").textContent = String(confirmedCount);
    document.getElementById("caPmGal").textContent = String(galleriesCount);
    document.getElementById("caPmBookPill").textContent = String(stateBookings.length);
    const dmPill = document.getElementById("caPmDmPill");
    if (dmPill) dmPill.textContent = String(dmUnread);
    document.getElementById("caPmTypePill").textContent =
      stateProfile.profile_type === "professional" ? "Studio Pro" : "Personal";
    document.getElementById("caPmAdminBtn").hidden = stateProfile.role !== "admin";
  }

  async function loadLiveCatalog() {
    if (catalogLoaded) return;
    catalogLoaded = true;
    if (Array.isArray(window.CLICKASTRA_LIVE_PACKAGES) && window.CLICKASTRA_LIVE_PACKAGES.length) {
      statePackages = window.CLICKASTRA_LIVE_PACKAGES;
    }
    const sb = getSb();
    if (!sb) return;
    try {
      const [pkgRes, portRes] = await Promise.all([
        sb.from("packages").select("name,price,functions_text,badge").eq("is_active", true).order("sort_order", { ascending: true }),
        sb.from("portfolio_media").select("id,title,category,media_type,file_url,ceremony_tag").eq("is_active", true).order("sort_order", { ascending: true }).limit(40)
      ]);
      if (!pkgRes.error && Array.isArray(pkgRes.data) && pkgRes.data.length) {
        statePackages = pkgRes.data;
      }
      if (!portRes.error && Array.isArray(portRes.data)) {
        statePortfolio = portRes.data;
      }
    } catch { /* fallback quietly */ }
  }

  async function syncSessionAndData() {
    const cached = readCachedProfile();
    if (cached && !stateProfile) {
      stateProfile = cached;
      renderDock();
    } else if (!cached && !getSb()) {
      stateProfile = null;
      stateBookings = [];
      renderDock();
      return;
    }

    const sb = getSb();
    if (!sb) {
      try {
        const all = JSON.parse(window.localStorage.getItem("clickastra_local_bookings_v1") || "[]");
        stateBookings = stateProfile
          ? (stateProfile.role === "admin" ? all : all.filter((b) => b.user_id === stateProfile.id))
          : [];
      } catch {
        stateBookings = [];
      }
      renderDock();
      return;
    }

    if (!authBound && sb.auth?.onAuthStateChange) {
      authBound = true;
      sb.auth.onAuthStateChange((_ev, sess) => {
        if (!sess?.user) {
          stateProfile = null;
          stateBookings = [];
          renderDock();
        } else {
          window.setTimeout(() => syncSessionAndData(), 80);
        }
      });
    }

    try {
      const { data } = await sb.auth.getSession();
      const user = data?.session?.user;
      if (!user) {
        stateProfile = null;
        stateBookings = [];
        renderDock();
        return;
      }
      const meta = user.user_metadata || {};
      const fallbackName = meta.full_name || meta.name || (user.email ? user.email.split("@")[0] : "") || user.phone || "Member";

      const [profRes, bookRes] = await Promise.all([
        sb.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        sb.from("bookings").select("id,client_name,event_date,event_city,event_type,package_name,status,gallery_url,package_price").order("event_date", { ascending: true })
      ]);

      const row = !profRes.error ? profRes.data : null;
      const fullName = row?.full_name || fallbackName;
      stateProfile = {
        ...(row || {}),
        id: user.id,
        full_name: fullName,
        email: row?.email || user.email || "",
        phone: row?.phone || user.phone || meta.phone || "",
        username: row?.username || meta.username || makeHandle(fullName, user.email),
        bio: row?.bio || meta.bio || "",
        city: row?.city || meta.city || "",
        avatar_url: row?.avatar_url || meta.avatar_url || meta.picture || "",
        profile_type: row?.profile_type || meta.profile_type || "personal",
        role: row?.role || "client"
      };
      stateBookings = !bookRes.error && Array.isArray(bookRes.data) ? bookRes.data : [];
      renderDock();
    } catch {
      renderDock();
    }
  }

  /* ---------- Search Rendering ---------- */
  function buildSearchResults(query, filter) {
    const q = String(query || "").trim().toLowerCase();
    const out = [];

    const match = (...fields) => !q || fields.join(" ").toLowerCase().includes(q);

    if (filter === "all" || filter === "bookings") {
      stateBookings.forEach((b) => {
        if (match(b.client_name, b.event_city, b.event_type, b.package_name, b.status, b.event_date)) {
          out.push({
            tag: `My Booking · ${b.status || "pending"}`,
            title: `${b.client_name || "Booking"} — ${b.event_date || "TBD"}`,
            sub: `${b.event_type || "Event"} · ${b.event_city || ""} · ${b.package_name || ""}`,
            href: "./portal.html#bookings",
            act: "openBookings"
          });
        }
      });
    }

    if (filter === "all" || filter === "packages") {
      statePackages.forEach((p) => {
        const isDj = /^dj\b|^music\b|\bdj\s*&\s*music\b|\bdj booking\b/i.test(String(p.functions_text || "")) ||
          /^(dj & music|dj package)$/i.test(String(p.badge || "").trim());
        const tag = isDj ? "DJ & Music Package" : "Wedding Package";
        if (match(p.name, p.functions_text, p.badge, tag, p.price)) {
          out.push({
            tag,
            title: `${p.name} — ${formatINR(p.price)}`,
            sub: p.functions_text || "ClickAstra Official Package",
            pkgName: `${p.name} ${isDj ? "DJ" : "Wedding"} Package (${formatINR(p.price)})`,
            act: "openPackage"
          });
        }
      });
    }

    if (filter === "all" || filter === "gallery") {
      statePortfolio.forEach((m) => {
        if (match(m.title, m.category, m.ceremony_tag, m.media_type)) {
          const url = safeUrl(m.file_url);
          out.push({
            tag: m.media_type === "pdf" ? "Album PDF" : (m.ceremony_tag || m.category || "Photo"),
            title: m.title,
            sub: m.media_type === "pdf" ? "Open Wedding Album PDF" : `View in ${m.category} gallery`,
            thumb: m.media_type === "photo" ? url : "",
            href: m.media_type === "pdf" ? url : "./index.html#portfolio",
            external: m.media_type === "pdf"
          });
        }
      });
      CATEGORY_ITEMS.forEach((c) => {
        if (match(c.title, c.sub, c.key)) {
          out.push({
            tag: "Category",
            title: c.title,
            sub: c.sub,
            href: "./index.html#portfolio"
          });
        }
      });
    }

    if (filter === "all" || filter === "tools") {
      TOOL_ITEMS.forEach((t) => {
        if (match(t.title, t.sub)) {
          out.push({
            tag: "Quick Tool",
            title: t.title,
            sub: t.sub,
            href: t.href,
            external: t.external,
            portalAction: t.action
          });
        }
      });
    }

    return out.slice(0, 24);
  }

  function renderSearch() {
    const q = (searchInput.value || "").trim();
    const ql = q.toLowerCase();
    searchClear.hidden = !q;

    const lb = document.getElementById("caExpLightbox");
    if (lb) lb.hidden = true;

    /* Default Instagram-Style 3-Column Explore Photo Grid when query empty & Explore tab active */
    if (!q && searchFilter === "all") {
      const livePhotos = statePortfolio
        .filter((m) => m.media_type === "photo" && safeUrl(m.file_url))
        .map((m) => ({
          title: m.title || "ClickAstra Frame",
          tag: m.ceremony_tag || m.category || "Photo",
          src: safeUrl(m.file_url)
        }));
      const tiles = [...livePhotos, ...FALLBACK_EXPLORE].slice(0, 18);
      searchResults.innerHTML = `
        <div class="ca-explore-grid">
          ${tiles.map((t, i) => `
            <button type="button" class="ca-explore-tile" data-exp-idx="${i}" aria-label="${esc(t.title)}">
              <img src="${esc(t.src)}" alt="${esc(t.title)}" loading="lazy" />
              <span class="ca-explore-tile__tag">${esc(t.tag)}</span>
            </button>`).join("")}
        </div>`;
      searchResults.querySelectorAll("[data-exp-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = tiles[Number(btn.dataset.expIdx)];
          if (!item || !lb) return;
          document.getElementById("caExpLbImg").src = item.src;
          document.getElementById("caExpLbImg").alt = item.title;
          document.getElementById("caExpLbTag").textContent = item.tag;
          document.getElementById("caExpLbTitle").textContent = item.title;
          lb.hidden = false;
        });
      });
      return;
    }

    /* People & Studios Directory (with live Follow + Message buttons) */
    const dir = window.ClickAstraDM?.getDirectory?.() || [];
    if (searchFilter === "people") {
      const people = dir.filter((p) =>
        !ql || `${p.full_name} ${p.username} ${p.city} ${p.bio}`.toLowerCase().includes(ql)
      );
      if (!people.length) {
        searchResults.innerHTML = `<div class="ca-empty">No studios or people found. (Supabase SQL setup pending ho to <code>supabase-messages-setup.sql</code> Run karein.)</div>`;
        return;
      }
      renderPeopleListInSearch(people);
      return;
    }

    /* When searching under Explore ("all"), show matching People right at the top! */
    const matchingPeople = (searchFilter === "all" && q)
      ? dir.filter((p) => `${p.full_name} ${p.username} ${p.city} ${p.bio}`.toLowerCase().includes(ql)).slice(0, 6)
      : [];

    const rows = buildSearchResults(q, searchFilter);
    if (!rows.length && !matchingPeople.length) {
      searchResults.innerHTML = `<div class="ca-empty">Koi match nahi mila — try searching "ClickAstra", "Haldi", "DJ", "Premium", or "Profile".</div>`;
      return;
    }

    const peopleHtml = matchingPeople.length
      ? `<div class="ca-search-subhead">People &amp; Studios</div>
         <div class="ca-people-mini">
           ${matchingPeople.map((p, i) => `
             <div class="ca-dm-dir-row">
               <button type="button" class="ca-dm-dir-main" data-sp-chat="${i}">
                 <span class="ca-dm-avatar ca-dm-avatar--sm${p.is_studio ? " is-studio-ring" : ""}" data-sp-av="${i}"></span>
                 <span class="ca-dm-row__meta">
                   <strong class="ca-dm-row__name">${esc(p.full_name)}${p.is_official ? ' <span class="ca-dm-verified">&#10003;</span>' : (p.is_studio ? ' <span class="ca-dm-verified ca-dm-verified--gold">&#10003;</span>' : "")}</strong>
                   <span class="ca-dm-row__preview">@${esc(p.username)} · ${p.followers_count || 0} followers</span>
                 </span>
               </button>
               <div class="ca-dm-dir-actions">
                 ${p.user_id ? `<button type="button" class="ca-dm-follow-btn${p.is_following ? " is-following" : ""}" data-sp-fol="${i}">${p.is_following ? "Following" : "Follow"}</button>` : ""}
                 <button type="button" class="ca-dm-chat-btn${p.can_dm ? "" : " is-locked"}" data-sp-msg="${i}">${p.can_dm ? "Chat" : "🔒"}</button>
               </div>
             </div>`).join("")}
         </div>`
      : "";

    const itemsHtml = rows.map((r, i) => `
      <button type="button" class="ca-result-item" data-ca-idx="${i}">
        ${r.thumb ? `<img src="${esc(r.thumb)}" alt="" class="ca-result-item__thumb" loading="lazy" />` : ""}
        <span class="ca-result-item__meta">
          <span class="ca-result-item__tag">${esc(r.tag)}</span>
          <span class="ca-result-item__title">${esc(r.title)}</span>
          <span class="ca-result-item__sub">${esc(r.sub)}</span>
        </span>
        <span aria-hidden="true">${r.external ? "&#8599;" : "&rsaquo;"}</span>
      </button>`).join("");

    searchResults.innerHTML = peopleHtml + itemsHtml;

    matchingPeople.forEach((p, i) => {
      const avEl = searchResults.querySelector(`[data-sp-av="${i}"]`);
      paintAvatar(avEl, p.is_official ? "./assets/logo.jpg" : p.avatar_url, p.full_name, "ca-dm-avatar__init");
    });
    searchResults.querySelectorAll("[data-sp-fol]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = matchingPeople[Number(btn.dataset.spFol)];
        if (p?.user_id) window.ClickAstraDM?.toggleFollow?.(p.user_id, btn);
      });
    });
    searchResults.querySelectorAll("[data-sp-chat], [data-sp-msg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = matchingPeople[Number(btn.dataset.spChat ?? btn.dataset.spMsg)];
        if (!p) return;
        if (!p.can_dm) return showToast("Abhi chat sirf Customer ↔ Studio chalu hai. Aap Follow kar sakte hain!");
        closeSheet(searchModal);
        window.ClickAstraDM?.openChatWithPerson?.(p);
      });
    });

    searchResults.querySelectorAll("[data-ca-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = rows[Number(btn.dataset.caIdx)];
        if (!r) return;
        closeSheet(searchModal);

        if (r.act === "openBookings") {
          if (IS_PORTAL && window.ClickAstraPortal?.openBookings) window.ClickAstraPortal.openBookings();
          else window.location.href = "./portal.html#bookings";
          return;
        }
        if (r.act === "openPackage") {
          if (IS_PORTAL && window.ClickAstraPortal?.openNewBooking) window.ClickAstraPortal.openNewBooking();
          else if (IS_HOME && window.ClickAstraOpenBooking) window.ClickAstraOpenBooking({ pkg: r.pkgName });
          else window.location.href = "./index.html#packages";
          return;
        }
        if (r.portalAction && IS_PORTAL && window.ClickAstraPortal) {
          if (r.portalAction === "editProfile") return window.ClickAstraPortal.openEditProfile?.();
          if (r.portalAction === "bookings") return window.ClickAstraPortal.openBookings?.();
          if (r.portalAction === "galleries") return window.ClickAstraPortal.openGalleries?.();
          if (r.portalAction === "settings") return window.ClickAstraPortal.openSettings?.();
        }
        if (r.external && r.href) {
          window.open(r.href, "_blank", "noopener,noreferrer");
          return;
        }
        if (r.href) window.location.href = r.href;
      });
    });
  }

  function renderPeopleListInSearch(list) {
    searchResults.innerHTML = `<div class="ca-people-mini">
      ${list.map((p, i) => `
        <div class="ca-dm-dir-row">
          <button type="button" class="ca-dm-dir-main" data-pl-chat="${i}">
            <span class="ca-dm-avatar${p.is_studio ? " is-studio-ring" : ""}" data-pl-av="${i}"></span>
            <span class="ca-dm-row__meta">
              <strong class="ca-dm-row__name">${esc(p.full_name)}${p.is_official ? ' <span class="ca-dm-verified">&#10003;</span>' : (p.is_studio ? ' <span class="ca-dm-verified ca-dm-verified--gold">&#10003;</span>' : "")}</strong>
              <span class="ca-dm-row__preview">@${esc(p.username)}${p.city ? ` · ${esc(p.city)}` : ""} · ${p.followers_count || 0} followers</span>
            </span>
          </button>
          <div class="ca-dm-dir-actions">
            ${p.user_id ? `<button type="button" class="ca-dm-follow-btn${p.is_following ? " is-following" : ""}" data-pl-fol="${i}">${p.is_following ? "Following" : "Follow"}</button>` : ""}
            <button type="button" class="ca-dm-chat-btn${p.can_dm ? "" : " is-locked"}" data-pl-msg="${i}">${p.can_dm ? "Chat" : "🔒"}</button>
          </div>
        </div>`).join("")}
    </div>`;
    list.forEach((p, i) => {
      paintAvatar(searchResults.querySelector(`[data-pl-av="${i}"]`), p.is_official ? "./assets/logo.jpg" : p.avatar_url, p.full_name, "ca-dm-avatar__init");
    });
    searchResults.querySelectorAll("[data-pl-fol]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = list[Number(btn.dataset.plFol)];
        if (p?.user_id) window.ClickAstraDM?.toggleFollow?.(p.user_id, btn);
      });
    });
    searchResults.querySelectorAll("[data-pl-chat], [data-pl-msg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = list[Number(btn.dataset.plChat ?? btn.dataset.plMsg)];
        if (!p) return;
        if (!p.can_dm) return showToast("Abhi chat sirf Customer ↔ Studio chalu hai. Aap Follow kar sakte hain!");
        closeSheet(searchModal);
        window.ClickAstraDM?.openChatWithPerson?.(p);
      });
    });
  }

  document.getElementById("caExpLbClose")?.addEventListener("click", () => {
    const lb = document.getElementById("caExpLightbox");
    if (lb) lb.hidden = true;
  });
  document.getElementById("caExpLbBookBtn")?.addEventListener("click", () => {
    const title = document.getElementById("caExpLbTitle")?.textContent || "Wedding Shoot";
    closeSheet(searchModal);
    if (IS_HOME && window.ClickAstraOpenBooking) window.ClickAstraOpenBooking({ pkg: title });
    else if (IS_PORTAL && window.ClickAstraPortal?.openNewBooking) window.ClickAstraPortal.openNewBooking();
    else window.location.href = "./portal.html?action=book";
  });
  document.getElementById("caExpLbChatBtn")?.addEventListener("click", () => {
    closeSheet(searchModal);
    window.ClickAstraDM?.openInbox?.();
  });
  window.addEventListener("clickastra:dm-directory", () => {
    if (!searchModal.hidden && (searchFilter === "people" || (searchInput.value || "").trim())) {
      renderSearch();
    }
  });

  /* ---------- Dock Button Handlers ---------- */
  document.getElementById("caDockHome")?.addEventListener("click", (e) => {
    if (IS_HOME) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  document.getElementById("caDockBookings")?.addEventListener("click", () => {
    if (IS_PORTAL && window.ClickAstraPortal?.openBookings) {
      window.ClickAstraPortal.openBookings();
    } else {
      window.location.href = "./portal.html#bookings";
    }
  });

  document.getElementById("caDockBook")?.addEventListener("click", () => {
    if (window.ClickAstraDM?.openInbox) {
      window.ClickAstraDM.openInbox();
    } else if (IS_PORTAL && window.ClickAstraPortal?.openNewBooking) {
      window.ClickAstraPortal.openNewBooking();
    } else if (IS_HOME && window.ClickAstraOpenBooking) {
      window.ClickAstraOpenBooking();
    } else {
      window.location.href = "./portal.html?action=book";
    }
  });

  window.addEventListener("clickastra:dm-unread", (e) => {
    const count = Number(e?.detail?.count) || 0;
    const pBadge = document.getElementById("caDockPendingCount");
    if (pBadge) {
      pBadge.textContent = String(count);
      pBadge.hidden = count <= 0;
    }
    const dmPill = document.getElementById("caPmDmPill");
    if (dmPill) dmPill.textContent = String(count);
  });

  document.getElementById("caDockSearch")?.addEventListener("click", async () => {
    openSheet(searchModal);
    renderSearch();
    window.setTimeout(() => searchInput?.focus(), 80);
    await loadLiveCatalog();
    renderSearch();
  });

  searchInput?.addEventListener("input", renderSearch);
  searchClear?.addEventListener("click", () => {
    searchInput.value = "";
    renderSearch();
    searchInput.focus();
  });
  root.querySelectorAll("[data-ca-filter]").forEach((chip) => {
    chip.addEventListener("click", () => {
      searchFilter = chip.dataset.caFilter || "all";
      root.querySelectorAll("[data-ca-filter]").forEach((c) => c.classList.toggle("is-active", c === chip));
      renderSearch();
    });
  });

  document.getElementById("caDockProfile")?.addEventListener("click", () => {
    openSheet(profileModal);
  });

  /* ---------- Profile Quick-Manage Sheet Actions ---------- */
  root.querySelectorAll("[data-pm-act]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const act = btn.dataset.pmAct;
      closeSheet(profileModal);
      if (act === "messages") {
        window.ClickAstraDM?.openInbox?.();
      } else if (act === "full") {
        if (IS_PORTAL && window.ClickAstraPortal?.scrollTop) window.ClickAstraPortal.scrollTop();
        else window.location.href = "./portal.html";
      } else if (act === "edit") {
        if (IS_PORTAL && window.ClickAstraPortal?.openEditProfile) window.ClickAstraPortal.openEditProfile();
        else window.location.href = "./portal.html#edit-profile";
      } else if (act === "bookings") {
        if (IS_PORTAL && window.ClickAstraPortal?.openBookings) window.ClickAstraPortal.openBookings();
        else window.location.href = "./portal.html#bookings";
      } else if (act === "galleries") {
        if (IS_PORTAL && window.ClickAstraPortal?.openGalleries) window.ClickAstraPortal.openGalleries();
        else window.location.href = "./portal.html#galleries";
      } else if (act === "settings") {
        if (IS_PORTAL && window.ClickAstraPortal?.openSettings) window.ClickAstraPortal.openSettings();
        else window.location.href = "./portal.html#settings";
      } else if (act === "admin") {
        window.location.href = "./admin.html";
      } else if (act === "share") {
        const handle = makeHandle(stateProfile?.username || stateProfile?.full_name, stateProfile?.email);
        const url = `${window.location.origin}/?member=${encodeURIComponent(handle)}`;
        try {
          if (navigator.share) {
            await navigator.share({ title: "ClickAstra Profile", text: `@${handle} on ClickAstra Studio & Films`, url });
            return;
          }
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(url);
            showToast("Profile link copied!");
            return;
          }
        } catch { /* canceled */ }
        showToast(`Profile handle: @${handle}`);
      } else if (act === "switch" || act === "logout") {
        const sb = getSb();
        window.ClickAstraSessionGuard?.clearLocal?.();
        if (sb) await sb.auth.signOut();
        try { window.localStorage.removeItem("clickastra_local_session_v1"); } catch { /* ignore */ }
        stateProfile = null;
        stateBookings = [];
        renderDock();
        if (act === "switch") {
          window.location.href = "./portal.html";
        } else if (IS_PORTAL) {
          window.location.reload();
        } else {
          showToast("Signed out.");
        }
      }
    });
  });

  /* ---------- Sync Lifecycle ---------- */
  window.addEventListener("pageshow", syncSessionAndData);
  window.addEventListener("focus", syncSessionAndData);
  window.addEventListener("clickastra:forced-logout", () => {
    stateProfile = null;
    stateBookings = [];
    renderDock();
  });
  window.addEventListener("storage", (e) => {
    if (!e.key || e.key.includes("auth-token") || e.key.includes("clickastra_local")) {
      syncSessionAndData();
    }
  });

  window.ClickAstraDock = {
    refresh: syncSessionAndData,
    openSearch: async () => {
      openSheet(searchModal);
      renderSearch();
      await loadLiveCatalog();
      renderSearch();
    },
    openProfile: () => openSheet(profileModal)
  };

  syncSessionAndData();
})();
