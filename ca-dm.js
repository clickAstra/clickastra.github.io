/* ==========================================================================
   ClickAstra Instagram-Style Direct Messages (Customer <-> Studio Live Chat)
   - Shared across index.html, portal.html, glass-gallery.html & admin.html
   - Strict participant privacy enforced by Supabase RLS + safe RPCs
   - Realtime updates + 4.5s mobile fallback polling while open
   ========================================================================== */

(() => {
  const CFG = window.CLICKASTRA_CONFIG || {};
  const STUDIO_WA = CFG.STUDIO_WHATSAPP || "917651841247";
  const IS_ADMIN_PAGE = document.body?.dataset?.portalMode === "admin";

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

  function makeInitials(name) {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return (parts[0] || "CA").slice(0, 2).toUpperCase();
  }

  function formatTimeShort(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return "";
    const now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    return sameDay
      ? d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
      : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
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
    window.__caDmToastTimer = window.setTimeout(() => el.classList.remove("is-visible"), 2400);
  }

  /* ---------- Build Modal Markup ---------- */
  const host = document.createElement("div");
  host.id = "caDmRoot";
  host.innerHTML = `
    <div class="ca-sheet ca-dm-sheet" id="caDmModal" role="dialog" aria-modal="true" aria-label="Direct Messages" hidden>
      <div class="ca-sheet__backdrop" data-dm-close="true"></div>
      <div class="ca-sheet__card ca-dm-card">
        <div class="ca-sheet__handle" aria-hidden="true"></div>

        <!-- INBOX PANE -->
        <div id="caDmInboxPane" class="ca-dm-pane">
          <div class="ca-sheet__head">
            <div>
              <h2 class="ca-sheet__title" id="caDmInboxTitle">Messages</h2>
              <small class="ca-dm-sub" id="caDmInboxSub">Direct chat with studios &amp; customers</small>
            </div>
            <button type="button" class="ca-sheet__close" data-dm-close="true" aria-label="Close messages">&times;</button>
          </div>

          <div class="ca-search-box" style="margin-bottom:0.65rem;">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>
            </svg>
            <input type="search" id="caDmSearch" placeholder="Search chats or studios&hellip;" autocomplete="off" />
          </div>

          <div id="caDmSetupNotice" class="ca-dm-notice" hidden>
            <strong>One-Time Chat Database Setup Pending:</strong>
            Admin ko Supabase Dashboard &rarr; SQL Editor me <code>supabase-messages-setup.sql</code> Run karna hoga. Tab tak direct WhatsApp se chat karein:
            <div style="margin-top:0.5rem;">
              <a href="https://wa.me/${esc(STUDIO_WA)}" target="_blank" rel="noopener noreferrer" class="btn btn--gold btn--sm">WhatsApp ClickAstra &nearr;</a>
            </div>
          </div>

          <div class="ca-dm-list" id="caDmInboxList"></div>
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
  const threadPane = document.getElementById("caDmThreadPane");
  const inboxList = document.getElementById("caDmInboxList");
  const setupNotice = document.getElementById("caDmSetupNotice");
  const dmSearch = document.getElementById("caDmSearch");
  const msgContainer = document.getElementById("caDmMessages");
  const dmInput = document.getElementById("caDmInput");
  const dmSendBtn = document.getElementById("caDmSendBtn");
  const quickRow = document.getElementById("caDmQuickRow");

  let currentUser = null;
  let currentProfile = null;
  let threads = [];
  let directory = [];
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

  function buildThreadKey(customerId, studioId) {
    return studioId ? `studio:${studioId}|${customerId}` : `clickastra|${customerId}`;
  }

  function isMissingSchemaError(err) {
    const code = String(err?.code || "");
    const msg = String(err?.message || "");
    return code === "PGRST205" || code === "PGRST202" || code === "42P01" || code === "42883" || /could not find the (table|function)/i.test(msg);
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
      const { data: row } = await sb.from("profiles").select("id,role,full_name,username,avatar_url,profile_type").eq("id", user.id).maybeSingle();
      currentProfile = row || {
        id: user.id,
        role: "client",
        full_name: user.user_metadata?.full_name || user.email?.split("@")[0] || "Member",
        profile_type: user.user_metadata?.profile_type || "personal"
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
          if (activeThread && !modal.hidden) {
            await loadMessagesForThread(activeThread);
          }
        })
        .subscribe();
    } catch { /* fallback polling still keeps chat live */ }
  }

  async function refreshInboxData() {
    const sb = getSb();
    if (!sb || !(await ensureAuth())) return;
    try {
      const [tRes, dRes] = await Promise.all([
        sb.rpc("list_dm_threads"),
        sb.rpc("list_dm_directory")
      ]);
      if (tRes.error && isMissingSchemaError(tRes.error)) {
        tableReady = false;
        threads = [];
        directory = [];
        unreadTotal = 0;
        emitUnread();
        if (setupNotice) setupNotice.hidden = false;
        renderInbox();
        return;
      }
      tableReady = true;
      if (setupNotice) setupNotice.hidden = true;
      threads = !tRes.error && Array.isArray(tRes.data) ? tRes.data : [];
      directory = !dRes.error && Array.isArray(dRes.data) ? dRes.data : [];
      unreadTotal = threads.reduce((sum, t) => sum + (Number(t.unread_count) || 0), 0);
      emitUnread();
      if (!modal.hidden && !inboxPane.hidden) renderInbox();
    } catch {
      /* retain previous inbox state */
    }
  }

  function renderInbox() {
    const q = (dmSearch?.value || "").trim().toLowerCase();
    const isAdmin = currentProfile?.role === "admin" || IS_ADMIN_PAGE;
    const subEl = document.getElementById("caDmInboxSub");
    if (subEl) {
      subEl.textContent = isAdmin
        ? "Customer inquiries & active wedding chats"
        : (currentProfile?.profile_type === "professional"
            ? "Customer chats & ClickAstra official support"
            : "Chat directly with ClickAstra & active studios");
    }

    if (!tableReady) {
      inboxList.innerHTML = "";
      return;
    }

    const match = (...fields) => !q || fields.join(" ").toLowerCase().includes(q);
    const merged = [];
    const seenKeys = new Set();

    /* Existing conversation threads first (newest activity first) */
    threads.forEach((t) => {
      if (!match(t.peer_name, t.peer_username, t.peer_city, t.last_message)) return;
      seenKeys.add(t.thread_key);
      merged.push({
        kind: "thread",
        thread_key: t.thread_key,
        customer_id: t.customer_id,
        studio_id: t.studio_id || null,
        peer_name: t.peer_name,
        peer_username: t.peer_username,
        peer_avatar: t.peer_avatar,
        peer_city: t.peer_city,
        peer_is_official: Boolean(t.peer_is_official),
        preview: t.last_message,
        time: formatTimeShort(t.last_at),
        unread: Number(t.unread_count) || 0
      });
    });

    /* Non-admin users can also start a fresh DM with Official ClickAstra Studio or active Pro Studios */
    if (!isAdmin && currentUser) {
      directory.forEach((st) => {
        const sid = st.studio_id || null;
        const tk = buildThreadKey(currentUser.id, sid);
        if (seenKeys.has(tk)) return;
        if (!match(st.full_name, st.username, st.city, st.bio)) return;
        merged.push({
          kind: "directory",
          thread_key: tk,
          customer_id: currentUser.id,
          studio_id: sid,
          peer_name: st.full_name,
          peer_username: st.username,
          peer_avatar: st.avatar_url,
          peer_city: st.city,
          peer_is_official: Boolean(st.is_official),
          preview: st.is_official ? "Tap to message ClickAstra Studio" : (st.bio || "Start a conversation"),
          time: "New",
          unread: 0
        });
      });
    }

    if (!merged.length) {
      inboxList.innerHTML = `<div class="ca-empty">${
        isAdmin
          ? "Abhi kisi customer ne message nahi bheja hai. Jaise hi koi customer DM karega, yaha turant dikhega!"
          : "No conversations match your search."
      }</div>`;
      return;
    }

    inboxList.innerHTML = merged.map((row, idx) => `
      <button type="button" class="ca-dm-row${row.unread > 0 ? " is-unread" : ""}" data-dm-idx="${idx}">
        <span class="ca-dm-avatar" data-dm-av="${idx}"></span>
        <span class="ca-dm-row__meta">
          <span class="ca-dm-row__top">
            <strong class="ca-dm-row__name">${esc(row.peer_name)}${row.peer_is_official ? ' <span class="ca-dm-verified" title="Official Studio">&#10003;</span>' : ""}</strong>
            <span class="ca-dm-row__time">${esc(row.time)}</span>
          </span>
          <span class="ca-dm-row__bottom">
            <span class="ca-dm-row__preview">${esc(row.preview)}</span>
            ${row.unread > 0 ? `<span class="ca-dm-unread-pill">${row.unread}</span>` : ""}
          </span>
        </span>
      </button>`).join("");

    merged.forEach((row, idx) => {
      const avEl = inboxList.querySelector(`[data-dm-av="${idx}"]`);
      paintAvatar(avEl, row.peer_avatar, row.peer_name, row.peer_is_official);
    });

    inboxList.querySelectorAll("[data-dm-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const picked = merged[Number(btn.dataset.dmIdx)];
        if (picked) openThread(picked);
      });
    });
  }

  function renderQuickPrompts(thread) {
    const isSenderStudio = currentProfile?.role === "admin" || (thread.studio_id && currentUser?.id === thread.studio_id);
    const prompts = isSenderStudio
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
      msgContainer.innerHTML = `<div class="ca-dm-empty-chat">Say namaste! Send your first message below &mdash; it delivers instantly.</div>`;
      return;
    }
    msgContainer.innerHTML = messages.map((m) => {
      const mine = m.sender_id === currentUser?.id;
      return `
        <div class="ca-dm-msg ${mine ? "is-mine" : "is-peer"}">
          <div class="ca-dm-bubble">${esc(m.body)}</div>
          <span class="ca-dm-msg-meta">${esc(formatTimeShort(m.created_at))}${mine ? (m.is_read ? " · ✓✓" : " · ✓") : ""}</span>
        </div>`;
    }).join("");
    if (scrollToEnd) {
      msgContainer.scrollTop = msgContainer.scrollHeight;
    }
  }

  function showInboxView() {
    activeThread = null;
    threadPane.hidden = true;
    inboxPane.hidden = false;
    renderInbox();
  }

  async function openThread(thread) {
    activeThread = thread;
    inboxPane.hidden = true;
    threadPane.hidden = false;
    document.getElementById("caDmPeerName").textContent = thread.peer_name;
    document.getElementById("caDmPeerSub").textContent = `@${thread.peer_username || "member"}${thread.peer_city ? ` · ${thread.peer_city}` : ""}`;
    paintAvatar(document.getElementById("caDmPeerAvatar"), thread.peer_avatar, thread.peer_name, thread.peer_is_official);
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
      if (activeThread) await loadMessagesForThread(activeThread);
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

  /* ---------- Event Listeners ---------- */
  host.querySelectorAll("[data-dm-close]").forEach((el) => el.addEventListener("click", closeModal));
  document.getElementById("caDmBackBtn")?.addEventListener("click", () => {
    showInboxView();
    refreshInboxData();
  });
  dmSearch?.addEventListener("input", renderInbox);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) closeModal();
  });

  document.getElementById("caDmComposer")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const body = dmInput.value.trim();
    if (!body || !activeThread || !currentUser) return;
    const sb = getSb();
    if (!sb) return;

    const isStudioSender =
      currentProfile?.role === "admin" ||
      (activeThread.studio_id && currentUser.id === activeThread.studio_id);

    dmSendBtn.disabled = true;
    try {
      const { error } = await sb.from("direct_messages").insert({
        thread_key: activeThread.thread_key,
        customer_id: activeThread.customer_id,
        studio_id: activeThread.studio_id || null,
        sender_id: currentUser.id,
        sender_role: isStudioSender ? "studio" : "customer",
        body
      });
      if (error) {
        if (isMissingSchemaError(error)) {
          tableReady = false;
          showInboxView();
          if (setupNotice) setupNotice.hidden = false;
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

  /* ---------- Init ---------- */
  window.ClickAstraDM = {
    openInbox,
    refreshUnread: refreshInboxData,
    getUnreadCount: () => unreadTotal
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
