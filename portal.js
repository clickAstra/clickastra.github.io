/* ==========================================================================
   ClickAstra Portal — Dual Adapter (Real Supabase Cloud + Local Preview Mode)
   - Zero alert()/confirm()/prompt()
   - Strict HTML escaping & URL validation against XSS
   - Real RLS security when connected to Supabase (see supabase-schema.sql)
   ========================================================================== */

(() => {
  const CFG = window.CLICKASTRA_CONFIG || {};
  const PORTAL_MODE = document.body.dataset.portalMode === "admin" ? "admin" : "client";
  const IS_ADMIN_PAGE = PORTAL_MODE === "admin";
  const STUDIO_WA = CFG.STUDIO_WHATSAPP || "917651841247";
  const HAS_CLOUD = Boolean(
    CFG.SUPABASE_URL &&
      CFG.SUPABASE_ANON_KEY &&
      CFG.SUPABASE_URL.startsWith("https://") &&
      !CFG.SUPABASE_URL.includes("your-project")
  );

  const LOCAL_KEYS = {
    USERS: "clickastra_local_users_v1",
    SESSION: "clickastra_local_session_v1",
    BOOKINGS: "clickastra_local_bookings_v1"
  };

  /* ---------- Safe Utilities ---------- */
  function esc(val) {
    return String(val ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[ch]));
  }

  function safeUrl(raw) {
    const url = String(raw ?? "").trim();
    if (!url) return "";
    try {
      const parsed = new URL(url);
      return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : "";
    } catch {
      return "";
    }
  }

  function safeLogoSrc(raw) {
    const s = String(raw ?? "").trim();
    if (!s) return "";
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s)) return s;
    return safeUrl(s);
  }

  function makeHandle(rawName, rawEmail) {
    const candidate = String(rawName || "").trim() || String(rawEmail || "").split("@")[0] || "member";
    const cleaned = candidate.toLowerCase().replace(/[^a-z0-9._]/g, "").replace(/^[._]+|[._]+$/g, "");
    return cleaned ? cleaned.slice(0, 28) : "member";
  }

  function makeInitials(name) {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return (parts[0] || "CA").slice(0, 2).toUpperCase();
  }

  function compressAvatarFile(file, dim = 240, quality = 0.8) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read selected image."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Unsupported image file."));
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = dim;
          canvas.height = dim;
          const ctx = canvas.getContext("2d");
          const side = Math.min(img.width, img.height);
          const sx = (img.width - side) / 2;
          const sy = (img.height - side) / 2;
          ctx.drawImage(img, sx, sy, side, side, 0, 0, dim, dim);
          const dataUrl = canvas.toDataURL("image/jpeg", quality);
          canvas.toBlob(
            (blob) => resolve({ blob, dataUrl }),
            "image/jpeg",
            quality
          );
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function formatINR(num) {
    const n = Number(num) || 0;
    return "₹" + new Intl.NumberFormat("en-IN").format(n);
  }

  function formatDate(dateStr) {
    if (!dateStr) return "TBD";
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  function csvCell(val) {
    let s = String(val ?? "").replace(/\r?\n/g, " ");
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  }

  function normalizeWaPhone(raw) {
    const digits = String(raw ?? "").replace(/\D/g, "");
    if (!digits) return "";
    return digits.length === 10 ? `91${digits}` : digits;
  }

  async function hashPassword(pw, salt) {
    const data = new TextEncoder().encode(`${salt}::${pw}`);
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

  function randomId() {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    return `id_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  /* ---------- Toast ---------- */
  const toastEl = document.getElementById("toast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove("is-visible"), 2600);
  }

  function normalizePhoneE164(raw) {
    const clean = String(raw || "").replace(/[^\d+]/g, "").trim();
    if (!clean) return "";
    if (/^\+\d{10,15}$/.test(clean)) return clean;
    const digits = clean.replace(/\D/g, "");
    if (digits.length === 10) return `+91${digits}`;
    if (digits.length === 11 && digits.startsWith("0")) return `+91${digits.slice(1)}`;
    if (digits.length >= 11 && digits.length <= 15) return `+${digits}`;
    return "";
  }

  /* ==========================================================================
     Adapter 1: Real Supabase Cloud Auth + PostgreSQL
     ========================================================================== */
  function createSupabaseAdapter() {
    if (!window.__CLICKASTRA_SB) {
      window.__CLICKASTRA_SB = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
    }
    const sb = window.__CLICKASTRA_SB;
    let cachedSettings = null;

    async function getAuthCapabilities() {
      if (cachedSettings) return cachedSettings;
      try {
        const res = await fetch(`${CFG.SUPABASE_URL}/auth/v1/settings`, {
          headers: { apikey: CFG.SUPABASE_ANON_KEY }
        });
        if (res.ok) {
          cachedSettings = await res.json();
          return cachedSettings;
        }
      } catch { /* ignore */ }
      return null;
    }

    async function loadProfile(user) {
      const { data, error } = await sb
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      const meta = user.user_metadata || {};
      const emailStr = user.email || data?.email || "";
      const phoneStr = user.phone || meta.phone || data?.phone || "";
      const fallbackName =
        meta.full_name ||
        meta.name ||
        (emailStr ? emailStr.split("@")[0] : "") ||
        phoneStr ||
        "Guest";
      const fullName = (!error && data?.full_name) || fallbackName;
      const username = (!error && data?.username) || meta.username || makeHandle(fullName, emailStr);
      const avatarUrl = (!error && data?.avatar_url) || meta.avatar_url || meta.picture || "";
      return {
        ...(error || !data ? { id: user.id, role: "client" } : data),
        full_name: fullName,
        phone: phoneStr,
        email: emailStr,
        username,
        bio: (!error && data?.bio) || meta.bio || "",
        pronouns: (!error && data?.pronouns) || meta.pronouns || "",
        gender: (!error && data?.gender) || meta.gender || "Prefer not to say",
        city: (!error && data?.city) || meta.city || "",
        avatar_url: avatarUrl,
        profile_type: (!error && data?.profile_type) || meta.profile_type || "personal"
      };
    }

    return {
      isDemo: false,
      client: sb,
      getAuthCapabilities,
      async loadStudioContext(requestedSlug) {
        const slug = requestedSlug && /^[a-z0-9-]+$/.test(requestedSlug) ? requestedSlug : "clickastra";
        if (slug === "clickastra") {
          const { data: pkgs } = await sb
            .from("packages")
            .select("name, price, badge, is_featured, sort_order")
            .eq("is_active", true)
            .order("sort_order", { ascending: true });
          return { studio: null, packages: pkgs || [], slugNotFound: false };
        }
        const { data: st, error: stErr } = await sb
          .from("public_studios")
          .select("id, slug, studio_name, city, phone, plan, logo_url")
          .eq("slug", slug)
          .maybeSingle();
        if (stErr || !st) {
          const { data: fPkgs } = await sb
            .from("packages")
            .select("name, price, badge, is_featured, sort_order")
            .eq("is_active", true)
            .order("sort_order", { ascending: true });
          return { studio: null, packages: fPkgs || [], slugNotFound: true };
        }
        const { data: pkgs } = await sb
          .from("packages")
          .select("name, price, badge, is_featured, sort_order")
          .eq("studio_id", st.id)
          .eq("is_active", true)
          .order("sort_order", { ascending: true });
        return { studio: st, packages: pkgs || [], slugNotFound: false };
      },
      async getSession() {
        const { data, error } = await sb.auth.getSession();
        if (error || !data?.session?.user) return null;
        const user = data.session.user;
        const profile = await loadProfile(user);
        return { user, profile };
      },
      async signUp({ fullName, phone, email, password }) {
        const cleanPhone = normalizePhoneE164(phone) || phone;
        const redirectTo = window.location.origin + window.location.pathname;
        const { data, error } = await sb.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: redirectTo,
            data: { full_name: fullName, phone: cleanPhone }
          }
        });
        if (error) throw error;
        if (!data.session) {
          return { needsVerification: true, email, phone: cleanPhone, fullName };
        }
        await window.ClickAstraSessionGuard?.claimNewSession?.(data.user);
        const profile = await loadProfile(data.user);
        return { user: data.user, profile };
      },
      async verifySignupEmailOtp({ email, token }) {
        const { data, error } = await sb.auth.verifyOtp({ email, token, type: "signup" });
        if (error) throw error;
        await window.ClickAstraSessionGuard?.claimNewSession?.(data.user);
        const profile = await loadProfile(data.user);
        return { user: data.user, profile };
      },
      async resendSignupEmail({ email }) {
        const redirectTo = window.location.origin + window.location.pathname;
        const { error } = await sb.auth.resend({
          type: "signup",
          email,
          options: { emailRedirectTo: redirectTo }
        });
        if (error) throw error;
      },
      async sendPasswordResetOtp(emailRaw) {
        const email = String(emailRaw || "").trim();
        if (!email || !email.includes("@")) {
          throw new Error("Please enter your registered Email ID.");
        }
        const redirectTo = window.location.origin + window.location.pathname;
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo });
        if (error) throw error;
        return email;
      },
      async verifyPasswordResetOtp({ email, token }) {
        const { data, error } = await sb.auth.verifyOtp({ email, token, type: "recovery" });
        if (error) throw error;
        return data;
      },
      async updateUserPassword(newPassword) {
        const { data, error } = await sb.auth.updateUser({ password: newPassword });
        if (error) throw error;
        const user = data?.user || (await sb.auth.getUser()).data?.user;
        if (user) await window.ClickAstraSessionGuard?.claimNewSession?.(user);
        const profile = user ? await loadProfile(user) : null;
        return { user, profile };
      },
      async sendLoginOtp(identRaw) {
        const ident = String(identRaw || "").trim();
        if (!ident || !ident.includes("@")) {
          throw new Error("Please enter your Email ID (e.g., you@example.com) for free 6-digit Email OTP.");
        }
        const redirectTo = window.location.origin + window.location.pathname;
        const { error } = await sb.auth.signInWithOtp({
          email: ident,
          options: { shouldCreateUser: true, emailRedirectTo: redirectTo }
        });
        if (error) throw error;
        return { channel: "email", target: ident };
      },
      async verifyLoginOtp({ target, token }) {
        const { data, error } = await sb.auth.verifyOtp({ email: target, token, type: "email" });
        if (error) throw error;
        await window.ClickAstraSessionGuard?.claimNewSession?.(data.user);
        const profile = await loadProfile(data.user);
        return { user: data.user, profile };
      },
      async signIn({ email, password }) {
        const ident = String(email || "").trim();
        let loginEmail = ident;
        if (!ident.includes("@")) {
          const digits = ident.replace(/\D/g, "");
          if (digits.length < 10) {
            throw new Error("Please enter a valid Email ID or 10-digit Mobile Number.");
          }
          const { data: resolvedEmail, error: rpcErr } = await sb.rpc("login_email_for_phone", { p_phone: ident });
          if (rpcErr) {
            throw new Error("Mobile + Password login abhi Supabase SQL setup (`supabase-phone-login-setup.sql`) Run karne ke baad chalega. Tab tak Email ID se login karein.");
          }
          if (!resolvedEmail) {
            throw new Error("Invalid mobile number/email or password.");
          }
          loginEmail = resolvedEmail;
        }
        const { data, error } = await sb.auth.signInWithPassword({ email: loginEmail, password });
        if (error) {
          if (/email not confirmed/i.test(error.message || "")) {
            throw new Error("Please confirm your email link first (inbox check karein), phir Email ya Mobile + Password se login ho jayega.");
          }
          throw error;
        }
        await window.ClickAstraSessionGuard?.claimNewSession?.(data.user);
        const profile = await loadProfile(data.user);
        return { user: data.user, profile };
      },
      async signInWithGoogle() {
        const caps = await getAuthCapabilities();
        if (caps && caps.external && caps.external.google === false) {
          throw new Error("GOOGLE_NOT_ENABLED");
        }
        window.ClickAstraSessionGuard?.markOAuthPending?.();
        const redirectTo = window.location.origin + window.location.pathname;
        const { error } = await sb.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo,
            queryParams: { access_type: "offline", prompt: "select_account" }
          }
        });
        if (error) throw error;
      },
      async signOut() {
        window.ClickAstraSessionGuard?.clearLocal?.();
        await sb.auth.signOut();
      },
      async getFeatureFlags() {
        try {
          const { data, error } = await sb
            .from("site_settings")
            .select("value")
            .eq("key", "professional_studio_mode")
            .maybeSingle();
          if (!error && data?.value) {
            return { professionalStudioEnabled: Boolean(data.value.enabled) };
          }
        } catch {
          /* Default safely to OFF until Admin creates & enables setting */
        }
        return { professionalStudioEnabled: false };
      },
      async uploadProfileAvatar(userId, file) {
        const big = await compressAvatarFile(file, 260, 0.82);
        const path = `avatars/${userId}/avatar.jpg`;
        if (big.blob) {
          const { error: upErr } = await sb.storage
            .from("clickastra-media")
            .upload(path, big.blob, { upsert: true, contentType: "image/jpeg" });
          if (!upErr) {
            const { data: pub } = sb.storage.from("clickastra-media").getPublicUrl(path);
            if (pub?.publicUrl) return `${pub.publicUrl}?t=${Date.now()}`;
          }
        }
        /* Compact metadata fallback if storage avatar policy SQL hasn't been executed yet */
        const compact = await compressAvatarFile(file, 144, 0.68);
        return compact.dataUrl;
      },
      async updateProfile(patch) {
        const metaUpdate = {
          full_name: patch.fullName,
          phone: patch.phone,
          username: patch.username,
          bio: patch.bio,
          pronouns: patch.pronouns,
          gender: patch.gender,
          city: patch.city,
          avatar_url: patch.avatarUrl,
          profile_type: patch.profileType
        };
        await sb.auth.updateUser({ data: metaUpdate });

        const { data, error } = await sb
          .from("profiles")
          .update({ full_name: patch.fullName, phone: patch.phone })
          .eq("id", patch.id)
          .select("*")
          .single();
        if (error) throw error;

        /* Best-effort sync of extended Instagram columns if upgrade SQL was applied */
        try {
          await sb
            .from("profiles")
            .update({
              username: patch.username || "",
              bio: patch.bio || "",
              pronouns: patch.pronouns || "",
              gender: patch.gender || "Prefer not to say",
              city: patch.city || "",
              avatar_url: patch.avatarUrl || "",
              profile_type: patch.profileType || "personal"
            })
            .eq("id", patch.id);
        } catch {
          /* Base profile + user_metadata already saved cleanly */
        }

        return {
          ...data,
          ...metaUpdate
        };
      },
      async listBookings() {
        const { data, error } = await sb
          .from("bookings")
          .select("*")
          .order("event_date", { ascending: true });
        if (error) throw error;
        return data || [];
      },
      async createBooking(payload) {
        const { data, error } = await sb.from("bookings").insert(payload).select("*").single();
        if (error) throw error;
        return data;
      },
      async updateBooking(id, patch) {
        const { data, error } = await sb
          .from("bookings")
          .update(patch)
          .eq("id", id)
          .select("*")
          .single();
        if (error) throw error;
        return data;
      },
      async deleteBooking(id) {
        const { error } = await sb.from("bookings").delete().eq("id", id);
        if (error) throw error;
      }
    };
  }

  /* ==========================================================================
     Adapter 2: Local Preview Mode (Browser Storage Only — Pre-Supabase Setup)
     ========================================================================== */
  function createLocalPreviewAdapter() {
    function readJSON(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    }
    function writeJSON(key, val) {
      localStorage.setItem(key, JSON.stringify(val));
    }

    function ensureSeedData() {
      const existing = readJSON(LOCAL_KEYS.BOOKINGS, null);
      if (existing !== null) {
        const cleaned = existing.map((b) =>
          b.id === "demo_ealbum_1" || b.user_id === "__demo_client__"
            ? {
                ...b,
                id: randomId(),
                user_id: "sample_client_1",
                client_name: "[Sample] Ankit & Neha",
                client_email: "",
                event_date: "2027-02-14",
                status: "confirmed",
                advance_paid: 25000,
                gallery_url: "",
                admin_notes: "Drone & leather-box album noted.",
                notes: "Sample preview entry — delete or edit freely."
              }
            : b
        );
        writeJSON(LOCAL_KEYS.BOOKINGS, cleaned);
        return;
      }
      const sample = [
        {
          id: randomId(),
          user_id: "sample_client_1",
          client_name: "[Sample] Ankit & Neha",
          client_phone: "9800000001",
          client_email: "",
          event_date: "2027-02-14",
          event_city: "Rath, Hamirpur",
          event_type: "Haldi, Mehndi & Wedding",
          package_name: "Premium Wedding Package (₹75,000)",
          package_price: 75000,
          advance_paid: 25000,
          status: "confirmed",
          notes: "Sample preview entry — delete or edit freely.",
          admin_notes: "Drone & leather-box album noted.",
          gallery_url: "",
          created_at: new Date().toISOString()
        },
        {
          id: randomId(),
          user_id: "sample_client_2",
          client_name: "[Sample] Rohit & Pooja",
          client_phone: "9800000002",
          client_email: "",
          event_date: "2027-02-28",
          event_city: "Orchha, Jhansi",
          event_type: "Destination Multi-Day Wedding",
          package_name: "Super Elite Wedding Package (₹1,20,000)",
          package_price: 120000,
          advance_paid: 40000,
          status: "confirmed",
          notes: "Sample preview entry — LED wall + crane confirmed.",
          admin_notes: "5 Instagram reels scheduled.",
          gallery_url: "",
          created_at: new Date().toISOString()
        },
        {
          id: randomId(),
          user_id: "sample_client_3",
          client_name: "[Sample] Aman & Kavya",
          client_phone: "9800000003",
          client_email: "",
          event_date: "2027-03-11",
          event_city: "Charkhari, Mahoba",
          event_type: "Full Wedding Coverage",
          package_name: "Standard Wedding Package (₹60,000)",
          package_price: 60000,
          advance_paid: 0,
          status: "pending",
          notes: "Sample inquiry waiting for confirmation.",
          admin_notes: "",
          gallery_url: "",
          created_at: new Date().toISOString()
        }
      ];
      writeJSON(LOCAL_KEYS.BOOKINGS, sample);
    }

    ensureSeedData();

    return {
      isDemo: true,
      async getSession() {
        const sessionId = localStorage.getItem(LOCAL_KEYS.SESSION);
        if (!sessionId) return null;
        if (sessionId === "__demo_admin__") {
          const adminProfile = readJSON("clickastra_demo_admin_profile", {
            id: "__demo_admin__",
            full_name: CFG.OWNER_NAME || "Hariom Shakhya",
            phone: "7651841247",
            email: "admin-preview@clickastra.local",
            role: "admin"
          });
          return { user: { id: adminProfile.id, email: adminProfile.email }, profile: adminProfile };
        }
        const users = readJSON(LOCAL_KEYS.USERS, []);
        const found = users.find((u) => u.id === sessionId);
        if (!found) return null;
        return {
          user: { id: found.id, email: found.email },
          profile: { id: found.id, full_name: found.full_name, phone: found.phone, email: found.email, role: "client" }
        };
      },
      async signUp({ fullName, phone, email, password }) {
        const users = readJSON(LOCAL_KEYS.USERS, []);
        const cleanEmail = email.toLowerCase();
        if (users.some((u) => u.email === cleanEmail)) {
          throw new Error("An account with this email already exists on this device.");
        }
        const salt = randomId();
        const hash = await hashPassword(password, salt);
        const newUser = {
          id: randomId(),
          full_name: fullName,
          phone,
          email: cleanEmail,
          salt,
          hash,
          role: "client",
          created_at: new Date().toISOString()
        };
        users.push(newUser);
        writeJSON(LOCAL_KEYS.USERS, users);
        localStorage.setItem(LOCAL_KEYS.SESSION, newUser.id);
        return {
          user: { id: newUser.id, email: newUser.email },
          profile: { id: newUser.id, full_name: fullName, phone, email: cleanEmail, role: "client" }
        };
      },
      async signIn({ email, password }) {
        const users = readJSON(LOCAL_KEYS.USERS, []);
        const raw = String(email || "").trim();
        const cleanEmail = raw.toLowerCase();
        const phoneDigits = raw.replace(/\D/g, "").slice(-10);
        const found = users.find((u) => {
          if (u.email === cleanEmail) return true;
          if (phoneDigits.length === 10) {
            return String(u.phone || "").replace(/\D/g, "").slice(-10) === phoneDigits;
          }
          return false;
        });
        if (!found) throw new Error("No account found for this Email / Mobile. Please create an account first.");
        const hash = await hashPassword(password, found.salt);
        if (hash !== found.hash) throw new Error("Incorrect password. Please try again.");
        localStorage.setItem(LOCAL_KEYS.SESSION, found.id);
        return {
          user: { id: found.id, email: found.email },
          profile: { id: found.id, full_name: found.full_name, phone: found.phone, email: found.email, role: "client" }
        };
      },
      async signInWithGoogle() {
        throw new Error("Local Preview Mode active — link Supabase + enable Google provider in Supabase Dashboard to use 1-tap Google login.");
      },
      async signInDemoAdmin() {
        localStorage.setItem(LOCAL_KEYS.SESSION, "__demo_admin__");
        return this.getSession();
      },
      async signOut() {
        localStorage.removeItem(LOCAL_KEYS.SESSION);
      },
      async getFeatureFlags() {
        return { professionalStudioEnabled: false };
      },
      async uploadProfileAvatar(_userId, file) {
        const prep = await compressAvatarFile(file, 180, 0.76);
        return prep.dataUrl;
      },
      async updateProfile(patch) {
        const id = patch.id;
        if (id === "__demo_admin__") {
          const updated = {
            id,
            full_name: patch.fullName,
            phone: patch.phone,
            username: patch.username || "clickastra.in",
            bio: patch.bio || "",
            pronouns: patch.pronouns || "",
            gender: patch.gender || "Prefer not to say",
            city: patch.city || "Rath, Hamirpur",
            avatar_url: patch.avatarUrl || "",
            profile_type: patch.profileType || "personal",
            email: "admin-preview@clickastra.local",
            role: "admin"
          };
          writeJSON("clickastra_demo_admin_profile", updated);
          return updated;
        }
        const users = readJSON(LOCAL_KEYS.USERS, []);
        const idx = users.findIndex((u) => u.id === id);
        if (idx === -1) throw new Error("Account not found.");
        Object.assign(users[idx], {
          full_name: patch.fullName,
          phone: patch.phone,
          username: patch.username || "",
          bio: patch.bio || "",
          pronouns: patch.pronouns || "",
          gender: patch.gender || "Prefer not to say",
          city: patch.city || "",
          avatar_url: patch.avatarUrl || "",
          profile_type: patch.profileType || "personal"
        });
        writeJSON(LOCAL_KEYS.USERS, users);
        return {
          ...users[idx],
          role: "client"
        };
      },
      async listBookings(currentProfile) {
        const all = readJSON(LOCAL_KEYS.BOOKINGS, []);
        if (currentProfile.role === "admin") return all;
        return all.filter((b) => b.user_id === currentProfile.id);
      },
      async createBooking(payload) {
        const all = readJSON(LOCAL_KEYS.BOOKINGS, []);
        const row = { id: randomId(), ...payload, created_at: new Date().toISOString() };
        all.push(row);
        writeJSON(LOCAL_KEYS.BOOKINGS, all);
        return row;
      },
      async updateBooking(id, patch) {
        const all = readJSON(LOCAL_KEYS.BOOKINGS, []);
        const idx = all.findIndex((b) => b.id === id);
        if (idx === -1) throw new Error("Booking not found.");
        all[idx] = { ...all[idx], ...patch, updated_at: new Date().toISOString() };
        writeJSON(LOCAL_KEYS.BOOKINGS, all);
        return all[idx];
      },
      async deleteBooking(id) {
        const all = readJSON(LOCAL_KEYS.BOOKINGS, []).filter((b) => b.id !== id);
        writeJSON(LOCAL_KEYS.BOOKINGS, all);
      }
    };
  }

  /* ---------- Init ---------- */
  const useCloud = HAS_CLOUD && Boolean(window.supabase?.createClient);
  const api = useCloud ? createSupabaseAdapter() : createLocalPreviewAdapter();

  let currentUser = null;
  let currentProfile = null;
  let bookings = [];
  let deleteConfirmArmed = false;
  let targetStudio = null;
  let activeStudioWa = STUDIO_WA;
  let activeStudioName = CFG.STUDIO_NAME || "ClickAstra Studio & Films";
  const requestedStudioSlug = (new URLSearchParams(window.location.search).get("studio") || "").trim().toLowerCase();

  /* ---------- DOM Refs ---------- */
  const modePill = document.getElementById("modePill");
  const demoBanner = document.getElementById("demoBanner");
  const demoLoginBox = document.getElementById("demoLoginBox");
  const demoAdminBtn = document.getElementById("demoAdminBtn");
  const signOutBtn = document.getElementById("signOutBtn");
  const loadingView = document.getElementById("loadingView");
  const authView = document.getElementById("authView");
  const dashboardView = document.getElementById("dashboardView");

  const authTabs = document.querySelectorAll(".auth-tab");
  const signInPane = document.getElementById("signInPane");
  const signInModeSwitch = signInPane?.querySelector(".auth-mode-switch") || null;
  const signInForm = document.getElementById("signInForm");
  const otpLoginForm = document.getElementById("otpLoginForm");
  const forgotPasswordForm = document.getElementById("forgotPasswordForm");
  const signUpForm = document.getElementById("signUpForm");
  const verifyAccountBox = document.getElementById("verifyAccountBox");
  const loginError = document.getElementById("loginError");
  const regError = document.getElementById("regError");
  const regSuccess = document.getElementById("regSuccess");

  const dashRoleEyebrow = document.getElementById("dashRoleEyebrow");
  const dashUserName = document.getElementById("dashUserName");
  const dashSubtitle = document.getElementById("dashSubtitle");
  const exportCsvBtn = document.getElementById("exportCsvBtn");
  const kpiGrid = document.getElementById("kpiGrid");
  const upcomingPanel = document.getElementById("upcomingPanel");
  const upcomingCount = document.getElementById("upcomingCount");
  const upcomingStrip = document.getElementById("upcomingStrip");
  const searchInput = document.getElementById("searchInput");
  const statusFilter = document.getElementById("statusFilter");
  const sortSelect = document.getElementById("sortSelect");
  const bookingsContainer = document.getElementById("bookingsContainer");

  const bookingModal = document.getElementById("bookingModal");
  const bookingModalTitle = document.getElementById("bookingModalTitle");
  const portalBookingForm = document.getElementById("portalBookingForm");
  const editBookingId = document.getElementById("editBookingId");
  const adminFields = document.getElementById("adminFields");
  const bPackage = document.getElementById("bPackage");
  const bPrice = document.getElementById("bPrice");
  const bAdvance = document.getElementById("bAdvance");
  const balancePreview = document.getElementById("balancePreview");
  const deleteBookingBtn = document.getElementById("deleteBookingBtn");
  const bookingFormError = document.getElementById("bookingFormError");

  const profileModal = document.getElementById("profileModal");
  const profileForm = document.getElementById("profileForm");
  const profileError = document.getElementById("profileError");
  const settingsModal = document.getElementById("settingsModal");
  const profileTypeModal = document.getElementById("profileTypeModal");

  let featureFlags = { professionalStudioEnabled: false };
  let activeIgTab = "bookings";
  let draftAvatarDataUrl = "";

  /* Mode Indicators */
  if (api.isDemo) {
    modePill.textContent = "Preview Mode";
    modePill.classList.add("mode-pill--demo");
    if (demoBanner) demoBanner.hidden = false;
    if (demoLoginBox) demoLoginBox.hidden = false;
  } else {
    modePill.textContent = IS_ADMIN_PAGE ? "Admin Cloud" : "Cloud Synced";
    modePill.classList.add("mode-pill--cloud");
    if (demoBanner) demoBanner.hidden = true;
    if (demoLoginBox) demoLoginBox.hidden = true;
  }

  /* ---------- Modal Helpers ---------- */
  function openModal(el) {
    el.hidden = false;
    document.body.classList.add("no-scroll");
  }
  function closeModal(el) {
    el.hidden = true;
    document.body.classList.remove("no-scroll");
    deleteConfirmArmed = false;
    deleteBookingBtn.classList.remove("is-confirming");
    deleteBookingBtn.textContent = "Delete Booking";
  }
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.closeModal);
      if (target) closeModal(target);
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      [bookingModal, profileModal, settingsModal, profileTypeModal].forEach((m) => {
        if (m && !m.hidden) closeModal(m);
      });
    }
  });

  /* ---------- Auth Tabs & Sign-In Mode (Password vs Email OTP vs Forgot Password) ---------- */
  let recoveryFlowActive = false;
  let recoveryAuthenticated = false;
  let pendingForgotEmail = "";

  function setSignInMode(mode) {
    document.querySelectorAll("[data-signin-mode]").forEach((b) => {
      const on = b.dataset.signinMode === mode;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
    });
    if (signInModeSwitch) signInModeSwitch.hidden = mode === "forgot";
    signInForm.hidden = mode !== "password";
    if (otpLoginForm) otpLoginForm.hidden = mode !== "otp";
    if (forgotPasswordForm) forgotPasswordForm.hidden = mode !== "forgot";
    loginError.hidden = true;
    const oe = document.getElementById("otpLoginErr");
    const oi = document.getElementById("otpLoginInfo");
    const fe = document.getElementById("forgotSendErr");
    const fre = document.getElementById("forgotErr");
    if (oe) oe.hidden = true;
    if (oi) oi.hidden = true;
    if (fe) fe.hidden = true;
    if (fre) fre.hidden = true;
  }

  function openForgotPasswordFlow(viaEmailLink = false) {
    switchAuthTab("signin");
    setSignInMode("forgot");
    const stepEmail = document.getElementById("forgotStepEmail");
    const stepReset = document.getElementById("forgotStepReset");
    const otpWrap = document.getElementById("forgotOtpFieldWrap");
    const resendAct = document.getElementById("forgotResendActions");
    const infoEl = document.getElementById("forgotSentInfo");
    const submitBtn = document.getElementById("completeResetPassBtn");

    if (viaEmailLink) {
      recoveryFlowActive = true;
      recoveryAuthenticated = true;
      if (stepEmail) stepEmail.hidden = true;
      if (stepReset) stepReset.hidden = false;
      if (otpWrap) otpWrap.hidden = true;
      if (resendAct) resendAct.hidden = true;
      if (infoEl) infoEl.textContent = "Email link verified! Enter and confirm your new password below.";
      if (submitBtn) submitBtn.textContent = "Save New Password & Sign In";
      document.getElementById("forgotNewPass")?.focus();
      return;
    }

    recoveryFlowActive = false;
    recoveryAuthenticated = false;
    if (stepEmail) stepEmail.hidden = false;
    if (stepReset) stepReset.hidden = true;
    if (otpWrap) otpWrap.hidden = false;
    if (resendAct) resendAct.hidden = false;
    if (submitBtn) submitBtn.textContent = "Verify OTP & Update Password";
    const typedEmail = document.getElementById("loginEmail")?.value?.trim() || "";
    const forgotEmailEl = document.getElementById("forgotEmail");
    if (forgotEmailEl && typedEmail.includes("@")) forgotEmailEl.value = typedEmail;
    forgotEmailEl?.focus();
  }

  function switchAuthTab(tabName) {
    if (!signUpForm || !authTabs.length) return;
    authTabs.forEach((btn) => {
      const active = btn.dataset.authTab === tabName;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    if (signInPane) signInPane.hidden = tabName !== "signin";
    else signInForm.hidden = tabName !== "signin";
    if (tabName === "signin") setSignInMode("password");
    signUpForm.hidden = tabName !== "signup";
    if (verifyAccountBox) verifyAccountBox.hidden = true;
    loginError.hidden = true;
    if (regError) regError.hidden = true;
    if (regSuccess) regSuccess.hidden = true;
  }
  authTabs.forEach((btn) => btn.addEventListener("click", () => switchAuthTab(btn.dataset.authTab)));

  document.querySelectorAll("[data-signin-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.signinMode === "otp" ? "otp" : "password";
      setSignInMode(mode);
    });
  });

  const params = new URLSearchParams(window.location.search);
  if (!IS_ADMIN_PAGE && params.get("mode") === "signup") switchAuthTab("signup");

  /* ---------- View Switching ---------- */
  function showAuth() {
    loadingView.hidden = true;
    dashboardView.hidden = true;
    signOutBtn.hidden = true;
    authView.hidden = false;
  }

  async function showDashboard(session) {
    if (!session?.user) return;
    if (currentUser && currentUser.id === session.user.id && !dashboardView.hidden) return;
    const role = session.profile?.role || "client";

    /* Strict separation between Client Login (portal.html) & Admin Login (admin.html) */
    if (IS_ADMIN_PAGE && role !== "admin") {
      await api.signOut();
      currentUser = null;
      currentProfile = null;
      showAuth();
      loginError.textContent = "Access denied — this page is for ClickAstra Studio Admin only. Please use Booking Portal (portal.html).";
      loginError.hidden = false;
      return;
    }

    if (!IS_ADMIN_PAGE && role === "admin") {
      await window.ClickAstraSessionGuard?.ensureOAuthClaimed?.(session.user);
      window.location.replace("./admin.html");
      return;
    }

    if (!IS_ADMIN_PAGE && role === "studio_owner") {
      await window.ClickAstraSessionGuard?.ensureOAuthClaimed?.(session.user);
      window.location.replace("./studio.html");
      return;
    }

    currentUser = session.user;
    currentProfile = session.profile;
    const isAdmin = role === "admin";

    loadingView.hidden = true;
    authView.hidden = true;
    dashboardView.hidden = false;
    signOutBtn.hidden = false;
    exportCsvBtn.hidden = !isAdmin;

    if (
      window.history?.replaceState &&
      (/(^|[?&])(code|error_description)=/.test(window.location.search || "") ||
        /(^|[#&])(access_token|refresh_token|error_description)=/.test(window.location.hash || ""))
    ) {
      const cleanUrl =
        window.location.pathname +
        (requestedStudioSlug ? `?studio=${encodeURIComponent(requestedStudioSlug)}` : "");
      window.history.replaceState(null, "", cleanUrl);
    }

    dashRoleEyebrow.textContent = isAdmin
      ? "Studio Admin Dashboard"
      : targetStudio && targetStudio.slug !== "clickastra"
      ? `${activeStudioName} · Booking Portal`
      : "My Account";
    if (api.getFeatureFlags) {
      featureFlags = await api.getFeatureFlags();
    }
    renderProfileHeader();
    await refreshBookings();
  }

  function paintAvatarContainer(boxEl, avatarUrl, fullName, initialsCls = "igp-avatar-initials") {
    if (!boxEl) return;
    boxEl.textContent = "";
    const initials = makeInitials(fullName);
    const addInitials = () => {
      const sp = document.createElement("span");
      sp.className = initialsCls;
      sp.textContent = initials;
      boxEl.appendChild(sp);
    };
    const safeImg = safeLogoSrc(avatarUrl);
    if (safeImg) {
      const img = document.createElement("img");
      img.alt = `${fullName || "Profile"} avatar`;
      img.referrerPolicy = "no-referrer";
      img.src = safeImg;
      img.addEventListener("error", () => {
        img.remove();
        addInitials();
      }, { once: true });
      boxEl.appendChild(img);
    } else {
      addInitials();
    }
  }

  function renderProfileHeader() {
    if (!currentProfile) return;
    const isAdmin = currentProfile.role === "admin";
    const fullName = currentProfile.full_name || (currentProfile.email ? currentProfile.email.split("@")[0] : "") || currentProfile.phone || "Guest";
    const handle = makeHandle(currentProfile.username || fullName, currentProfile.email);
    const effType = featureFlags.professionalStudioEnabled && currentProfile.profile_type === "professional"
      ? "professional"
      : "personal";
    const typeLabel = effType === "professional" ? "Studio Pro" : "Personal";

    dashUserName.textContent = fullName;
    const igHandleText = document.getElementById("igHandleText");
    if (igHandleText) igHandleText.textContent = `@${handle}`;
    const igTypeBadge = document.getElementById("igTypeBadge");
    if (igTypeBadge) igTypeBadge.textContent = typeLabel;
    const settingsTypeTag = document.getElementById("settingsTypeTag");
    if (settingsTypeTag) settingsTypeTag.textContent = typeLabel;
    const editTypeLbl = document.getElementById("editProfileTypeLabel");
    if (editTypeLbl) editTypeLbl.textContent = effType === "professional" ? "Professional (Studio)" : "Personal (Client)";

    const pronounsEl = document.getElementById("igPronounsBadge");
    if (pronounsEl) {
      if (currentProfile.pronouns) {
        pronounsEl.textContent = currentProfile.pronouns;
        pronounsEl.hidden = false;
      } else {
        pronounsEl.hidden = true;
      }
    }
    const cityEl = document.getElementById("igCityBadge");
    if (cityEl) {
      if (currentProfile.city) {
        cityEl.textContent = `📍 ${currentProfile.city}`;
        cityEl.hidden = false;
      } else {
        cityEl.hidden = true;
      }
    }
    const bioEl = document.getElementById("igBioText");
    if (bioEl) {
      bioEl.textContent = currentProfile.bio || "ClickAstra Wedding Diary · Capturing Haldi, Mehndi, Pheras & 4K Films.";
    }
    const contactLabel = [currentProfile.email, currentProfile.phone].filter(Boolean).join(" · ") || "your account";
    dashSubtitle.textContent = isAdmin
      ? "Manage all ClickAstra weddings, confirmation status, advance payments & gallery delivery links."
      : `Signed in as ${contactLabel}`;

    paintAvatarContainer(document.getElementById("igProfileAvatarBox"), currentProfile.avatar_url, fullName, "igp-avatar-initials");
    window.ClickAstraDock?.refresh?.();
  }

  function switchIgTab(tabName) {
    activeIgTab = tabName;
    document.querySelectorAll("[data-ig-tab]").forEach((btn) => {
      const on = btn.dataset.igTab === tabName;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", String(on));
    });
    const pBookings = document.getElementById("igPaneBookings");
    const pGalleries = document.getElementById("igPaneGalleries");
    const pAccount = document.getElementById("igPaneAccount");
    if (pBookings) pBookings.hidden = tabName !== "bookings";
    if (pGalleries) pGalleries.hidden = tabName !== "galleries";
    if (pAccount) pAccount.hidden = tabName !== "account";
    if (tabName === "galleries") renderGalleriesTab();
    if (tabName === "account") renderAccountCardTab();
  }

  function renderGalleriesTab() {
    const el = document.getElementById("igGalleriesList");
    if (!el) return;
    const delivered = bookings.filter((b) => safeUrl(b.gallery_url));
    const cards = delivered.map((b) => `
      <article class="igp-gallery-tile">
        <span class="booking-item__date">${esc(formatDate(b.event_date))}</span>
        <h3 class="booking-item__title">${esc(b.client_name)}</h3>
        <p class="booking-item__sub">${esc(b.event_type)} &middot; ${esc(b.event_city)}</p>
        <a href="${esc(safeUrl(b.gallery_url))}" target="_blank" rel="noopener noreferrer" class="btn btn--gold btn--sm">Open Delivered Gallery &nearr;</a>
      </article>`).join("");

    el.innerHTML = cards + `
      <article class="igp-gallery-tile">
        <span class="booking-item__date">ClickAstra Showcase</span>
        <h3 class="booking-item__title">3D Glass Gallery</h3>
        <p class="booking-item__sub">Interactive 3D photo gallery &amp; studio highlights</p>
        <a href="./glass-gallery.html" class="btn btn--ghost btn--sm">Open 3D Gallery &nearr;</a>
      </article>
      <article class="igp-gallery-tile">
        <span class="booking-item__date">4K Wedding Films</span>
        <h3 class="booking-item__title">Reels &amp; Portfolio</h3>
        <p class="booking-item__sub">Explore Haldi, Mehndi, Jaymaala &amp; Kanyadaan albums</p>
        <a href="./index.html#portfolio" class="btn btn--ghost btn--sm">Browse Portfolio &nearr;</a>
      </article>`;
  }

  function renderAccountCardTab() {
    const el = document.getElementById("igProfileCardSummary");
    if (!el || !currentProfile) return;
    const fullName = currentProfile.full_name || "Guest";
    const handle = makeHandle(currentProfile.username || fullName, currentProfile.email);
    const effType = featureFlags.professionalStudioEnabled && currentProfile.profile_type === "professional"
      ? "Professional (Studio)"
      : "Personal (Wedding Client)";
    el.innerHTML = `
      <div class="panel-card__head">
        <div>
          <h2 class="panel-card__title">${esc(fullName)}</h2>
          <p class="booking-item__sub" style="margin:0.2rem 0 0;">@${esc(handle)} &middot; ${esc(effType)}</p>
        </div>
        <span class="status-pill status-pill--confirmed">Active</span>
      </div>
      <p class="booking-item__note"><strong>Bio:</strong> ${esc(currentProfile.bio || "Capturing weddings & celebrations with ClickAstra Studio & Films.")}</p>
      <p class="booking-item__note"><strong>Email:</strong> ${esc(currentProfile.email || "—")} &middot; <strong>WhatsApp:</strong> ${esc(currentProfile.phone || "Not added yet")}</p>
      <div class="quick-actions" style="margin-top:0.85rem;">
        <button type="button" class="btn btn--gold btn--sm" id="cardEditProfileBtn">Edit Profile &amp; Photo</button>
        <a href="./index.html#wedding-suite" class="btn btn--ghost btn--sm">Digital E-Invite Maker &nearr;</a>
        <a href="https://wa.me/${esc(activeStudioWa)}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--sm">WhatsApp Studio</a>
      </div>`;
    document.getElementById("cardEditProfileBtn")?.addEventListener("click", openEditProfileModal);
  }

  async function refreshBookings() {
    try {
      bookings = await api.listBookings(currentProfile);
      renderDashboard();
      window.ClickAstraDock?.refresh?.();
    } catch (err) {
      showToast(err.message || "Could not load bookings.");
    }
  }

  /* ---------- Render KPIs, Upcoming & Cards ---------- */
  function renderDashboard() {
    const isAdmin = currentProfile?.role === "admin";
    const active = bookings.filter((b) => b.status !== "cancelled");
    const confirmed = bookings.filter((b) => b.status === "confirmed");
    const pending = bookings.filter((b) => b.status === "pending");
    const completed = bookings.filter((b) => b.status === "completed");
    const totalAdvance = active.reduce((s, b) => s + (Number(b.advance_paid) || 0), 0);
    const totalBalance = active.reduce(
      (s, b) => s + Math.max(0, (Number(b.package_price) || 0) - (Number(b.advance_paid) || 0)),
      0
    );

    const galleriesCount = bookings.filter((b) => safeUrl(b.gallery_url) || b.status === "completed").length;
    const stTotal = document.getElementById("igStatTotal");
    const stConf = document.getElementById("igStatConfirmed");
    const stGal = document.getElementById("igStatGalleries");
    if (stTotal) stTotal.textContent = String(bookings.length);
    if (stConf) stConf.textContent = String(confirmed.length);
    if (stGal) stGal.textContent = String(galleriesCount);

    kpiGrid.className = `kpi-grid ${isAdmin ? "kpi-grid--admin" : "kpi-grid--client"}`;
    const kpis = isAdmin
      ? [
          { label: "Total Bookings", value: bookings.length, gold: true },
          { label: "Confirmed", value: confirmed.length },
          { label: "Pending", value: pending.length },
          { label: "Completed", value: completed.length },
          { label: "Advance Received", value: formatINR(totalAdvance), gold: true },
          { label: "Balance Pending", value: formatINR(totalBalance) }
        ]
      : [
          { label: "Total Bookings", value: bookings.length, gold: true },
          { label: "Confirmed Weddings", value: confirmed.length },
          { label: "Completed", value: completed.length },
          { label: "Balance Pending", value: formatINR(totalBalance), gold: true }
        ];

    kpiGrid.innerHTML = kpis
      .map(
        (k) => `
        <div class="kpi-card ${k.gold ? "kpi-card--gold" : ""}">
          <span class="kpi-card__label">${esc(k.label)}</span>
          <span class="kpi-card__value">${esc(k.value)}</span>
        </div>`
      )
      .join("");

    /* Upcoming Confirmed Dates */
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const upcoming = confirmed
      .filter((b) => new Date(`${b.event_date}T00:00:00`) >= today)
      .sort((a, b) => String(a.event_date).localeCompare(String(b.event_date)))
      .slice(0, 4);

    if (upcoming.length) {
      upcomingPanel.hidden = false;
      upcomingCount.textContent = `${upcoming.length} next scheduled`;
      upcomingStrip.innerHTML = upcoming
        .map(
          (b) => `
          <div class="upcoming-chip">
            <span class="upcoming-chip__date">${esc(formatDate(b.event_date))}</span>
            <span class="upcoming-chip__name">${esc(b.client_name)}</span>
            <span class="upcoming-chip__meta">${esc(b.event_city)} &middot; ${esc(b.event_type)}</span>
          </div>`
        )
        .join("");
    } else {
      upcomingPanel.hidden = true;
    }

    renderBookingList();
  }

  function renderBookingList() {
    const isAdmin = currentProfile?.role === "admin";
    const q = searchInput.value.trim().toLowerCase();
    const st = statusFilter.value;
    const sort = sortSelect.value;

    const filtered = bookings
      .filter((b) => {
        if (st !== "all" && b.status !== st) return false;
        if (!q) return true;
        return [b.client_name, b.client_phone, b.event_city, b.package_name, b.event_type]
          .join(" ")
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => {
        if (sort === "date_desc") return String(b.event_date).localeCompare(String(a.event_date));
        if (sort === "created_desc") return String(b.created_at || "").localeCompare(String(a.created_at || ""));
        return String(a.event_date).localeCompare(String(b.event_date));
      });

    if (!filtered.length) {
      bookingsContainer.innerHTML = `
        <div class="empty-state">
          <h3 class="empty-state__title">${bookings.length ? "No matching bookings" : "No bookings yet"}</h3>
          <p class="empty-state__text">
            ${bookings.length
              ? "Try clearing your search or changing the status filter."
              : "Tap '+ New Booking' to reserve your wedding date with ClickAstra."}
          </p>
          <button type="button" class="btn btn--gold btn--sm" id="emptyNewBookingBtn">+ New Booking</button>
        </div>`;
      document.getElementById("emptyNewBookingBtn")?.addEventListener("click", openCreateBooking);
      return;
    }

    bookingsContainer.innerHTML = filtered
      .map((b) => {
        const price = Number(b.package_price) || 0;
        const adv = Number(b.advance_paid) || 0;
        const bal = Math.max(0, price - adv);
        const galleryHref = safeUrl(b.gallery_url);
        const waTarget = isAdmin ? normalizeWaPhone(b.client_phone) : activeStudioWa;
        const waText = isAdmin
          ? `Namaste ${b.client_name}! Update from ClickAstra regarding your ${b.event_type} on ${formatDate(b.event_date)} (${b.package_name}). Status: ${b.status.toUpperCase()}. Balance pending: ${formatINR(bal)}.`
          : `Namaste ${activeStudioName}! Following up on my booking: ${b.client_name}, ${formatDate(b.event_date)}, ${b.package_name}.`;

        return `
          <article class="booking-item">
            <div class="booking-item__top">
              <div>
                <span class="booking-item__date">${esc(formatDate(b.event_date))}</span>
                <h3 class="booking-item__title">${esc(b.client_name)}</h3>
                <p class="booking-item__sub">${esc(b.event_type)} &middot; ${esc(b.event_city)}${isAdmin ? ` &middot; ${esc(b.client_phone)}` : ""}</p>
              </div>
              <span class="status-pill status-pill--${esc(b.status)}">${esc(b.status)}</span>
            </div>

            <div class="booking-item__pkg">${esc(b.package_name)}</div>

            <div class="booking-item__grid">
              <div class="b-stat">
                <span class="b-stat__label">Package Rate</span>
                <span class="b-stat__value">${esc(price ? formatINR(price) : "Custom")}</span>
              </div>
              <div class="b-stat">
                <span class="b-stat__label">Advance Paid</span>
                <span class="b-stat__value">${esc(formatINR(adv))}</span>
              </div>
              <div class="b-stat">
                <span class="b-stat__label">Balance Due</span>
                <span class="b-stat__value b-stat__value--gold">${esc(price ? formatINR(bal) : "TBD")}</span>
              </div>
            </div>

            ${b.notes ? `<p class="booking-item__note"><strong>Notes:</strong> ${esc(b.notes)}</p>` : ""}
            ${b.admin_notes ? `<div class="booking-item__admin-note"><strong>Studio Update:</strong> ${esc(b.admin_notes)}</div>` : ""}

            <div class="booking-item__actions">
              ${isAdmin ? `<button type="button" class="btn btn--gold btn--sm" data-manage-id="${esc(b.id)}">Manage</button>` : ""}
              <button type="button" class="btn btn--ghost btn--sm" data-receipt-id="${esc(b.id)}">Receipt</button>
              ${galleryHref ? `<a href="${esc(galleryHref)}" target="_blank" rel="noopener noreferrer" class="btn btn--gold btn--sm">Open Gallery</a>` : ""}
              ${waTarget ? `<a href="https://wa.me/${esc(waTarget)}?text=${encodeURIComponent(waText)}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--sm">${isAdmin ? "WhatsApp Client" : "WhatsApp Studio"}</a>` : ""}
            </div>
          </article>`;
      })
      .join("");

    bookingsContainer.querySelectorAll("[data-manage-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = bookings.find((b) => b.id === btn.dataset.manageId);
        if (found) openEditBooking(found);
      });
    });

    bookingsContainer.querySelectorAll("[data-receipt-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = bookings.find((b) => b.id === btn.dataset.receiptId);
        if (found && window.ClickAstraReceipt) {
          window.ClickAstraReceipt.open(found, {
            isAdmin,
            studioName: activeStudioName,
            studioWa: activeStudioWa
          });
        }
      });
    });
  }

  /* ---------- Booking Create / Edit Modal ---------- */
  function updateBalancePreview() {
    const p = Number(bPrice.value) || 0;
    const a = Number(bAdvance.value) || 0;
    balancePreview.textContent = `Balance Pending: ${formatINR(Math.max(0, p - a))}`;
  }

  bPackage.addEventListener("change", () => {
    const opt = bPackage.options[bPackage.selectedIndex];
    const price = Number(opt?.dataset.price) || 0;
    if (price > 0) bPrice.value = String(price);
    updateBalancePreview();
  });
  bPrice.addEventListener("input", updateBalancePreview);
  bAdvance.addEventListener("input", updateBalancePreview);

  function openCreateBooking() {
    const isAdmin = currentProfile?.role === "admin";
    bookingFormError.hidden = true;
    editBookingId.value = "";
    bookingModalTitle.textContent = isAdmin ? "Add Wedding Booking" : "Book a New Wedding / Event";
    portalBookingForm.reset();

    document.getElementById("bName").value = isAdmin ? "" : currentProfile.full_name || "";
    document.getElementById("bPhone").value = isAdmin ? "" : currentProfile.phone || "";
    document.getElementById("bEmail").value = "";
    document.getElementById("bStatus").value = isAdmin ? "confirmed" : "pending";
    const selOpt = bPackage.options[bPackage.selectedIndex];
    const defaultPkgPrice = Number(selOpt?.dataset.price) || 0;
    document.getElementById("bPrice").value = String(defaultPkgPrice);
    document.getElementById("bAdvance").value = "0";
    document.getElementById("bGalleryUrl").value = "";
    document.getElementById("bAdminNotes").value = "";
    adminFields.hidden = !isAdmin;
    deleteBookingBtn.hidden = true;
    deleteConfirmArmed = false;
    updateBalancePreview();
    openModal(bookingModal);
  }

  function openEditBooking(b) {
    bookingFormError.hidden = true;
    editBookingId.value = b.id;
    bookingModalTitle.textContent = `Manage — ${b.client_name}`;
    document.getElementById("bName").value = b.client_name || "";
    document.getElementById("bPhone").value = b.client_phone || "";
    document.getElementById("bEmail").value = b.client_email || "";
    document.getElementById("bDate").value = b.event_date || "";
    document.getElementById("bCity").value = b.event_city || "";
    document.getElementById("bType").value = b.event_type || "Full Wedding Coverage";
    document.getElementById("bPackage").value = b.package_name || "Premium Wedding Package (₹75,000)";
    document.getElementById("bStatus").value = b.status || "pending";
    document.getElementById("bPrice").value = String(Number(b.package_price) || 0);
    document.getElementById("bAdvance").value = String(Number(b.advance_paid) || 0);
    document.getElementById("bGalleryUrl").value = b.gallery_url || "";
    document.getElementById("bAdminNotes").value = b.admin_notes || "";
    document.getElementById("bNotes").value = b.notes || "";
    adminFields.hidden = false;
    deleteBookingBtn.hidden = false;
    deleteConfirmArmed = false;
    deleteBookingBtn.classList.remove("is-confirming");
    deleteBookingBtn.textContent = "Delete Booking";
    updateBalancePreview();
    openModal(bookingModal);
  }

  document.getElementById("newBookingBtn").addEventListener("click", openCreateBooking);

  portalBookingForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    bookingFormError.hidden = true;
    const isAdmin = currentProfile?.role === "admin";
    const id = editBookingId.value;

    const client_name = document.getElementById("bName").value.trim();
    const client_phone = document.getElementById("bPhone").value.replace(/[^\d+]/g, "").trim();
    const event_date = document.getElementById("bDate").value;
    const event_city = document.getElementById("bCity").value.trim();
    const event_type = document.getElementById("bType").value;
    const package_name = bPackage.value;
    const notes = document.getElementById("bNotes").value.trim();
    const selectedPrice = Number(bPackage.options[bPackage.selectedIndex]?.dataset.price) || 0;

    if (!client_name) {
      bookingFormError.textContent = "Please enter the client name.";
      bookingFormError.hidden = false;
      return;
    }
    if (client_phone.replace(/\D/g, "").length < 10) {
      bookingFormError.textContent = "Please enter a valid 10-digit mobile number.";
      bookingFormError.hidden = false;
      return;
    }
    if (!event_date || !event_city) {
      bookingFormError.textContent = "Please choose an event date and enter city / venue.";
      bookingFormError.hidden = false;
      return;
    }

    const payload = {
      client_name,
      client_phone,
      event_date,
      event_city,
      event_type,
      package_name,
      notes
    };

    if (isAdmin) {
      const rawGallery = document.getElementById("bGalleryUrl").value.trim();
      if (rawGallery && !safeUrl(rawGallery)) {
        bookingFormError.textContent = "Gallery link must start with https:// or http://";
        bookingFormError.hidden = false;
        return;
      }
      payload.client_email = document.getElementById("bEmail").value.trim();
      payload.status = document.getElementById("bStatus").value;
      payload.package_price = Math.max(0, Number(bPrice.value) || 0);
      payload.advance_paid = Math.max(0, Number(bAdvance.value) || 0);
      payload.gallery_url = rawGallery;
      payload.admin_notes = document.getElementById("bAdminNotes").value.trim();
    } else {
      payload.user_id = currentUser.id;
      payload.client_email = currentProfile.email || "";
      payload.package_price = selectedPrice;
      payload.advance_paid = 0;
      payload.status = "pending";
      if (targetStudio?.id) payload.studio_id = targetStudio.id;
    }

    try {
      if (id && isAdmin) {
        await api.updateBooking(id, payload);
        showToast("Booking updated.");
      } else {
        await api.createBooking(payload);
        showToast(isAdmin ? "Booking added!" : "Booking request saved!");
      }
      closeModal(bookingModal);
      await refreshBookings();
    } catch (err) {
      bookingFormError.textContent = err.message || "Could not save booking.";
      bookingFormError.hidden = false;
    }
  });

  deleteBookingBtn.addEventListener("click", async () => {
    const id = editBookingId.value;
    if (!id) return;
    if (!deleteConfirmArmed) {
      deleteConfirmArmed = true;
      deleteBookingBtn.classList.add("is-confirming");
      deleteBookingBtn.textContent = "Click Again to Confirm Delete";
      return;
    }
    try {
      await api.deleteBooking(id);
      closeModal(bookingModal);
      showToast("Booking deleted.");
      await refreshBookings();
    } catch (err) {
      bookingFormError.textContent = err.message || "Could not delete booking.";
      bookingFormError.hidden = false;
    }
  });

  /* ---------- Instagram Profile Modals, Settings & Profile Type Switch ---------- */
  function openEditProfileModal() {
    if (!currentProfile) return;
    profileError.hidden = true;
    draftAvatarDataUrl = currentProfile.avatar_url || "";
    const fullName = currentProfile.full_name || "";
    document.getElementById("pEmail").value = currentProfile.email || "";
    document.getElementById("pName").value = fullName;
    document.getElementById("pUsername").value = currentProfile.username || makeHandle(fullName, currentProfile.email);
    document.getElementById("pPronouns").value = currentProfile.pronouns || "";
    document.getElementById("pBio").value = currentProfile.bio || "";
    document.getElementById("pCity").value = currentProfile.city || "";
    document.getElementById("pGender").value = currentProfile.gender || "Prefer not to say";
    document.getElementById("pPhone").value = currentProfile.phone || "";
    const pRemove = document.getElementById("pRemoveAvatarBtn");
    if (pRemove) pRemove.hidden = !draftAvatarDataUrl;
    paintAvatarContainer(document.getElementById("editAvatarPreviewBox"), draftAvatarDataUrl, fullName, "igp-avatar-initials");
    openModal(profileModal);
  }

  function renderProfileTypeModal() {
    const proOn = Boolean(featureFlags.professionalStudioEnabled);
    const curType = proOn && currentProfile?.profile_type === "professional" ? "professional" : "personal";
    const personalBadge = document.getElementById("ptPersonalBadge");
    const switchPersonalBtn = document.getElementById("switchToPersonalBtn");
    const proBadge = document.getElementById("ptProBadge");
    const switchProBtn = document.getElementById("switchToProBtn");
    const proDesc = document.getElementById("ptProDesc");
    const infoEl = document.getElementById("ptStatusInfo");
    if (infoEl) infoEl.hidden = true;

    if (personalBadge && switchPersonalBtn) {
      personalBadge.textContent = curType === "personal" ? "Active" : "Client Mode";
      personalBadge.className = `status-pill ${curType === "personal" ? "status-pill--confirmed" : "status-pill--pending"}`;
      switchPersonalBtn.hidden = curType === "personal";
    }
    if (proBadge && switchProBtn && proDesc) {
      if (!proOn) {
        proBadge.textContent = "Admin Locked";
        proBadge.className = "status-pill status-pill--cancelled";
        proDesc.textContent = "Studio Business profiles abhi ClickAstra Admin ne sabke liye OFF rakhe hain. Jab Admin panel se ON karenge tab aap yahan se switch kar sakenge.";
        switchProBtn.disabled = true;
        switchProBtn.textContent = "Coming Soon (Admin Controlled)";
      } else {
        proBadge.textContent = curType === "professional" ? "Active" : "Available";
        proBadge.className = `status-pill ${curType === "professional" ? "status-pill--confirmed" : "status-pill--pending"}`;
        proDesc.textContent = "Switch to Professional Studio mode to showcase studio credentials alongside your bookings.";
        switchProBtn.disabled = false;
        switchProBtn.hidden = curType === "professional";
        switchProBtn.textContent = "Switch to Professional Studio";
      }
    }
  }

  async function openProfileTypeModal() {
    if (api.getFeatureFlags) {
      featureFlags = await api.getFeatureFlags();
    }
    renderProfileTypeModal();
    openModal(profileTypeModal);
  }

  document.getElementById("editProfileBtn")?.addEventListener("click", openEditProfileModal);
  document.getElementById("igProfileAvatarBtn")?.addEventListener("click", openEditProfileModal);
  document.getElementById("newBookingBtnTop")?.addEventListener("click", openCreateBooking);

  function applyDeepLinkRoute() {
    const h = (window.location.hash || "").toLowerCase();
    const act = (params.get("action") || "").toLowerCase();
    if (act === "book") {
      openCreateBooking();
    } else if (h === "#bookings") {
      switchIgTab("bookings");
      window.setTimeout(() => document.getElementById("igPaneBookings")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    } else if (h === "#galleries") {
      switchIgTab("galleries");
    } else if (h === "#card") {
      switchIgTab("account");
    } else if (h === "#edit-profile") {
      openEditProfileModal();
    } else if (h === "#settings") {
      if (settingsModal) openModal(settingsModal);
    } else if (h === "#profile-type") {
      openProfileTypeModal();
    }
  }

  window.ClickAstraPortal = {
    openBookings: () => {
      switchIgTab("bookings");
      document.getElementById("igPaneBookings")?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    openGalleries: () => {
      switchIgTab("galleries");
      document.getElementById("igPaneGalleries")?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    openCard: () => {
      switchIgTab("account");
      document.getElementById("igPaneAccount")?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    openNewBooking: openCreateBooking,
    openEditProfile: openEditProfileModal,
    openSettings: () => { if (settingsModal) openModal(settingsModal); },
    openProfileType: openProfileTypeModal,
    scrollTop: () => {
      switchIgTab("bookings");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  document.querySelectorAll("[data-ig-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchIgTab(btn.dataset.igTab));
  });

  document.getElementById("openSettingsBtn")?.addEventListener("click", () => {
    if (settingsModal) openModal(settingsModal);
  });
  document.getElementById("igTopHandleBtn")?.addEventListener("click", () => {
    if (settingsModal) openModal(settingsModal);
  });
  document.getElementById("settingsEditProfileBtn")?.addEventListener("click", () => {
    closeModal(settingsModal);
    openEditProfileModal();
  });
  document.getElementById("settingsProfileTypeBtn")?.addEventListener("click", () => {
    closeModal(settingsModal);
    openProfileTypeModal();
  });
  document.getElementById("openProfileTypeFromEditBtn")?.addEventListener("click", () => {
    closeModal(profileModal);
    openProfileTypeModal();
  });

  document.getElementById("shareProfileBtn")?.addEventListener("click", async () => {
    const handle = makeHandle(currentProfile?.username || currentProfile?.full_name, currentProfile?.email);
    const shareUrl = `${window.location.origin}/?member=${encodeURIComponent(handle)}`;
    const shareText = `${currentProfile?.full_name || "My"} ClickAstra Wedding Diary (@${handle})`;
    try {
      if (navigator.share) {
        await navigator.share({ title: shareText, text: shareText, url: shareUrl });
        return;
      }
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
        showToast("Profile link copied!");
        return;
      }
    } catch { /* ignore cancel */ }
    showToast(`Profile handle: @${handle}`);
  });

  document.getElementById("pAvatarFile")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    profileError.hidden = true;
    const saveBtn = document.getElementById("saveProfileBtn");
    if (saveBtn) saveBtn.disabled = true;
    try {
      const url = api.uploadProfileAvatar
        ? await api.uploadProfileAvatar(currentProfile.id, file)
        : (await compressAvatarFile(file, 160, 0.72)).dataUrl;
      draftAvatarDataUrl = url;
      document.getElementById("pRemoveAvatarBtn").hidden = false;
      paintAvatarContainer(document.getElementById("editAvatarPreviewBox"), url, document.getElementById("pName").value || currentProfile.full_name, "igp-avatar-initials");
      showToast("Photo ready — click Save Profile!");
    } catch (err) {
      profileError.textContent = err?.message || "Could not process photo.";
      profileError.hidden = false;
    } finally {
      if (saveBtn) saveBtn.disabled = false;
      e.target.value = "";
    }
  });

  document.getElementById("pRemoveAvatarBtn")?.addEventListener("click", () => {
    draftAvatarDataUrl = "";
    document.getElementById("pRemoveAvatarBtn").hidden = true;
    paintAvatarContainer(document.getElementById("editAvatarPreviewBox"), "", document.getElementById("pName").value || currentProfile.full_name, "igp-avatar-initials");
  });

  profileForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    profileError.hidden = true;
    const fullName = document.getElementById("pName").value.trim();
    const phone = document.getElementById("pPhone").value.replace(/[^\d+]/g, "").trim();
    const username = makeHandle(document.getElementById("pUsername").value.trim() || fullName, currentProfile.email);
    const bio = document.getElementById("pBio").value.trim();
    const pronouns = document.getElementById("pPronouns").value.trim();
    const city = document.getElementById("pCity").value.trim();
    const gender = document.getElementById("pGender").value;
    if (!fullName) {
      profileError.textContent = "Please enter your name.";
      profileError.hidden = false;
      return;
    }
    try {
      currentProfile = await api.updateProfile({
        id: currentProfile.id,
        fullName,
        phone,
        username,
        bio,
        pronouns,
        gender,
        city,
        avatarUrl: draftAvatarDataUrl,
        profileType: currentProfile.profile_type || "personal"
      });
      renderProfileHeader();
      if (activeIgTab === "account") renderAccountCardTab();
      closeModal(profileModal);
      showToast("Profile updated!");
    } catch (err) {
      profileError.textContent = err.message || "Could not update profile.";
      profileError.hidden = false;
    }
  });

  async function applyProfileTypeSwitch(nextType) {
    const infoEl = document.getElementById("ptStatusInfo");
    if (nextType === "professional" && !featureFlags.professionalStudioEnabled) {
      if (infoEl) {
        infoEl.textContent = "Professional Studio switch abhi ClickAstra Admin ne OFF rakha hua hai.";
        infoEl.hidden = false;
      }
      return;
    }
    try {
      currentProfile = await api.updateProfile({
        id: currentProfile.id,
        fullName: currentProfile.full_name,
        phone: currentProfile.phone || "",
        username: currentProfile.username || makeHandle(currentProfile.full_name, currentProfile.email),
        bio: currentProfile.bio || "",
        pronouns: currentProfile.pronouns || "",
        gender: currentProfile.gender || "Prefer not to say",
        city: currentProfile.city || "",
        avatarUrl: currentProfile.avatar_url || "",
        profileType: nextType
      });
      renderProfileHeader();
      renderProfileTypeModal();
      showToast(nextType === "professional" ? "Switched to Professional Studio profile!" : "Switched to Personal profile.");
    } catch (err) {
      if (infoEl) {
        infoEl.textContent = err?.message || "Could not switch profile type.";
        infoEl.hidden = false;
      }
    }
  }

  document.getElementById("switchToPersonalBtn")?.addEventListener("click", () => applyProfileTypeSwitch("personal"));
  document.getElementById("switchToProBtn")?.addEventListener("click", () => applyProfileTypeSwitch("professional"));

  document.getElementById("settingsAddAccountBtn")?.addEventListener("click", async () => {
    closeModal(settingsModal);
    await api.signOut();
    currentUser = null;
    currentProfile = null;
    bookings = [];
    showAuth();
    showToast("Sign in or create another account.");
  });

  document.getElementById("settingsLogoutBtn")?.addEventListener("click", async () => {
    closeModal(settingsModal);
    await api.signOut();
    currentUser = null;
    currentProfile = null;
    bookings = [];
    showAuth();
    showToast("Signed out.");
  });

  /* ---------- CSV Export (Admin) ---------- */
  exportCsvBtn.addEventListener("click", () => {
    const headers = [
      "Event Date",
      "Client Name",
      "Phone",
      "Email",
      "City",
      "Event Type",
      "Package",
      "Rate (INR)",
      "Advance Paid (INR)",
      "Balance Due (INR)",
      "Status",
      "Notes",
      "Studio Update",
      "Gallery Link"
    ];
    const rows = bookings.map((b) => {
      const price = Number(b.package_price) || 0;
      const adv = Number(b.advance_paid) || 0;
      return [
        b.event_date,
        b.client_name,
        b.client_phone,
        b.client_email,
        b.event_city,
        b.event_type,
        b.package_name,
        price,
        adv,
        Math.max(0, price - adv),
        b.status,
        b.notes,
        b.admin_notes,
        b.gallery_url
      ].map(csvCell).join(",");
    });
    const csv = [headers.map(csvCell).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `clickastra-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("CSV diary downloaded.");
  });

  /* ---------- Search / Filter / Sort ---------- */
  searchInput.addEventListener("input", renderBookingList);
  statusFilter.addEventListener("change", renderBookingList);
  sortSelect.addEventListener("change", renderBookingList);

  /* ---------- Auth Form Handlers (Password + Forgot Password + Email OTP + Verification + Google OAuth) ---------- */
  let pendingLoginOtp = null;
  let pendingSignupData = null;

  signInForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.hidden = true;
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    if (!email || !password) {
      loginError.textContent = "Please enter Email ID / Mobile Number and password.";
      loginError.hidden = false;
      return;
    }
    try {
      const session = await api.signIn({ email, password });
      await showDashboard(session);
    } catch (err) {
      loginError.textContent = err.message || "Sign in failed.";
      loginError.hidden = false;
    }
  });

  document.getElementById("openForgotPassBtn")?.addEventListener("click", () => openForgotPasswordFlow(false));
  document.getElementById("backFromForgotBtn")?.addEventListener("click", () => {
    recoveryFlowActive = false;
    recoveryAuthenticated = false;
    setSignInMode("password");
  });
  document.getElementById("changeForgotEmailBtn")?.addEventListener("click", () => openForgotPasswordFlow(false));

  forgotPasswordForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("forgotSendErr");
    const sendBtn = document.getElementById("sendResetOtpBtn");
    if (errEl) errEl.hidden = true;
    const email = document.getElementById("forgotEmail").value.trim();
    if (!email || !email.includes("@")) {
      if (errEl) { errEl.textContent = "Please enter your registered Email ID."; errEl.hidden = false; }
      return;
    }
    if (!api.sendPasswordResetOtp) {
      if (errEl) { errEl.textContent = "Password reset requires Supabase Cloud connection."; errEl.hidden = false; }
      return;
    }
    if (sendBtn) sendBtn.disabled = true;
    try {
      pendingForgotEmail = await api.sendPasswordResetOtp(email);
      recoveryAuthenticated = false;
      document.getElementById("forgotStepEmail").hidden = true;
      document.getElementById("forgotStepReset").hidden = false;
      document.getElementById("forgotOtpFieldWrap").hidden = false;
      document.getElementById("forgotResendActions").hidden = false;
      document.getElementById("forgotSentInfo").textContent =
        `Reset OTP & link sent to ${pendingForgotEmail}. Enter the 6-digit code from email (or tap the Reset Password link inside that email).`;
      document.getElementById("forgotOtpCode")?.focus();
    } catch (err) {
      if (errEl) { errEl.textContent = err?.message || "Could not send password reset email."; errEl.hidden = false; }
    } finally {
      if (sendBtn) sendBtn.disabled = false;
    }
  });

  document.getElementById("resendResetOtpBtn")?.addEventListener("click", async () => {
    if (!pendingForgotEmail || !api.sendPasswordResetOtp) return;
    try {
      await api.sendPasswordResetOtp(pendingForgotEmail);
      showToast(`Reset email re-sent to ${pendingForgotEmail}`);
    } catch (err) {
      const errEl = document.getElementById("forgotErr");
      if (errEl) { errEl.textContent = err?.message || "Could not resend reset email."; errEl.hidden = false; }
    }
  });

  document.getElementById("completeResetPassBtn")?.addEventListener("click", async () => {
    const errEl = document.getElementById("forgotErr");
    const btn = document.getElementById("completeResetPassBtn");
    if (errEl) errEl.hidden = true;

    const token = document.getElementById("forgotOtpCode").value.trim();
    const newPass = document.getElementById("forgotNewPass").value;
    const confirmPass = document.getElementById("forgotConfirmPass").value;

    if (!recoveryAuthenticated && token.length < 6) {
      errEl.textContent = "Enter the 6-digit OTP code from your email (or click the Reset link inside the email).";
      errEl.hidden = false;
      return;
    }
    if (newPass.length < 6) {
      errEl.textContent = "New password must be at least 6 characters long.";
      errEl.hidden = false;
      return;
    }
    if (newPass !== confirmPass) {
      errEl.textContent = "Passwords do not match. Re-enter the same new password.";
      errEl.hidden = false;
      return;
    }

    if (btn) btn.disabled = true;
    try {
      if (!recoveryAuthenticated) {
        await api.verifyPasswordResetOtp({ email: pendingForgotEmail, token });
        recoveryAuthenticated = true;
        document.getElementById("forgotOtpFieldWrap").hidden = true;
      }
      const session = await api.updateUserPassword(newPass);
      recoveryFlowActive = false;
      recoveryAuthenticated = false;
      showToast("New password saved! Welcome back.");
      if (session?.user) {
        await showDashboard(session);
      } else {
        setSignInMode("password");
      }
    } catch (err) {
      errEl.textContent = err?.message || "Invalid/expired OTP or could not update password.";
      errEl.hidden = false;
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  otpLoginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("otpLoginErr");
    const infoEl = document.getElementById("otpLoginInfo");
    const verifyWrap = document.getElementById("otpVerifyWrap");
    const stepSend = document.getElementById("otpStepSend");
    const sentText = document.getElementById("otpSentToText");
    if (errEl) errEl.hidden = true;
    if (infoEl) infoEl.hidden = true;

    const ident = document.getElementById("otpIdent").value.trim();
    if (!ident) {
      if (errEl) { errEl.textContent = "Please enter your Email ID."; errEl.hidden = false; }
      return;
    }
    if (!api.sendLoginOtp) {
      if (errEl) { errEl.textContent = "Live OTP login requires Supabase Cloud sync."; errEl.hidden = false; }
      return;
    }

    const sendBtn = document.getElementById("sendLoginOtpBtn");
    if (sendBtn) sendBtn.disabled = true;
    try {
      pendingLoginOtp = await api.sendLoginOtp(ident);
      if (stepSend) stepSend.hidden = true;
      if (verifyWrap) verifyWrap.hidden = false;
      if (sentText) {
        sentText.textContent = `6-digit OTP code & login link sent to ${pendingLoginOtp.target}. Check inbox/spam.`;
      }
      document.getElementById("loginOtpCode")?.focus();
    } catch (err) {
      if (errEl) {
        errEl.textContent = err?.message || "Could not send Email OTP.";
        errEl.hidden = false;
      }
    } finally {
      if (sendBtn) sendBtn.disabled = false;
    }
  });

  document.getElementById("verifyLoginOtpBtn")?.addEventListener("click", async () => {
    const errEl = document.getElementById("otpVerifyErr");
    if (errEl) errEl.hidden = true;
    const token = document.getElementById("loginOtpCode").value.trim();
    if (!pendingLoginOtp || token.length < 6) {
      if (errEl) { errEl.textContent = "Please enter the 6-digit OTP code."; errEl.hidden = false; }
      return;
    }
    try {
      const session = await api.verifyLoginOtp({ ...pendingLoginOtp, token });
      showToast("Email OTP Verified! Welcome back.");
      await showDashboard(session);
    } catch (err) {
      if (errEl) { errEl.textContent = err?.message || "Invalid or expired OTP."; errEl.hidden = false; }
    }
  });

  document.getElementById("resendLoginOtpBtn")?.addEventListener("click", async () => {
    if (!pendingLoginOtp || !api.sendLoginOtp) return;
    try {
      await api.sendLoginOtp(pendingLoginOtp.target);
      showToast(`Email OTP re-sent to ${pendingLoginOtp.target}`);
    } catch (err) {
      const errEl = document.getElementById("otpVerifyErr");
      if (errEl) { errEl.textContent = err?.message || "Could not resend OTP."; errEl.hidden = false; }
    }
  });

  document.getElementById("changeOtpIdentBtn")?.addEventListener("click", () => {
    document.getElementById("otpVerifyWrap").hidden = true;
    document.getElementById("otpStepSend").hidden = false;
    document.getElementById("otpVerifyErr").hidden = true;
  });

  document.getElementById("googleAuthBtn")?.addEventListener("click", async () => {
    const infoEl = document.getElementById("authOAuthInfo");
    if (infoEl) infoEl.hidden = true;
    try {
      await api.signInWithGoogle();
    } catch (err) {
      if (infoEl) {
        infoEl.textContent = err?.message === "GOOGLE_NOT_ENABLED"
          ? "Google login abhi Supabase me OFF hai. Tab tak upar Email OTP ya Password se login/account banayein."
          : (err?.message || "Could not launch Google login.");
        infoEl.hidden = false;
      }
    }
  });

  function openSignupVerification(data) {
    pendingSignupData = data;
    if (signInPane) signInPane.hidden = true;
    if (signUpForm) signUpForm.hidden = true;
    if (verifyAccountBox) verifyAccountBox.hidden = false;

    document.getElementById("verifyBoxSub").textContent =
      `Account created for ${data.email} (WhatsApp ${data.phone} saved). Enter the 6-digit code from your email or tap the confirmation link in inbox.`;

    const eBadge = document.getElementById("verifyEmailBadge");
    const eCtrl = document.getElementById("verifyEmailControls");
    eBadge.textContent = "Pending";
    eBadge.className = "status-pill status-pill--pending";
    eCtrl.hidden = false;
    document.getElementById("verifyContinueBtn").hidden = true;
  }

  document.getElementById("verifyEmailOtpBtn")?.addEventListener("click", async () => {
    const errEl = document.getElementById("verifyEmailErr");
    errEl.hidden = true;
    const token = document.getElementById("verifyEmailOtpCode").value.trim();
    if (!pendingSignupData?.email || token.length < 6) {
      errEl.textContent = "Enter the 6-digit code sent to your email.";
      errEl.hidden = false;
      return;
    }
    try {
      const session = await api.verifySignupEmailOtp({ email: pendingSignupData.email, token });
      pendingSignupData.session = session;
      const eBadge = document.getElementById("verifyEmailBadge");
      eBadge.textContent = "Verified ✓";
      eBadge.className = "status-pill status-pill--confirmed";
      document.getElementById("verifyEmailControls").hidden = true;
      document.getElementById("verifyContinueBtn").hidden = false;
      showToast("Email verified! Welcome to ClickAstra.");
    } catch (err) {
      errEl.textContent = err?.message || "Invalid email code.";
      errEl.hidden = false;
    }
  });

  document.getElementById("resendSignupEmailBtn")?.addEventListener("click", async () => {
    if (!pendingSignupData?.email || !api.resendSignupEmail) return;
    try {
      await api.resendSignupEmail({ email: pendingSignupData.email });
      showToast("Verification email re-sent!");
    } catch (err) {
      const errEl = document.getElementById("verifyEmailErr");
      errEl.textContent = err?.message || "Could not resend email.";
      errEl.hidden = false;
    }
  });

  document.getElementById("verifyContinueBtn")?.addEventListener("click", async () => {
    const sess = pendingSignupData?.session || (await api.getSession());
    if (sess) await showDashboard(sess);
    else switchAuthTab("signin");
  });

  document.getElementById("backToAuthBtn")?.addEventListener("click", () => switchAuthTab("signin"));

  signUpForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    regError.hidden = true;
    regSuccess.hidden = true;
    const fullName = document.getElementById("regName").value.trim();
    const phone = document.getElementById("regPhone").value.replace(/[^\d+]/g, "").trim();
    const email = document.getElementById("regEmail").value.trim();
    const password = document.getElementById("regPassword").value;

    if (!fullName) {
      regError.textContent = "Please enter your full name.";
      regError.hidden = false;
      return;
    }
    if (phone.replace(/\D/g, "").length < 10) {
      regError.textContent = "Please enter a valid 10-digit WhatsApp/mobile number.";
      regError.hidden = false;
      return;
    }
    if (!email || !email.includes("@")) {
      regError.textContent = "Please enter a valid email address.";
      regError.hidden = false;
      return;
    }
    if (password.length < 6) {
      regError.textContent = "Password must be at least 6 characters long.";
      regError.hidden = false;
      return;
    }

    try {
      const result = await api.signUp({ fullName, phone, email, password });
      if (result.needsVerification && verifyAccountBox) {
        openSignupVerification({ email, phone: result.phone || phone, fullName });
        return;
      }
      if (result.needsVerification) {
        regSuccess.textContent = "Account created! Check your email inbox to confirm your address, then sign in.";
        regSuccess.hidden = false;
        signUpForm.reset();
        return;
      }
      showToast("Welcome to ClickAstra!");
      await showDashboard(result);
    } catch (err) {
      regError.textContent = err.message || "Could not create account.";
      regError.hidden = false;
    }
  });

  demoAdminBtn?.addEventListener("click", async () => {
    if (!api.isDemo || !api.signInDemoAdmin) return;
    const session = await api.signInDemoAdmin();
    await showDashboard(session);
  });

  signOutBtn.addEventListener("click", async () => {
    await api.signOut();
    currentUser = null;
    currentProfile = null;
    bookings = [];
    showAuth();
    showToast("Signed out.");
  });

  /* ---------- Studio Branding & Live Packages (Preserves Main ClickAstra Website Logo) ---------- */
  function applyStudioBranding(studio, pkgs) {
    if (studio) {
      targetStudio = studio;
      if (studio.slug !== "clickastra") {
        activeStudioName = studio.studio_name;
        const wa = normalizeWaPhone(studio.phone);
        if (wa) activeStudioWa = wa;
        document.title = `${studio.studio_name} — Client Booking Portal`;

        const authTitle = document.querySelector(".auth-title");
        const authDesc = document.querySelector(".auth-desc");
        const perks = document.querySelector(".auth-perks");
        const regBtn = document.getElementById("regSubmitBtn");
        const intro = document.querySelector(".auth-intro");

        const logo = safeLogoSrc(studio.logo_url);
        const initials = esc((studio.studio_name || "ST").trim().slice(0, 2).toUpperCase());
        if (intro && !document.getElementById("partnerStudioBanner")) {
          const badge = document.createElement("div");
          badge.id = "partnerStudioBanner";
          badge.className = "studio-co-brand";
          badge.innerHTML = `
            <span class="studio-logo-preview" style="width:44px;height:44px;flex-shrink:0;">
              ${logo ? `<img src="${esc(logo)}" alt="${esc(studio.studio_name)} logo" />` : `<span class="studio-logo-preview__mono">${initials}</span>`}
            </span>
            <div>
              <strong style="display:block;font-size:0.96rem;color:#f6f1e7;">${esc(studio.studio_name)}</strong>
              <span style="font-size:0.74rem;color:#d6b16a;">${esc(studio.city || "Partner Photography Studio")}</span>
            </div>`;
          intro.insertBefore(badge, authTitle || intro.firstChild);
        }

        if (authTitle) authTitle.innerHTML = `Book With <em>${esc(studio.studio_name)}</em>`;
        if (authDesc) authDesc.textContent = `Create your client account to book events with ${studio.studio_name}${studio.city ? ` (${studio.city})` : ""}, track advance payments, and receive your delivered photo/video gallery links.`;
        if (perks && studio.phone) {
          const items = perks.querySelectorAll("li");
          if (items[2]) items[2].textContent = `Direct WhatsApp support with ${studio.studio_name} (+${activeStudioWa})`;
        }
        if (regBtn) regBtn.textContent = `Create Account & Book`;
      }
    }
    if (Array.isArray(pkgs) && pkgs.length && bPackage) {
      const isDj = (p) => /^dj\b|^music\b|\bdj\s*&\s*music\b|\bdj booking\b/i.test(String(p?.functions_text || "")) || /^(dj & music|dj package)$/i.test(String(p?.badge || "").trim());
      const opts = pkgs
        .map((p) => {
          const dj = isDj(p);
          const labelVal = dj ? `${p.name} DJ Package (${formatINR(p.price)})` : `${p.name} Wedding Package (${formatINR(p.price)})`;
          return `<option value="${esc(labelVal)}" data-price="${esc(p.price)}"${p.is_featured && !dj ? " selected" : ""}>${dj ? "DJ: " : ""}${esc(p.name)} — ${esc(formatINR(p.price))}</option>`;
        })
        .join("") +
        `<option value="DJ & Music Booking" data-price="0">DJ & Music Booking</option>` +
        `<option value="Custom / Pre-Wedding Package" data-price="0">Custom / Pre-Wedding Quote</option>`;
      bPackage.innerHTML = opts;
    } else if (studio && studio.slug !== "clickastra" && bPackage) {
      bPackage.innerHTML = `<option value="Custom Wedding / Event Package" data-price="0" selected>Custom Wedding / Event Quote</option>`;
    }
  }

  /* ---------- Boot (Supports Password, Forgot Password, Email OTP & Google OAuth Return) ---------- */
  (async () => {
    try {
      const hashParams = new URLSearchParams((window.location.hash || "").replace(/^#/, ""));
      if (hashParams.get("type") === "recovery" || params.get("type") === "recovery") {
        recoveryFlowActive = true;
      }
      const oauthErr = params.get("error_description") || hashParams.get("error_description");
      if (oauthErr) {
        const infoEl = document.getElementById("authOAuthInfo");
        if (infoEl) {
          infoEl.textContent = oauthErr;
          infoEl.hidden = false;
        }
      }

      if (!api.isDemo && api.loadStudioContext) {
        const ctx = await api.loadStudioContext(requestedStudioSlug);
        applyStudioBranding(ctx.studio, ctx.packages);
        if (ctx.slugNotFound && requestedStudioSlug && requestedStudioSlug !== "clickastra") {
          showToast("Studio link not active or Pro plan required — showing ClickAstra.");
        }
      }

      if (!api.isDemo && api.client?.auth?.onAuthStateChange) {
        api.client.auth.onAuthStateChange((event, sess) => {
          if (event === "PASSWORD_RECOVERY") {
            showAuth();
            openForgotPasswordFlow(true);
            return;
          }
          if ((event === "SIGNED_IN" || event === "USER_UPDATED") && sess?.user && !currentUser && !recoveryFlowActive) {
            window.setTimeout(async () => {
              const hydrated = await api.getSession();
              if (hydrated && !recoveryFlowActive) await showDashboard(hydrated);
            }, 60);
          }
        });
      }

      const session = await api.getSession();
      if (recoveryFlowActive) {
        showAuth();
        openForgotPasswordFlow(true);
      } else if (session) {
        await showDashboard(session);
        applyDeepLinkRoute();
      } else {
        showAuth();
      }
    } catch {
      showAuth();
    }
  })();
})();
