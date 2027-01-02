/* ==========================================================================
   ClickAstra Instagram-Style Direct Messages, Notes & Follow System
   - Matches Instagram Chat Tab layout (Handle header, Search pill, Notes strip,
     Studio Map, Primary / Requests / Studios / Following filter chips, Compose)
   - Enforces Customer <-> Studio active by default (Community Customer <-> Customer
     chat is toggled anytime by Admin via site_settings.community_chat_mode + RLS!)
   - Shared across index.html, portal.html, glass-gallery.html & admin.html
   ========================================================================== */

(() => {
  const CFG = window.CLICKASTRA_CONFIG || {};
  const STUDIO_WA = CFG.STUDIO_WHATSAPP || "917651841247";
  const IS_ADMIN_PAGE = document.body?.dataset?.portalMode === "admin";
  const STUDIO_MAP_URL = "https://maps.google.com/?q=Rath,Hamirpur,Uttar+Pradesh";

  const esc = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function safeImgSrc(raw) {
    const s = String(raw || "").trim();
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s)) return s;
    try {
      const u = new URL(s);
      return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
    } catch {
      return "";
    }
  }

  function makeHandle(name, email) {
    const base = String(name || "").trim() || String(email || "").split("@")[0] || "member";
    const clean = base.toLowerCase().replace(/[^a-z0-9._]/g, "").replace(/^[._]+|[._]+$/g, "");
    return clean ? clean.slice(0, 26) : "member";
  }

  function makeInitials(name) {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return (parts[0] || "CA").slice(0, 2).toUpperCase();
  }

  function formatTimeAgo(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return "";
    const diff = Math.max(0, Date.now() - d.getTime());
    const min = Math.floor(diff / 60000);
    if (min < 1) return "now";
    if (min < 60) return `${min}m`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h`;
    const day = Math.floor(hr / 24);
    if (day < 7) return `${day}d`;
    return `${Math.floor(day / 7)}w`;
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
    window.clearTimeout(window.__caDmToastTimer);
    window.__caDmToastTimer = window.setTimeout(() => el.classList.remove("is-visible"), 2600);
  }

  /* ---------- Build Instagram-Style Chat Sheet ---------- */
  const host = document.createElement("div");
  host.id = "caDmRoot";
  host.innerHTML = `
    <div class="ca-sheet ca-dm-sheet" id="caDmModal" role="dialog" aria-modal="true" aria-label="Messages" hidden>
      <div class="ca-sheet__backdrop" data-dm-close="true"></div>
      <div class="ca-sheet__card ca-dm-card ca-dm-card--ig">
        <div class="ca-sheet__handle" aria-hidden="true"></div>

        <!-- INBOX PANE (Matches Instagram Chat Tab) -->
        <div id="caDmInboxPane" class="ca-dm-pane">
          <div class="ca-dm-ig-head">
            <button type="button" class="ca-dm-icon-btn" id="caDmToggleFiltersBtn" aria-label="Toggle filters" title="Filters">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <path d="M4 6h16M4 12h16M4 18h10"/>
              </svg>
            </button>
            <button type="button" class="ca-dm-ig-handle" id="caDmHandleBtn" title="Active account">
              <span id="caDmMyHandle">@clickastra.in</span>
              <span class="ca-dm-ig-caret">&#9662;</span>
              <span class="ca-dm-ig-dot" aria-hidden="true"></span>
            </button>
            <div class="ca-dm-ig-head-right">
              <button type="button" class="ca-dm-icon-btn" id="caDmComposeBtn" aria-label="New message &amp; follow people" title="New message">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 20h9"/>
                  <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/>
                </svg>
              </button>
              <button type="button" class="ca-sheet__close" data-dm-close="true" aria-label="Close messages">&times;</button>
            </div>
          </div>

          <div class="ca-dm-ig-search">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1">
              <circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>
            </svg>
            <input type="search" id="caDmSearch" placeholder="Search people, studios or messages&hellip;" autocomplete="off" />
          </div>

          <!-- Horizontal Instagram Notes & Map Strip -->
          <div class="ca-dm-notes-strip" id="caDmNotesStrip"></div>

          <!-- Filter Pills Row (Instagram: Filters | Primary | Requests | Studios | Following) -->
          <div class="ca-dm-filter-row" id="caDmFilterRow">
            <button type="button" class="ca-dm-pill" id="caDmModeChip" title="Active chat policy">
              <span>&#9881;</span> <span id="caDmModeLabel">Studio Chat</span>
            </button>
            <button type="button" class="ca-dm-pill is-active" data-dm-tab="primary">
              <span class="ca-dm-pill-dot" aria-hidden="true"></span>Primary <span id="caDmPrimaryCount">0</span>
            </button>
            <button type="button" class="ca-dm-pill" data-dm-tab="requests">
              Requests <span id="caDmReqCount">0</span>
            </button>
            <button type="button" class="ca-dm-pill" data-dm-tab="studios">Studios</button>
            <button type="button" class="ca-dm-pill" data-dm-tab="people">People</button>
          </div>

          <div class="ca-dm-policy-bar" id="caDmPolicyBar">
            Abhi <strong>Customer &harr; Studio</strong> direct chat active hai. Sabhi profiles ko search &amp; follow kar sakte hain.
          </div>

          <div id="caDmSetupNotice" class="ca-dm-notice" hidden>
            <strong>One-Time Chat &amp; Follow Setup Pending:</strong>
            Admin Supabase Dashboard &rarr; SQL Editor me updated <code>supabase-messages-setup.sql</code> Run karein. Tab tak WhatsApp se seedhe chat karein:
            <div style="margin-top:0.5rem;">
              <a href="https://wa.me/${esc(STUDIO_WA)}" target="_blank" rel="noopener noreferrer" class="btn btn--gold btn--sm">WhatsApp ClickAstra &nearr;</a>
            </div>
          </div>

          <div class="ca-dm-list" id="caDmInboxList"></div>
        </div>

        <!-- COMPOSE / SEARCH PEOPLE PANE -->
        <div id="caDmComposePane" class="ca-dm-pane" hidden>
          <div class="ca-dm-thread-head">
            <button type="button" class="ca-dm-back" id="caDmComposeBackBtn" aria-label="Back to inbox">&#8592;</button>
            <div class="ca-dm-peer-meta">
              <strong>New Message &amp; People</strong>
              <small id="caDmComposeSub">Search studios &amp; members to follow or chat</small>
            </div>
            <button type="button" class="ca-sheet__close" data-dm-close="true" aria-label="Close">&times;</button>
          </div>
          <div class="ca-dm-ig-search" style="margin-top:0.65rem;">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1">
              <circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>
            </svg>
            <input type="search" id="caDmComposeSearch" placeholder="Type name, @username or city&hellip;" autocomplete="off" />
          </div>
          <div class="ca-dm-list" id="caDmComposeList"></div>
        </div>

        <!-- NOTE EDITOR OVERLAY -->
        <div class="ca-dm-note-modal" id="caDmNoteModal" hidden>
          <div class="ca-dm-note-card">
            <div class="ca-dm-thread-head" style="border-bottom:none;padding-bottom:0.2rem;">
              <div class="ca-dm-peer-meta">
                <strong>Your Note</strong>
                <small>60 chars max &middot; visible above your avatar</small>
              </div>
              <button type="button" class="ca-sheet__close" id="caDmNoteCloseBtn" aria-label="Close">&times;</button>
            </div>
            <input type="text" id="caDmNoteInput" maxlength="60" placeholder="e.g. Booking open for Feb 2027..." />
            <div class="ca-dm-note-actions">
              <button type="button" class="btn btn--ghost btn--sm" id="caDmNoteClearBtn">Clear</button>
              <button type="button" class="btn btn--gold btn--sm" id="caDmNoteSaveBtn">Share Note</button>
            </div>
          </div>
        </div>

        <!-- CHAT THREAD PANE -->
        <div id="caDmThreadPane" class="ca-dm-pane ca-dm-thread" hidden>
          <div class="ca-dm-thread-head">
            <button type="button" class="ca-dm-back" id="caDmBackBtn" aria-label="Back to inbox">&#8592;</button>
            <div class="ca-dm-avatar ca-dm-avatar--sm" id="caDmPeerAvatar"></div>
            <div class="ca-dm-peer-meta">
              <strong id="caDmPeerName">Studio</strong>
              <small id="caDmPeerSub">@clickastra.in</small>
            </div>
            <button type="button" class="ca-dm-follow-btn" id="caDmPeerFollowBtn" hidden>Follow</button>
            <a href="https://wa.me/${esc(STUDIO_WA)}" target="_blank" rel="noopener noreferrer" class="ca-dm-wa-btn" id="caDmWaBtn" title="WhatsApp">WA</a>
            <button type="button" class="ca-sheet__close" data-dm-close="true" aria-label="Close chat">&times;</button>
          </div>

          <div class="ca-dm-messages" id="caDmMessages"></div>

          <div class="ca-dm-quick-row" id="caDmQuickRow"></div>

          <form class="ca-dm-composer" id="caDmComposer" autocomplete="off">
            <input type="text" id="caDmInput" placeholder="Message&hellip;" maxlength="2000" required />
            <button type="submit" class="ca-dm-send" id="caDmSendBtn" aria-label="Send message">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round">
                <path d="M22 2L11 13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </button>
          </form>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(host);

  /* ---------- State ---------- */
  const modal = document.getElementById("caDmModal");
  const inboxPane = document.getElementById("caDmInboxPane");
  const composePane = document.getElementById("caDmComposePane");
  const threadPane = document.getElementById("caDmThreadPane");
  const inboxList = document.getElementById("caDmInboxList");
  const composeList = document.getElementById("caDmComposeList");
  const notesStrip = document.getElementById("caDmNotesStrip");
  const filterRow = document.getElementById("caDmFilterRow");
  const policyBar = document.getElementById("caDmPolicyBar");
  const setupNotice = document.getElementById("caDmSetupNotice");
  const dmSearch = document.getElementById("caDmSearch");
  const composeSearch = document.getElementById("caDmComposeSearch");
  const msgContainer = document.getElementById("caDmMessages");
  const dmInput = document.getElementById("caDmInput");
  const dmSendBtn = document.getElementById("caDmSendBtn");
  const quickRow = document.getElementById("caDmQuickRow");
  const peerFollowBtn = document.getElementById("caDmPeerFollowBtn");
  const noteModal = document.getElementById("caDmNoteModal");
  const noteInput = document.getElementById("caDmNoteInput");

  let currentUser = null;
  let currentProfile = null;
  let threads = [];
  let directory = [];
  let myNote = "";
  let communityChatEnabled = false;
  let activeTab = "primary"; // primary | requests | studios | people
  let activeThread = null;
  let messages = [];
  let unreadTotal = 0;
  let tableReady = true;
  let pollTimer = null;
  let rtChannel = null;
  let authBound = false;

  function emitUnread() {
    window.dispatchEvent(new CustomEvent("clickastra:dm-unread", { detail: { count: unreadTotal } }));
  }

  function emitDirectoryUpdated() {
    window.dispatchEvent(
      new CustomEvent("clickastra:dm-directory", {
        detail: { directory, communityChatEnabled, tableReady }
      })
    );
  }

  function paintAvatar(el, url, name, isOfficial) {
    if (!el) return;
    el.textContent = "";
    const src = isOfficial ? "./assets/logo.jpg" : safeImgSrc(url);
    const putInit = () => {
      const sp = document.createElement("span");
      sp.className = "ca-dm-avatar__init";
      sp.textContent = makeInitials(name);
      el.appendChild(sp);
    };
    if (src) {
      const img = document.createElement("img");
      img.alt = "";
      img.referrerPolicy = "no-referrer";
      img.src = src;
      img.addEventListener("error", () => { img.remove(); putInit(); }, { once: true });
      el.appendChild(img);
    } else {
      putInit();
    }
  }

  function buildStudioThreadKey(customerId, studioId) {
    return studioId ? `studio:${studioId}|${customerId}` : `clickastra|${customerId}`;
  }

  function buildPeerThreadKey(idA, idB) {
    const [a, b] = [String(idA), String(idB)].sort();
    return { key: `peer:${a}|${b}`, first: a, second: b };
  }

  function isMissingSchemaError(err) {
    const code = String(err?.code || "");
    const msg = String(err?.message || "");
    return (
      code === "PGRST205" ||
      code === "PGRST202" ||
      code === "42P01" ||
      code === "42883" ||
      /could not find the (table|function)/i.test(msg)
    );
  }

  async function ensureAuth() {
    const sb = getSb();
    if (!sb) return false;
    const { data } = await sb.auth.getSession();
    const user = data?.session?.user;
    if (!user) {
      currentUser = null;
      currentProfile = null;
      unreadTotal = 0;
      emitUnread();
      return false;
    }
    if (!currentUser || currentUser.id !== user.id) {
      currentUser = user;
      const { data: row } = await sb
        .from("profiles")
        .select("id,role,full_name,username,avatar_url,profile_type,city")
        .eq("id", user.id)
        .maybeSingle();
      const meta = user.user_metadata || {};
      const fullName = row?.full_name || meta.full_name || meta.name || user.email?.split("@")[0] || "Member";
      currentProfile = {
        id: user.id,
        role: row?.role || "client",
        full_name: fullName,
        username: row?.username || meta.username || makeHandle(fullName, user.email),
        avatar_url: row?.avatar_url || meta.avatar_url || meta.picture || "",
        profile_type: row?.profile_type || meta.profile_type || "personal",
        city: row?.city || meta.city || ""
      };
      bindRealtime(sb);
    }
    return true;
  }

  function bindRealtime(sb) {
    if (rtChannel || !sb?.channel) return;
    try {
      rtChannel = sb
        .channel("ca-dm-live")
        .on("postgres_changes", { event: "*", schema: "public", table: "direct_messages" }, async () => {
          await refreshInboxData();
          if (activeThread && !modal.hidden && !threadPane.hidden) await loadMessagesForThread(activeThread);
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "user_notes" }, refreshInboxData)
        .on("postgres_changes", { event: "*", schema: "public", table: "user_follows" }, refreshInboxData)
        .subscribe();
    } catch { /* fallback polling handles updates */ }
  }

  async function refreshInboxData() {
    const sb = getSb();
    if (!sb || !(await ensureAuth())) return;
    try {
      const [tRes, dRes, sRes] = await Promise.all([
        sb.rpc("list_dm_threads"),
        sb.rpc("list_dm_directory"),
        sb.rpc("get_my_social_stats")
      ]);
      if (tRes.error && isMissingSchemaError(tRes.error)) {
        tableReady = false;
        threads = [];
        directory = [];
        unreadTotal = 0;
        emitUnread();
        emitDirectoryUpdated();
        if (setupNotice) setupNotice.hidden = false;
        renderInbox();
        renderNotesStrip();
        return;
      }
      tableReady = true;
      if (setupNotice) setupNotice.hidden = true;
      threads = !tRes.error && Array.isArray(tRes.data) ? tRes.data : [];
      directory = !dRes.error && Array.isArray(dRes.data) ? dRes.data : [];
      if (!sRes.error && sRes.data) {
        myNote = String(sRes.data.note_text || "");
        communityChatEnabled = Boolean(sRes.data.community_chat_enabled);
      }
      unreadTotal = threads.reduce((sum, t) => sum + (Number(t.unread_count) || 0), 0);
      emitUnread();
      emitDirectoryUpdated();

      if (!modal.hidden && !inboxPane.hidden) {
        renderNotesStrip();
        renderInbox();
      }
      if (!modal.hidden && !composePane.hidden) renderComposeList();
    } catch {
      /* retain previous state */
    }
  }

  function renderHeaderAndPolicy() {
    const handleEl = document.getElementById("caDmMyHandle");
    if (handleEl) {
      handleEl.textContent = currentProfile?.role === "admin"
        ? "clickastra.in"
        : `@${currentProfile?.username || "member"}`;
    }
    const modeLabel = document.getElementById("caDmModeLabel");
    if (modeLabel) {
      modeLabel.textContent = communityChatEnabled ? "All Chat ON" : "Studio Chat";
    }
    if (policyBar) {
      policyBar.innerHTML = communityChatEnabled
        ? `<strong>Community Chat ON:</strong> Website par sabhi customers &amp; studios ek doosre ko follow aur DM kar sakte hain.`
        : `Abhi <strong>Customer &harr; Studio</strong> chat chalu hai. Sabhi profiles ko search &amp; follow kar sakte hain (Admin baad me All-Chat ON kar sakte hain).`;
    }
  }

  function renderNotesStrip() {
    if (!notesStrip || !currentProfile) return;
    const isAdmin = currentProfile.role === "admin" || IS_ADMIN_PAGE;
    const myNoteText = myNote || "Share a note…";
    const others = directory.slice(0, 12);

    notesStrip.innerHTML = `
      <button type="button" class="ca-dm-note-item" id="caDmMyNoteBtn">
        <span class="ca-dm-note-bubble${myNote ? " has-note" : ""}">${esc(myNoteText)}</span>
        <span class="ca-dm-avatar ca-dm-note-av" id="caDmMyNoteAv"></span>
        <span class="ca-dm-note-name">Your note</span>
      </button>
      <a class="ca-dm-note-item" href="${STUDIO_MAP_URL}" target="_blank" rel="noopener noreferrer">
        <span class="ca-dm-note-bubble ca-dm-note-bubble--new">Rath</span>
        <span class="ca-dm-note-map" aria-hidden="true">🗺️</span>
        <span class="ca-dm-note-name">Studio Map</span>
      </a>
      ${others.map((p, idx) => `
        <button type="button" class="ca-dm-note-item" data-note-peer="${idx}">
          <span class="ca-dm-note-bubble${p.note_text ? " has-note" : ""}">${esc(p.note_text || (p.is_official ? "Booking open!" : (p.is_studio ? "Studio Pro" : `@${p.username}`)))}</span>
          <span class="ca-dm-avatar ca-dm-note-av${p.is_studio ? " is-studio-ring" : ""}" data-note-av="${idx}"></span>
          <span class="ca-dm-note-name">${esc(p.is_official ? "ClickAstra" : (p.full_name || "Member").split(" ")[0])}</span>
        </button>`).join("")}
    `;

    paintAvatar(document.getElementById("caDmMyNoteAv"), currentProfile.avatar_url, currentProfile.full_name, isAdmin);
    document.getElementById("caDmMyNoteBtn")?.addEventListener("click", () => {
      if (!tableReady) return showToast("Pehle supabase-messages-setup.sql Run karein.");
      noteInput.value = myNote;
      noteModal.hidden = false;
      noteInput.focus();
    });

    others.forEach((p, idx) => {
      paintAvatar(notesStrip.querySelector(`[data-note-av="${idx}"]`), p.avatar_url, p.full_name, p.is_official);
    });
    notesStrip.querySelectorAll("[data-note-peer]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const person = others[Number(btn.dataset.notePeer)];
        if (person) startChatWithDirectoryPerson(person);
      });
    });
  }

  function startChatWithDirectoryPerson(person) {
    if (!currentUser || !person) return;
    if (!person.can_dm) {
      showToast("Abhi chat sirf Customer ↔ Studio chalu hai. Aap Follow kar sakte hain!");
      return;
    }

    if (person.is_official) {
      openThread({
        thread_key: buildStudioThreadKey(currentUser.id, null),
        customer_id: currentUser.id,
        studio_id: null,
        peer_user_id: person.user_id || null,
        peer_name: person.full_name,
        peer_username: person.username,
        peer_avatar: person.avatar_url,
        peer_city: person.city,
        peer_is_official: true,
        peer_is_studio: true,
        is_peer_chat: false,
        is_following: Boolean(person.is_following)
      });
      return;
    }

    const iAmAdmin = currentProfile?.role === "admin" || IS_ADMIN_PAGE;
    const iAmStudio = iAmAdmin || currentProfile?.profile_type === "professional";
    if (person.is_studio && !iAmAdmin) {
      openThread({
        thread_key: buildStudioThreadKey(currentUser.id, person.user_id),
        customer_id: currentUser.id,
        studio_id: person.user_id,
        peer_user_id: person.user_id,
        peer_name: person.full_name,
        peer_username: person.username,
        peer_avatar: person.avatar_url,
        peer_city: person.city,
        peer_is_official: false,
        peer_is_studio: true,
        is_peer_chat: false,
        is_following: Boolean(person.is_following)
      });
    } else if (iAmAdmin) {
      openThread({
        thread_key: buildStudioThreadKey(person.user_id, null),
        customer_id: person.user_id,
        studio_id: null,
        peer_user_id: person.user_id,
        peer_name: person.full_name,
        peer_username: person.username,
        peer_avatar: person.avatar_url,
        peer_city: person.city,
        peer_is_official: false,
        peer_is_studio: Boolean(person.is_studio),
        is_peer_chat: false,
        is_following: Boolean(person.is_following)
      });
    } else if (iAmStudio) {
      openThread({
        thread_key: buildStudioThreadKey(person.user_id, currentUser.id),
        customer_id: person.user_id,
        studio_id: currentUser.id,
        peer_user_id: person.user_id,
        peer_name: person.full_name,
        peer_username: person.username,
        peer_avatar: person.avatar_url,
        peer_city: person.city,
        peer_is_official: false,
        peer_is_studio: Boolean(person.is_studio),
        is_peer_chat: false,
        is_following: Boolean(person.is_following)
      });
    } else {
      const pair = buildPeerThreadKey(currentUser.id, person.user_id);
      openThread({
        thread_key: pair.key,
        customer_id: pair.first,
        studio_id: pair.second,
        peer_user_id: person.user_id,
        peer_name: person.full_name,
        peer_username: person.username,
        peer_avatar: person.avatar_url,
        peer_city: person.city,
        peer_is_official: false,
        peer_is_studio: false,
        is_peer_chat: true,
        is_following: Boolean(person.is_following)
      });
    }
  }

  async function toggleFollow(targetUserId, btnEl) {
    const sb = getSb();
    if (!sb || !targetUserId || !tableReady) {
      showToast("Follow chalu karne ke liye pehle supabase-messages-setup.sql Run karein.");
      return;
    }
    if (btnEl) btnEl.disabled = true;
    try {
      const { data, error } = await sb.rpc("toggle_follow", { p_target_id: targetUserId });
      if (error) {
        showToast(error.message || "Could not update follow.");
        return;
      }
      const next = Boolean(data?.is_following);
      const cnt = Number(data?.followers_count) || 0;
      directory = directory.map((d) =>
        d.user_id === targetUserId ? { ...d, is_following: next, followers_count: cnt } : d
      );
      if (activeThread && activeThread.peer_user_id === targetUserId) {
        activeThread.is_following = next;
        updatePeerFollowBtn();
      }
      emitDirectoryUpdated();
      renderInbox();
      if (!composePane.hidden) renderComposeList();
      showToast(next ? "Following ✓" : "Unfollowed");
    } finally {
      if (btnEl) btnEl.disabled = false;
    }
  }

  function renderInbox() {
    renderHeaderAndPolicy();
    const q = (dmSearch?.value || "").trim().toLowerCase();
    const primaryThreads = threads.filter((t) => !t.is_request);
    const reqThreads = threads.filter((t) => t.is_request);

    const pCntEl = document.getElementById("caDmPrimaryCount");
    const rCntEl = document.getElementById("caDmReqCount");
    if (pCntEl) pCntEl.textContent = String(primaryThreads.filter((t) => Number(t.unread_count) > 0).length || primaryThreads.length);
    if (rCntEl) rCntEl.textContent = String(reqThreads.length);

    document.querySelectorAll("[data-dm-tab]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.dmTab === activeTab);
    });

    if (!tableReady) {
      inboxList.innerHTML = "";
      return;
    }

    const match = (...fields) => !q || fields.join(" ").toLowerCase().includes(q);

    /* Studios or People Directory tab */
    if (activeTab === "studios" || activeTab === "people") {
      const list = directory.filter((p) =>
        (activeTab === "studios" ? p.is_studio : true) &&
        match(p.full_name, p.username, p.city, p.bio, p.note_text)
      );
      renderDirectoryRows(inboxList, list);
      return;
    }

    /* Primary or Requests conversation list */
    const source = activeTab === "requests" ? reqThreads : primaryThreads;
    const rows = source.filter((t) => match(t.peer_name, t.peer_username, t.peer_city, t.last_message));

    /* On Primary tab, also surface Studios not yet messaged so customer can tap immediately */
    const extraStudios = [];
    const iAmAdmin = currentProfile?.role === "admin" || IS_ADMIN_PAGE;
    if (activeTab === "primary") {
      const seenKeys = new Set(threads.map((t) => t.thread_key));
      directory
        .filter((p) => p.is_studio && match(p.full_name, p.username, p.city, p.bio))
        .forEach((p) => {
          const tk = iAmAdmin
            ? buildStudioThreadKey(p.user_id, null)
            : (p.is_official
                ? buildStudioThreadKey(currentUser.id, null)
                : buildStudioThreadKey(currentUser.id, p.user_id));
          if (!seenKeys.has(tk)) extraStudios.push(p);
        });
    }

    if (!rows.length && !extraStudios.length) {
      inboxList.innerHTML = `<div class="ca-empty">${
        activeTab === "requests"
          ? "No message requests right now."
          : (currentProfile?.role === "admin" || IS_ADMIN_PAGE
              ? "Abhi koi customer message nahi aaya hai. Jaise hi koi DM karega, yaha dikhega!"
              : "No chats match your search. Tap ✎ top-right to find studios & people!")
      }</div>`;
      return;
    }

    const htmlThreads = rows.map((t, idx) => {
      const unread = Number(t.unread_count) || 0;
      const previewText = unread > 0
        ? `${unread >= 4 ? "4+" : unread} new message${unread > 1 ? "s" : ""} · ${formatTimeAgo(t.last_at)}`
        : `${t.last_sender_id === currentUser?.id ? "Sent" : ""} ${String(t.last_message || "").slice(0, 34)}${t.last_at ? ` · ${formatTimeAgo(t.last_at)}` : ""}`;
      return `
        <button type="button" class="ca-dm-row${unread > 0 ? " is-unread" : ""}" data-dm-thread="${idx}">
          <span class="ca-dm-avatar${t.peer_is_studio ? " is-studio-ring" : ""}" data-dm-tav="${idx}"></span>
          <span class="ca-dm-row__meta">
            <span class="ca-dm-row__top">
              <strong class="ca-dm-row__name">${esc(t.peer_name)}${t.peer_is_official ? ' <span class="ca-dm-verified" title="Official Studio">&#10003;</span>' : (t.peer_is_studio ? ' <span class="ca-dm-verified ca-dm-verified--gold" title="Studio Pro">&#10003;</span>' : "")}</strong>
            </span>
            <span class="ca-dm-row__bottom">
              <span class="ca-dm-row__preview">${esc(previewText.trim())}</span>
            </span>
          </span>
          ${unread > 0 ? `<span class="ca-dm-blue-dot" aria-label="${unread} unread"></span>` : ""}
        </button>`;
    }).join("");

    const htmlStudios = extraStudios.map((p, idx) => `
      <div class="ca-dm-dir-row">
        <button type="button" class="ca-dm-dir-main" data-dm-ext="${idx}">
          <span class="ca-dm-avatar is-studio-ring" data-dm-eav="${idx}"></span>
          <span class="ca-dm-row__meta">
            <strong class="ca-dm-row__name">${esc(p.full_name)}${p.is_official ? ' <span class="ca-dm-verified">&#10003;</span>' : ' <span class="ca-dm-verified ca-dm-verified--gold">&#10003;</span>'}</strong>
            <span class="ca-dm-row__preview">Tap to chat · @${esc(p.username)}</span>
          </span>
        </button>
        ${p.user_id ? `<button type="button" class="ca-dm-follow-btn${p.is_following ? " is-following" : ""}" data-dm-efol="${idx}">${p.is_following ? "Following" : "Follow"}</button>` : ""}
      </div>`).join("");

    inboxList.innerHTML = htmlThreads + htmlStudios;

    rows.forEach((t, idx) => paintAvatar(inboxList.querySelector(`[data-dm-tav="${idx}"]`), t.peer_avatar, t.peer_name, t.peer_is_official));
    extraStudios.forEach((p, idx) => paintAvatar(inboxList.querySelector(`[data-dm-eav="${idx}"]`), p.avatar_url, p.full_name, p.is_official));

    inboxList.querySelectorAll("[data-dm-thread]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const picked = rows[Number(btn.dataset.dmThread)];
        if (picked) {
          openThread({
            ...picked,
            is_following: Boolean(directory.find((d) => d.user_id === picked.peer_user_id)?.is_following)
          });
        }
      });
    });
    inboxList.querySelectorAll("[data-dm-ext]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const person = extraStudios[Number(btn.dataset.dmExt)];
        if (person) startChatWithDirectoryPerson(person);
      });
    });
    inboxList.querySelectorAll("[data-dm-efol]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const person = extraStudios[Number(btn.dataset.dmEfol)];
        if (person?.user_id) toggleFollow(person.user_id, btn);
      });
    });
  }

  function renderDirectoryRows(container, list) {
    if (!container) return;
    if (!list.length) {
      container.innerHTML = `<div class="ca-empty">No studios or people found.</div>`;
      return;
    }
    container.innerHTML = list.map((p, idx) => `
      <div class="ca-dm-dir-row">
        <button type="button" class="ca-dm-dir-main" data-dir-chat="${idx}">
          <span class="ca-dm-avatar${p.is_studio ? " is-studio-ring" : ""}" data-dir-av="${idx}"></span>
          <span class="ca-dm-row__meta">
            <strong class="ca-dm-row__name">${esc(p.full_name)}${p.is_official ? ' <span class="ca-dm-verified">&#10003;</span>' : (p.is_studio ? ' <span class="ca-dm-verified ca-dm-verified--gold">&#10003;</span>' : "")}</strong>
            <span class="ca-dm-row__preview">@${esc(p.username)}${p.city ? ` · ${esc(p.city)}` : ""} · ${p.followers_count || 0} followers</span>
          </span>
        </button>
        <div class="ca-dm-dir-actions">
          ${p.user_id ? `<button type="button" class="ca-dm-follow-btn${p.is_following ? " is-following" : ""}" data-dir-fol="${idx}">${p.is_following ? "Following" : "Follow"}</button>` : ""}
          <button type="button" class="ca-dm-chat-btn${p.can_dm ? "" : " is-locked"}" data-dir-msg="${idx}" title="${p.can_dm ? "Message" : "Studio Chat only right now"}">${p.can_dm ? "Chat" : "🔒"}</button>
        </div>
      </div>`).join("");

    list.forEach((p, idx) => paintAvatar(container.querySelector(`[data-dir-av="${idx}"]`), p.avatar_url, p.full_name, p.is_official));
    container.querySelectorAll("[data-dir-chat], [data-dir-msg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.dirChat ?? btn.dataset.dirMsg);
        if (list[idx]) startChatWithDirectoryPerson(list[idx]);
      });
    });
    container.querySelectorAll("[data-dir-fol]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = list[Number(btn.dataset.dirFol)];
        if (p?.user_id) toggleFollow(p.user_id, btn);
      });
    });
  }

  function renderComposeList() {
    const q = (composeSearch?.value || "").trim().toLowerCase();
    const list = directory.filter((p) => !q || `${p.full_name} ${p.username} ${p.city} ${p.bio}`.toLowerCase().includes(q));
    renderDirectoryRows(composeList, list);
  }

  function updatePeerFollowBtn() {
    if (!peerFollowBtn) return;
    if (!activeThread?.peer_user_id || !tableReady) {
      peerFollowBtn.hidden = true;
      return;
    }
    peerFollowBtn.hidden = false;
    peerFollowBtn.textContent = activeThread.is_following ? "Following" : "Follow";
    peerFollowBtn.classList.toggle("is-following", Boolean(activeThread.is_following));
  }

  function renderQuickPrompts(thread) {
    const isSenderStudio = currentProfile?.role === "admin" || (!thread.is_peer_chat && thread.studio_id && currentUser?.id === thread.studio_id);
    const prompts = thread.is_peer_chat
      ? ["Namaste!", "Kaise ho?", "Shaadi details share karein"]
      : isSenderStudio
        ? ["Date available hai ✓", "Package details bhej raha hoon", "Call / WhatsApp par baat karein?"]
        : ["Wedding date check karni hai", "Package price batayein", "DJ booking quote chahiye"];

    quickRow.innerHTML = prompts
      .map((txt) => `<button type="button" class="ca-dm-quick" data-dm-quick="${esc(txt)}">${esc(txt)}</button>`)
      .join("");
    quickRow.querySelectorAll("[data-dm-quick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        dmInput.value = btn.dataset.dmQuick;
        dmInput.focus();
      });
    });
  }

  async function loadMessagesForThread(thread) {
    const sb = getSb();
    if (!sb || !thread) return;
    const { data, error } = await sb
      .from("direct_messages")
      .select("id,thread_key,customer_id,studio_id,sender_id,sender_role,body,is_read,created_at")
      .eq("thread_key", thread.thread_key)
      .order("created_at", { ascending: true })
      .limit(200);
    if (error) {
      if (isMissingSchemaError(error)) {
        tableReady = false;
        showInboxView();
        if (setupNotice) setupNotice.hidden = false;
      }
      return;
    }
    const prevLen = messages.length;
    messages = Array.isArray(data) ? data : [];
    renderMessages(messages.length !== prevLen);

    const hasUnread = messages.some((m) => !m.is_read && m.sender_id !== currentUser?.id);
    if (hasUnread) {
      await sb.rpc("mark_dm_thread_read", { p_thread_key: thread.thread_key });
      await refreshInboxData();
    }
  }

  function renderMessages(scrollToEnd = false) {
    if (!messages.length) {
      msgContainer.innerHTML = `<div class="ca-dm-empty-chat">Say namaste! Send your first message below &mdash; it delivers live.</div>`;
      return;
    }
    msgContainer.innerHTML = messages.map((m) => {
      const mine = m.sender_id === currentUser?.id;
      return `
        <div class="ca-dm-msg ${mine ? "is-mine" : "is-peer"}">
          <div class="ca-dm-bubble">${esc(m.body)}</div>
          <span class="ca-dm-msg-meta">${esc(formatTimeAgo(m.created_at))}${mine ? (m.is_read ? " · ✓✓" : " · ✓") : ""}</span>
        </div>`;
    }).join("");
    if (scrollToEnd) msgContainer.scrollTop = msgContainer.scrollHeight;
  }

  function showInboxView() {
    activeThread = null;
    threadPane.hidden = true;
    composePane.hidden = true;
    inboxPane.hidden = false;
    noteModal.hidden = true;
    renderNotesStrip();
    renderInbox();
  }

  function showComposeView() {
    inboxPane.hidden = true;
    threadPane.hidden = true;
    composePane.hidden = false;
    renderComposeList();
    window.setTimeout(() => composeSearch?.focus(), 60);
  }

  async function openThread(thread) {
    activeThread = thread;
    inboxPane.hidden = true;
    composePane.hidden = true;
    threadPane.hidden = false;
    noteModal.hidden = true;
    document.getElementById("caDmPeerName").textContent = thread.peer_name;
    document.getElementById("caDmPeerSub").textContent = `@${thread.peer_username || "member"}${thread.peer_city ? ` · ${thread.peer_city}` : ""}`;
    document.getElementById("caDmWaBtn").hidden = !thread.peer_is_studio && !thread.peer_is_official;
    paintAvatar(document.getElementById("caDmPeerAvatar"), thread.peer_avatar, thread.peer_name, thread.peer_is_official);
    updatePeerFollowBtn();
    renderQuickPrompts(thread);
    messages = [];
    msgContainer.innerHTML = `<div class="ca-dm-empty-chat">Loading conversation&hellip;</div>`;
    await loadMessagesForThread(thread);
    msgContainer.scrollTop = msgContainer.scrollHeight;
    dmInput.focus();
  }

  function startPolling() {
    stopPolling();
    pollTimer = window.setInterval(async () => {
      if (modal.hidden) return stopPolling();
      await refreshInboxData();
      if (activeThread && !threadPane.hidden) await loadMessagesForThread(activeThread);
    }, 4500);
  }

  function stopPolling() {
    if (pollTimer) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function closeModal() {
    modal.hidden = true;
    noteModal.hidden = true;
    activeThread = null;
    stopPolling();
    const otherOpen = Array.from(document.querySelectorAll(".ca-sheet")).some((s) => s !== modal && !s.hidden);
    if (!otherOpen) document.body.classList.remove("no-scroll");
  }

  async function openInbox() {
    const ok = await ensureAuth();
    if (!ok) {
      window.location.href = "./portal.html";
      return;
    }
    document.querySelectorAll(".ca-sheet").forEach((s) => { if (s !== modal) s.hidden = true; });
    modal.hidden = false;
    document.body.classList.add("no-scroll");
    showInboxView();
    await refreshInboxData();
    startPolling();
  }

  async function openChatWithPerson(person) {
    const ok = await ensureAuth();
    if (!ok) {
      window.location.href = "./portal.html";
      return;
    }
    if (!person?.can_dm) {
      showToast("Abhi chat sirf Customer ↔ Studio chalu hai. Aap Follow kar sakte hain!");
      return;
    }
    document.querySelectorAll(".ca-sheet").forEach((s) => { if (s !== modal) s.hidden = true; });
    modal.hidden = false;
    document.body.classList.add("no-scroll");
    startChatWithDirectoryPerson(person);
    startPolling();
  }

  /* ---------- Event Listeners ---------- */
  host.querySelectorAll("[data-dm-close]").forEach((el) => el.addEventListener("click", closeModal));
  document.getElementById("caDmBackBtn")?.addEventListener("click", () => { showInboxView(); refreshInboxData(); });
  document.getElementById("caDmComposeBackBtn")?.addEventListener("click", showInboxView);
  document.getElementById("caDmComposeBtn")?.addEventListener("click", () => {
    if (!tableReady) return showToast("Pehle supabase-messages-setup.sql Run karein.");
    showComposeView();
  });
  document.getElementById("caDmToggleFiltersBtn")?.addEventListener("click", () => {
    filterRow.hidden = !filterRow.hidden;
  });
  document.getElementById("caDmModeChip")?.addEventListener("click", () => {
    showToast(communityChatEnabled ? "All Members Chat active hai." : "Abhi Customer ↔ Studio chat active hai (Admin baad me All-Chat ON kar sakte hain).");
  });
  host.querySelectorAll("[data-dm-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTab = btn.dataset.dmTab || "primary";
      renderInbox();
    });
  });
  dmSearch?.addEventListener("input", () => {
    if (dmSearch.value.trim() && activeTab === "primary") {
      // keep results visible; search filters both threads & studios
    }
    renderInbox();
  });
  composeSearch?.addEventListener("input", renderComposeList);
  peerFollowBtn?.addEventListener("click", () => {
    if (activeThread?.peer_user_id) toggleFollow(activeThread.peer_user_id, peerFollowBtn);
  });

  /* Note editor */
  document.getElementById("caDmNoteCloseBtn")?.addEventListener("click", () => { noteModal.hidden = true; });
  document.getElementById("caDmNoteClearBtn")?.addEventListener("click", async () => {
    const sb = getSb();
    if (!sb) return;
    const { error } = await sb.rpc("save_user_note", { p_note: "" });
    if (error) return showToast(error.message || "Could not clear note.");
    myNote = "";
    noteModal.hidden = true;
    renderNotesStrip();
    showToast("Note cleared.");
  });
  document.getElementById("caDmNoteSaveBtn")?.addEventListener("click", async () => {
    const sb = getSb();
    if (!sb) return;
    const text = noteInput.value.trim().slice(0, 60);
    const { data, error } = await sb.rpc("save_user_note", { p_note: text });
    if (error) return showToast(error.message || "Could not save note.");
    myNote = String(data || "");
    noteModal.hidden = true;
    renderNotesStrip();
    showToast(myNote ? "Note shared!" : "Note cleared.");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) {
      if (!noteModal.hidden) noteModal.hidden = true;
      else closeModal();
    }
  });

  document.getElementById("caDmComposer")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const body = dmInput.value.trim();
    if (!body || !activeThread || !currentUser) return;
    const sb = getSb();
    if (!sb) return;

    const senderRole = activeThread.is_peer_chat
      ? "peer"
      : (currentProfile?.role === "admin" || (activeThread.studio_id && currentUser.id === activeThread.studio_id))
        ? "studio"
        : "customer";

    dmSendBtn.disabled = true;
    try {
      const { error } = await sb.from("direct_messages").insert({
        thread_key: activeThread.thread_key,
        customer_id: activeThread.customer_id,
        studio_id: activeThread.studio_id || null,
        sender_id: currentUser.id,
        sender_role: senderRole,
        body
      });
      if (error) {
        if (isMissingSchemaError(error)) {
          tableReady = false;
          showInboxView();
          if (setupNotice) setupNotice.hidden = false;
        } else if (/row-level security/i.test(error.message || "")) {
          showToast("Abhi chat sirf Customer ↔ Studio chalu hai.");
        } else {
          showToast(error.message || "Message send failed.");
        }
        return;
      }
      dmInput.value = "";
      await loadMessagesForThread(activeThread);
      msgContainer.scrollTop = msgContainer.scrollHeight;
      await refreshInboxData();
    } finally {
      dmSendBtn.disabled = false;
      dmInput.focus();
    }
  });

  window.addEventListener("clickastra:forced-logout", () => {
    currentUser = null;
    currentProfile = null;
    threads = [];
    directory = [];
    unreadTotal = 0;
    closeModal();
    emitUnread();
  });

  /* ---------- Public API ---------- */
  window.ClickAstraDM = {
    openInbox,
    openChatWithPerson,
    toggleFollow,
    refreshUnread: refreshInboxData,
    getUnreadCount: () => unreadTotal,
    getDirectory: () => directory,
    isCommunityChatEnabled: () => communityChatEnabled
  };

  (async () => {
    const sb = getSb();
    if (sb && !authBound && sb.auth?.onAuthStateChange) {
      authBound = true;
      sb.auth.onAuthStateChange((_ev, sess) => {
        if (!sess?.user) {
          currentUser = null;
          currentProfile = null;
          unreadTotal = 0;
          emitUnread();
        } else {
          refreshInboxData();
        }
      });
    }
    await refreshInboxData();
  })();
})();
