/* ==========================================================================
   ClickAstra Studio Partner Hub (studio.html)
   - Instagram-style Studio Profile inside each studio's own account:
     Profile Photo, @handle, Bio, 3-Column Portfolio Posts Grid, Live Stats,
     Booking Diary & Custom Packages — strictly isolated per studio ID & login.
   ========================================================================== */

(() => {
  const CFG = window.CLICKASTRA_CONFIG || {};
  const sb = window.supabase?.createClient && CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY
    ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY)
    : null;

  const LOCAL_KEY = "clickastra_studio_saas_local_v1";
  const POSTS_KEY = "clickastra_studio_posts_v1";
  const STORIES_KEY = "clickastra_studio_stories_v1";
  const META_KEY = "clickastra_studio_meta_v1";
  const SOCIAL_KEY = "clickastra_social_state_v1";
  const WA_TRIAL_KEY = "clickastra_wa_trial_v1";
  const MAX_BASIC_WA_TRIALS = 2;

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const formatINR = (n) => "₹" + new Intl.NumberFormat("en-IN").format(Number(n) || 0);
  const formatDate = (s) => {
    if (!s) return "—";
    const d = new Date(s.length === 10 ? `${s}T00:00:00` : s);
    return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };
  const safeUrl = (raw) => {
    try {
      const u = new URL(String(raw || "").trim());
      return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
    } catch { return ""; }
  };
  const safeLogoSrc = (raw) => {
    const s = String(raw || "").trim();
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s)) return s;
    return safeUrl(s);
  };
  const waPhone = (raw) => {
    const d = String(raw || "").replace(/\D/g, "");
    return !d ? "" : d.length === 10 ? `91${d}` : d;
  };
  const csvCell = (val) => {
    let s = String(val ?? "").replace(/\r?\n/g, " ");
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  async function hashPass(pw, salt) {
    const data = new TextEncoder().encode(`${String(salt).toLowerCase()}::${pw}`);
    if (window.crypto?.subtle) {
      const digest = await window.crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    let h = 2166136261;
    for (let i = 0; i < data.length; i++) {
      h ^= data[i];
      h = Math.imul(h, 16777619);
    }
    return `fnv_${(h >>> 0).toString(16)}`;
  }
  const isSchemaMissing = (err) => {
    const m = `${err?.message || ""} ${err?.code || ""}`.toLowerCase();
    return m.includes("42p01") || m.includes("pgrst") || m.includes("does not exist") || m.includes("could not find");
  };

  /* ---------- Toast & Modals ---------- */
  const toastEl = document.getElementById("toast");
  let tTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(tTimer);
    tTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2700);
  }
  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.hidden = false;
    document.body.classList.add("no-scroll");
  }
  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.hidden = true;
    document.body.classList.remove("no-scroll");
    delBArmed = false;
    delPArmed = false;
    const sbDel = document.getElementById("sbDeleteBtn");
    const spDel = document.getElementById("spDeleteBtn");
    if (sbDel) { sbDel.classList.remove("is-confirming"); sbDel.textContent = "Delete"; }
    if (spDel) { spDel.classList.remove("is-confirming"); spDel.textContent = "Remove"; }
  }
  document.querySelectorAll("[data-close-modal]").forEach((el) => {
    el.addEventListener("click", () => closeModal(el.dataset.closeModal));
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      ["stBookingModal", "stPkgModal", "stProfileModal", "stPostModal"].forEach((id) => {
        const el = document.getElementById(id);
        if (el && !el.hidden) closeModal(id);
      });
    }
  });

  if (CFG.OWNER_UPI_ID && document.getElementById("ownerUpiHint")) {
    document.getElementById("ownerUpiHint").textContent = ` · UPI: ${CFG.OWNER_UPI_ID}`;
  }

  /* ---------- Image Compress Helpers (Profile Avatar & Portfolio Post) ---------- */
  function renderAvatar(container, imgSrc, studioName) {
    if (!container) return;
    const clean = safeLogoSrc(imgSrc);
    if (clean) {
      container.innerHTML = `<img src="${esc(clean)}" alt="${esc(studioName || "Studio")}" />`;
      return;
    }
    const initials = (studioName || "ST")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0] || "")
      .join("")
      .toUpperCase() || "ST";
    container.innerHTML = `<span class="studio-logo-preview__mono">${esc(initials)}</span>`;
  }

  function compressImage(file, maxW = 192, maxH = 192, squareCrop = true) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith("image/")) {
        reject(new Error("Please choose a valid image file (PNG, JPG, WebP)."));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read image file."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Invalid image file."));
        img.onload = () => {
          const cv = document.createElement("canvas");
          if (squareCrop) {
            cv.width = maxW;
            cv.height = maxH;
            const side = Math.min(img.width, img.height);
            const sx = (img.width - side) / 2;
            const sy = (img.height - side) / 2;
            cv.getContext("2d").drawImage(img, sx, sy, side, side, 0, 0, maxW, maxH);
          } else {
            const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
            cv.width = Math.max(1, Math.round(img.width * ratio));
            cv.height = Math.max(1, Math.round(img.height * ratio));
            cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
          }
          resolve(cv.toDataURL("image/jpeg", 0.84));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* Profile Photo Picker in Edit Profile Modal */
  let epDataUrl = "";
  const epPreview = document.getElementById("epLogoPreview");
  const epFile = document.getElementById("epLogoFile");
  const epUrl = document.getElementById("epLogoUrl");
  const epClear = document.getElementById("epLogoClearBtn");
  const epName = document.getElementById("epStudioName");

  const getEpPhoto = () => epDataUrl || safeLogoSrc(epUrl?.value || "");
  function syncEpPreview() {
    const val = getEpPhoto();
    renderAvatar(epPreview, val, epName?.value || "Studio");
    if (epClear) epClear.hidden = !val;
  }
  function setEpPhoto(val) {
    const clean = safeLogoSrc(val);
    if (clean.startsWith("data:image/")) {
      epDataUrl = clean;
      if (epUrl) epUrl.value = "";
    } else {
      epDataUrl = "";
      if (epUrl) epUrl.value = clean;
    }
    syncEpPreview();
  }
  epFile?.addEventListener("change", async () => {
    const file = epFile.files?.[0];
    if (!file) return;
    try {
      epDataUrl = await compressImage(file, 192, 192, true);
      if (epUrl) epUrl.value = "";
      syncEpPreview();
      toast("Profile photo ready!");
    } catch (err) { toast(err.message); }
    epFile.value = "";
  });
  epUrl?.addEventListener("input", () => { epDataUrl = ""; syncEpPreview(); });
  epName?.addEventListener("input", syncEpPreview);
  epClear?.addEventListener("click", () => { epDataUrl = ""; if (epUrl) epUrl.value = ""; syncEpPreview(); });

  /* ---------- Scoped Storage Helpers ---------- */
  function readLocal() {
    try {
      const raw = window.localStorage.getItem(LOCAL_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          studios: parsed.studios || [],
          bookings: parsed.bookings || [],
          packages: parsed.packages || [],
          payments: parsed.payments || [],
          activeUserId: parsed.activeUserId || null
        };
      }
    } catch { /* ignore */ }
    return { studios: [], bookings: [], packages: [], payments: [], activeUserId: null };
  }
  function writeLocal(db) {
    try { window.localStorage.setItem(LOCAL_KEY, JSON.stringify(db)); } catch { /* ignore */ }
  }
  function readMetaMap() {
    try { return JSON.parse(window.localStorage.getItem(META_KEY) || "{}") || {}; } catch { return {}; }
  }
  function saveStudioBio(studioId, bio) {
    const m = readMetaMap();
    m[studioId] = { ...(m[studioId] || {}), bio };
    try { window.localStorage.setItem(META_KEY, JSON.stringify(m)); } catch { /* ignore */ }
  }
  function getStudioBio(studio) {
    const m = readMetaMap();
    return m[studio.id]?.bio || studio.bio || "Wedding Photography & Cinema Studio · Booking Open";
  }
  function readPosts(studioId) {
    try {
      const all = JSON.parse(window.localStorage.getItem(POSTS_KEY) || "[]") || [];
      return all.filter((p) => p.studio_id === studioId);
    } catch { return []; }
  }
  function readWaTrials(studioId) {
    try {
      const map = JSON.parse(window.localStorage.getItem(WA_TRIAL_KEY) || "{}") || {};
      return Array.isArray(map[studioId]) ? map[studioId] : [];
    } catch { return []; }
  }
  function recordWaTrial(studioId, clientKey) {
    try {
      const map = JSON.parse(window.localStorage.getItem(WA_TRIAL_KEY) || "{}") || {};
      const list = Array.isArray(map[studioId]) ? map[studioId] : [];
      if (!list.includes(clientKey)) {
        if (list.length >= MAX_BASIC_WA_TRIALS) return list;
        list.push(clientKey);
        map[studioId] = list;
        window.localStorage.setItem(WA_TRIAL_KEY, JSON.stringify(map));
      }
      return list;
    } catch { return []; }
  }
  function savePost(post) {
    try {
      const all = JSON.parse(window.localStorage.getItem(POSTS_KEY) || "[]") || [];
      all.unshift(post);
      window.localStorage.setItem(POSTS_KEY, JSON.stringify(all.slice(0, 60)));
    } catch { toast("Storage full — remove older posts."); }
  }
  function saveStory(story) {
    try {
      const all = JSON.parse(window.localStorage.getItem(STORIES_KEY) || "[]") || [];
      all.unshift(story);
      window.localStorage.setItem(STORIES_KEY, JSON.stringify(all.slice(0, 30)));
    } catch { toast("Storage full — clear old stories."); }
  }
  function deletePost(studioId, postId) {
    try {
      const all = JSON.parse(window.localStorage.getItem(POSTS_KEY) || "[]") || [];
      const next = all.filter((p) => !(p.id === postId && p.studio_id === studioId));
      window.localStorage.setItem(POSTS_KEY, JSON.stringify(next));
    } catch { /* ignore */ }
  }

  function slugify(name) {
    const base = String(name || "studio").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return base && base !== "clickastra" ? base : `studio-${Date.now().toString(36).slice(-4)}`;
  }

  /* ---------- App State ---------- */
  let useLocalMode = !sb;
  let currentUser = null;
  let myStudio = null;
  let myBookings = [];
  let myPackages = [];
  let myPayments = [];
  let myPosts = [];
  let myFollowersCount = 0;
  let activeTab = "bookings";
  let delBArmed = false;
  let delPArmed = false;
  let editingPkgSortOrder = null;

  function setLocalBanner(isLocal) {
    useLocalMode = isLocal;
    document.getElementById("stLocalBanner").hidden = !isLocal;
    const pill = document.getElementById("stModePill");
    if (pill) pill.textContent = isLocal ? "Local Profile" : "Studio Hub Cloud";
  }

  const isSubActive = () => {
    if (!myStudio) return false;
    if (myStudio.slug === "clickastra" || useLocalMode) return true;
    const now = new Date();
    if (myStudio.sub_status === "trial") return new Date(myStudio.trial_ends_at) >= now;
    if (myStudio.sub_status === "active") return !myStudio.valid_until || new Date(`${myStudio.valid_until}T23:59:59`) >= now;
    return false;
  };
  const isPro = () => isSubActive() && (myStudio?.plan === "pro" || myStudio?.slug === "clickastra");
  const monthBookingsCount = () => {
    const ms = new Date();
    ms.setDate(1);
    ms.setHours(0, 0, 0, 0);
    return myBookings.filter((b) => new Date(b.created_at) >= ms).length;
  };

  /* ---------- Auth & Dashboard Tabs ---------- */
  const stabBtns = document.querySelectorAll("[data-stab]");
  const signInForm = document.getElementById("signInForm");
  const signUpForm = document.getElementById("signUpForm");
  stabBtns.forEach((b) => b.addEventListener("click", () => {
    stabBtns.forEach((x) => x.classList.toggle("is-active", x === b));
    signInForm.hidden = b.dataset.stab !== "signin";
    signUpForm.hidden = b.dataset.stab !== "signup";
  }));

  const dtabBtns = document.querySelectorAll("[data-dtab]");
  const panes = {
    bookings: document.getElementById("stPaneBookings"),
    posts: document.getElementById("stPanePosts"),
    packages: document.getElementById("stPanePackages"),
    billing: document.getElementById("stPaneBilling")
  };
  function switchTab(name) {
    activeTab = name;
    dtabBtns.forEach((x) => x.classList.toggle("is-active", x.dataset.dtab === name));
    Object.entries(panes).forEach(([k, el]) => { el.hidden = k !== name; });
    const priBtn = document.getElementById("stPrimaryBtn");
    priBtn.hidden = name === "billing" || (name === "packages" && !isPro());
    priBtn.textContent = name === "packages" ? "+ Add Package" : name === "posts" ? "+ Add Post" : "+ Add Booking";
    document.getElementById("stExportBtn").hidden = name !== "bookings" || !isPro();
  }
  dtabBtns.forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.dtab)));
  document.getElementById("goBillingBtn").addEventListener("click", () => switchTab("billing"));
  document.getElementById("unlockProBtn").addEventListener("click", () => {
    document.getElementById("payPlan").value = "pro";
    switchTab("billing");
  });
  document.querySelectorAll("[data-select-plan]").forEach((btn) => btn.addEventListener("click", () => {
    document.getElementById("payPlan").value = btn.dataset.selectPlan;
    document.getElementById("payUtr").focus();
  }));
  document.getElementById("stPrimaryBtn").addEventListener("click", () => {
    if (activeTab === "packages") openPkgModal(null);
    else if (activeTab === "posts") openModal("stPostModal");
    else openBookingModal(null);
  });

  /* ---------- Partner Studios Directory Showcase (Shown only before sign-in) ---------- */
  async function loadPartnerDirectory() {
    const dirSec = document.getElementById("partnerDirectory");
    const grid = document.getElementById("partnerDirectoryGrid");
    if (!dirSec || !grid) return;

    const dashOpen = !document.getElementById("dashboardView").hidden || !document.getElementById("setupView").hidden;
    if (dashOpen) {
      dirSec.hidden = true;
      return;
    }

    let studiosList = [];
    if (!useLocalMode && sb) {
      const { data, error } = await sb
        .from("public_studios")
        .select("id, slug, studio_name, city, phone, plan, logo_url")
        .neq("slug", "clickastra");
      if (!error && Array.isArray(data)) studiosList = data;
    }
    const localStudios = readLocal().studios;
    localStudios.forEach((ls) => {
      if (!studiosList.some((s) => s.slug === ls.slug)) studiosList.push(ls);
    });

    if (!studiosList.length) {
      dirSec.hidden = true;
      return;
    }
    dirSec.hidden = false;
    grid.innerHTML = studiosList
      .map((s) => {
        const photo = safeLogoSrc(s.logo_url);
        const initials = esc((s.studio_name || "ST").trim().slice(0, 2).toUpperCase());
        const wa = waPhone(s.phone);
        return `
          <article class="studio-dir-card">
            <div class="studio-dir-card__top">
              <div class="studio-logo-preview">
                ${photo ? `<img src="${esc(photo)}" alt="${esc(s.studio_name)}" />` : `<span class="studio-logo-preview__mono">${initials}</span>`}
              </div>
              <div>
                <h3 class="studio-dir-card__name">${esc(s.studio_name)}</h3>
                <p class="studio-dir-card__meta">@${esc(s.slug)} &middot; ${esc(s.city || "India")}</p>
              </div>
            </div>
            <div class="quick-actions" style="margin-top:auto;">
              ${wa ? `<a href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--sm">WhatsApp</a>` : ""}
              ${s.plan === "pro" && !useLocalMode ? `<a href="./portal.html?studio=${encodeURIComponent(s.slug)}" class="btn btn--gold btn--sm">Book Studio</a>` : ""}
            </div>
          </article>`;
      })
      .join("");
  }

  /* ---------- Refresh Workspace Data (Strictly Own Studio) ---------- */
  async function refreshAll() {
    if (useLocalMode) {
      const db = readLocal();
      myStudio = db.studios.find((s) => s.id === myStudio.id) || myStudio;
      myBookings = db.bookings.filter((b) => b.studio_id === myStudio.id).sort((a, b) => (a.event_date || "").localeCompare(b.event_date || ""));
      myPackages = db.packages.filter((p) => p.studio_id === myStudio.id).sort((a, b) => (a.sort_order || 1) - (b.sort_order || 1));
      myPayments = db.payments.filter((p) => p.studio_id === myStudio.id);
      myPosts = readPosts(myStudio.id);
    } else {
      const [{ data: stFresh }, { data: bRows }, { data: pRows }, { data: payRows }] = await Promise.all([
        sb.from("studios").select("*").eq("id", myStudio.id).single(),
        sb.from("bookings").select("*").eq("studio_id", myStudio.id).order("event_date", { ascending: true }),
        sb.from("packages").select("*").eq("studio_id", myStudio.id).order("sort_order", { ascending: true }),
        sb.from("subscription_payments").select("*").eq("studio_id", myStudio.id).order("created_at", { ascending: false })
      ]);
      if (stFresh) myStudio = stFresh;
      myBookings = bRows || [];
      myPackages = pRows || [];
      myPayments = payRows || [];
      myPosts = readPosts(myStudio.id);
      try {
        const [{ data: cPosts }, { count: folCnt }] = await Promise.all([
          sb.from("studio_posts").select("*").eq("studio_id", myStudio.id).order("created_at", { ascending: false }),
          sb.from("studio_follows").select("id", { count: "exact", head: true }).eq("studio_id", myStudio.id)
        ]);
        if (Array.isArray(cPosts) && cPosts.length) {
          const merged = cPosts.map((cp) => ({ id: cp.id, studio_id: cp.studio_id, image: cp.image_url, caption: cp.caption, category: cp.category, location: cp.location, isCloud: true, created_at: cp.created_at }));
          const seen = new Set(merged.map((x) => x.id));
          myPosts.forEach((lp) => { if (!seen.has(lp.id)) merged.push(lp); });
          myPosts = merged;
        }
        myFollowersCount = Number(folCnt) || 0;
      } catch { /* fallback cleanly */ }
    }
    try {
      const soc = JSON.parse(window.localStorage.getItem(SOCIAL_KEY) || "{}") || {};
      const locFol = Array.isArray(soc?.follows?.[myStudio.id]) ? soc.follows[myStudio.id].length : 0;
      myFollowersCount = Math.max(myFollowersCount, locFol);
    } catch { /* ignore */ }
    renderProfile();
    renderBookings();
    renderPosts();
    renderPackages();
    renderBilling();
    loadPartnerDirectory();
  }

  function renderProfile() {
    const active = isSubActive();
    const pro = isPro();
    const mCount = monthBookingsCount();
    const waUsed = readWaTrials(myStudio.id).length;
    renderAvatar(document.getElementById("stDashLogo"), myStudio.logo_url, myStudio.studio_name);
    document.getElementById("stDashHandle").textContent = `@${myStudio.slug || "studio"}`;
    document.getElementById("stPlanBadge").textContent = pro
      ? (myStudio.slug === "clickastra" ? "Flagship Studio" : "Pro · ₹100/mo")
      : (useLocalMode ? "Basic Trial (Local)" : "Basic · ₹50/mo");
    document.getElementById("stStatPosts").textContent = String(myPosts.length);
    const fEl = document.getElementById("stStatFollowers");
    if (fEl) fEl.textContent = String(myFollowersCount);
    document.getElementById("stStatBookings").textContent = String(myBookings.length);
    document.getElementById("stStatPackages").textContent = String(myPackages.length);
    const pubBtn = document.getElementById("stViewPublicBtn");
    if (pubBtn) pubBtn.href = `./explore.html?studio=${encodeURIComponent(myStudio.slug || "studio")}`;

    document.getElementById("stDashName").textContent = myStudio.studio_name;
    document.getElementById("stDashSub").textContent = `${myStudio.owner_name} · ${myStudio.city || "India"} · ${myStudio.phone || myStudio.email}`;
    document.getElementById("stDashBio").textContent = getStudioBio(myStudio);

    document.getElementById("stExportBtn").hidden = activeTab !== "bookings" || !pro;
    document.getElementById("sbGalleryWrap").hidden = !pro;

    const banner = document.getElementById("subBanner");
    banner.classList.toggle("sub-banner--expired", !active);
    if (useLocalMode) {
      document.getElementById("subBannerTitle").textContent = `${myStudio.studio_name} — ${pro ? "Pro Plan" : "Basic Trial"} (Local Profile)`;
      document.getElementById("subBannerSub").textContent = pro
        ? "Unlimited bookings & WhatsApp client chats active locally."
        : `Bookings: ${mCount}/10 this mo · WhatsApp Client Trial: ${waUsed}/${MAX_BASIC_WA_TRIALS} used. Upgrade to Pro (₹100/mo) for unlimited!`;
    } else if (!active) {
      document.getElementById("subBannerTitle").textContent = "Subscription Ended — Renew to Add/Edit Bookings";
      document.getElementById("subBannerSub").textContent = "Choose Basic (₹50/month) or Pro (₹100/month) in Plan & Billing.";
    } else if (myStudio.sub_status === "trial") {
      document.getElementById("subBannerTitle").textContent = `7-Day Basic Free Trial Active (ends ${formatDate(myStudio.trial_ends_at)})`;
      document.getElementById("subBannerSub").textContent = `Bookings: ${mCount}/10 · WhatsApp Client Trial: ${waUsed}/${MAX_BASIC_WA_TRIALS} chats used. Pro (₹100/mo) unlocks unlimited.`;
    } else {
      document.getElementById("subBannerTitle").textContent = `${pro ? "Pro Studio (₹100/mo)" : "Basic Studio (₹50/mo)"} — Active until ${formatDate(myStudio.valid_until)}`;
      document.getElementById("subBannerSub").textContent = pro
        ? "Unlimited bookings, Unlimited WhatsApp chats, custom packages, CSV export & shareable link unlocked."
        : `Monthly usage: ${mCount}/10 bookings · WhatsApp Trial: ${waUsed}/${MAX_BASIC_WA_TRIALS} chats used (Upgrade ₹100/mo for Unlimited).`;
    }
    const meterWrap = document.getElementById("usageMeterWrap");
    if (!pro) {
      meterWrap.hidden = false;
      const pct = Math.min(100, (mCount / 10) * 100);
      const fill = document.getElementById("usageMeterFill");
      fill.style.width = `${pct}%`;
      fill.classList.toggle("usage-meter__fill--warn", mCount >= 8);
    } else {
      meterWrap.hidden = true;
    }
  }

  function renderPosts() {
    const grid = document.getElementById("stPostsGrid");
    const empty = document.getElementById("stPostsEmpty");
    if (!grid || !empty) return;
    if (!myPosts.length) {
      empty.hidden = false;
      grid.innerHTML = "";
      return;
    }
    empty.hidden = true;
    grid.innerHTML = myPosts
      .map(
        (p) => `
      <div class="ig-post-tile">
        <img src="${esc(safeLogoSrc(p.image))}" alt="${esc(p.caption || "Studio photo")}" />
        <div class="ig-post-tile__bar">
          <span class="ig-post-tile__cap">${esc(p.caption || "Studio Work")}</span>
          <button type="button" class="ig-post-del" data-del-post="${esc(p.id)}" aria-label="Delete post">&times;</button>
        </div>
      </div>`
      )
      .join("");
    grid.querySelectorAll("[data-del-post]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const pid = btn.dataset.delPost;
        const target = myPosts.find((x) => x.id === pid);
        deletePost(myStudio.id, pid);
        if (target?.isCloud && !useLocalMode && sb) {
          try { await sb.from("studio_posts").delete().eq("id", pid).eq("studio_id", myStudio.id); } catch { /* ignore */ }
        }
        toast("Post removed.");
        await refreshAll();
      });
    });
  }

  function renderBookings() {
    const active = myBookings.filter((b) => b.status !== "cancelled");
    const confirmed = myBookings.filter((b) => b.status === "confirmed");
    const adv = active.reduce((s, b) => s + (Number(b.advance_paid) || 0), 0);
    const bal = active.reduce((s, b) => s + Math.max(0, (Number(b.package_price) || 0) - (Number(b.advance_paid) || 0)), 0);
    document.getElementById("stKpis").innerHTML = [
      { label: "Total Bookings", value: myBookings.length, gold: true },
      { label: "Confirmed", value: confirmed.length },
      { label: "Advance Received", value: formatINR(adv) },
      { label: "Balance Pending", value: formatINR(bal), gold: true }
    ].map((k) => `<div class="kpi-card${k.gold ? " kpi-card--gold" : ""}"><span class="kpi-card__label">${esc(k.label)}</span><span class="kpi-card__value">${esc(k.value)}</span></div>`).join("");

    const q = document.getElementById("stSearch").value.trim().toLowerCase();
    const st = document.getElementById("stStatusFilter").value;
    const filtered = myBookings.filter((b) => (st === "all" || b.status === st) && (!q || [b.client_name, b.client_phone, b.event_city, b.package_name].join(" ").toLowerCase().includes(q)));
    const box = document.getElementById("stBookingsList");
    if (!filtered.length) {
      box.innerHTML = `<div class="empty-state"><h3 class="empty-state__title">No bookings yet</h3><p class="empty-state__text">Tap "+ Add Booking" to start tracking your weddings.</p></div>`;
      return;
    }
    const pro = isPro();
    const waTrials = readWaTrials(myStudio.id);
    const waLeft = Math.max(0, MAX_BASIC_WA_TRIALS - waTrials.length);
    box.innerHTML = filtered.map((b) => {
      const price = Number(b.package_price) || 0;
      const a = Number(b.advance_paid) || 0;
      const rem = Math.max(0, price - a);
      const wa = waPhone(b.client_phone);
      const gal = pro ? safeUrl(b.gallery_url) : "";
      const cKey = String(b.id || wa);
      const waUnlocked = waTrials.includes(cKey);
      const waText = `Namaste ${b.client_name}! Update from ${myStudio.studio_name} for your ${b.event_type} on ${formatDate(b.event_date)}. Status: ${String(b.status || "").toUpperCase()}, Balance: ${formatINR(rem)}.`;
      const waBtnHtml = !wa
        ? ""
        : pro
        ? `<a href="https://wa.me/${esc(wa)}?text=${encodeURIComponent(waText)}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--sm">WhatsApp Client</a>`
        : waUnlocked || waLeft > 0
        ? `<a href="https://wa.me/${esc(wa)}?text=${encodeURIComponent(waText)}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--sm" data-wa-trial="${esc(cKey)}">WhatsApp ${waUnlocked ? "(Trial Active)" : `(Trial ${waLeft} left)`}</a>`
        : `<button type="button" class="btn btn--warn btn--sm" data-wa-locked="1">WhatsApp &#128274; Pro</button>`;
      return `
        <article class="booking-item">
          <div class="booking-item__top">
            <div>
              <span class="booking-item__date">${esc(formatDate(b.event_date))}</span>
              <h3 class="booking-item__title">${esc(b.client_name)}</h3>
              <p class="booking-item__sub">${esc(b.event_type)} &middot; ${esc(b.event_city)} &middot; ${esc(b.client_phone)}</p>
            </div>
            <span class="status-pill status-pill--${esc(b.status)}">${esc(b.status)}</span>
          </div>
          <div class="booking-item__pkg">${esc(b.package_name)}</div>
          <div class="booking-item__grid">
            <div class="b-stat"><span class="b-stat__label">Rate</span><span class="b-stat__value">${esc(formatINR(price))}</span></div>
            <div class="b-stat"><span class="b-stat__label">Advance</span><span class="b-stat__value">${esc(formatINR(a))}</span></div>
            <div class="b-stat"><span class="b-stat__label">Balance</span><span class="b-stat__value b-stat__value--gold">${esc(formatINR(rem))}</span></div>
          </div>
          ${b.notes ? `<p class="booking-item__note"><strong>Notes:</strong> ${esc(b.notes)}</p>` : ""}
          ${b.admin_notes ? `<div class="booking-item__admin-note"><strong>Update:</strong> ${esc(b.admin_notes)}</div>` : ""}
          <div class="quick-actions">
            ${b.status !== "confirmed" ? `<button type="button" class="btn btn--ok" data-sq="confirmed" data-id="${esc(b.id)}">Confirm</button>` : ""}
            ${b.status !== "cancelled" ? `<button type="button" class="btn btn--warn" data-sq="cancelled" data-id="${esc(b.id)}">Cancel</button>` : ""}
            <button type="button" class="btn btn--gold btn--sm" data-sedit="${esc(b.id)}">Update</button>
            ${gal ? `<a href="${esc(gal)}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--sm">Gallery</a>` : ""}
            ${waBtnHtml}
          </div>
        </article>`;
    }).join("");

    box.querySelectorAll("[data-wa-trial]").forEach((link) => link.addEventListener("click", () => {
      const updated = recordWaTrial(myStudio.id, link.dataset.waTrial);
      toast(`WhatsApp trial chat (${updated.length}/${MAX_BASIC_WA_TRIALS} used). Pro ₹100/mo for Unlimited!`);
      window.setTimeout(() => { renderProfile(); renderBookings(); }, 180);
    }));
    box.querySelectorAll("[data-wa-locked]").forEach((btn) => btn.addEventListener("click", () => {
      toast("Basic 2-chat WhatsApp trial finished! Upgrade to Pro (₹100/mo) for Unlimited.");
      document.getElementById("payPlan").value = "pro";
      switchTab("billing");
    }));

    box.querySelectorAll("[data-sq]").forEach((btn) => btn.addEventListener("click", async () => {
      if (useLocalMode) {
        const db = readLocal();
        const row = db.bookings.find((x) => x.id === btn.dataset.id && x.studio_id === myStudio.id);
        if (row) row.status = btn.dataset.sq;
        writeLocal(db);
      } else {
        const { error } = await sb.from("bookings").update({ status: btn.dataset.sq }).eq("id", btn.dataset.id).eq("studio_id", myStudio.id);
        if (error) return toast(error.message);
      }
      toast(`Marked ${btn.dataset.sq}!`);
      await refreshAll();
    }));
    box.querySelectorAll("[data-sedit]").forEach((btn) => btn.addEventListener("click", () => {
      openBookingModal(myBookings.find((x) => x.id === btn.dataset.sedit));
    }));
  }
  document.getElementById("stSearch").addEventListener("input", renderBookings);
  document.getElementById("stStatusFilter").addEventListener("change", renderBookings);

  function renderPackages() {
    const pro = isPro();
    document.getElementById("stPkgLocked").hidden = pro;
    document.getElementById("stPkgUnlocked").hidden = !pro;
    if (!pro) return;
    const shareUrl = `${window.location.origin}/portal.html?studio=${encodeURIComponent(myStudio.slug)}`;
    document.getElementById("shareUrlText").textContent = shareUrl;
    const grid = document.getElementById("stPackagesGrid");
    if (!myPackages.length) {
      grid.innerHTML = `<div class="empty-state"><h3 class="empty-state__title">No packages yet</h3><p class="empty-state__text">Tap "+ Add Package" to show custom rates on your shareable link.</p></div>`;
      return;
    }
    grid.innerHTML = myPackages.map((p) => `
      <div class="pkg-mgr-card">
        <div class="pkg-mgr-card__head"><h3 class="pkg-mgr-card__name">${esc(p.name)}</h3><span class="pkg-mgr-card__price">${esc(formatINR(p.price))}</span></div>
        <span class="pkg-mgr-card__meta">${esc(p.functions_text)}</span>
        <button type="button" class="btn btn--gold btn--sm" data-edit-sp="${esc(p.id)}">Edit / Remove</button>
      </div>`).join("");
    grid.querySelectorAll("[data-edit-sp]").forEach((btn) => btn.addEventListener("click", () => openPkgModal(myPackages.find((x) => x.id === btn.dataset.editSp))));
  }

  document.getElementById("copyShareBtn").addEventListener("click", async () => {
    const txt = document.getElementById("shareUrlText").textContent;
    try { await navigator.clipboard.writeText(txt); toast("Shareable booking link copied!"); } catch { toast("Long-press link to copy."); }
  });

  function renderBilling() {
    const box = document.getElementById("stPayHistory");
    if (!myPayments.length) {
      box.innerHTML = `<p class="booking-item__note" style="grid-column:1/-1;">No payment submissions yet.</p>`;
      return;
    }
    box.innerHTML = myPayments.map((p) => `
      <div class="studio-row-card">
        <div class="booking-item__top">
          <div>
            <span class="booking-item__date">${esc(formatDate(p.created_at))}</span>
            <h3 class="booking-item__title">${esc(p.plan_requested.toUpperCase())} — ${esc(formatINR(p.amount))}</h3>
            <p class="booking-item__sub">UTR: <code>${esc(p.utr_ref)}</code></p>
          </div>
          <span class="status-pill status-pill--${p.status === "approved" ? "confirmed" : p.status === "rejected" ? "cancelled" : "pending"}">${esc(p.status)}</span>
        </div>
      </div>`).join("");
  }

  /* ---------- Instagram Profile Actions: Edit Profile, Add Post, Share ---------- */
  function openEditProfile() {
    if (!myStudio) return;
    document.getElementById("epErr").hidden = true;
    document.getElementById("epStudioName").value = myStudio.studio_name || "";
    document.getElementById("epOwnerName").value = myStudio.owner_name || "";
    document.getElementById("epPhone").value = myStudio.phone || "";
    document.getElementById("epCity").value = myStudio.city || "";
    document.getElementById("epBio").value = getStudioBio(myStudio);
    setEpPhoto(myStudio.logo_url || "");
    openModal("stProfileModal");
  }
  document.getElementById("stEditProfileBtn").addEventListener("click", openEditProfile);
  document.getElementById("stAvatarBtn").addEventListener("click", openEditProfile);
  document.getElementById("stAddPostBtn").addEventListener("click", () => {
    document.getElementById("postErr").hidden = true;
    document.getElementById("stPostForm").reset();
    openModal("stPostModal");
  });
  document.getElementById("stShareProfileBtn").addEventListener("click", async () => {
    const url = `${window.location.origin}/explore.html?studio=${encodeURIComponent(myStudio.slug)}`;
    try { await navigator.clipboard.writeText(url); toast("Public Instagram profile link copied!"); } catch { toast("Profile: @" + myStudio.slug); }
  });

  document.getElementById("stPostForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("postErr");
    errEl.hidden = true;
    const file = document.getElementById("postPhotoFile").files?.[0];
    if (!file) { errEl.textContent = "Please select a photo to share."; errEl.hidden = false; return; }
    const kind = document.getElementById("postKind")?.value || "post";
    const category = document.getElementById("postCategory")?.value || "Wedding";
    const location = document.getElementById("postLocation")?.value.trim() || myStudio.city || "";
    const caption = document.getElementById("postCaption").value.trim();
    try {
      const imgData = await compressImage(file, kind === "story" ? 540 : 480, kind === "story" ? 960 : 600, false);
      if (kind === "story") {
        const storyPayload = {
          id: `st_${Date.now()}`,
          studio_id: myStudio.id,
          image_url: imgData,
          caption,
          expires_at: new Date(Date.now() + 864e5).toISOString(),
          created_at: new Date().toISOString()
        };
        saveStory(storyPayload);
        if (!useLocalMode && sb) {
          try { await sb.from("studio_stories").insert({ studio_id: myStudio.id, image_url: imgData, caption }); } catch { /* retain local story */ }
        }
        closeModal("stPostModal");
        toast("24h Story live on Explore Feed!");
        await refreshAll();
        return;
      }

      let savedCloud = false;
      if (!useLocalMode && sb) {
        try {
          const { error: pErr } = await sb.from("studio_posts").insert({
            studio_id: myStudio.id,
            image_url: imgData,
            caption,
            category,
            location
          });
          if (!pErr) savedCloud = true;
        } catch { /* fallback local */ }
      }
      if (!savedCloud) {
        savePost({
          id: `post_${Date.now()}`,
          studio_id: myStudio.id,
          image: imgData,
          caption,
          category,
          location,
          created_at: new Date().toISOString()
        });
      }
      closeModal("stPostModal");
      switchTab("posts");
      toast("Photo published to your profile & Explore Feed!");
      await refreshAll();
    } catch (err) {
      errEl.textContent = err.message || "Could not process photo.";
      errEl.hidden = false;
    }
  });

  document.getElementById("stProfileForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("epErr");
    errEl.hidden = true;
    const bioText = document.getElementById("epBio").value.trim();
    const patch = {
      studio_name: document.getElementById("epStudioName").value.trim(),
      owner_name: document.getElementById("epOwnerName").value.trim(),
      phone: document.getElementById("epPhone").value.replace(/[^\d+]/g, "").trim(),
      city: document.getElementById("epCity").value.trim(),
      logo_url: getEpPhoto()
    };
    if (!patch.studio_name || !patch.owner_name || !patch.city) {
      errEl.textContent = "Please fill Studio Name, Owner Name, and City.";
      errEl.hidden = false;
      return;
    }
    if (bioText) saveStudioBio(myStudio.id, bioText);
    if (useLocalMode) {
      const db = readLocal();
      const row = db.studios.find((x) => x.id === myStudio.id);
      if (row) Object.assign(row, { ...patch, bio: bioText || row.bio });
      myStudio = { ...myStudio, ...patch, bio: bioText || myStudio.bio };
      writeLocal(db);
    } else {
      const fullPatch = bioText ? { ...patch, bio: bioText } : patch;
      let q = sb.from("studios").update(fullPatch).eq("id", myStudio.id);
      if (currentUser?.id) q = q.eq("owner_id", currentUser.id);
      let { error } = await q;
      if (error && String(error.message || "").toLowerCase().includes("bio")) {
        let qRetry = sb.from("studios").update(patch).eq("id", myStudio.id);
        if (currentUser?.id) qRetry = qRetry.eq("owner_id", currentUser.id);
        ({ error } = await qRetry);
      }
      if (error) {
        errEl.textContent = error.message;
        errEl.hidden = false;
        return;
      }
    }
    closeModal("stProfileModal");
    toast("Studio profile updated!");
    await refreshAll();
  });

  /* ---------- Booking Modal ---------- */
  function openBookingModal(b) {
    document.getElementById("sbErr").hidden = true;
    document.getElementById("stBookingForm").reset();
    document.getElementById("sbId").value = b?.id || "";
    document.getElementById("stBookingTitle").textContent = b ? `Update — ${b.client_name}` : "Add New Booking";
    document.getElementById("sbName").value = b?.client_name || "";
    document.getElementById("sbPhone").value = b?.client_phone || "";
    document.getElementById("sbDate").value = b?.event_date || "";
    document.getElementById("sbCity").value = b?.event_city || "";
    document.getElementById("sbType").value = b?.event_type || "Full Wedding Coverage";
    document.getElementById("sbPackage").value = b?.package_name || "";
    document.getElementById("sbStatus").value = b?.status || "confirmed";
    document.getElementById("sbPrice").value = String(b?.package_price || 0);
    document.getElementById("sbAdvance").value = String(b?.advance_paid || 0);
    document.getElementById("sbGallery").value = b?.gallery_url || "";
    document.getElementById("sbNotes").value = b?.notes || "";
    document.getElementById("sbDeleteBtn").hidden = !b;
    openModal("stBookingModal");
  }

  document.getElementById("stBookingForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("sbErr");
    errEl.hidden = true;
    const rawGallery = isPro() ? document.getElementById("sbGallery").value.trim() : "";
    if (rawGallery && !safeUrl(rawGallery)) {
      errEl.textContent = "Gallery link must start with https:// or http://";
      errEl.hidden = false;
      return;
    }
    const id = document.getElementById("sbId").value;
    const payload = {
      studio_id: myStudio.id,
      client_name: document.getElementById("sbName").value.trim(),
      client_phone: document.getElementById("sbPhone").value.replace(/[^\d+]/g, "").trim(),
      event_date: document.getElementById("sbDate").value,
      event_city: document.getElementById("sbCity").value.trim(),
      event_type: document.getElementById("sbType").value,
      package_name: document.getElementById("sbPackage").value.trim() || "Custom Package",
      status: document.getElementById("sbStatus").value,
      package_price: Math.max(0, Number(document.getElementById("sbPrice").value) || 0),
      advance_paid: Math.max(0, Number(document.getElementById("sbAdvance").value) || 0),
      gallery_url: rawGallery,
      notes: document.getElementById("sbNotes").value.trim()
    };
    if (!payload.client_name || !payload.event_date || !payload.event_city) {
      errEl.textContent = "Please fill Name, Date, and City.";
      errEl.hidden = false;
      return;
    }
    if (useLocalMode) {
      const db = readLocal();
      if (id) {
        const idx = db.bookings.findIndex((x) => x.id === id && x.studio_id === myStudio.id);
        if (idx >= 0) db.bookings[idx] = { ...db.bookings[idx], ...payload };
      } else {
        db.bookings.push({ id: `lb_${Date.now()}`, created_at: new Date().toISOString(), ...payload });
      }
      writeLocal(db);
    } else {
      const { error } = id
        ? await sb.from("bookings").update(payload).eq("id", id).eq("studio_id", myStudio.id)
        : await sb.from("bookings").insert(payload);
      if (error) { errEl.textContent = error.message; errEl.hidden = false; return; }
    }
    closeModal("stBookingModal");
    toast(id ? "Booking updated!" : "Booking saved!");
    await refreshAll();
  });

  document.getElementById("sbDeleteBtn").addEventListener("click", async () => {
    const id = document.getElementById("sbId").value;
    if (!id) return;
    const btn = document.getElementById("sbDeleteBtn");
    if (!delBArmed) { delBArmed = true; btn.classList.add("is-confirming"); btn.textContent = "Confirm Delete"; return; }
    if (useLocalMode) {
      const db = readLocal();
      db.bookings = db.bookings.filter((x) => !(x.id === id && x.studio_id === myStudio.id));
      writeLocal(db);
    } else {
      const { error } = await sb.from("bookings").delete().eq("id", id).eq("studio_id", myStudio.id);
      if (error) return toast(error.message);
    }
    closeModal("stBookingModal");
    toast("Deleted.");
    await refreshAll();
  });

  /* ---------- Package Modal ---------- */
  function openPkgModal(p) {
    document.getElementById("spErr").hidden = true;
    document.getElementById("stPkgForm").reset();
    document.getElementById("spId").value = p?.id || "";
    editingPkgSortOrder = p ? Number(p.sort_order) || 1 : null;
    document.getElementById("stPkgModalTitle").textContent = p ? `Edit — ${p.name}` : "Add Package";
    document.getElementById("spName").value = p?.name || "";
    document.getElementById("spPrice").value = p ? String(p.price) : "";
    document.getElementById("spFuncs").value = p?.functions_text || "Haldi · Mehndi · Wedding";
    document.getElementById("spServices").value = Array.isArray(p?.services) ? p.services.join("\n") : "";
    document.getElementById("spGifts").value = Array.isArray(p?.gifts) ? p.gifts.join("\n") : "";
    document.getElementById("spDeleteBtn").hidden = !p;
    openModal("stPkgModal");
  }

  document.getElementById("stPkgForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("spId").value;
    const errEl = document.getElementById("spErr");
    errEl.hidden = true;
    const name = document.getElementById("spName").value.trim();
    if (!name) { errEl.textContent = "Package name is required."; errEl.hidden = false; return; }
    const payload = {
      studio_id: myStudio.id,
      name,
      price: Math.max(0, Number(document.getElementById("spPrice").value) || 0),
      functions_text: document.getElementById("spFuncs").value.trim() || "Haldi · Mehndi · Wedding",
      services: document.getElementById("spServices").value.split("\n").map((s) => s.trim()).filter(Boolean),
      gifts: document.getElementById("spGifts").value.split("\n").map((s) => s.trim()).filter(Boolean),
      sort_order: id && editingPkgSortOrder ? editingPkgSortOrder : myPackages.length + 1,
      is_active: true
    };
    if (useLocalMode) {
      const db = readLocal();
      if (id) {
        const idx = db.packages.findIndex((x) => x.id === id && x.studio_id === myStudio.id);
        if (idx >= 0) db.packages[idx] = { ...db.packages[idx], ...payload };
      } else {
        db.packages.push({ id: `lp_${Date.now()}`, ...payload });
      }
      writeLocal(db);
    } else {
      const { error } = id
        ? await sb.from("packages").update(payload).eq("id", id).eq("studio_id", myStudio.id)
        : await sb.from("packages").insert(payload);
      if (error) { errEl.textContent = error.message; errEl.hidden = false; return; }
    }
    closeModal("stPkgModal");
    toast("Package saved!");
    await refreshAll();
  });

  document.getElementById("spDeleteBtn").addEventListener("click", async () => {
    const id = document.getElementById("spId").value;
    if (!id) return;
    const btn = document.getElementById("spDeleteBtn");
    if (!delPArmed) { delPArmed = true; btn.classList.add("is-confirming"); btn.textContent = "Confirm Remove"; return; }
    if (useLocalMode) {
      const db = readLocal();
      db.packages = db.packages.filter((x) => !(x.id === id && x.studio_id === myStudio.id));
      writeLocal(db);
    } else {
      const { error } = await sb.from("packages").delete().eq("id", id).eq("studio_id", myStudio.id);
      if (error) return toast(error.message);
    }
    closeModal("stPkgModal");
    toast("Removed.");
    await refreshAll();
  });

  /* ---------- Payment UTR Submission ---------- */
  document.getElementById("payRequestForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("payErr");
    errEl.hidden = true;
    const plan = document.getElementById("payPlan").value;
    const amount = plan === "pro" ? 100 : 50;
    const utr = document.getElementById("payUtr").value.trim();
    if (utr.length < 6) { errEl.textContent = "Please enter a valid UPI UTR / transaction reference."; errEl.hidden = false; return; }
    if (useLocalMode) {
      const db = readLocal();
      db.payments.unshift({ id: `lpay_${Date.now()}`, studio_id: myStudio.id, plan_requested: plan, amount, utr_ref: utr, status: "pending", created_at: new Date().toISOString() });
      writeLocal(db);
    } else {
      const { error } = await sb.from("subscription_payments").insert({
        studio_id: myStudio.id,
        owner_id: currentUser.id,
        plan_requested: plan,
        amount,
        utr_ref: utr,
        notes: document.getElementById("payNotes").value.trim(),
        status: "pending"
      });
      if (error) { errEl.textContent = error.message; errEl.hidden = false; return; }
    }
    document.getElementById("payRequestForm").reset();
    toast("Payment submitted! Admin will approve shortly.");
    await refreshAll();
  });

  /* ---------- CSV Export ---------- */
  document.getElementById("stExportBtn").addEventListener("click", () => {
    if (!isPro()) return;
    const headers = ["Event Date", "Client", "Phone", "City", "Event Type", "Package", "Rate", "Advance", "Balance", "Status"];
    const rows = myBookings.map((b) => [b.event_date, b.client_name, b.client_phone, b.event_city, b.event_type, b.package_name, b.package_price, b.advance_paid, Math.max(0,(b.package_price||0)-(b.advance_paid||0)), b.status].map(csvCell).join(","));
    const blob = new Blob([[headers.map(csvCell).join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${myStudio.slug}-bookings.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast("CSV downloaded.");
  });

  /* ---------- Auth & Studio ID Onboarding ---------- */
  async function enterSession(user) {
    currentUser = user;
    if (!useLocalMode && sb) {
      const { data: st, error: stErr } = await sb.from("studios").select("*").eq("owner_id", user.id).maybeSingle();
      if (stErr && isSchemaMissing(stErr)) {
        setLocalBanner(true);
      } else {
        document.getElementById("loadingView").hidden = true;
        document.getElementById("authView").hidden = true;
        document.getElementById("signOutBtn").hidden = false;
        if (!st) {
          document.getElementById("dashboardView").hidden = true;
          document.getElementById("setupView").hidden = false;
          document.getElementById("stNewOwner").value = user.user_metadata?.full_name || "";
          document.getElementById("stNewPhone").value = user.user_metadata?.phone || "";
          document.getElementById("stNewName").value = user.user_metadata?.studio_name || "";
          document.getElementById("stNewCity").value = user.user_metadata?.city || "";
          loadPartnerDirectory();
          return;
        }
        myStudio = st;
        document.getElementById("setupView").hidden = true;
        document.getElementById("dashboardView").hidden = false;
        await refreshAll();
        return;
      }
    }

    const db = readLocal();
    const userEmail = (user?.email || "").toLowerCase();
    const stLocal = userEmail ? db.studios.find((s) => (s.email || "").toLowerCase() === userEmail) : null;
    if (stLocal) {
      db.activeUserId = stLocal.id;
      writeLocal(db);
    }
    document.getElementById("loadingView").hidden = true;
    document.getElementById("authView").hidden = true;
    document.getElementById("signOutBtn").hidden = false;
    if (!stLocal) {
      document.getElementById("dashboardView").hidden = true;
      document.getElementById("setupView").hidden = false;
      document.getElementById("stNewOwner").value = user.user_metadata?.full_name || "";
      document.getElementById("stNewPhone").value = user.user_metadata?.phone || "";
      document.getElementById("stNewName").value = user.user_metadata?.studio_name || "";
      document.getElementById("stNewCity").value = user.user_metadata?.city || "";
      loadPartnerDirectory();
      return;
    }
    myStudio = stLocal;
    document.getElementById("setupView").hidden = true;
    document.getElementById("dashboardView").hidden = false;
    await refreshAll();
  }

  document.getElementById("setupStudioForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("setupErr");
    errEl.hidden = true;
    const stName = document.getElementById("stNewName").value.trim();
    const owner = document.getElementById("stNewOwner").value.trim();
    const phone = document.getElementById("stNewPhone").value.replace(/[^\d+]/g, "").trim();
    const city = document.getElementById("stNewCity").value.trim();

    if (!stName || !owner || !city) {
      errEl.textContent = "Please fill Studio Name, Owner Name, and City.";
      errEl.hidden = false;
      return;
    }

    if (!useLocalMode && sb) {
      const { data, error } = await sb.rpc("register_studio", {
        p_studio_name: stName,
        p_owner_name: owner,
        p_phone: phone,
        p_city: city,
        p_logo_url: ""
      });
      if (!error && data) {
        myStudio = data;
        document.getElementById("setupView").hidden = true;
        document.getElementById("dashboardView").hidden = false;
        toast("Welcome! Customize your studio profile anytime.");
        await refreshAll();
        return;
      }
      if (!isSchemaMissing(error)) {
        errEl.textContent = error.message;
        errEl.hidden = false;
        return;
      }
      setLocalBanner(true);
    }

    const db = readLocal();
    const created = {
      id: `lst_${Date.now()}`,
      slug: slugify(stName),
      studio_name: stName,
      owner_name: owner,
      phone,
      city,
      email: (currentUser?.email || "").toLowerCase(),
      logo_url: "",
      plan: "basic",
      sub_status: "trial",
      trial_ends_at: new Date(Date.now() + 7 * 864e5).toISOString()
    };
    db.studios.push(created);
    db.activeUserId = created.id;
    writeLocal(db);
    myStudio = created;
    document.getElementById("setupView").hidden = true;
    document.getElementById("dashboardView").hidden = false;
    toast("Studio Profile opened!");
    await refreshAll();
  });

  signInForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("loginErr");
    errEl.hidden = true;
    const rawIdent = document.getElementById("sLoginEmail").value.trim();
    const email = rawIdent.toLowerCase();
    const phoneDigits = rawIdent.replace(/\D/g, "").slice(-10);
    const password = document.getElementById("sLoginPass").value;
    if (!rawIdent || !password) {
      errEl.textContent = "Please enter your Email / Mobile and Password.";
      errEl.hidden = false;
      return;
    }

    if (!useLocalMode && sb) {
      if (email.includes("@")) {
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (!error && data?.user) {
          await enterSession(data.user);
          return;
        }
        const dbLocal = readLocal();
        const localMatch = dbLocal.studios.find((s) => (s.email || "").toLowerCase() === email);
        if (localMatch && (await hashPass(password, localMatch.email)) === localMatch.passHash) {
          setLocalBanner(true);
          dbLocal.activeUserId = localMatch.id;
          writeLocal(dbLocal);
          myStudio = localMatch;
          currentUser = { email: localMatch.email };
          document.getElementById("authView").hidden = true;
          document.getElementById("signOutBtn").hidden = false;
          document.getElementById("dashboardView").hidden = false;
          await refreshAll();
          return;
        }
        errEl.textContent = error?.message || "Invalid email or password.";
        errEl.hidden = false;
        return;
      }
    }

    const db = readLocal();
    const found = db.studios.find((s) => {
      if ((s.email || "").toLowerCase() === email) return true;
      if (phoneDigits.length === 10) {
        return String(s.phone || "").replace(/\D/g, "").slice(-10) === phoneDigits;
      }
      return false;
    });
    if (!found || (await hashPass(password, found.email)) !== found.passHash) {
      errEl.textContent = !useLocalMode && !email.includes("@") && !found
        ? "Cloud Studio Sign-In uses your registered Studio Email ID (or Continue with Google below)."
        : "Invalid studio email/mobile or password.";
      errEl.hidden = false;
      return;
    }
    if (!useLocalMode) setLocalBanner(true);
    db.activeUserId = found.id;
    writeLocal(db);
    myStudio = found;
    currentUser = { email: found.email };
    document.getElementById("authView").hidden = true;
    document.getElementById("signOutBtn").hidden = false;
    document.getElementById("dashboardView").hidden = false;
    await refreshAll();
  });

  document.getElementById("stGoogleBtn")?.addEventListener("click", async () => {
    const infoEl = document.getElementById("stOAuthInfo");
    if (infoEl) infoEl.hidden = true;
    if (!sb) {
      if (infoEl) {
        infoEl.textContent = "Local Profile Mode active — link Supabase + enable Google OAuth in Supabase Dashboard to use 1-tap Google login.";
        infoEl.hidden = false;
      }
      return;
    }
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + window.location.pathname }
    });
    if (error && infoEl) {
      infoEl.textContent = error.message || "Enable Google OAuth in Supabase Dashboard -> Authentication -> Providers -> Google.";
      infoEl.hidden = false;
    }
  });

  signUpForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("regErr");
    const infoEl = document.getElementById("regInfo");
    errEl.hidden = true;
    infoEl.hidden = true;
    const studio_name = document.getElementById("sStudioName").value.trim();
    const full_name = document.getElementById("sOwnerName").value.trim();
    const phone = document.getElementById("sPhone").value.replace(/[^\d+]/g, "").trim();
    const city = document.getElementById("sCity").value.trim();
    const email = document.getElementById("sEmail").value.trim().toLowerCase();
    const password = document.getElementById("sPass").value;

    if (!studio_name || !full_name || !city || phone.replace(/\D/g, "").length < 10 || !email.includes("@") || password.length < 6) {
      errEl.textContent = "Please fill all fields cleanly (10-digit WhatsApp, valid email, password min 6 chars).";
      errEl.hidden = false;
      return;
    }

    if (!useLocalMode && sb) {
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: { data: { full_name, phone, studio_name, city } }
      });
      if (!error) {
        if (!data.session) {
          infoEl.textContent = "Studio ID created! Confirm your email link, then Sign In to open your profile.";
          infoEl.hidden = false;
          signUpForm.reset();
          return;
        }
        const { error: regRpcErr } = await sb.rpc("register_studio", {
          p_studio_name: studio_name,
          p_owner_name: full_name,
          p_phone: phone,
          p_city: city,
          p_logo_url: ""
        });
        if (!regRpcErr) {
          await enterSession(data.user);
          return;
        }
        if (!isSchemaMissing(regRpcErr)) {
          errEl.textContent = regRpcErr.message || "Could not finish studio setup.";
          errEl.hidden = false;
          return;
        }
        setLocalBanner(true);
      } else if (!isSchemaMissing(error)) {
        errEl.textContent = error.message;
        errEl.hidden = false;
        return;
      } else {
        setLocalBanner(true);
      }
    }

    const db = readLocal();
    if (db.studios.some((s) => (s.email || "").toLowerCase() === email)) {
      errEl.textContent = "A studio account with this email already exists. Please use Studio Sign In.";
      errEl.hidden = false;
      return;
    }
    const passHash = await hashPass(password, email);
    const created = {
      id: `lst_${Date.now()}`,
      slug: slugify(studio_name),
      studio_name,
      owner_name: full_name,
      phone,
      city,
      email,
      passHash,
      logo_url: "",
      plan: "basic",
      sub_status: "trial",
      trial_ends_at: new Date(Date.now() + 7 * 864e5).toISOString()
    };
    db.studios.push(created);
    db.activeUserId = created.id;
    writeLocal(db);
    myStudio = created;
    currentUser = { email };
    document.getElementById("authView").hidden = true;
    document.getElementById("signOutBtn").hidden = false;
    document.getElementById("dashboardView").hidden = false;
    toast("Studio ID created! Welcome to your profile.");
    await refreshAll();
  });

  document.getElementById("signOutBtn").addEventListener("click", async () => {
    if (sb) { try { await sb.auth.signOut(); } catch { /* ignore */ } }
    const db = readLocal();
    db.activeUserId = null;
    writeLocal(db);
    currentUser = null;
    myStudio = null;
    document.getElementById("dashboardView").hidden = true;
    document.getElementById("setupView").hidden = true;
    document.getElementById("signOutBtn").hidden = true;
    document.getElementById("authView").hidden = false;
    loadPartnerDirectory();
    toast("Signed out.");
  });

  /* ---------- Boot ---------- */
  (async () => {
    if (!sb) {
      setLocalBanner(true);
      const db = readLocal();
      const active = db.studios.find((s) => s.id === db.activeUserId);
      document.getElementById("loadingView").hidden = true;
      if (active) {
        myStudio = active;
        currentUser = { email: active.email };
        document.getElementById("signOutBtn").hidden = false;
        document.getElementById("dashboardView").hidden = false;
        await refreshAll();
      } else {
        document.getElementById("authView").hidden = false;
        loadPartnerDirectory();
      }
      return;
    }

    const { error: probeErr } = await sb.from("public_studios").select("id").limit(1);
    if (probeErr && isSchemaMissing(probeErr)) {
      setLocalBanner(true);
      const db = readLocal();
      const active = db.studios.find((s) => s.id === db.activeUserId);
      document.getElementById("loadingView").hidden = true;
      if (active) {
        myStudio = active;
        currentUser = { email: active.email };
        document.getElementById("signOutBtn").hidden = false;
        document.getElementById("dashboardView").hidden = false;
        await refreshAll();
      } else {
        document.getElementById("authView").hidden = false;
        loadPartnerDirectory();
      }
      return;
    }

    const { data } = await sb.auth.getSession();
    if (data?.session?.user) {
      await enterSession(data.session.user);
    } else {
      document.getElementById("loadingView").hidden = true;
      document.getElementById("authView").hidden = false;
      loadPartnerDirectory();
    }
  })();
})();
