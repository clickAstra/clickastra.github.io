/* ==========================================================================
   ClickAstra Studio & Films — Instant 1-Tap Luxury Theme Switcher
   Switches cleanly between:
   - "obsidian" : Royal Obsidian Gold (#09090B + #D6B16A) [Default]
   - "glacier"  : Glacier Blue (#62A7EA) + Navy (#0C1B48) + Lemon (#F2EA1E)
   ========================================================================== */

(() => {
  const THEME_KEY = "clickastra_theme_v1";
  const THEMES = {
    obsidian: { id: "obsidian", short: "Gold", label: "Royal Gold", meta: "#09090B" },
    glacier: { id: "glacier", short: "Glacier", label: "Glacier Navy", meta: "#0C1B48" }
  };

  let curTheme = "obsidian";
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved && THEMES[saved]) curTheme = saved;
  } catch { /* ignore */ }

  function toast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    window.setTimeout(() => el.classList.remove("is-visible"), 2400);
  }

  function applyTheme(id, announce = false) {
    curTheme = THEMES[id] ? id : "obsidian";
    const info = THEMES[curTheme];
    document.documentElement.setAttribute("data-theme", curTheme);

    const metaEl = document.querySelector('meta[name="theme-color"]');
    if (metaEl) metaEl.setAttribute("content", info.meta);

    try { window.localStorage.setItem(THEME_KEY, curTheme); } catch { /* ignore */ }

    document.querySelectorAll(".ca-theme-btn__label").forEach((el) => {
      el.textContent = info.short;
    });
    document.querySelectorAll(".ca-theme-drawer-btn__name").forEach((el) => {
      el.textContent = info.label;
    });

    if (announce) {
      toast(curTheme === "glacier"
        ? "Glacier Blue & Navy (#62A7EA) theme active!"
        : "Royal Obsidian Gold (#D6B16A) theme active!");
    }
  }

  function toggleTheme() {
    applyTheme(curTheme === "obsidian" ? "glacier" : "obsidian", true);
  }

  function mountThemeButtons() {
    if (!document.getElementById("caThemeBtn")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "caThemeBtn";
      btn.className = "ca-theme-btn";
      btn.setAttribute("aria-label", "Switch color theme between Royal Gold and Glacier Navy");
      btn.title = "Switch Theme (Royal Gold / Glacier Blue)";
      btn.innerHTML = `<span class="ca-theme-swatch" aria-hidden="true"></span><span class="ca-theme-btn__label">${THEMES[curTheme].short}</span>`;
      btn.addEventListener("click", toggleTheme);

      const headerActions = document.querySelector(".site-header__actions");
      const portalRight = document.querySelector(".portal-header__right");
      const ggRight = document.querySelector(".gg-top__right");

      if (headerActions) {
        const i18nBtn = document.getElementById("i18nTriggerBtn");
        const menuToggle = document.getElementById("menuToggle");
        if (i18nBtn) headerActions.insertBefore(btn, i18nBtn);
        else if (menuToggle) headerActions.insertBefore(btn, menuToggle);
        else headerActions.appendChild(btn);
      } else if (portalRight) {
        const i18nBtn = document.getElementById("i18nTriggerBtn");
        if (i18nBtn) portalRight.insertBefore(btn, i18nBtn);
        else portalRight.insertBefore(btn, portalRight.firstChild);
      } else if (ggRight) {
        const i18nBtn = document.getElementById("i18nTriggerBtn");
        if (i18nBtn) ggRight.insertBefore(btn, i18nBtn);
        else ggRight.appendChild(btn);
      }
    }

    const drawerFooter = document.querySelector(".mobile-drawer__footer");
    if (drawerFooter && !drawerFooter.querySelector(".ca-theme-drawer-btn")) {
      const dBtn = document.createElement("button");
      dBtn.type = "button";
      dBtn.className = "ca-theme-drawer-btn";
      dBtn.innerHTML = `<span class="ca-theme-swatch" aria-hidden="true"></span><span>Theme:</span><strong class="ca-theme-drawer-btn__name">${THEMES[curTheme].label}</strong>`;
      dBtn.addEventListener("click", toggleTheme);
      drawerFooter.appendChild(dBtn);
    }
  }

  applyTheme(curTheme, false);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountThemeButtons);
  } else {
    mountThemeButtons();
  }

  window.ClickAstraTheme = {
    getTheme: () => curTheme,
    setTheme: (t) => applyTheme(t, true),
    toggle: toggleTheme
  };
})();
