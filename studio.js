/* ==========================================================================
   ClickAstra Studio Partner SaaS CRM (studio.html)
   - 7-day free Basic trial
   - Basic ₹50/mo: strictly 10 bookings/month (booking-only)
   - Pro ₹100/mo: unlimited bookings, custom packages, CSV, gallery links, share link
   Enforced both in UI and inside PostgreSQL RLS/triggers.
   ========================================================================== */

(() => {
  const CFG = window.CLICKASTRA_CONFIG || {};
  const sb = window.supabase?.createClient && CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY
    ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY)
    : null;

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const formatINR = (n) => "₹" + new Intl.NumberFormat("en-IN").format(Number(n) || 0);
  const formatDate = (s) => {
    if (!s) return "—";
    const d = new Date(s.length === 10 ? `${s}T00:00:00` : s);
    return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };
  const safeUrl = (raw) => {
    try { const u = new URL(String(raw || "").trim()); return u.protocol === "https:" || u.protocol === "http:" ? u.href : ""; }
    catch { return ""; }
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

  const toastEl = document.getElementById("toast"); let tTimer = null;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add("is-visible");
    clearTimeout(tTimer); tTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2700);
  }
  function openModal(id) { document.getElementById(id).hidden = false; document.body.classList.add("no-scroll"); }
  function closeModal(id) {
    document.getElementById(id).hidden = true; document.body.classList.remove("no-scroll");
    delBArmed = false; delPArmed = false;
    document.getElementById("sbDeleteBtn").classList.remove("is-confirming");
    document.getElementById("sbDeleteBtn").textContent = "Delete";
    document.getElementById("spDeleteBtn").classList.remove("is-confirming");
    document.getElementById("spDeleteBtn").textContent = "Remove";
  }
  document.querySelectorAll("[data-close-modal]").forEach((el) => el.addEventListener("click", () => closeModal(el.dataset.closeModal)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      ["stBookingModal", "stPkgModal"].forEach((id) => {
        const el = document.getElementById(id);
        if (el && !el.hidden) closeModal(id);
      });
    }
  });

  if (CFG.OWNER_UPI_ID) {
    document.getElementById("ownerUpiHint").textContent = ` · UPI: ${CFG.OWNER_UPI_ID}`;
  }

  let currentUser = null;
  let myStudio = null;
  let myBookings = [];
  let myPackages = [];
  let myPayments = [];
  let activeTab = "bookings";
  let delBArmed = false;
  let delPArmed = false;
  let editingPkgSortOrder = null;

  const isSubActive = () => {
    if (!myStudio) return false;
    if (myStudio.slug === "clickastra") return true;
    const now = new Date();
    if (myStudio.sub_status === "trial") return new Date(myStudio.trial_ends_at) >= now;
    if (myStudio.sub_status === "active") return !myStudio.valid_until || new Date(`${myStudio.valid_until}T23:59:59`) >= now;
    return false;
  };
  const isPro = () => isSubActive() && (myStudio?.plan === "pro" || myStudio?.slug === "clickastra");
  const monthBookingsCount = () => {
    const ms = new Date(); ms.setDate(1); ms.setHours(0, 0, 0, 0);
    return myBookings.filter((b) => new Date(b.created_at) >= ms).length;
  };

  /* Auth tabs */
  const stabBtns = document.querySelectorAll("[data-stab]");
  const signInForm = document.getElementById("signInForm");
  const signUpForm = document.getElementById("signUpForm");
  stabBtns.forEach((b) => b.addEventListener("click", () => {
    stabBtns.forEach((x) => x.classList.toggle("is-active", x === b));
    signInForm.hidden = b.dataset.stab !== "signin";
    signUpForm.hidden = b.dataset.stab !== "signup";
  }));

  /* Dashboard tabs */
  const dtabBtns = document.querySelectorAll("[data-dtab]");
  const panes = {
    bookings: document.getElementById("stPaneBookings"),
    packages: document.getElementById("stPanePackages"),
    billing: document.getElementById("stPaneBilling")
  };
  function switchTab(name) {
    activeTab = name;
    dtabBtns.forEach((x) => x.classList.toggle("is-active", x.dataset.dtab === name));
    Object.entries(panes).forEach(([k, el]) => { el.hidden = k !== name; });
    document.getElementById("stPrimaryBtn").hidden = name === "billing" || (name === "packages" && !isPro());
    document.getElementById("stPrimaryBtn").textContent = name === "packages" ? "+ Add Package" : "+ Add Booking";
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
    else openBookingModal(null);
  });

  async function refreshAll() {
    const [{ data: bRows }, { data: pRows }, { data: payRows }] = await Promise.all([
      sb.from("bookings").select("*").eq("studio_id", myStudio.id).order("event_date", { ascending: true }),
      sb.from("packages").select("*").eq("studio_id", myStudio.id).order("sort_order", { ascending: true }),
      sb.from("subscription_payments").select("*").eq("studio_id", myStudio.id).order("created_at", { ascending: false })
    ]);
    myBookings = bRows || [];
    myPackages = pRows || [];
    myPayments = payRows || [];
    renderHeaderAndBanner();
    renderBookings();
    renderPackages();
    renderBilling();
  }

  function renderHeaderAndBanner() {
    const active = isSubActive();
    const pro = isPro();
    const mCount = monthBookingsCount();
    document.getElementById("stPlanBadge").textContent = pro ? "Pro Studio · ₹100/mo" : "Basic Studio · ₹50/mo";
    document.getElementById("stDashName").textContent = myStudio.studio_name;
    document.getElementById("stDashSub").textContent = `${myStudio.owner_name} · ${myStudio.city || "India"} · ${myStudio.phone || myStudio.email}`;
    document.getElementById("stExportBtn").hidden = activeTab !== "bookings" || !pro;
    document.getElementById("sbGalleryWrap").hidden = !pro;

    const banner = document.getElementById("subBanner");
    banner.classList.toggle("sub-banner--expired", !active);
    if (!active) {
      document.getElementById("subBannerTitle").textContent = "Subscription Ended — Renew to Add/Edit Bookings";
      document.getElementById("subBannerSub").textContent = "Choose Basic (₹50/month) or Pro (₹100/month) in Plan & Billing.";
    } else if (myStudio.sub_status === "trial") {
      document.getElementById("subBannerTitle").textContent = `7-Day Free Trial Active (ends ${formatDate(myStudio.trial_ends_at)})`;
      document.getElementById("subBannerSub").textContent = `Basic Trial: ${mCount} / 10 bookings used this month. Upgrade anytime for ₹50/mo or ₹100/mo.`;
    } else {
      document.getElementById("subBannerTitle").textContent = `${pro ? "Pro Studio (₹100/mo)" : "Basic Studio (₹50/mo)"} — Active until ${formatDate(myStudio.valid_until)}`;
      document.getElementById("subBannerSub").textContent = pro ? "Unlimited bookings, custom packages, CSV export & shareable link unlocked." : `Monthly usage: ${mCount} / 10 bookings (Booking-only plan).`;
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
    box.innerHTML = filtered.map((b) => {
      const price = Number(b.package_price) || 0;
      const a = Number(b.advance_paid) || 0;
      const rem = Math.max(0, price - a);
      const wa = waPhone(b.client_phone);
      const gal = pro ? safeUrl(b.gallery_url) : "";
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
            ${wa ? `<a href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--sm">WhatsApp</a>` : ""}
          </div>
        </article>`;
    }).join("");

    box.querySelectorAll("[data-sq]").forEach((btn) => btn.addEventListener("click", async () => {
      const { error } = await sb.from("bookings").update({ status: btn.dataset.sq }).eq("id", btn.dataset.id);
      if (error) return toast(error.message);
      toast(`Marked ${btn.dataset.sq}!`); await refreshAll();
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

  /* Booking Modal */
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
    const errEl = document.getElementById("sbErr"); errEl.hidden = true;
    const rawGallery = isPro() ? document.getElementById("sbGallery").value.trim() : "";
    if (rawGallery && !safeUrl(rawGallery)) {
      errEl.textContent = "Gallery link must start with https:// or http://"; errEl.hidden = false; return;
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
      errEl.textContent = "Please fill Name, Date, and City."; errEl.hidden = false; return;
    }
    const { error } = id ? await sb.from("bookings").update(payload).eq("id", id) : await sb.from("bookings").insert(payload);
    if (error) { errEl.textContent = error.message; errEl.hidden = false; return; }
    closeModal("stBookingModal"); toast(id ? "Booking updated!" : "Booking saved!"); await refreshAll();
  });

  document.getElementById("sbDeleteBtn").addEventListener("click", async () => {
    const id = document.getElementById("sbId").value; if (!id) return;
    const btn = document.getElementById("sbDeleteBtn");
    if (!delBArmed) { delBArmed = true; btn.classList.add("is-confirming"); btn.textContent = "Confirm Delete"; return; }
    const { error } = await sb.from("bookings").delete().eq("id", id);
    if (error) return toast(error.message);
    closeModal("stBookingModal"); toast("Deleted."); await refreshAll();
  });

  /* Package Modal (Pro) */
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
    const errEl = document.getElementById("spErr"); errEl.hidden = true;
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
    const { error } = id ? await sb.from("packages").update(payload).eq("id", id) : await sb.from("packages").insert(payload);
    if (error) { errEl.textContent = error.message; errEl.hidden = false; return; }
    closeModal("stPkgModal"); toast("Package saved!"); await refreshAll();
  });

  document.getElementById("spDeleteBtn").addEventListener("click", async () => {
    const id = document.getElementById("spId").value; if (!id) return;
    const btn = document.getElementById("spDeleteBtn");
    if (!delPArmed) { delPArmed = true; btn.classList.add("is-confirming"); btn.textContent = "Confirm Remove"; return; }
    const { error } = await sb.from("packages").delete().eq("id", id);
    if (error) return toast(error.message);
    closeModal("stPkgModal"); toast("Removed."); await refreshAll();
  });

  /* Payment UTR Submission */
  document.getElementById("payRequestForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("payErr"); errEl.hidden = true;
    const plan = document.getElementById("payPlan").value;
    const amount = plan === "pro" ? 100 : 50;
    const utr = document.getElementById("payUtr").value.trim();
    if (utr.length < 6) { errEl.textContent = "Please enter a valid UPI UTR / transaction reference."; errEl.hidden = false; return; }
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
    document.getElementById("payRequestForm").reset();
    toast("Payment submitted! Admin will approve shortly.");
    await refreshAll();
  });

  /* CSV Export (Pro) */
  document.getElementById("stExportBtn").addEventListener("click", () => {
    if (!isPro()) return;
    const headers = ["Event Date", "Client", "Phone", "City", "Event Type", "Package", "Rate", "Advance", "Balance", "Status"];
    const rows = myBookings.map((b) => [b.event_date, b.client_name, b.client_phone, b.event_city, b.event_type, b.package_name, b.package_price, b.advance_paid, Math.max(0,(b.package_price||0)-(b.advance_paid||0)), b.status].map(csvCell).join(","));
    const blob = new Blob([[headers.map(csvCell).join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${myStudio.slug}-bookings.csv`;
    a.click(); URL.revokeObjectURL(a.href); toast("CSV downloaded.");
  });

  /* Auth & Studio Onboarding */
  async function enterSession(user) {
    currentUser = user;
    const { data: st, error: stErr } = await sb.from("studios").select("*").eq("owner_id", user.id).maybeSingle();
    if (stErr) {
      toast("SaaS database setup pending — contact ClickAstra Admin.");
    }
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
      return;
    }
    myStudio = st;
    document.getElementById("setupView").hidden = true;
    document.getElementById("dashboardView").hidden = false;
    await refreshAll();
  }

  document.getElementById("setupStudioForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("setupErr"); errEl.hidden = true;
    const { data, error } = await sb.rpc("register_studio", {
      p_studio_name: document.getElementById("stNewName").value.trim(),
      p_owner_name: document.getElementById("stNewOwner").value.trim(),
      p_phone: document.getElementById("stNewPhone").value.replace(/[^\d+]/g, "").trim(),
      p_city: document.getElementById("stNewCity").value.trim()
    });
    if (error) { errEl.textContent = error.message; errEl.hidden = false; return; }
    myStudio = data;
    document.getElementById("setupView").hidden = true;
    document.getElementById("dashboardView").hidden = false;
    toast("Welcome! 7-day free trial started.");
    await refreshAll();
  });

  signInForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("loginErr"); errEl.hidden = true;
    const { data, error } = await sb.auth.signInWithPassword({
      email: document.getElementById("sLoginEmail").value.trim(),
      password: document.getElementById("sLoginPass").value
    });
    if (error) { errEl.textContent = error.message; errEl.hidden = false; return; }
    await enterSession(data.user);
  });

  signUpForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("regErr"); const infoEl = document.getElementById("regInfo");
    errEl.hidden = true; infoEl.hidden = true;
    const studio_name = document.getElementById("sStudioName").value.trim();
    const full_name = document.getElementById("sOwnerName").value.trim();
    const phone = document.getElementById("sPhone").value.replace(/[^\d+]/g, "").trim();
    const city = document.getElementById("sCity").value.trim();
    const email = document.getElementById("sEmail").value.trim();
    const password = document.getElementById("sPass").value;
    if (!studio_name || !full_name || !city || phone.replace(/\D/g, "").length < 10 || password.length < 6) {
      errEl.textContent = "Please fill all fields cleanly (10-digit WhatsApp, password min 6 chars)."; errEl.hidden = false; return;
    }
    const { data, error } = await sb.auth.signUp({
      email, password, options: { data: { full_name, phone, studio_name, city } }
    });
    if (error) { errEl.textContent = error.message; errEl.hidden = false; return; }
    if (!data.session) {
      infoEl.textContent = "Account created! Confirm your email link, then Sign In to activate your 7-day free trial.";
      infoEl.hidden = false; signUpForm.reset(); return;
    }
    const { error: regRpcErr } = await sb.rpc("register_studio", { p_studio_name: studio_name, p_owner_name: full_name, p_phone: phone, p_city: city });
    if (regRpcErr) {
      errEl.textContent = regRpcErr.message || "Could not finish studio setup. Please sign in and retry.";
      errEl.hidden = false;
      return;
    }
    await enterSession(data.user);
  });

  document.getElementById("signOutBtn").addEventListener("click", async () => {
    await sb.auth.signOut();
    currentUser = null; myStudio = null;
    document.getElementById("dashboardView").hidden = true;
    document.getElementById("setupView").hidden = true;
    document.getElementById("signOutBtn").hidden = true;
    document.getElementById("authView").hidden = false;
    toast("Signed out.");
  });

  (async () => {
    if (!sb) { document.getElementById("loadingView").hidden = true; document.getElementById("authView").hidden = false; return; }
    const { data } = await sb.auth.getSession();
    if (data?.session?.user) await enterSession(data.session.user);
    else { document.getElementById("loadingView").hidden = true; document.getElementById("authView").hidden = false; }
  })();
})();
