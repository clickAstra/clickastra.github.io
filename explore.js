/* ==========================================================================
   ClickAstra Studio Network (explore.html)
   Full Instagram-Style Social & Wedding Studio Booking Platform:
   - Global Live Search (Studios, @handles, Cities, Wedding Categories)
   - Horizontal Stories Ring + Fullscreen Story Viewer with Auto Progress
   - Vertical Feed + Double-Tap Heart Burst + Like + Comment + Save + Share
   - Follow / Unfollow Studios + Public Studio Profiles + Packages + Booking
   - Strict Auth Gate: Browse freely; Follow/Like/Comment/Save require Login
   ========================================================================== */

(() => {
  const CFG = window.CLICKASTRA_CONFIG || {};
  const sb = window.supabase?.createClient && CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY
    ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY)
    : null;

  const STUDIO_LOCAL_KEY = "clickastra_studio_saas_local_v1";
  const STUDIO_POSTS_KEY = "clickastra_studio_posts_v1";
  const STUDIO_STORIES_KEY = "clickastra_studio_stories_v1";
  const STUDIO_META_KEY = "clickastra_studio_meta_v1";
  const PORTAL_USERS_KEY = "clickastra_local_users_v1";
  const PORTAL_SESSION_KEY = "clickastra_local_session_v1";
  const SOCIAL_KEY = "clickastra_social_state_v1";

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const inr = (n) => "₹" + new Intl.NumberFormat("en-IN").format(Number(n) || 0);
  const waPhone = (raw) => {
    const d = String(raw || "").replace(/\D/g, "");
    return !d ? "" : d.length === 10 ? `91${d}` : d;
  };
  const safeImg = (raw) => {
    const s = String(raw || "").trim();
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s)) return s;
    if (s.startsWith("./assets/") || s.startsWith("assets/")) return s;
    try {
      const u = new URL(s);
      return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
    } catch { return ""; }
  };

  async function hashPw(pw, salt) {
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

  function toast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    window.setTimeout(() => el.classList.remove("is-visible"), 2600);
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
  }
  document.querySelectorAll("[data-close-emodal]").forEach((el) => {
    el.addEventListener("click", () => closeModal(el.dataset.closeEmodal));
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModal("expPostModal");
      closeModal("expAuthModal");
      closeStoryViewer();
    }
  });

  /* ---------- Core Flagship Studio & Showcase Seed (100% Real ClickAstra Assets) ---------- */
  const CLICKASTRA_SEED = {
    id: "clickastra_flagship",
    slug: "clickastra",
    studio_name: "ClickAstra Studio & Films",
    owner_name: "Hariom Shakhya",
    city: "Rath, Hamirpur, UP",
    phone: "7651841247",
    email: "hariomshakya9936@gmail.com",
    logo_url: "./assets/logo.jpg",
    bio: "Luxury Wedding Photography & 4K Cinema · Captured & graded end-to-end across Bundelkhand & Pan-India. Official packages ₹35k–₹1.2L.",
    plan: "pro",
    sub_status: "active",
    is_pro: true
  };

  const CLICKASTRA_OFFICIAL_PKGS = [
    { name: "Basic", price: 35000, functions_text: "Haldi · Mehndi · Wedding · Drone · 30 Sheet Album" },
    { name: "Standard", price: 60000, functions_text: "Candid + Cinema · Drone · 20×30 Frame" },
    { name: "Premium", price: 75000, functions_text: "Most Popular · 4K Film · 2 Reels · 45 Sheet Luxury Album" },
    { name: "Elite", price: 95000, functions_text: "Flagship · LED Wall + Crane · 3 Reels · Invite Video" },
    { name: "Super Elite", price: 120000, functions_text: "Grand Cinema · 5 Reels · 60 Sheet Album · All Gifts" }
  ];

  const SEED_POSTS = [
    {
      id: "ca_post_1",
      studio_id: "clickastra_flagship",
      image_url: "./assets/kanyadaan-ritual.jpg",
      caption: "Sacred Kanyadaan bathed in diya glow & vermilion warmth — captured silently on f/1.4 primes without harsh studio flash.",
      category: "Wedding",
      location: "Rath, Hamirpur",
      created_at: "2026-12-30T18:00:00Z"
    },
    {
      id: "ca_post_2",
      studio_id: "clickastra_flagship",
      image_url: "./assets/hero-wedding.jpg",
      caption: "Golden-hour sandstone arches in Bundelkhand — planned to the exact minute for an effortless royal pre-wedding frame.",
      category: "Pre-Wedding",
      location: "Orchha Heritage",
      created_at: "2026-12-29T16:30:00Z"
    },
    {
      id: "ca_post_3",
      studio_id: "clickastra_flagship",
      image_url: "./assets/haldi-moment.jpg",
      caption: "Flying marigold petals, turmeric laughter & pure family chaos — our favourite kind of morning Haldi story.",
      category: "Haldi & Mehndi",
      location: "Hamirpur, UP",
      created_at: "2026-12-28T11:20:00Z"
    },
    {
      id: "ca_post_4",
      studio_id: "clickastra_flagship",
      image_url: "./assets/bridal-mirror.jpg",
      caption: "Editorial mirror reflection before stepping toward the mandap — champagne gold tones tuned in-house.",
      category: "Bridal",
      location: "Rath, Hamirpur",
      created_at: "2026-12-27T14:00:00Z"
    },
    {
      id: "ca_post_5",
      studio_id: "clickastra_flagship",
      image_url: "./assets/pheras-flame.jpg",
      caption: "Seven vows around the sacred havan — dual-camera 4K sync preserving ambient firelight and mantra audio.",
      category: "Wedding",
      location: "Kanpur",
      created_at: "2026-12-26T22:15:00Z"
    },
    {
      id: "ca_post_6",
      studio_id: "clickastra_flagship",
      image_url: "./assets/baraat-night.jpg",
      caption: "Cold pyros, dhol beats & dancing cousins — stabilized gimbal & crane angles built for cinematic reels.",
      category: "Wedding",
      location: "Jhansi",
      created_at: "2026-12-25T21:00:00Z"
    }
  ];

  const SEED_STORIES = [
    { id: "ca_st_1", studio_id: "clickastra_flagship", image_url: "./assets/bridal-portrait.jpg", caption: "2027 Wedding Muhurat Bookings Open ✨" },
    { id: "ca_st_2", studio_id: "clickastra_flagship", image_url: "./assets/mehndi-details.jpg", caption: "Fine Mehndi & Bridal Jewellery Macro" },
    { id: "ca_st_3", studio_id: "clickastra_flagship", image_url: "./assets/behind-the-lens.jpg", caption: "On Location · Sunset Cinema Crew" }
  ];

  /* ---------- Storage & App State ---------- */
  let currentUser = null; // { id, name, email, isCloud, studioId }
  let pendingAuthAction = null;
  let socialTablesReady = Boolean(sb);

  let studios = [];
  let posts = [];
  let stories = [];
  let packagesByStudio = {};

  let likesByPost = {};     // postId -> Set(userId)
  let commentsByPost = {};  // postId -> Array({ id, user_id, author_name, body, created_at })
  let followsByStudio = {}; // studioId -> Set(userId)
  let savedByUser = new Set(); // postId saved by currentUser

  let activeTab = "feed";
  let activeCategory = "All";
  let activeProfileSlug = null;
  let activeModalPostId = null;

  function readJson(k, fb) {
    try {
      const r = window.localStorage.getItem(k);
      return r ? JSON.parse(r) : fb;
    } catch { return fb; }
  }
  function writeJson(k, v) {
    try { window.localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ }
  }

  function readSocialLocal() {
    const s = readJson(SOCIAL_KEY, null);
    return s && typeof s === "object"
      ? { likes: s.likes || {}, comments: s.comments || {}, follows: s.follows || {}, saves: s.saves || {} }
      : { likes: {}, comments: {}, follows: {}, saves: {} };
  }
  function writeSocialLocal(data) {
    writeJson(SOCIAL_KEY, data);
  }

  /* ---------- Resolve Current Authenticated User (Cloud OR Local Client/Studio) ---------- */
  async function resolveCurrentUser() {
    if (sb) {
      try {
        const { data } = await sb.auth.getSession();
        if (data?.session?.user) {
          const u = data.session.user;
          let fullName = u.user_metadata?.full_name || u.email?.split("@")[0] || "Member";
          let ownStudioId = null;
          const { data: prof } = await sb.from("profiles").select("full_name, studio_id").eq("id", u.id).maybeSingle();
          if (prof?.full_name) fullName = prof.full_name;
          if (prof?.studio_id) ownStudioId = prof.studio_id;
          return { id: u.id, email: u.email, name: fullName, isCloud: true, studioId: ownStudioId };
        }
      } catch { /* fallback below */ }
    }

    const portalSid = window.localStorage.getItem(PORTAL_SESSION_KEY);
    if (portalSid) {
      if (portalSid === "__demo_admin__") {
        return { id: "__demo_admin__", email: "admin@clickastra.local", name: "Hariom Shakhya", isCloud: false, studioId: "clickastra_flagship" };
      }
      const pUsers = readJson(PORTAL_USERS_KEY, []);
      const found = pUsers.find((u) => u.id === portalSid);
      if (found) return { id: found.id, email: found.email, name: found.full_name, isCloud: false, studioId: null };
    }

    const stDb = readJson(STUDIO_LOCAL_KEY, null);
    if (stDb?.activeUserId) {
      const activeSt = (stDb.studios || []).find((s) => s.id === stDb.activeUserId);
      if (activeSt) {
        return { id: activeSt.id, email: activeSt.email, name: activeSt.studio_name, isCloud: false, studioId: activeSt.id };
      }
    }
    return null;
  }

  function updateAuthButton() {
    const btn = document.getElementById("expAuthBtn");
    if (!btn) return;
    if (currentUser) {
      btn.textContent = `${currentUser.name.split(" ")[0]} · Sign Out`;
      btn.title = `Signed in as ${currentUser.name}`;
    } else {
      btn.textContent = "Sign In";
      btn.title = "Sign in to Follow studios & Like posts";
    }
  }

  document.getElementById("expAuthBtn")?.addEventListener("click", async () => {
    if (!currentUser) {
      openModal("expAuthModal");
      return;
    }
    if (sb && currentUser.isCloud) {
      try { await sb.auth.signOut(); } catch { /* ignore */ }
    }
    window.localStorage.removeItem(PORTAL_SESSION_KEY);
    const stDb = readJson(STUDIO_LOCAL_KEY, null);
    if (stDb) { stDb.activeUserId = null; writeJson(STUDIO_LOCAL_KEY, stDb); }
    currentUser = null;
    savedByUser = new Set();
    updateAuthButton();
    renderAll();
    toast("Signed out.");
  });

  function requireAuth(actionFn) {
    if (currentUser) {
      actionFn();
      return true;
    }
    pendingAuthAction = actionFn;
    openModal("expAuthModal");
    toast("Sign in to Follow, Like or Comment.");
    return false;
  }

  /* ---------- Load All Network Data (Cloud + Local + Flagship ClickAstra) ---------- */
  async function loadNetworkData() {
    const studioMap = new Map();
    const postMap = new Map();
    const storyMap = new Map();

    // 1. Always start with flagship ClickAstra showcase
    studioMap.set("clickastra", { ...CLICKASTRA_SEED });
    SEED_POSTS.forEach((p) => postMap.set(p.id, { ...p }));
    SEED_STORIES.forEach((s) => storyMap.set(s.id, { ...s }));
    packagesByStudio["clickastra_flagship"] = CLICKASTRA_OFFICIAL_PKGS;

    // 2. Cloud load (if Supabase connected)
    if (sb) {
      try {
        const { data: pubStudios, error: stErr } = await sb.from("public_studios").select("*");
        if (!stErr && Array.isArray(pubStudios)) {
          pubStudios.forEach((s) => {
            if (s.slug === "clickastra") {
              // Merge real DB ClickAstra studio id cleanly while preserving hero cover & bio fallback
              const merged = {
                ...CLICKASTRA_SEED,
                ...s,
                logo_url: s.logo_url || CLICKASTRA_SEED.logo_url,
                bio: s.bio || CLICKASTRA_SEED.bio,
                is_pro: true
              };
              studioMap.set("clickastra", merged);
            } else {
              const activePro = Boolean(s.is_pro ?? s.plan === "pro");
              studioMap.set(s.slug, {
                ...s,
                logo_url: s.logo_url || "",
                bio: s.bio || `${s.city || "India"} Wedding Photography Studio`,
                is_pro: activePro
              });
            }
          });
        }

        const [{ data: cPosts, error: pErr }, { data: cStories }, { data: cPkgs }] = await Promise.all([
          sb.from("studio_posts").select("*").order("created_at", { ascending: false }).limit(80),
          sb.from("studio_stories").select("*").order("created_at", { ascending: false }).limit(40),
          sb.from("packages").select("studio_id, name, price, functions_text").eq("is_active", true).order("sort_order", { ascending: true })
        ]);

        if (pErr) {
          socialTablesReady = false;
        } else {
          socialTablesReady = true;
          if (Array.isArray(cPosts)) {
            cPosts.forEach((cp) => postMap.set(cp.id, cp));
          }
          if (Array.isArray(cStories)) {
            cStories.forEach((cs) => storyMap.set(cs.id, cs));
          }
        }

        if (Array.isArray(cPkgs)) {
          const grouped = {};
          cPkgs.forEach((pk) => {
            if (!grouped[pk.studio_id]) grouped[pk.studio_id] = [];
            grouped[pk.studio_id].push(pk);
          });
          Object.entries(grouped).forEach(([sid, arr]) => {
            if (arr.length) packagesByStudio[sid] = arr;
          });
        }
      } catch {
        socialTablesReady = false;
      }
    }

    // 3. Merge Local Device Studios, Meta Bios, Local Posts & Stories
    const localDb = readJson(STUDIO_LOCAL_KEY, { studios: [], packages: [] });
    const metaMap = readJson(STUDIO_META_KEY, {});
    (localDb.studios || []).forEach((ls) => {
      if (studioMap.has(ls.slug)) return;
      const customBio = metaMap[ls.id]?.bio || ls.bio || `${ls.city || "India"} Wedding Photography & Cinema Studio`;
      studioMap.set(ls.slug, {
        ...ls,
        bio: customBio,
        is_pro: ls.plan === "pro" || ls.slug === "clickastra"
      });
      const lPkgs = (localDb.packages || []).filter((p) => p.studio_id === ls.id);
      if (lPkgs.length) packagesByStudio[ls.id] = lPkgs;
    });

    const localPosts = readJson(STUDIO_POSTS_KEY, []);
    localPosts.forEach((lp) => {
      if (!postMap.has(lp.id)) {
        postMap.set(lp.id, {
          id: lp.id,
          studio_id: lp.studio_id,
          image_url: lp.image,
          caption: lp.caption || "",
          category: lp.category || "Wedding",
          location: lp.location || "",
          created_at: lp.created_at || new Date().toISOString()
        });
      }
    });

    const localStories = readJson(STUDIO_STORIES_KEY, []);
    const nowMs = Date.now();
    localStories.forEach((st) => {
      if (st.expires_at && new Date(st.expires_at).getTime() < nowMs) return;
      if (!storyMap.has(st.id)) storyMap.set(st.id, st);
    });

    studios = Array.from(studioMap.values());
    posts = Array.from(postMap.values()).sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
    stories = Array.from(storyMap.values());

    // 4. Load Social Graphs (Likes, Comments, Follows, Saves)
    likesByPost = {};
    commentsByPost = {};
    followsByStudio = {};
    savedByUser = new Set();

    const localSoc = readSocialLocal();
    Object.entries(localSoc.likes).forEach(([pid, arr]) => {
      likesByPost[pid] = new Set(Array.isArray(arr) ? arr : []);
    });
    Object.entries(localSoc.comments).forEach(([pid, arr]) => {
      commentsByPost[pid] = Array.isArray(arr) ? arr.slice() : [];
    });
    Object.entries(localSoc.follows).forEach(([sid, arr]) => {
      followsByStudio[sid] = new Set(Array.isArray(arr) ? arr : []);
    });
    if (currentUser && Array.isArray(localSoc.saves[currentUser.id])) {
      localSoc.saves[currentUser.id].forEach((pid) => savedByUser.add(pid));
    }

    if (sb && socialTablesReady) {
      try {
        const [{ data: cLikes }, { data: cFollows }, { data: cComments }] = await Promise.all([
          sb.from("post_likes").select("post_id, user_id"),
          sb.from("studio_follows").select("studio_id, follower_id"),
          sb.from("post_comments").select("id, post_id, user_id, author_name, body, created_at").order("created_at", { ascending: true })
        ]);
        (cLikes || []).forEach((r) => {
          if (!likesByPost[r.post_id]) likesByPost[r.post_id] = new Set();
          likesByPost[r.post_id].add(r.user_id);
        });
        (cFollows || []).forEach((r) => {
          if (!followsByStudio[r.studio_id]) followsByStudio[r.studio_id] = new Set();
          followsByStudio[r.studio_id].add(r.follower_id);
        });
        (cComments || []).forEach((c) => {
          if (!commentsByPost[c.post_id]) commentsByPost[c.post_id] = [];
          if (!commentsByPost[c.post_id].some((x) => x.id === c.id)) commentsByPost[c.post_id].push(c);
        });
        if (currentUser?.isCloud) {
          const { data: cSaves } = await sb.from("post_saves").select("post_id").eq("user_id", currentUser.id);
          (cSaves || []).forEach((s) => savedByUser.add(s.post_id));
        }
      } catch { /* ignore */ }
    }
  }

  function findStudioForPost(p) {
    return studios.find((s) => s.id === p.studio_id)
      || (p.studio_id === "clickastra_flagship" ? studios.find((s) => s.slug === "clickastra") : null)
      || studios[0];
  }

  function renderAvatarHtml(st) {
    const img = safeImg(st?.logo_url);
    if (img) return `<img src="${esc(img)}" alt="${esc(st.studio_name)}" />`;
    const init = esc((st?.studio_name || "ST").trim().slice(0, 2).toUpperCase());
    return `<span class="studio-logo-preview__mono">${init}</span>`;
  }

  /* ---------- Interactive Social Mutations (Auth-Gated!) ---------- */
  const isFollowing = (studioId) => Boolean(currentUser && followsByStudio[studioId]?.has(currentUser.id));
  const isLiked = (postId) => Boolean(currentUser && likesByPost[postId]?.has(currentUser.id));
  const isSaved = (postId) => Boolean(currentUser && savedByUser.has(postId));

  async function toggleFollow(studioId) {
    if (!requireAuth(() => toggleFollow(studioId))) return;
    if (!followsByStudio[studioId]) followsByStudio[studioId] = new Set();
    const currently = followsByStudio[studioId].has(currentUser.id);
    if (currently) followsByStudio[studioId].delete(currentUser.id);
    else followsByStudio[studioId].add(currentUser.id);

    const loc = readSocialLocal();
    loc.follows[studioId] = Array.from(followsByStudio[studioId]);
    writeSocialLocal(loc);
    renderAll();

    if (sb && socialTablesReady && currentUser.isCloud && studioId !== "clickastra_flagship") {
      try {
        if (currently) await sb.from("studio_follows").delete().eq("studio_id", studioId).eq("follower_id", currentUser.id);
        else await sb.from("studio_follows").insert({ studio_id: studioId, follower_id: currentUser.id });
      } catch { /* retain local sync */ }
    }
    const st = studios.find((x) => x.id === studioId);
    toast(currently ? `Unfollowed @${st?.slug || "studio"}` : `Following @${st?.slug || "studio"}!`);
  }

  async function toggleLike(postId, forceLike = false) {
    if (!requireAuth(() => toggleLike(postId, forceLike))) return;
    if (!likesByPost[postId]) likesByPost[postId] = new Set();
    const currently = likesByPost[postId].has(currentUser.id);
    if (forceLike && currently) return;
    if (currently) likesByPost[postId].delete(currentUser.id);
    else likesByPost[postId].add(currentUser.id);

    const loc = readSocialLocal();
    loc.likes[postId] = Array.from(likesByPost[postId]);
    writeSocialLocal(loc);
    renderAll();
    if (activeModalPostId === postId) renderPostModal(postId);

    if (sb && socialTablesReady && currentUser.isCloud && !String(postId).startsWith("ca_")) {
      try {
        if (currently) await sb.from("post_likes").delete().eq("post_id", postId).eq("user_id", currentUser.id);
        else await sb.from("post_likes").insert({ post_id: postId, user_id: currentUser.id });
      } catch { /* retain local sync */ }
    }
  }

  async function toggleSave(postId) {
    if (!requireAuth(() => toggleSave(postId))) return;
    const currently = savedByUser.has(postId);
    if (currently) savedByUser.delete(postId);
    else savedByUser.add(postId);

    const loc = readSocialLocal();
    loc.saves[currentUser.id] = Array.from(savedByUser);
    writeSocialLocal(loc);
    renderAll();
    if (activeModalPostId === postId) renderPostModal(postId);

    if (sb && socialTablesReady && currentUser.isCloud && !String(postId).startsWith("ca_")) {
      try {
        if (currently) await sb.from("post_saves").delete().eq("post_id", postId).eq("user_id", currentUser.id);
        else await sb.from("post_saves").insert({ post_id: postId, user_id: currentUser.id });
      } catch { /* retain local sync */ }
    }
    toast(currently ? "Removed from Saved." : "Saved to your collection!");
  }

  async function submitComment(postId, body) {
    if (!requireAuth(() => submitComment(postId, body))) return;
    const text = String(body || "").trim();
    if (!text) return;
    const cObj = {
      id: `cmt_${Date.now()}`,
      post_id: postId,
      user_id: currentUser.id,
      author_name: currentUser.name,
      body: text,
      created_at: new Date().toISOString()
    };
    if (!commentsByPost[postId]) commentsByPost[postId] = [];
    commentsByPost[postId].push(cObj);

    const loc = readSocialLocal();
    loc.comments[postId] = commentsByPost[postId];
    writeSocialLocal(loc);

    if (sb && socialTablesReady && currentUser.isCloud && !String(postId).startsWith("ca_")) {
      try {
        await sb.from("post_comments").insert({
          post_id: postId,
          user_id: currentUser.id,
          author_name: currentUser.name,
          body: text
        });
      } catch { /* retain local sync */ }
    }
    renderPostModal(postId);
    renderFeed();
    toast("Comment posted!");
  }

  /* ---------- Search Studios & Handles ---------- */
  const searchInput = document.getElementById("expSearchInput");
  const searchClear = document.getElementById("expSearchClear");
  const searchDrop = document.getElementById("expSearchDrop");

  function renderSearchDrop() {
    const q = searchInput.value.trim().toLowerCase();
    searchClear.hidden = !q;
    if (!q) { searchDrop.hidden = true; return; }
    const hits = studios.filter((s) =>
      `${s.studio_name} @${s.slug} ${s.city} ${s.owner_name}`.toLowerCase().includes(q)
    );
    searchDrop.hidden = false;
    if (!hits.length) {
      searchDrop.innerHTML = `<div style="padding:0.85rem;text-align:center;color:var(--text-muted);font-size:0.84rem;">No studio found matching &ldquo;${esc(searchInput.value.trim())}&rdquo;</div>`;
      return;
    }
    searchDrop.innerHTML = hits.map((s) => {
      const folCount = followsByStudio[s.id]?.size || 0;
      return `
        <button type="button" class="exp-search-result" data-open-profile="${esc(s.slug)}">
          <div class="exp-search-result__left">
            <span class="exp-mini-av">${renderAvatarHtml(s)}</span>
            <div>
              <div class="ig-post-card__handle">
                <span>@${esc(s.slug)}</span>
                ${s.is_pro ? `<span class="exp-verified" title="Verified Pro Studio">&#10003;</span>` : ""}
              </div>
              <span class="ig-post-card__loc">${esc(s.studio_name)} &middot; ${esc(s.city || "India")} &middot; ${folCount} followers</span>
            </div>
          </div>
          <span class="wt-tile__badge">${s.is_pro ? "Pro" : "Studio"}</span>
        </button>`;
    }).join("");
    searchDrop.querySelectorAll("[data-open-profile]").forEach((b) => {
      b.addEventListener("click", () => {
        searchDrop.hidden = true;
        openStudioProfile(b.dataset.openProfile);
      });
    });
  }

  searchInput?.addEventListener("input", renderSearchDrop);
  searchClear?.addEventListener("click", () => {
    searchInput.value = "";
    renderSearchDrop();
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".exp-search-wrap")) searchDrop.hidden = true;
  });

  /* ---------- Stories Bar & Fullscreen Story Viewer ---------- */
  let storyQueue = [];
  let storyIdx = 0;
  let storyTimer = 0;

  function renderStoriesBar() {
    const rail = document.getElementById("expStoriesRail");
    if (!rail) return;
    const grouped = new Map();
    stories.forEach((st) => {
      if (!grouped.has(st.studio_id)) grouped.set(st.studio_id, []);
      grouped.get(st.studio_id).push(st);
    });

    const items = [];
    studios.forEach((st) => {
      const list = grouped.get(st.id) || (st.slug === "clickastra" ? stories.filter((x) => x.studio_id === "clickastra_flagship") : []);
      if (list.length || st.slug === "clickastra") {
        items.push({ studio: st, list });
      }
    });

    rail.innerHTML = items.map(({ studio, list }) => `
      <button type="button" class="exp-story-btn" data-watch-story="${esc(studio.id)}">
        <span class="exp-story-ring">
          <span class="exp-story-inner">${renderAvatarHtml(studio)}</span>
        </span>
        <span class="exp-story-label">${esc(studio.slug === "clickastra" ? "ClickAstra" : studio.studio_name)}</span>
      </button>`).join("")
      + `<a href="./studio.html" class="exp-story-btn" title="Create your Studio ID">
          <span class="exp-story-ring exp-story-ring--seen">
            <span class="exp-story-inner"><span class="studio-logo-preview__mono">+</span></span>
            <span class="exp-story-add">+</span>
          </span>
          <span class="exp-story-label">Your Studio</span>
        </a>`;

    rail.querySelectorAll("[data-watch-story]").forEach((btn) => {
      btn.addEventListener("click", () => openStoryForStudio(btn.dataset.watchStory));
    });
  }

  function openStoryForStudio(studioId) {
    const list = stories.filter((s) => s.studio_id === studioId);
    if (!list.length && studioId === "clickastra_flagship") {
      storyQueue = SEED_STORIES;
    } else if (!list.length) {
      const st = studios.find((x) => x.id === studioId);
      if (st) openStudioProfile(st.slug);
      return;
    } else {
      storyQueue = list;
    }
    storyIdx = 0;
    document.getElementById("expStoryViewer").hidden = false;
    document.body.classList.add("no-scroll");
    showStorySlide();
  }

  function closeStoryViewer() {
    window.clearTimeout(storyTimer);
    const v = document.getElementById("expStoryViewer");
    if (v && !v.hidden) {
      v.hidden = true;
      document.body.classList.remove("no-scroll");
    }
  }

  function showStorySlide() {
    window.clearTimeout(storyTimer);
    if (storyIdx < 0 || storyIdx >= storyQueue.length) {
      closeStoryViewer();
      return;
    }
    const item = storyQueue[storyIdx];
    const studio = studios.find((s) => s.id === item.studio_id) || studios[0];
    document.getElementById("expStoryImg").src = safeImg(item.image_url);
    document.getElementById("expStoryCap").textContent = item.caption || "";
    document.getElementById("expStoryAuthor").innerHTML = `
      <span class="exp-mini-av" style="width:34px;height:34px;">${renderAvatarHtml(studio)}</span>
      <span style="font-size:0.86rem;font-weight:600;color:#fbf6ec;">@${esc(studio?.slug || "studio")}</span>`;
    document.getElementById("expStoryBars").innerHTML = storyQueue
      .map((_, i) => `<div class="exp-story-bar ${i < storyIdx ? "is-done" : i === storyIdx ? "is-active" : ""}"><i></i></div>`)
      .join("");
    document.getElementById("expStoryProfileBtn").onclick = () => {
      closeStoryViewer();
      if (studio) openStudioProfile(studio.slug);
    };
    storyTimer = window.setTimeout(() => { storyIdx++; showStorySlide(); }, 5000);
  }

  document.getElementById("expStoryCloseBtn")?.addEventListener("click", closeStoryViewer);
  document.getElementById("expStoryPrevBtn")?.addEventListener("click", () => { storyIdx = Math.max(0, storyIdx - 1); showStorySlide(); });
  document.getElementById("expStoryNextBtn")?.addEventListener("click", () => { storyIdx++; showStorySlide(); });

  /* ---------- Feed, Suggested Studios, Explore Mosaic, Saved ---------- */
  function getFilteredPosts() {
    if (activeCategory === "All") return posts;
    return posts.filter((p) => (p.category || "Wedding").toLowerCase() === activeCategory.toLowerCase());
  }

  function renderFeed() {
    const feedEl = document.getElementById("expFeedList");
    const list = getFilteredPosts();
    if (!list.length) {
      feedEl.innerHTML = `<div class="empty-state"><h3 class="empty-state__title">No posts in this category</h3><p class="empty-state__text">Switch category above or upload your studio's wedding shots from Studio Hub.</p></div>`;
    } else {
      feedEl.innerHTML = list.map((p) => {
        const st = findStudioForPost(p);
        const likeSet = likesByPost[p.id];
        const likeCnt = likeSet ? likeSet.size : 0;
        const cmtCnt = (commentsByPost[p.id] || []).length;
        const fol = isFollowing(st.id);
        const liked = isLiked(p.id);
        const saved = isSaved(p.id);
        const wa = waPhone(st.phone);
        return `
          <article class="ig-post-card" data-post-card="${esc(p.id)}">
            <div class="ig-post-card__head">
              <button type="button" class="ig-post-card__author" data-open-profile="${esc(st.slug)}">
                <span class="exp-mini-av">${renderAvatarHtml(st)}</span>
                <div>
                  <div class="ig-post-card__handle">
                    <span>@${esc(st.slug)}</span>
                    ${st.is_pro ? `<span class="exp-verified" title="Verified Pro Studio">&#10003;</span>` : ""}
                  </div>
                  <span class="ig-post-card__loc">${esc(p.location || st.city || "India")}</span>
                </div>
              </button>
              <button type="button" class="btn-follow ${fol ? "is-following" : ""}" data-follow-id="${esc(st.id)}">${fol ? "Following" : "Follow"}</button>
            </div>

            <div class="ig-post-card__media" data-dbl-like="${esc(p.id)}">
              <img src="${esc(safeImg(p.image_url))}" alt="${esc(p.caption || st.studio_name)}" loading="lazy" />
              <span class="ig-post-cat-badge">${esc(p.category || "Wedding")}</span>
            </div>

            <div class="ig-post-card__actions">
              <div class="ig-post-card__left-acts">
                <button type="button" class="ig-action-btn ${liked ? "is-liked" : ""}" data-like-id="${esc(p.id)}">
                  <span>${liked ? "&#9829;" : "&#9825;"}</span>
                  <span>${likeCnt}</span>
                </button>
                <button type="button" class="ig-action-btn" data-comment-id="${esc(p.id)}">
                  <span>&#128172;</span>
                  <span>${cmtCnt}</span>
                </button>
                <button type="button" class="ig-action-btn" data-share-post="${esc(p.id)}" data-share-slug="${esc(st.slug)}">
                  <span>&#8599;</span>
                  <span>Share</span>
                </button>
              </div>
              <button type="button" class="ig-action-btn ${saved ? "is-saved" : ""}" data-save-id="${esc(p.id)}">${saved ? "Saved" : "Save"}</button>
            </div>

            <div class="ig-post-card__body">
              <div class="ig-post-card__likes">${likeCnt} ${likeCnt === 1 ? "like" : "likes"}</div>
              <p class="ig-post-card__cap"><strong>@${esc(st.slug)}</strong>${esc(p.caption)}</p>
              ${cmtCnt ? `<button type="button" class="ig-post-card__comments-link" data-comment-id="${esc(p.id)}">View all ${cmtCnt} comments</button>` : ""}
              <div class="ig-post-card__foot">
                <button type="button" class="btn-link" style="padding:0;font-size:0.78rem;" data-open-profile="${esc(st.slug)}">View @${esc(st.slug)} Profile</button>
                ${st.is_pro
                  ? `<a href="./portal.html?studio=${encodeURIComponent(st.slug)}" class="btn btn--gold btn--sm">Book Studio</a>`
                  : (wa ? `<a href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--sm">WhatsApp</a>` : "")}
              </div>
            </div>
          </article>`;
      }).join("");
    }

    // Bind suggested studios sidebar
    const sugBox = document.getElementById("expSuggestedList");
    if (sugBox) {
      sugBox.innerHTML = studios.slice(0, 8).map((st) => {
        const fol = isFollowing(st.id);
        const cnt = followsByStudio[st.id]?.size || 0;
        return `
          <div class="exp-sug-row">
            <button type="button" class="exp-sug-user" data-open-profile="${esc(st.slug)}">
              <span class="exp-mini-av">${renderAvatarHtml(st)}</span>
              <div>
                <div class="ig-post-card__handle" style="font-size:0.84rem;">
                  <span>@${esc(st.slug)}</span>
                  ${st.is_pro ? `<span class="exp-verified">&#10003;</span>` : ""}
                </div>
                <span class="ig-post-card__loc">${esc(st.city || "India")} &middot; ${cnt} followers</span>
              </div>
            </button>
            <button type="button" class="btn-follow ${fol ? "is-following" : ""}" data-follow-id="${esc(st.id)}">${fol ? "Following" : "Follow"}</button>
          </div>`;
      }).join("");
    }

    bindSocialInteractions(document.getElementById("expPaneFeed"));
  }

  function renderExploreGrid() {
    const grid = document.getElementById("expExploreGrid");
    if (!grid) return;
    const list = getFilteredPosts();
    grid.innerHTML = list.map((p) => {
      const st = findStudioForPost(p);
      const likes = likesByPost[p.id]?.size || 0;
      const cmts = (commentsByPost[p.id] || []).length;
      return `
        <button type="button" class="exp-mosaic-tile" data-open-post="${esc(p.id)}">
          <img src="${esc(safeImg(p.image_url))}" alt="${esc(p.caption)}" loading="lazy" />
          <div class="exp-mosaic-meta">
            <span>@${esc(st.slug)}</span>
            <span>&#9829; ${likes} &middot; &#128172; ${cmts}</span>
          </div>
        </button>`;
    }).join("");
    grid.querySelectorAll("[data-open-post]").forEach((b) => {
      b.addEventListener("click", () => openPostModal(b.dataset.openPost));
    });
  }

  function renderSavedTab() {
    const grid = document.getElementById("expSavedGrid");
    const empty = document.getElementById("expSavedEmpty");
    if (!grid || !empty) return;
    const list = currentUser ? posts.filter((p) => savedByUser.has(p.id)) : [];
    empty.hidden = list.length > 0;
    grid.innerHTML = list.map((p) => {
      const st = findStudioForPost(p);
      return `
        <button type="button" class="exp-mosaic-tile" data-open-post="${esc(p.id)}">
          <img src="${esc(safeImg(p.image_url))}" alt="${esc(p.caption)}" loading="lazy" />
          <div class="exp-mosaic-meta"><span>@${esc(st.slug)}</span><span>Saved</span></div>
        </button>`;
    }).join("");
    grid.querySelectorAll("[data-open-post]").forEach((b) => {
      b.addEventListener("click", () => openPostModal(b.dataset.openPost));
    });
  }

  function bindSocialInteractions(scope) {
    if (!scope) return;
    scope.querySelectorAll("[data-follow-id]").forEach((b) => {
      b.addEventListener("click", () => toggleFollow(b.dataset.followId));
    });
    scope.querySelectorAll("[data-like-id]").forEach((b) => {
      b.addEventListener("click", () => toggleLike(b.dataset.likeId, false));
    });
    scope.querySelectorAll("[data-save-id]").forEach((b) => {
      b.addEventListener("click", () => toggleSave(b.dataset.saveId));
    });
    scope.querySelectorAll("[data-comment-id]").forEach((b) => {
      b.addEventListener("click", () => openPostModal(b.dataset.commentId));
    });
    scope.querySelectorAll("[data-open-profile]").forEach((b) => {
      b.addEventListener("click", () => openStudioProfile(b.dataset.openProfile));
    });
    scope.querySelectorAll("[data-share-post]").forEach((b) => {
      b.addEventListener("click", async () => {
        const url = `${window.location.origin}/explore.html?studio=${encodeURIComponent(b.dataset.shareSlug)}&post=${encodeURIComponent(b.dataset.sharePost)}`;
        try { await navigator.clipboard.writeText(url); toast("Post link copied!"); } catch { toast("Copied profile handle @" + b.dataset.shareSlug); }
      });
    });

    // Double-Tap / Double-Click Like with Heart Burst
    scope.querySelectorAll("[data-dbl-like]").forEach((media) => {
      let lastTap = 0;
      const fire = () => {
        if (!currentUser) {
          requireAuth(() => toggleLike(media.dataset.dblLike, true));
          return;
        }
        const burst = document.createElement("span");
        burst.className = "ig-heart-burst";
        burst.innerHTML = "&#9829;";
        media.appendChild(burst);
        window.setTimeout(() => burst.remove(), 780);
        toggleLike(media.dataset.dblLike, true);
      };
      media.addEventListener("dblclick", fire);
      media.addEventListener("touchend", () => {
        const now = Date.now();
        if (now - lastTap < 310) {
          lastTap = 0;
          fire();
        } else {
          lastTap = now;
        }
      }, { passive: true });
    });
  }

  /* ---------- Public Studio Profile Page ---------- */
  function openStudioProfile(slug) {
    activeProfileSlug = slug;
    const pTabBtn = document.getElementById("expProfileTabBtn");
    if (pTabBtn) pTabBtn.hidden = false;
    switchTab("profile");
  }

  function renderProfileView() {
    if (!activeProfileSlug) return;
    const st = studios.find((s) => s.slug === activeProfileSlug) || studios[0];
    if (!st) return;

    const stPosts = posts.filter((p) => p.studio_id === st.id || (st.slug === "clickastra" && p.studio_id === "clickastra_flagship"));
    const stPkgs = packagesByStudio[st.id] || (st.slug === "clickastra" ? CLICKASTRA_OFFICIAL_PKGS : []);
    const folCount = followsByStudio[st.id]?.size || 0;
    const fol = isFollowing(st.id);
    const wa = waPhone(st.phone);

    const headEl = document.getElementById("expProfileHeader");
    headEl.innerHTML = `
      <div class="ig-profile__top">
        <button type="button" class="ig-avatar-btn" data-prof-story="${esc(st.id)}">
          <div class="studio-logo-preview">${renderAvatarHtml(st)}</div>
        </button>
        <div class="ig-profile__stats-wrap">
          <div class="ig-handle-row">
            <span class="ig-handle">@${esc(st.slug)}</span>
            ${st.is_pro ? `<span class="exp-verified" title="Verified Pro Studio">&#10003;</span>` : ""}
            <span class="status-pill status-pill--${st.is_pro ? "confirmed" : "pending"}">${st.is_pro ? "Verified Pro" : "Studio ID"}</span>
          </div>
          <div class="ig-stats">
            <div class="ig-stat"><strong>${stPosts.length}</strong><span>Posts</span></div>
            <div class="ig-stat"><strong>${folCount}</strong><span>Followers</span></div>
            <div class="ig-stat"><strong>${stPkgs.length}</strong><span>Packages</span></div>
          </div>
        </div>
      </div>
      <div class="ig-profile__bio">
        <h1 class="ig-bio-name">${esc(st.studio_name)}</h1>
        <p class="ig-bio-meta">${esc(st.owner_name || "Lead Photographer")} &middot; ${esc(st.city || "India")}</p>
        <p class="ig-bio-text">${esc(st.bio || "Wedding Photography & Cinema Studio")}</p>
      </div>
      <div class="ig-actions">
        <button type="button" class="btn-follow ${fol ? "is-following" : ""}" data-follow-id="${esc(st.id)}" style="padding:0.56rem 1.25rem;font-size:0.82rem;">${fol ? "Following" : "Follow Studio"}</button>
        ${st.is_pro
          ? `<a href="./portal.html?studio=${encodeURIComponent(st.slug)}" class="btn btn--gold btn--sm">Book Studio &rarr;</a>`
          : ""}
        ${wa ? `<a href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--sm">WhatsApp</a>` : ""}
        <button type="button" class="btn btn--ghost btn--sm" id="expCopyProfLinkBtn">Share Profile</button>
      </div>`;

    bindSocialInteractions(headEl);
    headEl.querySelector("[data-prof-story]")?.addEventListener("click", () => openStoryForStudio(st.id));
    document.getElementById("expCopyProfLinkBtn")?.addEventListener("click", async () => {
      const url = `${window.location.origin}/explore.html?studio=${encodeURIComponent(st.slug)}`;
      try { await navigator.clipboard.writeText(url); toast("Profile link copied!"); } catch { toast("@" + st.slug); }
    });

    const pGrid = document.getElementById("expProfPostsGrid");
    pGrid.innerHTML = stPosts.length
      ? stPosts.map((p) => `
          <div class="ig-post-tile" data-open-post="${esc(p.id)}" style="cursor:pointer;">
            <img src="${esc(safeImg(p.image_url))}" alt="${esc(p.caption)}" />
            <div class="ig-post-tile__bar">
              <span class="ig-post-tile__cap">&#9829; ${likesByPost[p.id]?.size || 0} &middot; ${esc(p.caption || "Frame")}</span>
            </div>
          </div>`).join("")
      : `<div class="empty-state" style="grid-column:1/-1;"><h3 class="empty-state__title">No posts yet</h3><p class="empty-state__text">Follow @${esc(st.slug)} for upcoming wedding frames.</p></div>`;

    pGrid.querySelectorAll("[data-open-post]").forEach((t) => {
      t.addEventListener("click", () => openPostModal(t.dataset.openPost));
    });

    const pkBox = document.getElementById("expProfPackagesBox");
    if (!st.is_pro) {
      pkBox.innerHTML = `<div class="locked-feature"><p class="eyebrow" style="justify-content:center;">Basic Studio Profile</p><h3>Direct Package Inquiry via WhatsApp</h3><p>@${esc(st.slug)} is on Basic Plan. Custom online packages &amp; Client Booking Portal unlock in Pro Studio (&#8377;100/mo).</p>${wa ? `<a href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener noreferrer" class="btn btn--gold btn--sm">Ask Pricing on WhatsApp</a>` : ""}</div>`;
    } else if (!stPkgs.length) {
      pkBox.innerHTML = `<div class="empty-state"><h3 class="empty-state__title">Custom Wedding Quote</h3><p class="empty-state__text">Book directly via our Client Portal or WhatsApp.</p><a href="./portal.html?studio=${encodeURIComponent(st.slug)}" class="btn btn--gold btn--sm">Book Now</a></div>`;
    } else {
      pkBox.innerHTML = `<div class="pkg-mgr-grid">${stPkgs.map((pk) => `
        <article class="pkg-mgr-card">
          <div class="pkg-mgr-card__head"><h3 class="pkg-mgr-card__name">${esc(pk.name)}</h3><span class="pkg-mgr-card__price">${esc(inr(pk.price))}</span></div>
          <span class="pkg-mgr-card__meta">${esc(pk.functions_text || "Haldi · Mehndi · Wedding")}</span>
          <a href="./portal.html?studio=${encodeURIComponent(st.slug)}" class="btn btn--gold btn--sm">Book ${esc(pk.name)}</a>
        </article>`).join("")}</div>`;
    }
  }

  document.querySelectorAll("[data-ptab]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("[data-ptab]").forEach((x) => x.classList.toggle("is-active", x === b));
      document.getElementById("expProfPostsGrid").hidden = b.dataset.ptab !== "posts";
      document.getElementById("expProfPackagesBox").hidden = b.dataset.ptab !== "packages";
    });
  });
  document.getElementById("expBackToFeedBtn")?.addEventListener("click", () => switchTab("feed"));

  /* ---------- Post Detail & Comments Modal ---------- */
  function openPostModal(postId) {
    activeModalPostId = postId;
    renderPostModal(postId);
    openModal("expPostModal");
  }

  function renderPostModal(postId) {
    const p = posts.find((x) => x.id === postId);
    if (!p) return;
    const st = findStudioForPost(p);
    const liked = isLiked(postId);
    const saved = isSaved(postId);
    const likeCnt = likesByPost[postId]?.size || 0;
    const cmts = commentsByPost[postId] || [];

    document.getElementById("expModalAuthorHead").innerHTML = `
      <span class="exp-mini-av">${renderAvatarHtml(st)}</span>
      <div>
        <strong style="font-size:0.9rem;">@${esc(st.slug)} ${st.is_pro ? "✓" : ""}</strong>
        <span class="ig-post-card__loc">${esc(p.location || st.city || "India")}</span>
      </div>`;

    const bodyEl = document.getElementById("expModalBody");
    bodyEl.innerHTML = `
      <div style="border-radius:14px;overflow:hidden;border:1px solid rgba(214,177,106,0.25);max-height:360px;">
        <img src="${esc(safeImg(p.image_url))}" alt="${esc(p.caption)}" style="width:100%;max-height:360px;object-fit:cover;display:block;" />
      </div>
      <div class="ig-post-card__actions" style="padding:0.65rem 0 0.25rem;">
        <div class="ig-post-card__left-acts">
          <button type="button" class="ig-action-btn ${liked ? "is-liked" : ""}" data-like-id="${esc(p.id)}">${liked ? "&#9829;" : "&#9825;"} ${likeCnt}</button>
          <button type="button" class="ig-action-btn ${saved ? "is-saved" : ""}" data-save-id="${esc(p.id)}">${saved ? "Saved" : "Save"}</button>
        </div>
        <button type="button" class="btn btn--gold btn--sm" id="expModalProfileJump">Visit @${esc(st.slug)}</button>
      </div>
      <p class="ig-post-card__cap" style="margin-top:0.35rem;"><strong>@${esc(st.slug)}</strong>${esc(p.caption)}</p>`;

    bindSocialInteractions(bodyEl);
    document.getElementById("expModalProfileJump").onclick = () => {
      closeModal("expPostModal");
      openStudioProfile(st.slug);
    };

    const cList = document.getElementById("expCommentsList");
    cList.innerHTML = cmts.length
      ? cmts.map((c) => `<div class="exp-comment-item"><strong>${esc(c.author_name)}</strong>${esc(c.body)}</div>`).join("")
      : `<p class="booking-item__sub" style="margin:0;">No comments yet — be the first!</p>`;
  }

  document.getElementById("expCommentForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!activeModalPostId) return;
    const inp = document.getElementById("expCommentInput");
    const txt = inp.value.trim();
    if (!txt) return;
    if (!requireAuth(() => submitComment(activeModalPostId, txt))) return;
    inp.value = "";
    await submitComment(activeModalPostId, txt);
  });

  /* ---------- Inline Sign-In Gate Modal Handlers ---------- */
  document.querySelectorAll("[data-eatab]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("[data-eatab]").forEach((x) => x.classList.toggle("is-active", x === b));
      document.getElementById("expSignInForm").hidden = b.dataset.eatab !== "signin";
      document.getElementById("expSignUpForm").hidden = b.dataset.eatab !== "signup";
    });
  });

  document.getElementById("expSignInForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("eaErr");
    errEl.hidden = true;
    const raw = document.getElementById("eaEmail").value.trim();
    const pw = document.getElementById("eaPass").value;
    if (!raw || !pw) { errEl.textContent = "Enter Email / Mobile & Password."; errEl.hidden = false; return; }

    if (sb && raw.includes("@")) {
      const { data, error } = await sb.auth.signInWithPassword({ email: raw.toLowerCase(), password: pw });
      if (!error && data?.user) {
        currentUser = await resolveCurrentUser();
        updateAuthButton();
        closeModal("expAuthModal");
        await loadNetworkData();
        renderAll();
        toast(`Welcome, ${currentUser.name}!`);
        if (pendingAuthAction) { const fn = pendingAuthAction; pendingAuthAction = null; fn(); }
        return;
      }
    }

    // Check Local Client Users or Local Studios
    const pUsers = readJson(PORTAL_USERS_KEY, []);
    const pDigits = raw.replace(/\D/g, "").slice(-10);
    const uMatch = pUsers.find((u) => u.email === raw.toLowerCase() || (pDigits.length === 10 && String(u.phone || "").replace(/\D/g, "").slice(-10) === pDigits));
    if (uMatch && (await hashPw(pw, uMatch.salt)) === uMatch.hash) {
      window.localStorage.setItem(PORTAL_SESSION_KEY, uMatch.id);
      currentUser = await resolveCurrentUser();
      updateAuthButton();
      closeModal("expAuthModal");
      await loadNetworkData();
      renderAll();
      toast(`Welcome, ${currentUser.name}!`);
      if (pendingAuthAction) { const fn = pendingAuthAction; pendingAuthAction = null; fn(); }
      return;
    }

    const stDb = readJson(STUDIO_LOCAL_KEY, { studios: [] });
    const sMatch = (stDb.studios || []).find((s) => (s.email || "").toLowerCase() === raw.toLowerCase() || (pDigits.length === 10 && String(s.phone || "").replace(/\D/g, "").slice(-10) === pDigits));
    if (sMatch && (await hashPw(pw, sMatch.email)) === sMatch.passHash) {
      stDb.activeUserId = sMatch.id;
      writeJson(STUDIO_LOCAL_KEY, stDb);
      currentUser = await resolveCurrentUser();
      updateAuthButton();
      closeModal("expAuthModal");
      await loadNetworkData();
      renderAll();
      toast(`Welcome, ${currentUser.name}!`);
      if (pendingAuthAction) { const fn = pendingAuthAction; pendingAuthAction = null; fn(); }
      return;
    }

    errEl.textContent = "Invalid credentials or account not created yet.";
    errEl.hidden = false;
  });

  document.getElementById("expSignUpForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("erErr");
    const infoEl = document.getElementById("erInfo");
    errEl.hidden = true;
    infoEl.hidden = true;
    const name = document.getElementById("erName").value.trim();
    const phone = document.getElementById("erPhone").value.replace(/[^\d+]/g, "").trim();
    const email = document.getElementById("erEmail").value.trim().toLowerCase();
    const pass = document.getElementById("erPass").value;
    if (!name || phone.replace(/\D/g, "").length < 10 || !email.includes("@") || pass.length < 6) {
      errEl.textContent = "Fill Name, 10-digit Mobile, valid Email, and Password (min 6 chars).";
      errEl.hidden = false;
      return;
    }

    if (sb) {
      const { data, error } = await sb.auth.signUp({ email, password: pass, options: { data: { full_name: name, phone } } });
      if (!error) {
        if (!data.session) {
          infoEl.textContent = "Check email inbox to confirm link, then Sign In!";
          infoEl.hidden = false;
          return;
        }
        currentUser = await resolveCurrentUser();
        updateAuthButton();
        closeModal("expAuthModal");
        await loadNetworkData();
        renderAll();
        toast("Account ready!");
        if (pendingAuthAction) { const fn = pendingAuthAction; pendingAuthAction = null; fn(); }
        return;
      }
      if (!String(error.message || "").toLowerCase().includes("already")) {
        errEl.textContent = error.message;
        errEl.hidden = false;
        return;
      }
    }

    const users = readJson(PORTAL_USERS_KEY, []);
    if (users.some((u) => u.email === email)) {
      errEl.textContent = "Email already exists — use Sign In tab.";
      errEl.hidden = false;
      return;
    }
    const salt = `s_${Date.now()}`;
    const hash = await hashPw(pass, salt);
    const created = { id: `lu_${Date.now()}`, full_name: name, phone, email, salt, hash, role: "client", created_at: new Date().toISOString() };
    users.push(created);
    writeJson(PORTAL_USERS_KEY, users);
    window.localStorage.setItem(PORTAL_SESSION_KEY, created.id);
    currentUser = await resolveCurrentUser();
    updateAuthButton();
    closeModal("expAuthModal");
    await loadNetworkData();
    renderAll();
    toast("Account created! Continuing...");
    if (pendingAuthAction) { const fn = pendingAuthAction; pendingAuthAction = null; fn(); }
  });

  document.getElementById("expGoogleBtn")?.addEventListener("click", async () => {
    if (!sb) { toast("Link Supabase + enable Google OAuth to use Google Sign-In."); return; }
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + window.location.pathname + window.location.search }
    });
    if (error) toast(error.message || "Enable Google OAuth in Supabase Dashboard.");
  });

  /* ---------- Navigation & Category Tab Switching ---------- */
  function switchTab(tab) {
    activeTab = tab;
    document.querySelectorAll("[data-etab]").forEach((b) => b.classList.toggle("is-active", b.dataset.etab === tab));
    document.getElementById("expPaneFeed").hidden = tab !== "feed";
    document.getElementById("expPaneExplore").hidden = tab !== "explore";
    document.getElementById("expPaneSaved").hidden = tab !== "saved";
    document.getElementById("expPaneProfile").hidden = tab !== "profile";
    if (tab === "profile") renderProfileView();
  }

  document.querySelectorAll("[data-etab]").forEach((b) => {
    b.addEventListener("click", () => switchTab(b.dataset.etab));
  });
  document.querySelectorAll("[data-ecat]").forEach((b) => {
    b.addEventListener("click", () => {
      activeCategory = b.dataset.ecat;
      document.querySelectorAll("[data-ecat]").forEach((x) => x.classList.toggle("is-active", x === b));
      renderFeed();
      renderExploreGrid();
    });
  });

  function renderAll() {
    renderStoriesBar();
    renderFeed();
    renderExploreGrid();
    renderSavedTab();
    if (activeTab === "profile") renderProfileView();
  }

  /* ---------- Boot ---------- */
  (async () => {
    currentUser = await resolveCurrentUser();
    updateAuthButton();
    await loadNetworkData();

    const params = new URLSearchParams(window.location.search);
    const reqStudio = params.get("studio");
    const reqPost = params.get("post");

    renderAll();

    if (reqStudio) {
      openStudioProfile(reqStudio);
    }
    if (reqPost && posts.some((x) => x.id === reqPost)) {
      openPostModal(reqPost);
    }
  })();
})();
