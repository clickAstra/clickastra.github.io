/* ==========================================================================
   ClickAstra Super Admin Console — Bookings, Live Packages & Studio SaaS
   Protected strictly by Supabase Auth + role === 'admin' + PostgreSQL RLS.
   ========================================================================== */

(() => {
  const CFG = window.CLICKASTRA_CONFIG || {};
  const sb = (() => {
    if (!window.supabase?.createClient || !CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY) return null;
    if (!window.__CLICKASTRA_SB) {
      window.__CLICKASTRA_SB = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
    }
    return window.__CLICKASTRA_SB;
  })();

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const formatINR = (n) => "₹" + new Intl.NumberFormat("en-IN").format(Number(n) || 0);
  const formatDate = (s) => {
    if (!s) return "—";
    const d = new Date(s.length === 10 ? `${s}T00:00:00` : s);
    return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };
  function safeUrl(raw) {
    try {
      const u = new URL(String(raw || "").trim());
      return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
    } catch { return ""; }
  }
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

  const toastEl = document.getElementById("toast");
  let toastT = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove("is-visible"), 2600);
  }

  function openModal(id) {
    document.getElementById(id).hidden = false;
    document.body.classList.add("no-scroll");
  }
  function closeModal(id) {
    document.getElementById(id).hidden = true;
    document.body.classList.remove("no-scroll");
    delBookingArmed = false;
    delPkgArmed = false;
    delWorkArmed = false;
    document.getElementById("deleteBookingBtn").classList.remove("is-confirming");
    document.getElementById("deleteBookingBtn").textContent = "Delete Booking";
    document.getElementById("deletePkgBtn").classList.remove("is-confirming");
    document.getElementById("deletePkgBtn").textContent = "Remove Package";
    const dwb = document.getElementById("deleteWorkBtn");
    if (dwb) { dwb.classList.remove("is-confirming"); dwb.textContent = "Remove Work"; }
  }
  document.querySelectorAll("[data-close-modal]").forEach((el) => {
    el.addEventListener("click", () => closeModal(el.dataset.closeModal));
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      ["bookingModal", "packageModal", "workModal", "studioModal"].forEach((id) => {
        const el = document.getElementById(id);
        if (el && !el.hidden) closeModal(id);
      });
    }
  });

  /* Official current website packages (shown immediately until public.packages SQL is run) */
  const FALLBACK_PACKAGES = [
    {
      id: "static-1",
      name: "Basic",
      price: 35000,
      mrp: null,
      functions_text: "Haldi · Mehndi · Wedding",
      services: [
        "Photography",
        "Videography",
        "Minibook + Table Calendar",
        "Video Film within 64GB Pendrive",
        "30 Sheet Album & Design + Printing",
        "Drone Coverage"
      ],
      gifts: ["Pillow + Mug"],
      badge: "",
      is_featured: false,
      is_wide: false,
      sort_order: 1,
      is_active: true,
      _isFallback: true
    },
    {
      id: "static-2",
      name: "Standard",
      price: 60000,
      mrp: null,
      functions_text: "Haldi · Mehndi · Wedding",
      services: [
        "Photography",
        "Videography",
        "Candid Shoot",
        "Minibook + Table Calendar",
        "Video Film within 64GB Pendrive",
        "Drone Shoot",
        "30 Sheet Album & Design + Printing"
      ],
      gifts: ["20×30 Couple Photo Frame", "Pillow + Mug"],
      badge: "",
      is_featured: false,
      is_wide: false,
      sort_order: 2,
      is_active: true,
      _isFallback: true
    },
    {
      id: "static-3",
      name: "Premium",
      price: 75000,
      mrp: 85000,
      functions_text: "Haldi · Mehndi · Wedding",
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
      gifts: ["20×30 Couple Photo Frame", "Pillow + Mug"],
      badge: "Most Popular",
      is_featured: true,
      is_wide: false,
      sort_order: 3,
      is_active: true,
      _isFallback: true
    },
    {
      id: "static-4",
      name: "Elite",
      price: 95000,
      mrp: 105000,
      functions_text: "Haldi · Mehndi · Wedding",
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
      gifts: ["20×30 Couple Photo Frame", "Pillow + Mug", "Invitation Card + Video"],
      badge: "",
      is_featured: false,
      is_wide: true,
      sort_order: 4,
      is_active: true,
      _isFallback: true
    },
    {
      id: "static-5",
      name: "Super Elite",
      price: 120000,
      mrp: 140000,
      functions_text: "Haldi · Mehndi · Wedding",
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
      gifts: ["20×30 Couple Photo Frame", "Pillow + Mug", "Invitation Card + Video"],
      badge: "Grand Cinema",
      is_featured: true,
      is_wide: true,
      sort_order: 5,
      is_active: true,
      _isFallback: true
    }
  ];

  /* State */
  let primaryStudioId = null;
  let allBookings = [];
  let myPackages = [];
  let packagesTableReady = false;
  let allWork = [];
  let workTableReady = false;
  let allStudios = [];
  let allPayments = [];
  let proStudioSwitchEnabled = false;
  let communityChatEnabled = false;
  let siteSettingsReady = false;
  let activeTab = "bookings";
  let delBookingArmed = false;
  let delPkgArmed = false;
  let delWorkArmed = false;

  /* DOM refs */
  const loadingView = document.getElementById("loadingView");
  const authView = document.getElementById("authView");
  const dashboardView = document.getElementById("dashboardView");
  const signOutBtn = document.getElementById("signOutBtn");
  const loginError = document.getElementById("loginError");
  const primaryActionBtn = document.getElementById("primaryActionBtn");
  const exportCsvBtn = document.getElementById("exportCsvBtn");

  const tabs = document.querySelectorAll(".dash-tabs > .dash-tab[data-tab]");
  const panes = {
    bookings: document.getElementById("paneBookings"),
    packages: document.getElementById("panePackages"),
    work: document.getElementById("paneWork"),
    studios: document.getElementById("paneStudios")
  };

  function switchTab(name) {
    if (!panes[name]) return;
    activeTab = name;
    tabs.forEach((b) => {
      const on = b.dataset.tab === name;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
    });
    document.querySelectorAll("[data-adm-dock]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.admDock === name);
    });
    Object.entries(panes).forEach(([k, el]) => { el.hidden = k !== name; });
    exportCsvBtn.hidden = name !== "bookings";
    primaryActionBtn.hidden = name === "studios";
    primaryActionBtn.textContent = name === "packages" ? "+ Add Package" : (name === "work" ? "+ Upload Photos" : "+ Add Booking");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  tabs.forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));

  primaryActionBtn.addEventListener("click", () => {
    if (activeTab === "packages") openPackageModal(null);
    else if (activeTab === "work") openWorkModal(null, "photo");
    else openBookingModal(null);
  });

  /* Load Admin Data (Bookings + Live Packages + Portfolio Media + Partner Studios SaaS) */
  async function loadAll() {
    const [bRes, pkgRes, workRes, stRes, payRes, setRes] = await Promise.all([
      sb.from("bookings").select("*").order("event_date", { ascending: true }),
      sb.from("packages").select("*").order("sort_order", { ascending: true }),
      sb.from("portfolio_media").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
      sb.from("studios").select("*").order("created_at", { ascending: false }),
      sb.from("subscription_payments").select("*").order("created_at", { ascending: false }),
      sb.from("site_settings").select("*").in("key", ["professional_studio_mode", "community_chat_mode"])
    ]);
    if (bRes.error) {
      toast("Bookings load error: " + bRes.error.message);
    }
    if (setRes && !setRes.error && Array.isArray(setRes.data)) {
      siteSettingsReady = true;
      const proRow = setRes.data.find((r) => r.key === "professional_studio_mode");
      const commRow = setRes.data.find((r) => r.key === "community_chat_mode");
      proStudioSwitchEnabled = Boolean(proRow?.value?.enabled);
      communityChatEnabled = Boolean(commRow?.value?.enabled);
    } else {
      siteSettingsReady = false;
      proStudioSwitchEnabled = false;
      communityChatEnabled = false;
    }
    allBookings = bRes.data || [];
    allStudios = !stRes.error && Array.isArray(stRes.data) ? stRes.data : [];
    allPayments = !payRes.error && Array.isArray(payRes.data) ? payRes.data : [];
    primaryStudioId = allStudios.find((s) => s.slug === "clickastra")?.id || null;

    if (pkgRes.error) {
      packagesTableReady = false;
      myPackages = FALLBACK_PACKAGES.map((p) => ({ ...p }));
    } else {
      packagesTableReady = true;
      const rows = pkgRes.data || [];
      myPackages = primaryStudioId ? rows.filter((p) => !p.studio_id || p.studio_id === primaryStudioId) : rows;
    }

    if (workRes.error) {
      workTableReady = false;
      allWork = [];
    } else {
      workTableReady = true;
      allWork = workRes.data || [];
    }

    const banner = document.getElementById("pkgSyncBanner");
    if (banner) {
      banner.innerHTML = packagesTableReady
        ? `<strong>Live Website Sync Active:</strong> Yahan jo bhi package Add, Update ya Remove karoge, wo turant <strong>clickastra.github.io/#packages</strong> par update ho jayega!`
        : `<strong>Showing Current 5 Website Packages:</strong> Live Add / Edit / Remove chalu karne ke liye ek baar Supabase SQL Editor me chhota <code>supabase-packages-setup.sql</code> Run karo.`;
    }

    const workBanner = document.getElementById("workSyncBanner");
    if (workBanner) {
      workBanner.innerHTML = workTableReady
        ? `<strong>Live Portfolio Cloud Ready:</strong> Yahan Haldi, Mehndi, Jaymaala, Kanyadaan, Vidai photos ya Album PDFs upload karte hi <strong>clickastra.github.io/#portfolio</strong> par apne aap sahi category me live dikhega!`
        : `<strong>One-Time Cloud Storage Setup Needed:</strong> Apne Admin ID se Photos &amp; Album PDF upload chalu karne ke liye bas ek baar Supabase Dashboard &rarr; SQL Editor me <code>supabase-portfolio-setup.sql</code> paste karke <strong>Run</strong> dabayein.`;
    }

    renderBookings();
    renderPackages();
    renderWork();
    renderStudios();
    updateAdminDockStats();
  }

  /* ---------- TAB 1: Bookings (ClickAstra primary studio bookings) ---------- */
  function clickAstraBookings() {
    if (!primaryStudioId) return allBookings;
    return allBookings.filter((b) => !b.studio_id || b.studio_id === primaryStudioId);
  }

  function renderBookings() {
    const list = clickAstraBookings();
    const active = list.filter((b) => b.status !== "cancelled");
    const confirmed = list.filter((b) => b.status === "confirmed");
    const pending = list.filter((b) => b.status === "pending");
    const completed = list.filter((b) => b.status === "completed");
    const advTotal = active.reduce((s, b) => s + (Number(b.advance_paid) || 0), 0);
    const balTotal = active.reduce((s, b) => s + Math.max(0, (Number(b.package_price) || 0) - (Number(b.advance_paid) || 0)), 0);

    document.getElementById("bookingKpis").innerHTML = [
      { label: "Total Bookings", value: list.length, gold: true },
      { label: "Confirmed", value: confirmed.length },
      { label: "Pending", value: pending.length },
      { label: "Completed", value: completed.length },
      { label: "Advance Received", value: formatINR(advTotal), gold: true },
      { label: "Balance Pending", value: formatINR(balTotal) }
    ].map((k) => `<div class="kpi-card${k.gold ? " kpi-card--gold" : ""}"><span class="kpi-card__label">${esc(k.label)}</span><span class="kpi-card__value">${esc(k.value)}</span></div>`).join("");

    const today = new Date(); today.setHours(0, 0, 0, 0);
    const upcoming = confirmed.filter((b) => new Date(`${b.event_date}T00:00:00`) >= today).slice(0, 4);
    const upPanel = document.getElementById("upcomingPanel");
    if (upcoming.length) {
      upPanel.hidden = false;
      document.getElementById("upcomingCount").textContent = `${upcoming.length} upcoming`;
      document.getElementById("upcomingStrip").innerHTML = upcoming.map((b) => `
        <div class="upcoming-chip">
          <span class="upcoming-chip__date">${esc(formatDate(b.event_date))}</span>
          <span class="upcoming-chip__name">${esc(b.client_name)}</span>
          <span class="upcoming-chip__meta">${esc(b.event_city)} &middot; ${esc(b.event_type)}</span>
        </div>`).join("");
    } else {
      upPanel.hidden = true;
    }

    const q = document.getElementById("searchInput").value.trim().toLowerCase();
    const st = document.getElementById("statusFilter").value;
    const sort = document.getElementById("sortSelect").value;
    const filtered = list
      .filter((b) => (st === "all" || b.status === st) && (!q || [b.client_name, b.client_phone, b.event_city, b.package_name].join(" ").toLowerCase().includes(q)))
      .sort((a, b) => sort === "date_desc" ? String(b.event_date).localeCompare(String(a.event_date)) : sort === "created_desc" ? String(b.created_at).localeCompare(String(a.created_at)) : String(a.event_date).localeCompare(String(b.event_date)));

    const container = document.getElementById("bookingsContainer");
    if (!filtered.length) {
      container.innerHTML = `<div class="empty-state"><h3 class="empty-state__title">No bookings found</h3><p class="empty-state__text">Click "+ Add Booking" to create a new wedding booking.</p></div>`;
      return;
    }

    container.innerHTML = filtered.map((b) => {
      const price = Number(b.package_price) || 0;
      const adv = Number(b.advance_paid) || 0;
      const bal = Math.max(0, price - adv);
      const wa = waPhone(b.client_phone);
      const waMsg = `Namaste ${b.client_name}! Update from ClickAstra Studio & Films regarding your ${b.event_type} on ${formatDate(b.event_date)}. Status: ${b.status.toUpperCase()}. Balance: ${formatINR(bal)}.`;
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
            <div class="b-stat"><span class="b-stat__label">Rate</span><span class="b-stat__value">${esc(price ? formatINR(price) : "Custom")}</span></div>
            <div class="b-stat"><span class="b-stat__label">Advance</span><span class="b-stat__value">${esc(formatINR(adv))}</span></div>
            <div class="b-stat"><span class="b-stat__label">Balance</span><span class="b-stat__value b-stat__value--gold">${esc(price ? formatINR(bal) : "TBD")}</span></div>
          </div>
          ${b.notes ? `<p class="booking-item__note"><strong>Notes:</strong> ${esc(b.notes)}</p>` : ""}
          ${b.admin_notes ? `<div class="booking-item__admin-note"><strong>Update:</strong> ${esc(b.admin_notes)}</div>` : ""}
          <div class="quick-actions">
            ${b.status !== "confirmed" ? `<button type="button" class="btn btn--ok" data-qstatus="confirmed" data-bid="${esc(b.id)}">Confirm</button>` : ""}
            ${b.status !== "completed" && b.status !== "cancelled" ? `<button type="button" class="btn btn--ghost btn--sm" data-qstatus="completed" data-bid="${esc(b.id)}">Complete</button>` : ""}
            ${b.status !== "cancelled" ? `<button type="button" class="btn btn--warn" data-qstatus="cancelled" data-bid="${esc(b.id)}">Cancel</button>` : ""}
            <button type="button" class="btn btn--gold btn--sm" data-edit-bid="${esc(b.id)}">Update</button>
            <button type="button" class="btn btn--ghost btn--sm" data-receipt-bid="${esc(b.id)}">Receipt</button>
            ${wa ? `<a href="https://wa.me/${esc(wa)}?text=${encodeURIComponent(waMsg)}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--sm">WhatsApp</a>` : ""}
          </div>
        </article>`;
    }).join("");

    container.querySelectorAll("[data-qstatus]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const { error } = await sb.from("bookings").update({ status: btn.dataset.qstatus }).eq("id", btn.dataset.bid);
        if (error) return toast(error.message);
        toast(`Marked ${btn.dataset.qstatus}!`);
        await loadAll();
      });
    });
    container.querySelectorAll("[data-edit-bid]").forEach((btn) => {
      btn.addEventListener("click", () => openBookingModal(allBookings.find((x) => x.id === btn.dataset.editBid)));
    });
    container.querySelectorAll("[data-receipt-bid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = allBookings.find((x) => x.id === btn.dataset.receiptBid);
        if (found && window.ClickAstraReceipt) {
          window.ClickAstraReceipt.open(found, { isAdmin: true });
        }
      });
    });
  }

  ["searchInput", "statusFilter", "sortSelect"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderBookings);
    document.getElementById(id).addEventListener("change", renderBookings);
  });

  function isDjPackage(p) {
    const f = String(p?.functions_text || "").trim().toLowerCase();
    const b = String(p?.badge || "").trim().toLowerCase();
    return /^dj\b|^music\b|\bdj\s*&\s*music\b|\bdj booking\b/.test(f) || b === "dj & music" || b === "dj package";
  }

  function syncPkgDropdown() {
    const sel = document.getElementById("bPackage");
    const opts = myPackages.map((p) => {
      const dj = isDjPackage(p);
      const val = dj
        ? `${p.name} DJ Package (${formatINR(p.price)})`
        : `${p.name} Wedding Package (${formatINR(p.price)})`;
      return `<option value="${esc(val)}" data-price="${esc(p.price)}">${dj ? "DJ: " : ""}${esc(p.name)} — ${esc(formatINR(p.price))}</option>`;
    }).join("") +
      `<option value="DJ & Music Booking" data-price="0">DJ & Music Booking</option>` +
      `<option value="Custom / Pre-Wedding Package" data-price="0">Custom / Pre-Wedding Quote</option>`;
    sel.innerHTML = opts;
  }

  function updateBalance() {
    const p = Number(document.getElementById("bPrice").value) || 0;
    const a = Number(document.getElementById("bAdvance").value) || 0;
    document.getElementById("balancePreview").textContent = `Balance Pending: ${formatINR(Math.max(0, p - a))}`;
  }
  document.getElementById("bPackage").addEventListener("change", (e) => {
    const price = Number(e.target.options[e.target.selectedIndex]?.dataset.price) || 0;
    if (price > 0) document.getElementById("bPrice").value = String(price);
    updateBalance();
  });
  document.getElementById("bPrice").addEventListener("input", updateBalance);
  document.getElementById("bAdvance").addEventListener("input", updateBalance);

  function openBookingModal(b) {
    syncPkgDropdown();
    document.getElementById("bookingFormError").hidden = true;
    document.getElementById("bookingForm").reset();
    document.getElementById("editBookingId").value = b?.id || "";
    document.getElementById("bookingModalTitle").textContent = b ? `Update — ${b.client_name}` : "Add Wedding Booking";
    document.getElementById("bName").value = b?.client_name || "";
    document.getElementById("bPhone").value = b?.client_phone || "";
    document.getElementById("bEmail").value = b?.client_email || "";
    document.getElementById("bDate").value = b?.event_date || "";
    document.getElementById("bCity").value = b?.event_city || "";
    document.getElementById("bType").value = b?.event_type || "Full Wedding Coverage";
    const pkgSel = document.getElementById("bPackage");
    if (b?.package_name) {
      if (!Array.from(pkgSel.options).some((o) => o.value === b.package_name)) {
        const extra = document.createElement("option");
        extra.value = b.package_name;
        extra.textContent = b.package_name;
        extra.dataset.price = String(Number(b.package_price) || 0);
        pkgSel.appendChild(extra);
      }
      pkgSel.value = b.package_name;
    } else if (pkgSel.options.length) {
      pkgSel.selectedIndex = 0;
    }
    document.getElementById("bStatus").value = b?.status || "confirmed";
    document.getElementById("bPrice").value = String(b ? Number(b.package_price) || 0 : Number(myPackages[0]?.price) || 0);
    document.getElementById("bAdvance").value = String(b ? Number(b.advance_paid) || 0 : 0);
    document.getElementById("bGalleryUrl").value = b?.gallery_url || "";
    document.getElementById("bAdminNotes").value = b?.admin_notes || "";
    document.getElementById("bNotes").value = b?.notes || "";
    const upStat = document.getElementById("bGalleryUploadStatus");
    if (upStat) upStat.textContent = "";
    document.getElementById("deleteBookingBtn").hidden = !b;
    updateBalance();
    openModal("bookingModal");
  }

  const bookingPdfBtn = document.getElementById("uploadBookingPdfBtn");
  const bookingPdfInp = document.getElementById("bGalleryPdfFile");
  bookingPdfBtn?.addEventListener("click", () => {
    if (!workTableReady) {
      return toast("Run supabase-portfolio-setup.sql in Supabase first to enable PDF uploads.");
    }
    bookingPdfInp?.click();
  });
  bookingPdfInp?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const upStat = document.getElementById("bGalleryUploadStatus");
    if (upStat) upStat.textContent = `Uploading ${file.name}…`;
    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-60) || "album.pdf";
    const path = `client-albums/${Date.now()}-${cleanName}`;
    const { error } = await sb.storage.from("clickastra-media").upload(path, file, {
      contentType: file.type || "application/pdf",
      upsert: false
    });
    bookingPdfInp.value = "";
    if (error) {
      if (upStat) upStat.textContent = "Upload error: " + error.message;
      return toast("PDF upload failed: " + error.message);
    }
    const { data: pub } = sb.storage.from("clickastra-media").getPublicUrl(path);
    if (pub?.publicUrl) {
      document.getElementById("bGalleryUrl").value = pub.publicUrl;
      if (upStat) upStat.textContent = "PDF uploaded & linked! Click Save Booking below.";
      toast("Client Album PDF uploaded!");
    }
  });

  document.getElementById("bookingForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("bookingFormError"); errEl.hidden = true;
    const rawGallery = document.getElementById("bGalleryUrl").value.trim();
    if (rawGallery && !safeUrl(rawGallery)) { errEl.textContent = "Gallery link must start with https://"; errEl.hidden = false; return; }
    const id = document.getElementById("editBookingId").value;
    const payload = {
      client_name: document.getElementById("bName").value.trim(),
      client_phone: document.getElementById("bPhone").value.replace(/[^\d+]/g, "").trim(),
      client_email: document.getElementById("bEmail").value.trim(),
      event_date: document.getElementById("bDate").value,
      event_city: document.getElementById("bCity").value.trim(),
      event_type: document.getElementById("bType").value,
      package_name: document.getElementById("bPackage").value,
      status: document.getElementById("bStatus").value,
      package_price: Math.max(0, Number(document.getElementById("bPrice").value) || 0),
      advance_paid: Math.max(0, Number(document.getElementById("bAdvance").value) || 0),
      gallery_url: rawGallery,
      admin_notes: document.getElementById("bAdminNotes").value.trim(),
      notes: document.getElementById("bNotes").value.trim()
    };
    if (!payload.client_name || !payload.event_date || !payload.event_city) {
      errEl.textContent = "Please fill Client Name, Date, and City."; errEl.hidden = false; return;
    }
    if (!id && primaryStudioId) payload.studio_id = primaryStudioId;
    const { error } = id ? await sb.from("bookings").update(payload).eq("id", id) : await sb.from("bookings").insert(payload);
    if (error) { errEl.textContent = error.message; errEl.hidden = false; return; }
    closeModal("bookingModal");
    toast(id ? "Booking updated!" : "Booking added!");
    await loadAll();
  });

  document.getElementById("deleteBookingBtn").addEventListener("click", async () => {
    const id = document.getElementById("editBookingId").value;
    if (!id) return;
    const btn = document.getElementById("deleteBookingBtn");
    if (!delBookingArmed) { delBookingArmed = true; btn.classList.add("is-confirming"); btn.textContent = "Click Again to Delete"; return; }
    const { error } = await sb.from("bookings").delete().eq("id", id);
    if (error) return toast(error.message);
    closeModal("bookingModal"); toast("Booking deleted."); await loadAll();
  });

  /* ---------- TAB 2: My Packages (Wedding + Music & DJ Live Website Sync!) ---------- */
  let pkgCategoryFilter = "all";

  function applyPkgCategoryHints(cat, isEditing) {
    const nameEl = document.getElementById("pkName");
    const funcsEl = document.getElementById("pkFuncs");
    const svcEl = document.getElementById("pkServices");
    const badgeEl = document.getElementById("pkBadge");
    const giftsEl = document.getElementById("pkGifts");
    if (cat === "dj") {
      if (nameEl) nameEl.placeholder = "e.g., Grand Baraat DJ + Truss Sound";
      if (badgeEl) badgeEl.placeholder = "e.g., DJ Special";
      if (svcEl) svcEl.placeholder = "High-Power JBL DJ Setup\nMoving Head Lights & Truss\nCordless Mic + Live Mixer\nFloor Fog / CO2 Jets";
      if (giftsEl) giftsEl.placeholder = "1 Hour Extra Sangeet Slot\nDhol Entry Sync";
      if (!isEditing && funcsEl && (!funcsEl.value.trim() || funcsEl.value.trim() === "Haldi · Mehndi · Wedding")) {
        funcsEl.value = "DJ & Music · Baraat · Sangeet";
      }
    } else {
      if (nameEl) nameEl.placeholder = "e.g., Premium";
      if (badgeEl) badgeEl.placeholder = "e.g., Most Popular";
      if (svcEl) svcEl.placeholder = "Photography\nVideography\nDrone Shoot";
      if (giftsEl) giftsEl.placeholder = "20x30 Couple Photo Frame\nPillow + Mug";
      if (!isEditing && funcsEl && (!funcsEl.value.trim() || /^dj\b|^music\b/i.test(funcsEl.value.trim()))) {
        funcsEl.value = "Haldi · Mehndi · Wedding";
      }
    }
  }

  document.getElementById("pkCategory")?.addEventListener("change", (e) => {
    const cat = e.target.value === "dj" ? "dj" : "photo";
    const isEditing = Boolean(document.getElementById("editPkgId").value);
    applyPkgCategoryHints(cat, isEditing);
  });

  document.getElementById("pkgFilterTabs")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-pkg-filter]");
    if (!btn) return;
    pkgCategoryFilter = btn.dataset.pkgFilter || "all";
    document.querySelectorAll("[data-pkg-filter]").forEach((b) => b.classList.toggle("is-active", b === btn));
    renderPackages();
  });

  document.getElementById("addPhotoPkgBtn")?.addEventListener("click", () => openPackageModal(null, "photo"));
  document.getElementById("addDjPkgBtn")?.addEventListener("click", () => openPackageModal(null, "dj"));

  function renderPackages() {
    const box = document.getElementById("packagesContainer");
    const list = myPackages.filter((p) => {
      if (pkgCategoryFilter === "dj") return isDjPackage(p);
      if (pkgCategoryFilter === "photo") return !isDjPackage(p);
      return true;
    });
    if (!list.length) {
      const isDjEmpty = pkgCategoryFilter === "dj";
      box.innerHTML = `<div class="empty-state"><h3 class="empty-state__title">${isDjEmpty ? "No DJ & Music packages yet" : "No packages yet"}</h3><p class="empty-state__text">${isDjEmpty ? 'Click "+ Add DJ Package" to publish your first DJ & Music booking rate live on clickastra.github.io.' : 'Click "+ Add Wedding Package" to add your first wedding package.'}</p></div>`;
      return;
    }
    box.innerHTML = list.map((p) => {
      const svcs = Array.isArray(p.services) ? p.services : [];
      const gfts = Array.isArray(p.gifts) ? p.gifts : [];
      const dj = isDjPackage(p);
      const catTag = dj ? "DJ & MUSIC" : "WEDDING PHOTO";
      const statusTag = p._isFallback ? "CURRENT SITE" : (p.is_active ? "LIVE" : "HIDDEN");
      const btnLabel = p._isFallback ? "View Package" : "Edit / Remove";
      return `
        <article class="pkg-mgr-card${p.is_active ? "" : " is-inactive"}">
          <div class="pkg-mgr-card__head">
            <div>
              <span class="booking-item__date">#${esc(p.sort_order)} &middot; ${catTag} &middot; ${statusTag}</span>
              <h3 class="pkg-mgr-card__name">${esc(p.name)}</h3>
            </div>
            <span class="pkg-mgr-card__price">${esc(formatINR(p.price))}</span>
          </div>
          ${p.mrp ? `<span class="pkg-mgr-card__meta">MRP: <s>${esc(formatINR(p.mrp))}</s> ${p.badge ? `&middot; ${esc(p.badge)}` : ""}</span>` : (p.badge ? `<span class="pkg-mgr-card__meta">${esc(p.badge)}</span>` : "")}
          <span class="pkg-mgr-card__meta">${esc(p.functions_text)}</span>
          <span class="pkg-mgr-card__meta">${svcs.length} services &middot; ${gfts.length} gifts</span>
          <div class="quick-actions" style="margin-top:auto;">
            <button type="button" class="btn btn--gold btn--sm" data-edit-pkg="${esc(p.id)}">${btnLabel}</button>
          </div>
        </article>`;
    }).join("");
    box.querySelectorAll("[data-edit-pkg]").forEach((btn) => {
      btn.addEventListener("click", () => openPackageModal(myPackages.find((x) => x.id === btn.dataset.editPkg)));
    });
  }

  function openPackageModal(p, defaultCat) {
    document.getElementById("packageFormError").hidden = true;
    document.getElementById("packageForm").reset();
    delPkgArmed = false;
    const delBtn = document.getElementById("deletePkgBtn");
    if (delBtn) { delBtn.classList.remove("is-confirming"); delBtn.textContent = "Remove Package"; }
    const cat = p ? (isDjPackage(p) ? "dj" : "photo") : (defaultCat === "dj" ? "dj" : "photo");
    const catEl = document.getElementById("pkCategory");
    if (catEl) catEl.value = cat;

    document.getElementById("editPkgId").value = p && !p._isFallback ? p.id : "";
    document.getElementById("packageModalTitle").textContent = p
      ? (p._isFallback ? `Current Package — ${p.name}` : `Edit — ${p.name}`)
      : (cat === "dj" ? "Add DJ Booking Package" : "Add Wedding Package");
    document.getElementById("pkName").value = p?.name || "";
    document.getElementById("pkOrder").value = String(p?.sort_order ?? myPackages.length + 1);
    document.getElementById("pkPrice").value = p ? String(p.price) : "";
    document.getElementById("pkMrp").value = p?.mrp ? String(p.mrp) : "";
    document.getElementById("pkFuncs").value = p?.functions_text || (cat === "dj" ? "DJ & Music · Baraat · Sangeet" : "Haldi · Mehndi · Wedding");
    document.getElementById("pkBadge").value = p?.badge || "";
    document.getElementById("pkServices").value = Array.isArray(p?.services) ? p.services.join("\n") : "";
    document.getElementById("pkGifts").value = Array.isArray(p?.gifts) ? p.gifts.join("\n") : "";
    document.getElementById("pkFeatured").checked = Boolean(p?.is_featured);
    document.getElementById("pkWide").checked = Boolean(p?.is_wide);
    document.getElementById("pkActive").checked = p ? Boolean(p.is_active) : true;
    document.getElementById("deletePkgBtn").hidden = !p || Boolean(p._isFallback);
    applyPkgCategoryHints(cat, Boolean(p));
    openModal("packageModal");
  }

  document.getElementById("packageForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("packageFormError"); errEl.hidden = true;
    if (!packagesTableReady) {
      errEl.textContent = "Live save chalu karne ke liye ek baar Supabase SQL Editor me supabase-packages-setup.sql Run karo.";
      errEl.hidden = false;
      return;
    }
    const id = document.getElementById("editPkgId").value;
    const cat = document.getElementById("pkCategory")?.value === "dj" ? "dj" : "photo";
    const services = document.getElementById("pkServices").value.split("\n").map((s) => s.trim()).filter(Boolean);
    const gifts = document.getElementById("pkGifts").value.split("\n").map((s) => s.trim()).filter(Boolean);
    const mrpVal = document.getElementById("pkMrp").value.trim();
    let funcsVal = document.getElementById("pkFuncs").value.trim();
    if (cat === "dj") {
      if (!funcsVal) funcsVal = "DJ & Music · Baraat · Sangeet";
      else if (!/^dj\b|^music\b|\bdj\s*&\s*music\b|\bdj booking\b/i.test(funcsVal)) {
        funcsVal = `DJ & Music · ${funcsVal}`;
      }
    } else {
      funcsVal = funcsVal.replace(/^DJ\s*&\s*Music\s*[·|:-]\s*/i, "").trim() || "Haldi · Mehndi · Wedding";
    }
    const payload = {
      name: document.getElementById("pkName").value.trim(),
      sort_order: Math.max(1, Number(document.getElementById("pkOrder").value) || 1),
      price: Math.max(0, Number(document.getElementById("pkPrice").value) || 0),
      mrp: mrpVal ? Math.max(0, Number(mrpVal)) : null,
      functions_text: funcsVal,
      badge: document.getElementById("pkBadge").value.trim(),
      services,
      gifts,
      is_featured: document.getElementById("pkFeatured").checked,
      is_wide: document.getElementById("pkWide").checked,
      is_active: document.getElementById("pkActive").checked
    };
    if (!id && primaryStudioId) payload.studio_id = primaryStudioId;
    if (!payload.name) { errEl.textContent = "Package name is required."; errEl.hidden = false; return; }
    const { error } = id ? await sb.from("packages").update(payload).eq("id", id) : await sb.from("packages").insert(payload);
    if (error) { errEl.textContent = error.message; errEl.hidden = false; return; }
    closeModal("packageModal"); toast(id ? "Package updated live!" : (cat === "dj" ? "DJ Booking package added live!" : "Package added live!")); await loadAll();
  });

  document.getElementById("deletePkgBtn").addEventListener("click", async () => {
    const id = document.getElementById("editPkgId").value;
    if (!id) return;
    const btn = document.getElementById("deletePkgBtn");
    if (!delPkgArmed) { delPkgArmed = true; btn.classList.add("is-confirming"); btn.textContent = "Click Again to Remove"; return; }
    const { error } = await sb.from("packages").delete().eq("id", id);
    if (error) return toast(error.message);
    closeModal("packageModal"); toast("Package removed."); await loadAll();
  });

  /* ---------- TAB 3: Studio Work & Album PDF Uploader ---------- */
  const WORK_CAT_LABELS = {
    haldi: "Haldi",
    mehndi: "Mehndi",
    jaymaala: "Jaymaala",
    kanyadaan: "Kanyadaan",
    vidai: "Vidai",
    prewedding: "Pre-Wedding",
    bridal: "Bridal",
    bts: "Behind Lens",
    album: "Album PDF"
  };
  let workFilter = "all";

  function compressImageFile(file, maxSide = 1600, quality = 0.85) {
    return new Promise((resolve) => {
      if (!file || !file.type.startsWith("image/") || file.size <= 320 * 1024) {
        const ext = (file?.name?.split(".").pop() || "jpg").toLowerCase();
        return resolve({ blob: file, ext, contentType: file?.type || "image/jpeg" });
      }
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (Math.max(w, h) > maxSide) {
          const r = maxSide / Math.max(w, h);
          w = Math.round(w * r);
          h = Math.round(h * r);
        }
        const cv = document.createElement("canvas");
        cv.width = w;
        cv.height = h;
        cv.getContext("2d").drawImage(img, 0, 0, w, h);
        cv.toBlob(
          (b) => {
            if (b && b.size < file.size) resolve({ blob: b, ext: "jpg", contentType: "image/jpeg" });
            else resolve({ blob: file, ext: (file.name.split(".").pop() || "jpg").toLowerCase(), contentType: file.type || "image/jpeg" });
          },
          "image/jpeg",
          quality
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve({ blob: file, ext: (file.name.split(".").pop() || "jpg").toLowerCase(), contentType: file.type || "image/jpeg" });
      };
      img.src = url;
    });
  }

  document.getElementById("workFilterTabs")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-work-filter]");
    if (!btn) return;
    workFilter = btn.dataset.workFilter || "all";
    document.querySelectorAll("[data-work-filter]").forEach((b) => b.classList.toggle("is-active", b === btn));
    renderWork();
  });

  document.getElementById("addWorkPhotoBtn")?.addEventListener("click", () => openWorkModal(null, "photo"));
  document.getElementById("addAlbumPdfBtn")?.addEventListener("click", () => openWorkModal(null, "pdf"));

  function syncWorkModalInputs() {
    const typeEl = document.getElementById("wkType");
    const catEl = document.getElementById("wkCategory");
    const filesEl = document.getElementById("wkFiles");
    const filesLabel = document.getElementById("wkFilesLabel");
    const show3dWrap = document.getElementById("wkShow3dWrap");
    const isEditing = Boolean(document.getElementById("editWorkId").value);
    const isPdf = typeEl?.value === "pdf";

    if (isPdf && catEl && !isEditing) catEl.value = "album";
    if (filesEl) {
      filesEl.accept = isPdf ? "application/pdf" : "image/*";
      filesEl.multiple = !isPdf && !isEditing;
    }
    if (filesLabel) {
      filesLabel.textContent = isPdf
        ? (isEditing ? "Replace PDF File (optional)" : "Select Album PDF File *")
        : (isEditing ? "Replace Photo (optional)" : "Select Photos (Multiple Allowed) *");
    }
    if (show3dWrap) show3dWrap.hidden = isPdf;
  }

  document.getElementById("wkType")?.addEventListener("change", syncWorkModalInputs);
  document.getElementById("wkCategory")?.addEventListener("change", (e) => {
    if (e.target.value === "album") {
      document.getElementById("wkType").value = "pdf";
      syncWorkModalInputs();
    }
  });
  document.getElementById("wkFiles")?.addEventListener("change", (e) => {
    const info = document.getElementById("wkFileInfo");
    const files = Array.from(e.target.files || []);
    if (info) info.textContent = files.length ? `${files.length} file(s) selected` : "";
  });

  function renderWork() {
    const box = document.getElementById("workContainer");
    if (!box) return;
    const filtered = allWork.filter((m) => workFilter === "all" || m.category === workFilter);
    if (!filtered.length) {
      box.innerHTML = `<div class="empty-state"><h3 class="empty-state__title">No uploaded work yet</h3><p class="empty-state__text">Click "+ Upload Photos" (Haldi, Mehndi, Jaymaala, Kanyadaan, Vidai) or "+ Upload Album PDF" to showcase your real work live on clickastra.github.io.</p></div>`;
      return;
    }
    box.innerHTML = filtered.map((m) => {
      const catName = WORK_CAT_LABELS[m.category] || m.category;
      const isPdf = m.media_type === "pdf" || m.category === "album";
      return `
        <article class="work-mgr-card${m.is_active ? "" : " is-inactive"}">
          <div class="work-mgr-card__thumb">
            ${isPdf
              ? `<div class="work-mgr-card__pdf"><span>PDF ALBUM</span><small style="font-family:var(--font-sans);opacity:0.75;">Tap Open PDF</small></div>`
              : `<img src="${esc(m.file_url)}" alt="${esc(m.title)}" loading="lazy" />`
            }
          </div>
          <div class="work-mgr-card__badges">
            <span class="booking-item__date">${esc(catName)}</span>
            ${m.show_in_3d && !isPdf ? `<span class="booking-item__date" style="color:#82e9b3;">3D SHOWCASE</span>` : ""}
            <span class="booking-item__date">${m.is_active ? "LIVE" : "HIDDEN"}</span>
          </div>
          <h3 class="pkg-mgr-card__name" style="font-size:1.18rem;">${esc(m.title)}</h3>
          ${m.ceremony_tag ? `<span class="pkg-mgr-card__meta">${esc(m.ceremony_tag)}</span>` : ""}
          <div class="quick-actions" style="margin-top:auto;">
            <button type="button" class="btn btn--gold btn--sm" data-edit-work="${esc(m.id)}">Edit / Remove</button>
            <a href="${esc(m.file_url)}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--sm">${isPdf ? "Open PDF" : "View"}</a>
          </div>
        </article>`;
    }).join("");
    box.querySelectorAll("[data-edit-work]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = allWork.find((x) => x.id === btn.dataset.editWork);
        if (item) openWorkModal(item, item.media_type);
      });
    });
  }

  function openWorkModal(item, defaultType) {
    document.getElementById("workFormError").hidden = true;
    document.getElementById("wkProgress").hidden = true;
    document.getElementById("workForm").reset();
    delWorkArmed = false;
    const dwb = document.getElementById("deleteWorkBtn");
    if (dwb) { dwb.classList.remove("is-confirming"); dwb.textContent = "Remove Work"; dwb.hidden = !item; }

    document.getElementById("editWorkId").value = item?.id || "";
    const kind = item?.media_type || (defaultType === "pdf" ? "pdf" : "photo");
    document.getElementById("wkType").value = kind;
    document.getElementById("wkCategory").value = item?.category || (kind === "pdf" ? "album" : (workFilter !== "all" ? workFilter : "haldi"));
    document.getElementById("wkTitle").value = item?.title || "";
    document.getElementById("wkTag").value = item?.ceremony_tag || "";
    document.getElementById("wkOrder").value = String(item?.sort_order ?? 1);
    document.getElementById("wkExternalUrl").value = item?.file_url || "";
    document.getElementById("wkShow3d").checked = Boolean(item?.show_in_3d);
    document.getElementById("wkActive").checked = item ? Boolean(item.is_active) : true;
    document.getElementById("wkFileInfo").textContent = "";
    document.getElementById("workModalTitle").textContent = item
      ? `Edit — ${item.title}`
      : (kind === "pdf" ? "Upload Wedding Album PDF" : "Upload Studio Photos");
    document.getElementById("wkSubmitBtn").textContent = item ? "Save Changes" : "Upload & Publish Live";
    syncWorkModalInputs();
    openModal("workModal");
  }

  document.getElementById("workForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("workFormError"); errEl.hidden = true;
    const progEl = document.getElementById("wkProgress"); progEl.hidden = true;

    if (!workTableReady) {
      errEl.textContent = "Supabase SQL Editor me ek baar supabase-portfolio-setup.sql Run karein taaki upload chalu ho sake.";
      errEl.hidden = false;
      return;
    }

    const id = document.getElementById("editWorkId").value;
    const mediaType = document.getElementById("wkType").value === "pdf" ? "pdf" : "photo";
    const category = document.getElementById("wkCategory").value || (mediaType === "pdf" ? "album" : "haldi");
    const baseTitle = document.getElementById("wkTitle").value.trim();
    const ceremonyTag = document.getElementById("wkTag").value.trim();
    const sortOrder = Math.max(1, Number(document.getElementById("wkOrder").value) || 1);
    const showIn3d = mediaType === "photo" && document.getElementById("wkShow3d").checked;
    const isActive = document.getElementById("wkActive").checked;
    const files = Array.from(document.getElementById("wkFiles").files || []);
    const externalUrl = safeUrl(document.getElementById("wkExternalUrl").value.trim());
    const catNice = WORK_CAT_LABELS[category] || "ClickAstra Studio";

    const submitBtn = document.getElementById("wkSubmitBtn");
    submitBtn.disabled = true;

    try {
      if (id) {
        const existing = allWork.find((x) => x.id === id);
        let fileUrl = externalUrl || existing?.file_url || "";
        let storagePath = existing?.storage_path || "";
        if (files[0]) {
          progEl.hidden = false;
          progEl.textContent = "Uploading updated file…";
          const f = files[0];
          const prep = mediaType === "pdf"
            ? { blob: f, ext: "pdf", contentType: f.type || "application/pdf" }
            : await compressImageFile(f);
          const path = `${mediaType === "pdf" ? "albums" : `photos/${category}`}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${prep.ext}`;
          const { error: upErr } = await sb.storage.from("clickastra-media").upload(path, prep.blob, {
            contentType: prep.contentType,
            upsert: false
          });
          if (upErr) throw upErr;
          const { data: pub } = sb.storage.from("clickastra-media").getPublicUrl(path);
          fileUrl = pub.publicUrl;
          storagePath = path;
        }
        if (!fileUrl) throw new Error("Please select a file or enter a valid https:// URL.");
        const { error: dbErr } = await sb.from("portfolio_media").update({
          title: baseTitle || existing?.title || catNice,
          category,
          media_type: mediaType,
          file_url: fileUrl,
          storage_path: storagePath,
          ceremony_tag: ceremonyTag,
          show_in_3d: showIn3d,
          sort_order: sortOrder,
          is_active: isActive
        }).eq("id", id);
        if (dbErr) throw dbErr;
        closeModal("workModal");
        toast("Portfolio item updated live!");
        await loadAll();
        return;
      }

      if (!files.length && !externalUrl) {
        throw new Error("Please pick photo/PDF files to upload, or paste a direct https:// link.");
      }

      if (files.length) {
        const rowsToInsert = [];
        for (let i = 0; i < files.length; i++) {
          progEl.hidden = false;
          progEl.textContent = `Uploading ${i + 1} / ${files.length}…`;
          const f = files[i];
          const prep = mediaType === "pdf"
            ? { blob: f, ext: "pdf", contentType: f.type || "application/pdf" }
            : await compressImageFile(f);
          const path = `${mediaType === "pdf" ? "albums" : `photos/${category}`}/${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}.${prep.ext}`;
          const { error: upErr } = await sb.storage.from("clickastra-media").upload(path, prep.blob, {
            contentType: prep.contentType,
            upsert: false
          });
          if (upErr) throw upErr;
          const { data: pub } = sb.storage.from("clickastra-media").getPublicUrl(path);
          const itemTitle = baseTitle
            ? (files.length > 1 ? `${baseTitle} (${i + 1})` : baseTitle)
            : (mediaType === "pdf" ? f.name.replace(/\.pdf$/i, "") : `${catNice} Moment`);
          rowsToInsert.push({
            title: itemTitle,
            category,
            media_type: mediaType,
            file_url: pub.publicUrl,
            storage_path: path,
            ceremony_tag: ceremonyTag || catNice,
            show_in_3d: showIn3d,
            sort_order: sortOrder + i,
            is_active: isActive
          });
        }
        const { error: insErr } = await sb.from("portfolio_media").insert(rowsToInsert);
        if (insErr) throw insErr;
        closeModal("workModal");
        toast(`${rowsToInsert.length} ${mediaType === "pdf" ? "Album PDF" : "photo(s)"} uploaded live!`);
        await loadAll();
        return;
      }

      const { error: linkErr } = await sb.from("portfolio_media").insert({
        title: baseTitle || catNice,
        category,
        media_type: mediaType,
        file_url: externalUrl,
        storage_path: "",
        ceremony_tag: ceremonyTag || catNice,
        show_in_3d: showIn3d,
        sort_order: sortOrder,
        is_active: isActive
      });
      if (linkErr) throw linkErr;
      closeModal("workModal");
      toast("Published live to portfolio!");
      await loadAll();
    } catch (err) {
      errEl.textContent = err?.message || "Upload failed.";
      errEl.hidden = false;
    } finally {
      submitBtn.disabled = false;
      progEl.hidden = true;
    }
  });

  document.getElementById("deleteWorkBtn")?.addEventListener("click", async () => {
    const id = document.getElementById("editWorkId").value;
    if (!id) return;
    const btn = document.getElementById("deleteWorkBtn");
    if (!delWorkArmed) { delWorkArmed = true; btn.classList.add("is-confirming"); btn.textContent = "Click Again to Remove"; return; }
    const existing = allWork.find((x) => x.id === id);
    const { error } = await sb.from("portfolio_media").delete().eq("id", id);
    if (error) return toast(error.message);
    if (existing?.storage_path) {
      await sb.storage.from("clickastra-media").remove([existing.storage_path]);
    }
    closeModal("workModal");
    toast("Removed from portfolio.");
    await loadAll();
  });

  /* ---------- TAB 3: Studios & Subscriptions SaaS ---------- */
  function isActivePaidStudio(s) {
    if (s.sub_status !== "active") return false;
    if (!s.valid_until) return true;
    return new Date(`${s.valid_until}T23:59:59`) >= new Date();
  }

  function renderStudios() {
    const proBadge = document.getElementById("proModeBadge");
    const proHint = document.getElementById("proModeHint");
    const proBtn = document.getElementById("toggleProModeBtn");
    if (proBadge && proHint && proBtn) {
      proBadge.textContent = proStudioSwitchEnabled ? "ON (Studios Active)" : "OFF (Personal Only)";
      proBadge.className = `status-pill ${proStudioSwitchEnabled ? "status-pill--confirmed" : "status-pill--cancelled"}`;
      proBtn.textContent = proStudioSwitchEnabled ? "Turn OFF (Keep Personal Only)" : "Turn ON Professional Studio Switch";
      if (!siteSettingsReady) {
        proHint.innerHTML = `Admin cloud toggle chalu karne ke liye ek baar Supabase SQL Editor me <code>supabase-profile-upgrade.sql</code> Run karein. Abhi safety ke liye sabhi users ko <strong>Personal</strong> mode hi dikhta hai.`;
      } else {
        proHint.textContent = proStudioSwitchEnabled
          ? "Ab logged-in users apni Profile me Personal ya Professional Studio account switch kar sakte hain."
          : "Abhi sabhi customers ke liye sirf Personal Profile open hai; Professional Studio switch lock hai.";
      }
    }

    const commBadge = document.getElementById("commChatBadge");
    const commHint = document.getElementById("commChatHint");
    const commBtn = document.getElementById("toggleCommChatBtn");
    if (commBadge && commHint && commBtn) {
      commBadge.textContent = communityChatEnabled ? "ON (All Members)" : "OFF (Studio Only)";
      commBadge.className = `status-pill ${communityChatEnabled ? "status-pill--confirmed" : "status-pill--cancelled"}`;
      commBtn.textContent = communityChatEnabled
        ? "Turn OFF (Keep Customer ↔ Studio Only)"
        : "Turn ON Community Chat (All Members)";
      commHint.textContent = communityChatEnabled
        ? "Ab website par sabhi customers aur studios ek doosre se direct chat kar sakte hain."
        : "Abhi sirf Customer ↔ ClickAstra / Studio Pro chat active hai; Customer ↔ Customer chat lock hai.";
    }

    const partners = allStudios.filter((s) => s.slug !== "clickastra");
    const activeBasic = partners.filter((s) => isActivePaidStudio(s) && s.plan === "basic");
    const activePro = partners.filter((s) => isActivePaidStudio(s) && s.plan === "pro");
    const pendingPays = allPayments.filter((p) => p.status === "pending");
    const mrr = activeBasic.length * 50 + activePro.length * 100;

    document.getElementById("saasKpis").innerHTML = [
      { label: "Partner Studios", value: partners.length, gold: true },
      { label: "Active Basic (₹50)", value: activeBasic.length },
      { label: "Active Pro (₹100)", value: activePro.length },
      { label: "Pending Payments", value: pendingPays.length },
      { label: "Monthly Revenue", value: formatINR(mrr), gold: true }
    ].map((k) => `<div class="kpi-card${k.gold ? " kpi-card--gold" : ""}"><span class="kpi-card__label">${esc(k.label)}</span><span class="kpi-card__value">${esc(k.value)}</span></div>`).join("");

    document.getElementById("pendingPayCount").textContent = `${pendingPays.length} pending`;
    const payEl = document.getElementById("pendingPaymentsList");
    if (!pendingPays.length) {
      payEl.innerHTML = `<p class="booking-item__note" style="grid-column:1/-1;">No pending UPI payment requests right now.</p>`;
    } else {
      payEl.innerHTML = pendingPays.map((pay) => {
        const st = allStudios.find((s) => s.id === pay.studio_id);
        return `
          <div class="studio-row-card">
            <div class="booking-item__top">
              <div>
                <span class="booking-item__date">${esc(formatDate(pay.created_at))}</span>
                <h3 class="booking-item__title">${esc(st?.studio_name || "Studio")}</h3>
                <p class="booking-item__sub">Plan: <strong>${esc(pay.plan_requested.toUpperCase())}</strong> (${esc(formatINR(pay.amount))}/mo) &middot; UTR: <code>${esc(pay.utr_ref)}</code></p>
              </div>
              <span class="status-pill status-pill--pending">Pending</span>
            </div>
            ${pay.notes ? `<p class="booking-item__note">${esc(pay.notes)}</p>` : ""}
            <div class="quick-actions">
              <button type="button" class="btn btn--ok" data-approve-pay="${esc(pay.id)}">Approve (+30 Days)</button>
              <button type="button" class="btn btn--warn" data-reject-pay="${esc(pay.id)}">Reject</button>
            </div>
          </div>`;
      }).join("");
      payEl.querySelectorAll("[data-approve-pay]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const { error } = await sb.rpc("approve_subscription_payment", { p_payment_id: btn.dataset.approvePay });
          if (error) return toast(error.message);
          toast("Payment approved (+30 days)!"); await loadAll();
        });
      });
      payEl.querySelectorAll("[data-reject-pay]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const { error } = await sb.from("subscription_payments").update({ status: "rejected", reviewed_at: new Date().toISOString() }).eq("id", btn.dataset.rejectPay);
          if (error) return toast(error.message);
          toast("Payment marked rejected."); await loadAll();
        });
      });
    }

    const stEl = document.getElementById("studiosContainer");
    if (!partners.length) {
      stEl.innerHTML = `<div class="empty-state"><h3 class="empty-state__title">No partner studios yet</h3><p class="empty-state__text">Share <code>https://clickastra.github.io/studio.html</code> with studios to start earning ₹50 / ₹100 per month!</p></div>`;
      return;
    }
    const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
    stEl.innerHTML = partners.map((s) => {
      const mCount = allBookings.filter((b) => b.studio_id === s.id && new Date(b.created_at) >= monthStart).length;
      const tCount = allBookings.filter((b) => b.studio_id === s.id).length;
      const wa = waPhone(s.phone);
      const logo = safeLogoSrc(s.logo_url);
      const initials = esc((s.studio_name || "ST").trim().slice(0, 2).toUpperCase());
      const pillClass = s.sub_status === "active" ? "confirmed" : s.sub_status === "trial" ? "pending" : "cancelled";
      return `
        <div class="studio-row-card">
          <div class="booking-item__top">
            <div style="display:flex;align-items:center;gap:0.75rem;">
              <span class="studio-logo-preview" style="width:44px;height:44px;flex-shrink:0;">
                ${logo ? `<img src="${esc(logo)}" alt="${esc(s.studio_name)} logo" />` : `<span class="studio-logo-preview__mono">${initials}</span>`}
              </span>
              <div>
                <span class="booking-item__date">${esc(s.plan.toUpperCase())} (${s.plan === "pro" ? "₹100/mo" : "₹50/mo"})</span>
                <h3 class="booking-item__title">${esc(s.studio_name)}</h3>
                <p class="booking-item__sub">${esc(s.owner_name)} &middot; ${esc(s.city || "—")} &middot; ${esc(s.phone || s.email)}</p>
              </div>
            </div>
            <span class="status-pill status-pill--${pillClass}">${esc(s.sub_status)}</span>
          </div>
          <p class="booking-item__note">This month: <strong>${mCount}${s.plan === "basic" ? " / 10" : " (Unlimited)"}</strong> &middot; Total: ${tCount} &middot; ${s.sub_status === "trial" ? `Trial ends ${formatDate(s.trial_ends_at)}` : `Valid until ${formatDate(s.valid_until)}`}</p>
          <div class="quick-actions">
            <button type="button" class="btn btn--gold btn--sm" data-manage-studio="${esc(s.id)}">Manage Plan</button>
            ${wa ? `<a href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--sm">WhatsApp Owner</a>` : ""}
          </div>
        </div>`;
    }).join("");
    stEl.querySelectorAll("[data-manage-studio]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const st = allStudios.find((x) => x.id === btn.dataset.manageStudio);
        if (!st) return;
        document.getElementById("studioFormError").hidden = true;
        document.getElementById("editStudioId").value = st.id;
        document.getElementById("studioModalTitle").textContent = st.studio_name;
        document.getElementById("stPlan").value = st.plan;
        document.getElementById("stStatus").value = st.sub_status;
        document.getElementById("stValidUntil").value = st.valid_until || "";
        openModal("studioModal");
      });
    });
  }

  document.getElementById("toggleProModeBtn")?.addEventListener("click", async () => {
    const btn = document.getElementById("toggleProModeBtn");
    if (btn) btn.disabled = true;
    try {
      const nextVal = !proStudioSwitchEnabled;
      const { error } = await sb.from("site_settings").upsert(
        {
          key: "professional_studio_mode",
          value: { enabled: nextVal },
          updated_at: new Date().toISOString()
        },
        { onConflict: "key" }
      );
      if (error) throw error;
      proStudioSwitchEnabled = nextVal;
      siteSettingsReady = true;
      renderStudios();
      toast(nextVal ? "Professional Studio Switch TURNED ON!" : "Professional Studio Switch TURNED OFF (Personal Only).");
    } catch (err) {
      toast("Pehle Supabase SQL Editor me supabase-profile-upgrade.sql Run karein (" + (err?.message || "table missing") + ").");
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  document.getElementById("toggleCommChatBtn")?.addEventListener("click", async () => {
    const btn = document.getElementById("toggleCommChatBtn");
    if (btn) btn.disabled = true;
    try {
      const nextVal = !communityChatEnabled;
      const { error } = await sb.from("site_settings").upsert(
        {
          key: "community_chat_mode",
          value: { enabled: nextVal },
          updated_at: new Date().toISOString()
        },
        { onConflict: "key" }
      );
      if (error) throw error;
      communityChatEnabled = nextVal;
      siteSettingsReady = true;
      renderStudios();
      window.ClickAstraDM?.refreshUnread?.();
      toast(nextVal ? "Community Chat TURNED ON (All members can DM)!" : "Community Chat OFF (Customer ↔ Studio only).");
    } catch (err) {
      toast("Pehle Supabase SQL Editor me supabase-messages-setup.sql Run karein (" + (err?.message || "setup missing") + ").");
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  document.getElementById("add30DaysBtn").addEventListener("click", () => {
    const inp = document.getElementById("stValidUntil");
    const base = inp.value ? new Date(`${inp.value}T00:00:00`) : new Date();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const start = base > today ? base : today;
    start.setDate(start.getDate() + 30);
    inp.value = start.toISOString().slice(0, 10);
    document.getElementById("stStatus").value = "active";
  });

  document.getElementById("studioPlanForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("editStudioId").value;
    const { error } = await sb.from("studios").update({
      plan: document.getElementById("stPlan").value,
      sub_status: document.getElementById("stStatus").value,
      valid_until: document.getElementById("stValidUntil").value || null
    }).eq("id", id);
    if (error) { document.getElementById("studioFormError").textContent = error.message; document.getElementById("studioFormError").hidden = false; return; }
    closeModal("studioModal"); toast("Studio plan updated!"); await loadAll();
  });

  /* CSV Export */
  exportCsvBtn.addEventListener("click", () => {
    const list = clickAstraBookings();
    const headers = ["Event Date", "Client", "Phone", "City", "Event Type", "Package", "Rate", "Advance", "Balance", "Status", "Notes"];
    const rows = list.map((b) => [b.event_date, b.client_name, b.client_phone, b.event_city, b.event_type, b.package_name, b.package_price, b.advance_paid, Math.max(0, (b.package_price||0)-(b.advance_paid||0)), b.status, b.notes].map(csvCell).join(","));
    const blob = new Blob([[headers.map(csvCell).join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `clickastra-bookings-${new Date().toISOString().slice(0,10)}.csv`;
    a.click(); URL.revokeObjectURL(a.href); toast("CSV downloaded.");
  });

  /* ---------- Admin Floating Bottom Dock, Global Search & Quick-Manage Sheet ---------- */
  const admDockBar = document.getElementById("admDockBar");
  const admSearchModal = document.getElementById("admSearchModal");
  const admProfileModal = document.getElementById("admProfileModal");
  const admSearchInput = document.getElementById("admSearchInput");
  const admSearchClear = document.getElementById("admSearchClear");
  const admSearchResults = document.getElementById("admSearchResults");
  let admSearchFilter = "all";

  function openAdmSheet(el) {
    if (!el) return;
    [admSearchModal, admProfileModal].forEach((m) => { if (m && m !== el) m.hidden = true; });
    el.hidden = false;
    document.body.classList.add("no-scroll");
  }
  function closeAdmSheet(el) {
    if (!el) return;
    el.hidden = true;
    if (admSearchModal?.hidden && admProfileModal?.hidden) {
      document.body.classList.remove("no-scroll");
    }
  }
  document.querySelectorAll("[data-adm-close]").forEach((el) => {
    el.addEventListener("click", () => closeAdmSheet(document.getElementById(el.dataset.admClose)));
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (admSearchModal && !admSearchModal.hidden) closeAdmSheet(admSearchModal);
      if (admProfileModal && !admProfileModal.hidden) closeAdmSheet(admProfileModal);
    }
  });

  function updateAdminDockStats() {
    const caBookings = clickAstraBookings();
    const pendingCount = caBookings.filter((b) => b.status === "pending").length;
    const activePkgs = myPackages.filter((p) => p.is_active !== false).length;
    const workCount = allWork.length;

    const pendBadge = document.getElementById("admDockPendingBadge");
    if (pendBadge) { pendBadge.textContent = String(pendingCount); pendBadge.hidden = pendingCount <= 0; }
    const pkgBadge = document.getElementById("admDockPkgBadge");
    if (pkgBadge) { pkgBadge.textContent = String(activePkgs); pkgBadge.hidden = activePkgs <= 0; }
    const workBadge = document.getElementById("admDockWorkBadge");
    if (workBadge) { workBadge.textContent = String(workCount); workBadge.hidden = workCount <= 0; }

    const pmB = document.getElementById("admPmBookings");
    const pmP = document.getElementById("admPmPackages");
    const pmW = document.getElementById("admPmWork");
    const pmPro = document.getElementById("admPmProPill");
    if (pmB) pmB.textContent = String(caBookings.length);
    if (pmP) pmP.textContent = String(activePkgs);
    if (pmW) pmW.textContent = String(workCount);
    if (pmPro) pmPro.textContent = proStudioSwitchEnabled ? "ON" : "OFF";
  }

  function renderAdminSearch() {
    if (!admSearchResults || !admSearchInput) return;
    const q = admSearchInput.value.trim().toLowerCase();
    if (admSearchClear) admSearchClear.hidden = !q;
    const match = (...fields) => !q || fields.join(" ").toLowerCase().includes(q);
    const items = [];

    if (admSearchFilter === "all" || admSearchFilter === "bookings") {
      clickAstraBookings().forEach((b) => {
        if (match(b.client_name, b.client_phone, b.event_city, b.event_type, b.package_name, b.status, b.event_date)) {
          items.push({
            tag: `Booking · ${b.status || "pending"}`,
            title: `${b.client_name || "Client"} — ${formatDate(b.event_date)}`,
            sub: `${b.event_type || "Event"} · ${b.event_city || ""} · ${b.client_phone || ""}`,
            run: () => { switchTab("bookings"); openBookingModal(b); }
          });
        }
      });
    }

    if (admSearchFilter === "all" || admSearchFilter === "packages") {
      myPackages.forEach((p) => {
        const isDj = /^dj\b|^music\b|\bdj\s*&\s*music\b|\bdj booking\b/i.test(String(p.functions_text || "")) ||
          /^(dj & music|dj package)$/i.test(String(p.badge || "").trim());
        if (match(p.name, p.price, p.functions_text, p.badge, isDj ? "dj music" : "wedding photo")) {
          items.push({
            tag: isDj ? "DJ Package" : "Wedding Package",
            title: `${p.name} — ${formatINR(p.price)}`,
            sub: p.functions_text || (p.is_active === false ? "Hidden" : "Live on website"),
            run: () => { switchTab("packages"); openPackageModal(p); }
          });
        }
      });
    }

    if (admSearchFilter === "all" || admSearchFilter === "work") {
      allWork.forEach((w) => {
        if (match(w.title, w.category, w.ceremony_tag, w.media_type)) {
          items.push({
            tag: w.media_type === "pdf" ? "Album PDF" : (w.ceremony_tag || w.category || "Photo"),
            title: w.title,
            sub: w.show_in_3d ? "Featured in 3D Carousel" : `Category: ${w.category}`,
            thumb: w.media_type === "photo" ? safeUrl(w.file_url) : "",
            run: () => { switchTab("work"); openWorkModal(w, w.media_type || "photo"); }
          });
        }
      });
    }

    if (admSearchFilter === "all" || admSearchFilter === "studios") {
      allStudios.filter((s) => s.slug !== "clickastra").forEach((st) => {
        if (match(st.studio_name, st.owner_name, st.city, st.phone, st.email, st.plan, st.sub_status)) {
          items.push({
            tag: `Studio · ${st.sub_status || "trial"}`,
            title: st.studio_name,
            sub: `${st.owner_name || ""} · ${st.city || ""} · ${(st.plan || "basic").toUpperCase()}`,
            run: () => {
              switchTab("studios");
              document.getElementById("studioFormError").hidden = true;
              document.getElementById("editStudioId").value = st.id;
              document.getElementById("studioModalTitle").textContent = st.studio_name;
              document.getElementById("stPlan").value = st.plan;
              document.getElementById("stStatus").value = st.sub_status;
              document.getElementById("stValidUntil").value = st.valid_until || "";
              openModal("studioModal");
            }
          });
        }
      });
    }

    const shown = items.slice(0, 28);
    if (!shown.length) {
      admSearchResults.innerHTML = `<div class="ca-empty">No matching admin items found.</div>`;
      return;
    }
    admSearchResults.innerHTML = shown.map((it, idx) => `
      <button type="button" class="ca-result-item" data-adm-ridx="${idx}">
        ${it.thumb ? `<img src="${esc(it.thumb)}" alt="" class="ca-result-item__thumb" loading="lazy" />` : ""}
        <span class="ca-result-item__meta">
          <span class="ca-result-item__tag">${esc(it.tag)}</span>
          <span class="ca-result-item__title">${esc(it.title)}</span>
          <span class="ca-result-item__sub">${esc(it.sub)}</span>
        </span>
        <span aria-hidden="true">&rsaquo;</span>
      </button>`).join("");
    admSearchResults.querySelectorAll("[data-adm-ridx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const hit = shown[Number(btn.dataset.admRidx)];
        closeAdmSheet(admSearchModal);
        hit?.run();
      });
    });
  }

  document.querySelectorAll("[data-adm-dock]").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.admDock));
  });
  document.getElementById("admDockMessagesBtn")?.addEventListener("click", () => {
    window.ClickAstraDM?.openInbox?.();
  });
  window.addEventListener("clickastra:dm-unread", (e) => {
    const count = Number(e?.detail?.count) || 0;
    const badge = document.getElementById("admDockDmBadge");
    if (badge) { badge.textContent = String(count); badge.hidden = count <= 0; }
    const pill = document.getElementById("admPmDmPill");
    if (pill) pill.textContent = String(count);
  });
  document.getElementById("admDockSearchBtn")?.addEventListener("click", () => {
    openAdmSheet(admSearchModal);
    renderAdminSearch();
    setTimeout(() => admSearchInput?.focus(), 70);
  });
  admSearchInput?.addEventListener("input", renderAdminSearch);
  admSearchClear?.addEventListener("click", () => { admSearchInput.value = ""; renderAdminSearch(); admSearchInput.focus(); });
  document.querySelectorAll("[data-adm-filter]").forEach((chip) => {
    chip.addEventListener("click", () => {
      admSearchFilter = chip.dataset.admFilter || "all";
      document.querySelectorAll("[data-adm-filter]").forEach((c) => c.classList.toggle("is-active", c === chip));
      renderAdminSearch();
    });
  });
  document.getElementById("admDockProfileBtn")?.addEventListener("click", () => {
    updateAdminDockStats();
    openAdmSheet(admProfileModal);
  });
  document.querySelectorAll("[data-adm-act]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const act = btn.dataset.admAct;
      closeAdmSheet(admProfileModal);
      if (act === "messages") { window.ClickAstraDM?.openInbox?.(); }
      else if (act === "addBooking") { switchTab("bookings"); openBookingModal(null); }
      else if (act === "addPhotoPkg") { switchTab("packages"); openPackageModal(null, "photo"); }
      else if (act === "addDjPkg") { switchTab("packages"); openPackageModal(null, "dj"); }
      else if (act === "uploadWork") { switchTab("work"); openWorkModal(null, "photo"); }
      else if (act === "studios") { switchTab("studios"); }
      else if (act === "exportCsv") { exportCsvBtn?.click(); }
      else if (act === "logout") { signOutBtn?.click(); }
    });
  });

  /* Auth */
  async function enterIfAdmin(user, isFreshLogin) {
    const { data: profile } = await sb.from("profiles").select("role, full_name, avatar_url").eq("id", user.id).single();
    if (profile?.role !== "admin") {
      window.ClickAstraSessionGuard?.clearLocal?.();
      await sb.auth.signOut({ scope: "local" });
      if (admDockBar) admDockBar.hidden = true;
      document.body.classList.remove("has-ca-dock");
      loadingView.hidden = true; dashboardView.hidden = true; signOutBtn.hidden = true; authView.hidden = false;
      loginError.textContent = "Access denied — Super Admin only. Please use Client Portal (portal.html).";
      loginError.hidden = false;
      return;
    }
    if (isFreshLogin) {
      await window.ClickAstraSessionGuard?.claimNewSession?.(user);
    }
    const adminName = profile.full_name || "Hariom Shakhya";
    document.getElementById("dashUserName").textContent = adminName;
    const pmName = document.getElementById("admPmName");
    if (pmName) pmName.textContent = adminName;
    const avSrc = safeLogoSrc(profile.avatar_url) || "./assets/founder-avatar.jpg";
    ["admDockAvatarInner", "admPmAvatar"].forEach((id) => {
      const box = document.getElementById(id);
      if (!box) return;
      const img = box.querySelector("img");
      if (img) img.src = avSrc;
    });
    loadingView.hidden = true; authView.hidden = true; dashboardView.hidden = false; signOutBtn.hidden = false;
    if (admDockBar) admDockBar.hidden = false;
    document.body.classList.add("has-ca-dock");
    await loadAll();
  }

  document.getElementById("signInForm").addEventListener("submit", async (e) => {
    e.preventDefault(); loginError.hidden = true;
    const { data, error } = await sb.auth.signInWithPassword({
      email: document.getElementById("loginEmail").value.trim(),
      password: document.getElementById("loginPassword").value
    });
    if (error) { loginError.textContent = error.message; loginError.hidden = false; return; }
    await enterIfAdmin(data.user, true);
  });

  signOutBtn.addEventListener("click", async () => {
    window.ClickAstraSessionGuard?.clearLocal?.();
    await sb.auth.signOut();
    if (admDockBar) admDockBar.hidden = true;
    document.body.classList.remove("has-ca-dock");
    closeAdmSheet(admSearchModal);
    closeAdmSheet(admProfileModal);
    dashboardView.hidden = true; signOutBtn.hidden = true; authView.hidden = false;
    toast("Signed out.");
  });

  (async () => {
    if (!sb) { loadingView.hidden = true; authView.hidden = false; loginError.textContent = "Supabase config missing."; loginError.hidden = false; return; }
    const { data } = await sb.auth.getSession();
    if (data?.session?.user) await enterIfAdmin(data.session.user);
    else { loadingView.hidden = true; authView.hidden = false; }
  })();
})();
