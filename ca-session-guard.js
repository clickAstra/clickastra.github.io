/* ==========================================================================
   ClickAstra Session Guard (Customer + Admin)
   1. Web Browser 30-min idle/away auto-logout
   2. Installed App / Standalone PWA / WebView stays logged in until manual logout
   3. Single-device enforcement via public.user_active_sessions + Realtime
      (always signs out displaced device with scope: "local" so new device stays in!)
   ========================================================================== */

(() => {
  const CFG = window.CLICKASTRA_CONFIG || {};
  const IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
  const POLL_MS = 12 * 1000; // 12s single-session fallback poll
  const IDLE_CHECK_MS = 20 * 1000; // 20s idle check while open
  const ACTIVITY_THROTTLE_MS = 10 * 1000; // write at most once every 10s

  const GUARD_KEY = "clickastra_session_guard_v1";
  const ACTIVE_KEY = "clickastra_last_active_at";
  const OAUTH_PENDING_KEY = "clickastra_oauth_pending";
  const LOGOUT_REASON_KEY = "clickastra_forced_logout_reason";

  const IS_ADMIN_PAGE = document.body?.dataset?.portalMode === "admin";
  const IS_PORTAL_PAGE =
    !IS_ADMIN_PAGE && (window.location.pathname || "").toLowerCase().endsWith("/portal.html");

  const MESSAGES = {
    idle: "30 minute se website inactive rehne ke karan automatic log out ho gaya hai. Dobara sign in karein.",
    other_device:
      "Aapka account kisi doosre device ya browser par login ho gaya hai, isliye yaha se automatic log out ho gaya."
  };

  /* Capture OAuth / Recovery return flags BEFORE portal.js cleans the URL */
  const rawSearch = window.location.search || "";
  const rawHash = window.location.hash || "";
  const HAS_AUTH_RETURN_PARAM =
    /(^|[?&])(code|type=recovery)=/.test(rawSearch) ||
    /(^|[#&])(access_token|refresh_token|type=recovery)=/.test(rawHash);

  let activeUserId = null;
  let realtimeChannel = null;
  let pollTimer = null;
  let idleTimer = null;
  let lastActivityWrite = 0;
  let isChecking = false;
  let isLoggingOut = false;
  let tableMissing = false;
  let claimInFlight = null;
  let claimedOAuthThisLoad = false;

  function isAppMode() {
    try {
      if (window.__CLICKASTRA_APP_MODE__ === true) return true;
      if (window.navigator && window.navigator.standalone === true) return true;
      if (window.matchMedia) {
        if (
          window.matchMedia("(display-mode: standalone)").matches ||
          window.matchMedia("(display-mode: fullscreen)").matches ||
          window.matchMedia("(display-mode: minimal-ui)").matches ||
          window.matchMedia("(display-mode: window-controls-overlay)").matches
        ) {
          return true;
        }
      }
      if (typeof document.referrer === "string" && document.referrer.startsWith("android-app://")) {
        return true;
      }
      if (
        window.AndroidApp ||
        window.ReactNativeWebView ||
        (window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" && window.Capacitor.isNativePlatform())
      ) {
        return true;
      }
      const ua = navigator.userAgent || "";
      if (/; wv\)/i.test(ua)) return true;
    } catch {
      /* ignore */
    }
    return false;
  }

  function getSb() {
    if (!CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY || !window.supabase?.createClient) return null;
    if (!window.__CLICKASTRA_SB) {
      window.__CLICKASTRA_SB = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
    }
    return window.__CLICKASTRA_SB;
  }

  function readGuard() {
    try {
      const raw = window.localStorage.getItem(GUARD_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.userId && parsed.nonce ? parsed : null;
    } catch {
      return null;
    }
  }

  function writeGuard(obj) {
    try {
      window.localStorage.setItem(GUARD_KEY, JSON.stringify(obj));
    } catch {
      /* ignore */
    }
  }

  function clearLocal() {
    try {
      window.localStorage.removeItem(GUARD_KEY);
      window.localStorage.removeItem(ACTIVE_KEY);
      window.sessionStorage.removeItem(OAUTH_PENDING_KEY);
    } catch {
      /* ignore */
    }
    stopWatchers();
    activeUserId = null;
  }

  function makeNonce() {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    return `s_${Date.now()}_${Math.random().toString(36).slice(2, 12)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function getDeviceLabel() {
    try {
      const ua = navigator.userAgent || "";
      const os = /android/i.test(ua)
        ? "Android"
        : /iphone|ipad|ipod/i.test(ua)
        ? "iPhone/iPad"
        : /windows/i.test(ua)
        ? "Windows"
        : /macintosh|mac os/i.test(ua)
        ? "Mac"
        : /linux/i.test(ua)
        ? "Linux"
        : "Device";
      const br = /edg/i.test(ua)
        ? "Edge"
        : /chrome/i.test(ua)
        ? "Chrome"
        : /firefox/i.test(ua)
        ? "Firefox"
        : /safari/i.test(ua)
        ? "Safari"
        : "Browser";
      return `${os} · ${isAppMode() ? "App" : br}`;
    } catch {
      return "Web Browser";
    }
  }

  function touchActivity(force) {
    if (!activeUserId && !force) return;
    const now = Date.now();
    if (!force && now - lastActivityWrite < ACTIVITY_THROTTLE_MS) return;
    lastActivityWrite = now;
    try {
      window.localStorage.setItem(ACTIVE_KEY, String(now));
    } catch {
      /* ignore */
    }
  }

  function isIdleExpired() {
    if (isAppMode()) return false;
    try {
      const raw = window.localStorage.getItem(ACTIVE_KEY);
      if (!raw) {
        touchActivity(true);
        return false;
      }
      const last = Number(raw);
      if (!Number.isFinite(last) || last <= 0) {
        touchActivity(true);
        return false;
      }
      return Date.now() - last >= IDLE_TIMEOUT_MS;
    } catch {
      return false;
    }
  }

  function isTableMissingError(err) {
    if (!err) return false;
    const code = String(err.code || "");
    const msg = String(err.message || "");
    return (
      code === "PGRST205" ||
      code === "42P01" ||
      /user_active_sessions.*(not found|does not exist)/i.test(msg) ||
      /relation .*user_active_sessions/i.test(msg)
    );
  }

  /* ---------- UI Banner (Theme-Aware, Self-Contained) ---------- */
  function injectBannerStyles() {
    if (document.getElementById("caGuardBannerStyles")) return;
    const st = document.createElement("style");
    st.id = "caGuardBannerStyles";
    st.textContent = `
      .ca-guard-banner{
        position:fixed;left:12px;right:12px;top:max(12px,env(safe-area-inset-top));
        z-index:210;margin:0 auto;max-width:520px;
        display:flex;align-items:flex-start;gap:10px;
        padding:12px 14px;border-radius:16px;
        background:linear-gradient(135deg,rgba(18,22,34,.96),rgba(12,15,24,.96));
        border:1px solid rgba(214,177,106,.55);
        box-shadow:0 16px 40px rgba(0,0,0,.48),0 0 24px rgba(214,177,106,.18);
        color:#f6f1e7;font:500 13px/1.45 "Inter",system-ui,-apple-system,sans-serif;
        backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);
      }
      html[data-theme="glacier"] .ca-guard-banner{
        background:linear-gradient(135deg,rgba(15,30,58,.96),rgba(10,20,42,.96));
        border-color:rgba(120,178,242,.55);
        box-shadow:0 16px 40px rgba(3,8,20,.5),0 0 24px rgba(102,168,240,.2);
      }
      .ca-guard-banner__icon{
        flex-shrink:0;width:28px;height:28px;border-radius:50%;
        display:grid;place-items:center;
        background:rgba(214,177,106,.16);color:#f3d28f;font-size:15px;
      }
      html[data-theme="glacier"] .ca-guard-banner__icon{
        background:rgba(120,178,242,.18);color:#98c8ff;
      }
      .ca-guard-banner__body{flex:1;min-width:0}
      .ca-guard-banner__title{display:block;font-weight:700;font-size:13px;margin-bottom:2px;letter-spacing:.01em}
      .ca-guard-banner__msg{margin:0;opacity:.9;font-size:12.5px}
      .ca-guard-banner__actions{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}
      .ca-guard-banner__btn{
        appearance:none;border:0;border-radius:999px;padding:6px 12px;cursor:pointer;
        font:600 12px/1 system-ui,sans-serif;text-decoration:none;
        background:linear-gradient(135deg,#e2be76,#b99148);color:#14120c;
      }
      html[data-theme="glacier"] .ca-guard-banner__btn{
        background:linear-gradient(135deg,#8fc6ff,#5c9df0);color:#061226;
      }
      .ca-guard-banner__close{
        appearance:none;background:transparent;border:0;color:rgba(246,241,231,.72);
        font-size:20px;line-height:1;padding:0 4px;cursor:pointer;
      }
      .ca-guard-banner__close:hover{color:#fff}
    `;
    (document.head || document.documentElement).appendChild(st);
  }

  function showNoticeBanner(reason) {
    const msg = MESSAGES[reason];
    if (!msg) return;
    injectBannerStyles();
    const existing = document.getElementById("caGuardBanner");
    if (existing) existing.remove();

    const title =
      reason === "other_device" ? "Signed Out · Active on Another Device" : "Session Timed Out · 30 Min Inactive";
    const showLoginBtn = !IS_PORTAL_PAGE && !IS_ADMIN_PAGE;
    const el = document.createElement("div");
    el.id = "caGuardBanner";
    el.className = "ca-guard-banner";
    el.setAttribute("role", "alert");
    el.innerHTML = `
      <span class="ca-guard-banner__icon" aria-hidden="true">${reason === "other_device" ? "⚠" : "⏱"}</span>
      <div class="ca-guard-banner__body">
        <strong class="ca-guard-banner__title">${title}</strong>
        <p class="ca-guard-banner__msg">${msg}</p>
        ${
          showLoginBtn
            ? `<div class="ca-guard-banner__actions"><a class="ca-guard-banner__btn" href="./portal.html">Sign In Again</a></div>`
            : ""
        }
      </div>
      <button type="button" class="ca-guard-banner__close" aria-label="Close notice">&times;</button>
    `;
    el.querySelector(".ca-guard-banner__close")?.addEventListener("click", () => el.remove());
    (document.body || document.documentElement).appendChild(el);
  }

  function consumePendingNotice() {
    try {
      const reason = window.sessionStorage.getItem(LOGOUT_REASON_KEY);
      if (reason && MESSAGES[reason]) {
        window.sessionStorage.removeItem(LOGOUT_REASON_KEY);
        showNoticeBanner(reason);
      }
    } catch {
      /* ignore */
    }
  }

  /* ---------- Core Single-Session Claim / Check / Forced Logout ---------- */
  async function forceLogout(reason) {
    if (isLoggingOut) return;
    isLoggingOut = true;
    const sb = getSb();
    try {
      window.sessionStorage.setItem(LOGOUT_REASON_KEY, reason);
    } catch {
      /* ignore */
    }
    clearLocal();

    try {
      /* ALWAYS scope: "local" so a newer device's session stays alive! */
      if (sb) await sb.auth.signOut({ scope: "local" });
    } catch {
      /* ignore */
    }

    const dock = document.getElementById("caDockBar") || document.getElementById("admDockBar");
    if (dock) dock.hidden = true;
    document.body?.classList?.remove("has-ca-dock");

    window.dispatchEvent(
      new CustomEvent("clickastra:forced-logout", { detail: { reason, message: MESSAGES[reason] || "" } })
    );

    if (IS_PORTAL_PAGE || IS_ADMIN_PAGE) {
      window.location.replace(window.location.pathname);
      return;
    }

    showNoticeBanner(reason);
    try {
      window.sessionStorage.removeItem(LOGOUT_REASON_KEY);
    } catch {
      /* ignore */
    }
    isLoggingOut = false;
  }

  async function claimNewSession(user) {
    if (!user?.id) return null;
    if (claimInFlight) {
      try {
        await claimInFlight;
      } catch {
        /* ignore */
      }
    }

    const run = (async () => {
      const nonce = makeNonce();
      activeUserId = user.id;
      touchActivity(true);
      writeGuard({
        userId: user.id,
        nonce,
        lastSignInAt: user.last_sign_in_at || "",
        claimedAt: Date.now()
      });
      try {
        window.sessionStorage.removeItem(OAUTH_PENDING_KEY);
      } catch {
        /* ignore */
      }

      const sb = getSb();
      if (!sb || tableMissing) return nonce;
      const { error } = await sb.from("user_active_sessions").upsert(
        {
          user_id: user.id,
          session_id: nonce,
          device_label: getDeviceLabel(),
          updated_at: new Date().toISOString()
        },
        { onConflict: "user_id" }
      );
      if (isTableMissingError(error)) {
        tableMissing = true;
      }
      startWatchers(user.id);
      return nonce;
    })();

    claimInFlight = run;
    try {
      return await run;
    } finally {
      if (claimInFlight === run) claimInFlight = null;
    }
  }

  function markOAuthPending() {
    try {
      window.sessionStorage.setItem(OAUTH_PENDING_KEY, "1");
    } catch {
      /* ignore */
    }
  }

  async function checkSingleSession(userId, allowInitialAdopt) {
    const sb = getSb();
    if (!sb || !userId || tableMissing || claimInFlight || isLoggingOut) return;

    const localGuard = readGuard();
    const { data, error } = await sb
      .from("user_active_sessions")
      .select("session_id")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      if (isTableMissingError(error)) tableMissing = true;
      return;
    }

    const remoteSid = data?.session_id || "";
    if (!remoteSid) {
      /* First time row is created for this user */
      if (localGuard && localGuard.userId === userId) {
        await sb.from("user_active_sessions").upsert(
          {
            user_id: userId,
            session_id: localGuard.nonce,
            device_label: getDeviceLabel(),
            updated_at: new Date().toISOString()
          },
          { onConflict: "user_id" }
        );
      } else {
        await claimNewSession({ id: userId });
      }
      return;
    }

    if (!localGuard || localGuard.userId !== userId) {
      if (allowInitialAdopt) {
        /* Existing browser upgrading to session guard without kicking itself */
        writeGuard({
          userId,
          nonce: remoteSid,
          lastSignInAt: "",
          claimedAt: Date.now()
        });
        return;
      }
      await forceLogout("other_device");
      return;
    }

    if (remoteSid !== localGuard.nonce) {
      await forceLogout("other_device");
    }
  }

  function stopWatchers() {
    if (pollTimer) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
    if (idleTimer) {
      window.clearInterval(idleTimer);
      idleTimer = null;
    }
    if (realtimeChannel) {
      try {
        getSb()?.removeChannel?.(realtimeChannel);
      } catch {
        /* ignore */
      }
      realtimeChannel = null;
    }
  }

  function startWatchers(userId) {
    if (!userId) return;
    if (activeUserId !== userId) {
      stopWatchers();
      activeUserId = userId;
    }

    if (!idleTimer && !isAppMode()) {
      idleTimer = window.setInterval(() => {
        if (!activeUserId || isLoggingOut) return;
        if (isIdleExpired()) {
          forceLogout("idle");
        }
      }, IDLE_CHECK_MS);
    }

    if (!pollTimer && !tableMissing) {
      pollTimer = window.setInterval(() => {
        if (!activeUserId || isLoggingOut || document.hidden) return;
        checkSingleSession(activeUserId, false);
      }, POLL_MS);
    }

    const sb = getSb();
    if (!realtimeChannel && sb?.channel && !tableMissing) {
      try {
        realtimeChannel = sb
          .channel(`ca-session-${userId}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "user_active_sessions",
              filter: `user_id=eq.${userId}`
            },
            (payload) => {
              if (!activeUserId || isLoggingOut) return;
              const nextSid = payload?.new?.session_id || "";
              const localGuard = readGuard();
              if (nextSid && localGuard && localGuard.userId === userId && nextSid !== localGuard.nonce) {
                forceLogout("other_device");
              }
            }
          )
          .subscribe();
      } catch {
        /* polling handles fallback */
      }
    }
  }

  async function evaluateSession(reasonEvent) {
    if (isChecking || isLoggingOut) return;
    const sb = getSb();
    if (!sb) return;
    isChecking = true;
    try {
      const { data } = await sb.auth.getSession();
      const user = data?.session?.user;
      if (!user?.id) {
        clearLocal();
        return;
      }

      const oauthPending = (() => {
        try {
          return window.sessionStorage.getItem(OAUTH_PENDING_KEY) === "1";
        } catch {
          return false;
        }
      })();

      if (reasonEvent === "oauth_return" || (reasonEvent === "boot" && (HAS_AUTH_RETURN_PARAM || oauthPending))) {
        if (!claimedOAuthThisLoad) {
          claimedOAuthThisLoad = true;
          await claimNewSession(user);
        } else if (claimInFlight) {
          await claimInFlight;
        }
        return;
      }

      if (isIdleExpired()) {
        await forceLogout("idle");
        return;
      }

      const localGuard = readGuard();
      if (reasonEvent === "boot" && (!localGuard || localGuard.userId !== user.id)) {
        touchActivity(true);
        startWatchers(user.id);
        await checkSingleSession(user.id, true);
        return;
      }

      if (reasonEvent === "signed_in" && (!localGuard || localGuard.userId !== user.id)) {
        /* Explicit login handlers call claimNewSession() right after auth returns;
           avoid racing them during loadProfile() on slow mobile networks. */
        touchActivity(true);
        return;
      }

      startWatchers(user.id);
      await checkSingleSession(user.id, false);
    } catch {
      /* ignore transient network hiccups */
    } finally {
      isChecking = false;
    }
  }

  /* ---------- Activity Listeners ---------- */
  ["pointerdown", "keydown", "touchstart", "scroll", "mousemove", "click"].forEach((evt) => {
    window.addEventListener(evt, () => touchActivity(false), { passive: true, capture: true });
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && activeUserId) {
      if (isIdleExpired()) {
        forceLogout("idle");
      } else {
        checkSingleSession(activeUserId, false);
      }
    }
  });

  window.addEventListener("focus", () => {
    if (activeUserId) {
      if (isIdleExpired()) forceLogout("idle");
      else checkSingleSession(activeUserId, false);
    }
  });

  window.addEventListener("pageshow", () => {
    if (activeUserId) {
      if (isIdleExpired()) forceLogout("idle");
      else checkSingleSession(activeUserId, false);
    } else {
      evaluateSession("boot");
    }
  });

  window.addEventListener("storage", (e) => {
    if (e.key === GUARD_KEY && activeUserId && !isLoggingOut) {
      const next = readGuard();
      if (!next) {
        /* logged out in another tab of same browser */
        clearLocal();
      }
    }
  });

  async function ensureOAuthClaimed(user) {
    if (!user?.id) return;
    const oauthPending = (() => {
      try {
        return window.sessionStorage.getItem(OAUTH_PENDING_KEY) === "1";
      } catch {
        return false;
      }
    })();
    if (claimInFlight) {
      await claimInFlight;
      return;
    }
    if ((HAS_AUTH_RETURN_PARAM || oauthPending) && !claimedOAuthThisLoad) {
      claimedOAuthThisLoad = true;
      await claimNewSession(user);
    }
  }

  /* Public API */
  window.ClickAstraSessionGuard = {
    claimNewSession,
    ensureOAuthClaimed,
    markOAuthPending,
    clearLocal,
    isAppMode,
    checkNow: () => evaluateSession("manual"),
    getTimeoutMinutes: () => Math.round(IDLE_TIMEOUT_MS / 60000)
  };

  /* Boot */
  consumePendingNotice();
  const sb = getSb();
  if (sb?.auth?.onAuthStateChange) {
    sb.auth.onAuthStateChange((event, sess) => {
      if (event === "SIGNED_OUT") {
        clearLocal();
        return;
      }
      if (event === "SIGNED_IN" && sess?.user?.id) {
        const oauthPending = (() => {
          try {
            return window.sessionStorage.getItem(OAUTH_PENDING_KEY) === "1";
          } catch {
            return false;
          }
        })();
        if (HAS_AUTH_RETURN_PARAM || oauthPending) {
          if (!claimedOAuthThisLoad) {
            claimedOAuthThisLoad = true;
            claimNewSession(sess.user);
          }
        } else {
          window.setTimeout(() => evaluateSession("signed_in"), 150);
        }
      }
    });
  }

  evaluateSession("boot");
})();
