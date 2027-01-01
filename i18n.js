/* ==========================================================================
   ClickAstra Studio & Films — Universal Multi-Language Engine (14 Languages)
   Supports: English, Hindi, Bundelkhandi, Bhojpuri, Punjabi, Sanskrit,
             Tamil, Telugu, Marathi, Gujarati, Bengali, Kannada, Malayalam, Urdu
   - English default on first load; selection persists in localStorage
   - Preserves WebGL canvases, Scrambler intro & dynamic Supabase cards cleanly
   ========================================================================== */

(() => {
  const STORAGE_KEY = "clickastra_lang";
  const LANGS = window.CLICKASTRA_LANGS || [{ code: "en", native: "English", label: "English", badge: "EN" }];
  const DATA = window.CLICKASTRA_I18N_DATA || {};
  const HTML_DATA = window.CLICKASTRA_I18N_HTML || {};

  const DYNAMIC_WORDS = {
    hi: { save: "बचत", book: "बुक करें", pkg: "पैकेज", selected: "चयनित:" },
    bns: { save: "फायदा", book: "बुक करो", pkg: "पैकेज", selected: "चयनित:" },
    bho: { save: "बचत", book: "बुक करीं", pkg: "पैकेज", selected: "चयनित:" },
    pa: { save: "ਬਚਤ", book: "ਬੁੱਕ ਕਰੋ", pkg: "ਪੈਕੇਜ", selected: "ਚੁਣਿਆ:" },
    sa: { save: "रक्षणम्", book: "आरक्षतु", pkg: "सङ्ग्रहः", selected: "चयनितम्:" },
    ta: { save: "சேமிப்பு", book: "பதிவு", pkg: "தொகுப்பு", selected: "தேர்வு:" },
    te: { save: "ఆదా", book: "బుక్", pkg: "ప్యాకేజీ", selected: "ఎంపిక:" },
    mr: { save: "बचत", book: "बुक करा", pkg: "पॅकेज", selected: "निवडलेले:" },
    gu: { save: "બચત", book: "બુક કરો", pkg: "પેકેજ", selected: "પસંદ:" },
    bn: { save: "সাশ্রয়", book: "বুক করুন", pkg: "প্যাকেজ", selected: "নির্বাচিত:" },
    kn: { save: "ಉಳಿತಾಯ", book: "ಬುಕ್", pkg: "ಪ್ಯಾಕೇಜ್", selected: "ಆಯ್ಕೆ:" },
    ml: { save: "ലാഭം", book: "ബുക്ക്", pkg: "പാക്കേജ്", selected: "തിരഞ്ഞെടുത്തത്:" },
    ur: { save: "بچت", book: "بُک کریں", pkg: "پیکج", selected: "منتخب:" }
  };

  let curLang = "en";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && LANGS.some((l) => l.code === saved)) curLang = saved;
  } catch {
    curLang = "en";
  }

  const origTextMap = new WeakMap();
  const lastWrittenMap = new WeakMap();
  const origPhMap = new WeakMap();
  const origHtmlMap = new Map();
  let isApplying = false;

  function norm(str) {
    return String(str || "")
      .replace(/\u00a0/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function t(rawStr, code = curLang) {
    if (!rawStr || code === "en") return rawStr;
    const dict = DATA[code] || {};
    const cleaned = norm(rawStr);
    if (!cleaned) return rawStr;

    if (dict[cleaned]) return dict[cleaned];

    /* Arrow-suffixed / prefixed helpers ("Open Gallery →", "← Back") */
    const trailMatch = cleaned.match(/^(.+?)\s*([→←↗]+)$/);
    if (trailMatch) {
      const base = trailMatch[1].trim();
      const tr = dict[base];
      if (tr) return `${tr} ${trailMatch[2]}`;
    }
    const leadMatch = cleaned.match(/^([→←↗]+)\s*(.+)$/);
    if (leadMatch) {
      const base = leadMatch[2].trim();
      const tr = dict[base];
      if (tr) return `${leadMatch[1]} ${tr}`;
    }

    const dyn = DYNAMIC_WORDS[code];
    if (dyn) {
      const saveM = cleaned.match(/^Save\s+(.+)$/i);
      if (saveM) return `${dyn.save} ${saveM[1]}`;

      const bookM = cleaned.match(/^Book\s+([A-Za-z0-9\s]+?)\s*[—-]\s*(₹.+)$/i);
      if (bookM) {
        const tierRaw = bookM[1].trim();
        const tierTr = dict[tierRaw] || tierRaw;
        return `${dyn.book} ${tierTr} — ${bookM[2]}`;
      }

      const bookBtnPlus = cleaned.match(/^BOOK DATE\s*\+$/i);
      if (bookBtnPlus && dict["BOOK DATE"]) return `${dict["BOOK DATE"]} +`;

      const pkgM = cleaned.match(/^Package\s+(\d+)(?:\s*·\s*(.+))?$/i);
      if (pkgM) {
        const sub = pkgM[2] ? ` · ${dict[pkgM[2].trim()] || pkgM[2].trim()}` : "";
        return `${dyn.pkg} ${pkgM[1]}${sub}`;
      }

      const selM = cleaned.match(/^Selected:\s*(.+)$/i);
      if (selM) return `${dyn.selected} ${selM[1]}`;
    }

    return rawStr;
  }

  function applyHtmlSelectors(code) {
    const htmlMap = HTML_DATA[code] || {};
    const allSelectors = new Set();
    Object.values(HTML_DATA).forEach((m) => Object.keys(m).forEach((sel) => allSelectors.add(sel)));

    allSelectors.forEach((sel) => {
      const els = document.querySelectorAll(sel);
      els.forEach((el) => {
        if (!origHtmlMap.has(el)) {
          origHtmlMap.set(el, {
            html: el.innerHTML,
            lines: el.dataset.lines || null
          });
        }
        const orig = origHtmlMap.get(el);
        if (code === "en" || !htmlMap[sel]) {
          if (orig.lines !== null) el.dataset.lines = orig.lines;
          if (el.innerHTML !== orig.html) el.innerHTML = orig.html;
          delete el.dataset.i18nHtmlDone;
        } else {
          const nextHtml = htmlMap[sel];
          if (orig.lines !== null) {
            const tmp = document.createElement("div");
            tmp.innerHTML = nextHtml;
            const nextLns = Array.from(tmp.querySelectorAll(".ln"));
            const curLns = Array.from(el.querySelectorAll(".ln"));
            if (nextLns.length) el.dataset.lines = nextLns.map((s) => s.textContent).join("|");
            if (curLns.length === nextLns.length && curLns.length > 0) {
              curLns.forEach((sp, i) => {
                if (sp.textContent !== nextLns[i].textContent) sp.textContent = nextLns[i].textContent;
              });
            } else if (el.innerHTML !== nextHtml) {
              el.innerHTML = nextHtml;
            }
          } else if (el.innerHTML !== nextHtml) {
            el.innerHTML = nextHtml;
          }
          el.dataset.i18nHtmlDone = "1";
        }
      });
    });

    /* Sync gold-hero [data-scr] eyebrows */
    document.querySelectorAll("[data-scr]").forEach((el) => {
      if (!el.dataset.i18nOrigScr) el.dataset.i18nOrigScr = el.dataset.scr;
      const base = el.dataset.i18nOrigScr;
      const tr = code === "en" ? base : t(base, code);
      el.dataset.scr = tr;
      const sp = el.querySelector("span");
      if (sp) sp.textContent = tr;
    });
  }

  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "SVG", "CANVAS", "CODE", "PRE"]);

  function shouldSkipNode(node) {
    const p = node.parentElement;
    if (!p) return true;
    if (SKIP_TAGS.has(p.tagName)) return true;
    if (p.closest("#i18nModal, .i18n-btn, .i18n-drawer-btn, [data-no-i18n]")) return true;
    if (p.closest("[data-i18n-html-done='1'], .gh-h, [data-scr]")) return true;
    return false;
  }

  function applyTextNodes(root, code) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      if (shouldSkipNode(node)) continue;
      const cur = node.nodeValue;
      if (!cur || !cur.trim()) continue;

      /* Track original English string; update if external JS replaced text */
      if (!origTextMap.has(node)) {
        origTextMap.set(node, cur);
      } else if (lastWrittenMap.has(node) && cur !== lastWrittenMap.get(node)) {
        origTextMap.set(node, cur);
      }

      const orig = origTextMap.get(node);
      if (code === "en") {
        if (cur !== orig) {
          node.nodeValue = orig;
          lastWrittenMap.set(node, orig);
        }
        continue;
      }

      const translatedCore = t(orig, code);
      if (translatedCore && translatedCore !== orig) {
        const lead = orig.match(/^\s*/)[0];
        const trail = orig.match(/\s*$/)[0];
        const out = `${lead}${translatedCore}${trail}`;
        if (cur !== out) {
          node.nodeValue = out;
          lastWrittenMap.set(node, out);
        }
      } else if (cur !== orig) {
        node.nodeValue = orig;
        lastWrittenMap.set(node, orig);
      }
    }

    root.querySelectorAll("input[placeholder], textarea[placeholder]").forEach((inp) => {
      if (inp.closest("#i18nModal")) return;
      if (!origPhMap.has(inp)) origPhMap.set(inp, inp.getAttribute("placeholder"));
      const orig = origPhMap.get(inp);
      inp.setAttribute("placeholder", code === "en" ? orig : t(orig, code));
    });
  }

  function syncTriggerBadges(code) {
    const info = LANGS.find((l) => l.code === code) || LANGS[0];
    document.querySelectorAll(".i18n-btn__code").forEach((el) => {
      el.textContent = info.badge;
    });
    document.querySelectorAll(".i18n-drawer-btn__name").forEach((el) => {
      el.textContent = info.native;
    });
    document.querySelectorAll(".i18n-choice").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.lang === code);
      btn.setAttribute("aria-pressed", String(btn.dataset.lang === code));
    });
  }

  function applyLanguage(code) {
    if (!LANGS.some((l) => l.code === code)) code = "en";
    curLang = code;
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch {
      /* ignore storage errors */
    }
    document.documentElement.lang = code === "bns" ? "hi" : code;
    isApplying = true;
    try {
      applyHtmlSelectors(code);
      applyTextNodes(document.body, code);
      syncTriggerBadges(code);
    } finally {
      isApplying = false;
    }
    window.dispatchEvent(new CustomEvent("clickastra:langchange", { detail: { lang: code } }));
  }

  /* ---------- UI: Header Button + Mobile Drawer Pill + 3D Language Modal ---------- */
  function createTriggerBtn() {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "i18n-btn";
    btn.id = "i18nTriggerBtn";
    btn.setAttribute("aria-label", "Change website language");
    btn.setAttribute("title", "Language / भाषा चुनें");
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5"/>
        <path d="M2.8 12h18.4M12 2.5c2.6 2.8 4 6 4 9.5s-1.4 6.7-4 9.5c-2.6-2.8-4-6-4-9.5s1.4-6.7 4-9.5z"/>
      </svg>
      <span class="i18n-btn__code">EN</span>
    `;
    btn.addEventListener("click", openModal);
    return btn;
  }

  let modalEl = null;

  function buildModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement("div");
    modalEl.className = "i18n-modal";
    modalEl.id = "i18nModal";
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    modalEl.setAttribute("aria-labelledby", "i18nModalTitle");
    modalEl.hidden = true;

    const cardsHtml = LANGS.map(
      (l) => `
      <button type="button" class="i18n-choice${l.code === curLang ? " is-active" : ""}" data-lang="${l.code}" aria-pressed="${l.code === curLang}">
        <strong>${l.native}</strong>
        <span>${l.label}</span>
      </button>`
    ).join("");

    modalEl.innerHTML = `
      <div class="i18n-modal__backdrop" data-i18n-close="true"></div>
      <div class="i18n-modal__card">
        <button type="button" class="i18n-modal__close" id="i18nModalClose" aria-label="Close language selector">&times;</button>
        <h2 class="i18n-modal__title" id="i18nModalTitle">Choose <em>Language</em> &middot; भाषा चुनें</h2>
        <p class="i18n-modal__sub">Switch the entire ClickAstra studio website into any of 14 languages instantly.</p>
        <input type="search" class="i18n-search" id="i18nSearch" placeholder="Search: Hindi, Bundelkhandi, Bhojpuri, Tamil, Punjabi..." aria-label="Filter languages" />
        <div class="i18n-grid" id="i18nGrid">${cardsHtml}</div>
      </div>
    `;
    document.body.appendChild(modalEl);

    const searchInp = modalEl.querySelector("#i18nSearch");
    const grid = modalEl.querySelector("#i18nGrid");
    const closeBtn = modalEl.querySelector("#i18nModalClose");

    grid.addEventListener("click", (e) => {
      const choice = e.target.closest(".i18n-choice");
      if (!choice) return;
      applyLanguage(choice.dataset.lang);
      closeModal();
    });

    searchInp.addEventListener("input", () => {
      const q = norm(searchInp.value).toLowerCase();
      Array.from(grid.children).forEach((btn) => {
        const hay = `${btn.textContent} ${btn.dataset.lang}`.toLowerCase();
        btn.hidden = Boolean(q && !hay.includes(q));
      });
    });

    closeBtn.addEventListener("click", closeModal);
    modalEl.addEventListener("click", (e) => {
      if (e.target.dataset.i18nClose === "true") closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modalEl && !modalEl.hidden) closeModal();
    });

    return modalEl;
  }

  function openModal() {
    const m = buildModal();
    const drawer = document.getElementById("mobileDrawer");
    const toggle = document.getElementById("menuToggle");
    if (drawer && !drawer.hidden) {
      drawer.hidden = true;
      toggle?.setAttribute("aria-expanded", "false");
    }
    m.hidden = false;
    document.body.classList.add("no-scroll");
    m.querySelector("#i18nSearch")?.focus();
  }

  function closeModal() {
    if (!modalEl || modalEl.hidden) return;
    modalEl.hidden = true;
    document.body.classList.remove("no-scroll");
  }

  function mountUI() {
    if (!document.getElementById("i18nTriggerBtn")) {
      const headerActions = document.querySelector(".site-header__actions");
      const portalRight = document.querySelector(".portal-header__right");
      const ggRight = document.querySelector(".gg-top__right");

      if (headerActions) {
        const menuToggle = document.getElementById("menuToggle");
        const btn = createTriggerBtn();
        if (menuToggle) headerActions.insertBefore(btn, menuToggle);
        else headerActions.appendChild(btn);
      } else if (portalRight) {
        const btn = createTriggerBtn();
        portalRight.insertBefore(btn, portalRight.firstChild);
      } else if (ggRight) {
        const gridBtn = document.getElementById("ggGridToggle");
        const btn = createTriggerBtn();
        if (gridBtn) ggRight.insertBefore(btn, gridBtn);
        else ggRight.appendChild(btn);
      }
    }

    const drawerFooter = document.querySelector(".mobile-drawer__footer");
    if (drawerFooter && !drawerFooter.querySelector(".i18n-drawer-btn")) {
      const dBtn = document.createElement("button");
      dBtn.type = "button";
      dBtn.className = "i18n-drawer-btn";
      dBtn.innerHTML = `<span>🌐 Language:</span><strong class="i18n-drawer-btn__name">English</strong>`;
      dBtn.addEventListener("click", openModal);
      drawerFooter.appendChild(dBtn);
    }

    syncTriggerBadges(curLang);
  }

  mountUI();
  if (curLang !== "en") {
    applyLanguage(curLang);
  }

  /* Watch dynamically injected UI (Packages Modal tabs, Supabase sync, Exhibition frames, Carousel) */
  if ("MutationObserver" in window) {
    let mutTimer = 0;
    const mo = new MutationObserver(() => {
      if (isApplying || curLang === "en") return;
      window.clearTimeout(mutTimer);
      mutTimer = window.setTimeout(() => {
        if (curLang === "en" || isApplying) return;
        isApplying = true;
        try {
          applyHtmlSelectors(curLang);
          applyTextNodes(document.body, curLang);
        } finally {
          isApplying = false;
        }
      }, 45);
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  window.ClickAstraI18n = {
    getLang: () => curLang,
    setLang: applyLanguage,
    openModal,
    t
  };
})();
