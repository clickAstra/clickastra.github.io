/* ==========================================================================
   ClickAstra — Thermal Receipt Printer (Vanilla JS Port)
   Forest-green printer body (#1d4a38) + Cream perforated receipt paper
   - Stepped motor print feed animation (21 lines, uneven layout breaths)
   - Pointer drag/flick tear-off physics (TEAR = 74px, HOLD = 0.24)
   - Advance / Payment preset selector (Actual / 25% / 50% / Full)
   - Offline high-res PNG Download (HTML5 Canvas) + WhatsApp Share button
   ========================================================================== */

(() => {
  const CFG = window.CLICKASTRA_CONFIG || {};
  const STUDIO_WA = CFG.STUDIO_WHATSAPP || "917651841247";
  const STUDIO_NAME = CFG.STUDIO_NAME || "ClickAstra Studio & Films";
  const STUDIO_IG = CFG.STUDIO_INSTAGRAM || "@clickastra.in";

  const TEAR = 74;
  const HOLD = 0.24;
  const REST = { y: 30, r: -2.2 };
  const LINES = 21;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const formatINR = (num) => "₹" + new Intl.NumberFormat("en-IN").format(Math.round(Number(num) || 0));
  const formatINRCanvas = (num) => "Rs. " + new Intl.NumberFormat("en-IN").format(Math.round(Number(num) || 0));
  const formatDate = (s) => {
    if (!s) return "TBD";
    const d = new Date(String(s).length === 10 ? `${s}T00:00:00` : s);
    return Number.isNaN(d.getTime()) ? String(s) : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };
  const waPhone = (raw) => {
    const d = String(raw || "").replace(/\D/g, "");
    return !d ? "" : d.length === 10 ? `91${d}` : d;
  };
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* Stepped motor feed curve */
  const FEED = (() => {
    const at = [0];
    const times = [0];
    const weight = Array.from({ length: LINES }, (_, i) => 1 + ((i * 7) % 5) * 0.13 + (i === 4 || i === 11 || i === 16 ? 0.9 : 0));
    const sum = weight.reduce((a, b) => a + b, 0);
    let t = 0;
    weight.forEach((w, i) => {
      at.push((i + 1) / LINES, (i + 1) / LINES);
      times.push((t + Math.min(0.62, w * 0.6)) / sum, i === LINES - 1 ? 1 : (t + w) / sum);
      t += w;
    });
    return { at, times };
  })();

  function sampleFeed(p) {
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    for (let i = 0; i < FEED.times.length - 1; i++) {
      const t0 = FEED.times[i];
      const t1 = FEED.times[i + 1];
      if (p >= t0 && p <= t1) {
        const span = t1 - t0 || 1;
        return FEED.at[i] + ((p - t0) / span) * (FEED.at[i + 1] - FEED.at[i]);
      }
    }
    return 1;
  }

  function bookingRef(booking) {
    const src = String(booking?.id || booking?.client_name || "0417");
    let h = 7;
    for (let i = 0; i < src.length; i++) h = (h * 31 + src.charCodeAt(i)) % 9973;
    return String(1000 + (h % 9000));
  }

  function seedFromRef(ref) {
    let h = 7;
    for (let i = 0; i < ref.length; i++) h = (h * 31 + ref.charCodeAt(i)) % 9973;
    return h;
  }

  const BAR_WIDTHS = [1.3, 2.6, 1.3, 3.2, 0, 2];

  const reducedQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const isReduced = () => Boolean(reducedQuery?.matches);

  /* ---------- Build Reusable Modal Once ---------- */
  let modal = null;
  let els = {};
  let activeBooking = null;
  let activeOpts = { isAdmin: false, studioName: STUDIO_NAME, studioWa: STUDIO_WA };
  let phase = "idle"; // idle | printing | printed | torn | leaving
  let preset = "actual"; // actual | 25 | 50 | 100
  let curBalShown = 0;

  let fedVal = 0;
  let px = 0;
  let py = 0;
  let pr = 0;
  let pFade = 1;
  let gripVal = 0;
  let rafIds = new Set();
  let autoTimer = null;
  let drag = null;
  let lastVelX = 0;
  let lastVelY = 0;
  let lastMoveT = 0;

  function stopAllAnims() {
    rafIds.forEach((id) => cancelAnimationFrame(id));
    rafIds.clear();
    if (autoTimer) {
      clearTimeout(autoTimer);
      autoTimer = null;
    }
  }

  function runTween(from, to, durationMs, easeFn, onUpdate, onDone) {
    if (isReduced() || durationMs <= 0) {
      onUpdate(to);
      onDone?.();
      return () => {};
    }
    const start = performance.now();
    let cancelled = false;
    let id = 0;
    const step = (now) => {
      if (cancelled) return;
      rafIds.delete(id);
      const t = Math.min(1, (now - start) / durationMs);
      onUpdate(from + (to - from) * easeFn(t));
      if (t < 1) {
        id = requestAnimationFrame(step);
        rafIds.add(id);
      } else {
        onDone?.();
      }
    };
    id = requestAnimationFrame(step);
    rafIds.add(id);
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
      rafIds.delete(id);
    };
  }

  function runSpring(from, to, initVel, stiffness, damping, onUpdate, onDone) {
    if (isReduced()) {
      onUpdate(to);
      onDone?.();
      return () => {};
    }
    let val = from;
    let vel = initVel || 0;
    let prev = performance.now();
    let cancelled = false;
    let id = 0;
    const step = (now) => {
      if (cancelled) return;
      rafIds.delete(id);
      const dt = Math.min(0.032, Math.max(0.004, (now - prev) / 1000));
      prev = now;
      const acc = -stiffness * (val - to) - damping * vel;
      vel += acc * dt;
      val += vel * dt;
      if (Math.abs(val - to) < 0.15 && Math.abs(vel) < 0.8) {
        onUpdate(to);
        onDone?.();
        return;
      }
      onUpdate(val);
      id = requestAnimationFrame(step);
      rafIds.add(id);
    };
    id = requestAnimationFrame(step);
    rafIds.add(id);
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
      rafIds.delete(id);
    };
  }

  let stopX = null;
  let stopY = null;
  let stopR = null;
  let stopGrip = null;
  let stopAmt = null;

  function applyPaperTransform() {
    if (!els.mover) return;
    const pct = (fedVal - 1) * 100;
    els.mover.style.transform = `translate(${px.toFixed(2)}px, calc(${pct.toFixed(2)}% + ${py.toFixed(2)}px)) rotate(${pr.toFixed(2)}deg)`;
    els.mover.style.opacity = String(pFade);
  }

  function computeNumbers() {
    const rate = Math.max(0, Number(activeBooking?.package_price) || 0);
    const actualAdv = Math.max(0, Number(activeBooking?.advance_paid) || 0);
    let advance = actualAdv;
    let isEstimate = false;
    if (preset === "25") {
      advance = Math.round(rate * 0.25);
      isEstimate = advance !== actualAdv;
    } else if (preset === "50") {
      advance = Math.round(rate * 0.5);
      isEstimate = advance !== actualAdv;
    } else if (preset === "100") {
      advance = rate;
      isEstimate = advance !== actualAdv;
    }
    const balance = Math.max(0, rate - advance);
    return { rate, advance, balance, isEstimate, actualAdv };
  }

  function buildReceiptText() {
    const b = activeBooking;
    if (!b) return "";
    const ref = bookingRef(b);
    const { rate, advance, balance, isEstimate } = computeNumbers();
    const sName = activeOpts.studioName || STUDIO_NAME;
    return [
      `*${sName} — Booking Receipt*`,
      `Ref: #${ref} · Status: ${String(b.status || "pending").toUpperCase()}`,
      `————————————`,
      `Client: ${b.client_name}`,
      b.client_phone ? `Phone: ${b.client_phone}` : null,
      `Event Date: ${formatDate(b.event_date)}`,
      `City / Venue: ${b.event_city || "—"}`,
      `Event Type: ${b.event_type || "Wedding"}`,
      `Package: ${b.package_name || "Custom Package"}`,
      `————————————`,
      `Package Rate: ${rate ? formatINR(rate) : "Custom Quote"}`,
      `${isEstimate ? "Advance (Est.)" : "Advance Paid"}: ${formatINR(advance)}`,
      `*Balance Due: ${rate ? (balance === 0 ? "PAID IN FULL (₹0)" : formatINR(balance)) : "TBD"}*`,
      `————————————`,
      `Rath, Hamirpur, UP · ${STUDIO_IG}`
    ].filter(Boolean).join("\n");
  }

  function setActionLabel(text) {
    if (!els.actionBtn) return;
    const prevSpan = els.actionBtn.querySelector(".rp-action-label:not(.is-leaving)");
    if (prevSpan && prevSpan.textContent === text) return;
    if (prevSpan) {
      prevSpan.classList.add("is-leaving");
      setTimeout(() => prevSpan.remove(), 190);
    }
    const nextSpan = document.createElement("span");
    nextSpan.className = "rp-action-label is-entering";
    nextSpan.textContent = text;
    els.actionBtn.appendChild(nextSpan);
    requestAnimationFrame(() => requestAnimationFrame(() => nextSpan.classList.remove("is-entering")));
  }

  function updateUI() {
    if (!activeBooking) return;
    const b = activeBooking;
    const { rate, advance, balance, isEstimate } = computeNumbers();
    const ref = bookingRef(b);
    const seed = seedFromRef(ref);
    const out = phase === "printed" || phase === "torn";
    const cut = phase === "torn" || phase === "leaving";

    /* LCD & Status */
    els.lcdLabel.textContent = rate === 0 ? "Quote Status" : balance === 0 ? "Balance (Paid)" : isEstimate ? "Est. Balance" : "Balance Due";
    stopAmt?.();
    if (rate === 0) {
      els.lcdAmount.textContent = "Custom";
    } else {
      stopAmt = runTween(curBalShown, balance, 320, (t) => 1 - Math.pow(1 - t, 3), (v) => {
        curBalShown = v;
        els.lcdAmount.textContent = formatINR(v);
      });
    }

    const statusMap = { idle: "Ready", printing: "Printing", printed: "Pull to tear", torn: "Thank you", leaving: "Ready" };
    els.statusText.textContent = statusMap[phase];
    els.led.classList.toggle("is-printing", phase === "printing");
    els.printer.classList.toggle("is-printing", phase === "printing");

    /* Presets */
    els.presets.forEach((btn) => {
      const sel = btn.dataset.preset === preset;
      btn.classList.toggle("is-selected", sel);
      btn.setAttribute("aria-checked", String(sel));
      btn.disabled = phase !== "idle";
    });

    /* Action button */
    const actionMap = { idle: "Print receipt", printing: "Printing", printed: "Tear off", torn: "New receipt", leaving: "New receipt" };
    setActionLabel(actionMap[phase]);
    els.actionBtn.classList.toggle("is-busy", phase === "printing" || phase === "leaving");
    els.actionBtn.setAttribute("aria-disabled", String(phase === "printing" || phase === "leaving"));

    /* Paper visual states */
    els.stub.hidden = !cut;
    els.roll.hidden = cut;
    els.paper.classList.toggle("is-cut", cut);
    els.shade.classList.toggle("is-hidden", phase === "idle" || cut);
    els.mover.classList.toggle("is-out", out);
    els.mover.classList.toggle("is-printed", phase === "printed");
    els.mover.setAttribute("aria-hidden", String(!out));
    els.hint.textContent =
      phase === "printed"
        ? "Tip: Drag receipt downward to tear it off!"
        : phase === "torn"
        ? "Receipt torn! Drag around, Download PNG, or Share."
        : "";

    /* Fill thermal receipt text */
    const shortPkg = String(b.package_name || "Wedding Package").replace(/\s*\([^)]*\)\s*$/, "").trim();
    const sName = activeOpts.studioName || STUDIO_NAME;
    const bars = Array.from({ length: 55 }, (_, i) => {
      const w = BAR_WIDTHS[(i * 13 + seed + ((i * i) % 7)) % 6];
      return w > 0 ? `<rect x="${i * 4}" width="${w}" height="32" fill="#2a2926"/>` : "";
    }).join("");

    els.paper.innerHTML = `
      <p class="rp-store">${esc(sName)}</p>
      <p class="rp-addr">Rath, Hamirpur, UP &middot; +91 7651841247</p>
      <div class="rp-rule"></div>
      <p class="rp-row"><span>Ref #${esc(ref)}</span><span>${esc(String(b.status || "pending").toUpperCase())}</span></p>
      <p class="rp-row"><span class="rp-row__left">Event: ${esc(formatDate(b.event_date))}</span></p>
      <p class="rp-row"><span class="rp-row__left">${esc(b.event_city || "—")}</span></p>
      <div class="rp-rule"></div>
      <p class="rp-row"><span class="rp-row__left"><strong>${esc(b.client_name)}</strong></span></p>
      ${b.client_phone ? `<p class="rp-row"><span class="rp-row__left">${esc(b.client_phone)}</span></p>` : ""}
      <p class="rp-row"><span class="rp-row__left">${esc(b.event_type || "Wedding")}</span></p>
      <p class="rp-row"><span class="rp-row__left">1 ${esc(shortPkg)}</span><span class="rp-row__right">${esc(rate ? formatINR(rate) : "Quote")}</span></p>
      <div class="rp-rule"></div>
      <p class="rp-row"><span>Package Rate</span><span class="rp-row__right">${esc(rate ? formatINR(rate) : "Custom")}</span></p>
      <p class="rp-row"><span>${isEstimate ? "Advance (Est.)" : "Advance Paid"}</span><span class="rp-row__right">- ${esc(formatINR(advance))}</span></p>
      <p class="rp-row rp-row--total"><span>${balance === 0 && rate > 0 ? "PAID IN FULL" : "Balance Due"}</span><span class="rp-row__right">${esc(rate ? formatINR(balance) : "TBD")}</span></p>
      ${isEstimate ? `<div style="text-align:center;"><span class="rp-badge-est">Preview Estimate (${preset === "100" ? "Full" : preset + "%"})</span></div>` : ""}
      <svg viewBox="0 0 220 32" preserveAspectRatio="none" class="rp-barcode" aria-hidden="true">${bars}</svg>
      <p class="rp-msg">Thank you &middot; ${esc(STUDIO_IG)}</p>
    `;

    /* WhatsApp Share Link */
    const waTarget = activeOpts.isAdmin ? waPhone(b.client_phone) : (activeOpts.studioWa || STUDIO_WA);
    els.waBtn.href = `https://wa.me/${encodeURIComponent(waTarget || STUDIO_WA)}?text=${encodeURIComponent(buildReceiptText())}`;
    els.waBtn.textContent = activeOpts.isAdmin ? "Share to Client" : "Send on WhatsApp";
  }

  function settlePaper(vx = 0, vy = 0) {
    stopX?.();
    stopY?.();
    stopR?.();
    stopX = runSpring(px, 0, vx * 0.25, 190, 20, (v) => { px = v; applyPaperTransform(); });
    stopY = runSpring(py, REST.y, vy * 0.25, 190, 20, (v) => { py = v; applyPaperTransform(); });
    stopR = runSpring(pr, REST.r, 0, 170, 18, (v) => { pr = v; applyPaperTransform(); });
  }

  function doPrint() {
    if (phase !== "idle") return;
    if (isReduced()) {
      fedVal = 1;
      phase = "printed";
      applyPaperTransform();
      updateUI();
      return;
    }
    phase = "printing";
    updateUI();
    runTween(0, 1, 2300, sampleFeed, (v) => {
      fedVal = v;
      applyPaperTransform();
    }, () => {
      if (phase === "printing") {
        phase = "printed";
        updateUI();
      }
    });
  }

  function doTear() {
    if (phase === "torn") return;
    phase = "torn";
    try { navigator.vibrate?.([8, 14, 12]); } catch { /* ignore */ }
    updateUI();
  }

  function doNewReceipt() {
    phase = "leaving";
    updateUI();
    if (!isReduced()) {
      runTween(py, REST.y + 90, 240, (t) => t * t, (v) => { py = v; applyPaperTransform(); });
    }
    runTween(pFade, 0, isReduced() ? 120 : 240, (t) => t * t, (v) => {
      pFade = v;
      applyPaperTransform();
    }, () => {
      fedVal = 0;
      px = 0;
      py = 0;
      pr = 0;
      pFade = 1;
      gripVal = 0;
      phase = "idle";
      applyPaperTransform();
      updateUI();
    });
  }

  function followDrag() {
    if (!drag) return;
    if (!drag.free) {
      const pull = drag.dy < 0 ? drag.dy * 0.06 : drag.dy * HOLD;
      py = pull;
      px = drag.dx * 0.03;
      pr = clamp(-drag.dx * 0.014 * clamp(drag.dy / TEAR, 0, 1), -2.4, 2.4);
    } else {
      const g = gripVal;
      py = drag.by + drag.dy - g * drag.held;
      px = drag.bx + drag.dx * (1 - g * 0.97);
      pr = clamp(drag.dx * 0.035, -9, 9) * (1 - g) + pr * g;
    }
    applyPaperTransform();
  }

  /* ---------- Offline High-Res PNG Receipt Export ---------- */
  function downloadReceiptPng() {
    const b = activeBooking;
    if (!b) return;
    const ref = bookingRef(b);
    const seed = seedFromRef(ref);
    const { rate, advance, balance, isEstimate } = computeNumbers();
    const sName = activeOpts.studioName || STUDIO_NAME;
    const shortPkg = String(b.package_name || "Wedding Package").replace(/\s*\([^)]*\)\s*$/, "").trim();

    const W = 720;
    const padX = 54;
    const lines = [];
    lines.push({ kind: "title", text: sName });
    lines.push({ kind: "sub", text: "Rath, Hamirpur, UP  |  +91 7651841247" });
    lines.push({ kind: "rule" });
    lines.push({ kind: "row", l: `Ref #${ref}`, r: String(b.status || "pending").toUpperCase() });
    lines.push({ kind: "row", l: `Event: ${formatDate(b.event_date)}`, r: "" });
    lines.push({ kind: "row", l: `Venue: ${b.event_city || "-"}`, r: "" });
    lines.push({ kind: "rule" });
    lines.push({ kind: "row", l: `Client: ${b.client_name}`, r: "", bold: true });
    if (b.client_phone) lines.push({ kind: "row", l: `Phone: ${b.client_phone}`, r: "" });
    lines.push({ kind: "row", l: `${b.event_type || "Wedding"}`, r: "" });
    lines.push({ kind: "row", l: `1 ${shortPkg}`, r: rate ? formatINRCanvas(rate) : "Quote" });
    lines.push({ kind: "rule" });
    lines.push({ kind: "row", l: "Package Rate", r: rate ? formatINRCanvas(rate) : "Custom" });
    lines.push({ kind: "row", l: isEstimate ? "Advance (Est.)" : "Advance Paid", r: `- ${formatINRCanvas(advance)}` });
    lines.push({ kind: "total", l: balance === 0 && rate > 0 ? "PAID IN FULL" : "Balance Due", r: rate ? formatINRCanvas(balance) : "TBD" });
    if (isEstimate) lines.push({ kind: "sub", text: `[ Preview Estimate: ${preset === "100" ? "Full" : preset + "%"} ]` });

    const H = 190 + lines.length * 40 + 135;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    /* Dark backdrop margin */
    ctx.fillStyle = "#101a15";
    ctx.fillRect(0, 0, W, H);

    const paperX = 48;
    const paperY = 40;
    const paperW = W - 96;
    const paperH = H - 80;
    const tooth = 14;

    /* Zigzag cream receipt polygon */
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;
    ctx.beginPath();
    ctx.moveTo(paperX, paperY + tooth);
    for (let x = paperX; x < paperX + paperW; x += tooth * 2) {
      ctx.lineTo(x + tooth, paperY);
      ctx.lineTo(Math.min(x + tooth * 2, paperX + paperW), paperY + tooth);
    }
    ctx.lineTo(paperX + paperW, paperY + paperH - tooth);
    for (let x = paperX + paperW; x > paperX; x -= tooth * 2) {
      ctx.lineTo(x - tooth, paperY + paperH);
      ctx.lineTo(Math.max(x - tooth * 2, paperX), paperY + paperH - tooth);
    }
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, paperY, 0, paperY + paperH);
    grad.addColorStop(0, "#f3eee2");
    grad.addColorStop(0.45, "#fffdf8");
    grad.addColorStop(1, "#f7f3e8");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    let cy = paperY + 66;
    lines.forEach((ln) => {
      if (ln.kind === "title") {
        ctx.fillStyle = "#1d2621";
        ctx.font = "700 32px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(ln.text, W / 2, cy);
        cy += 38;
      } else if (ln.kind === "sub") {
        ctx.fillStyle = "#55524b";
        ctx.font = "400 20px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.fillText(ln.text, W / 2, cy);
        cy += 36;
      } else if (ln.kind === "rule") {
        ctx.strokeStyle = "rgba(42, 41, 38, 0.35)";
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(paperX + padX - 10, cy - 10);
        ctx.lineTo(paperX + paperW - padX + 10, cy - 10);
        ctx.stroke();
        ctx.setLineDash([]);
        cy += 24;
      } else if (ln.kind === "total") {
        cy += 8;
        ctx.fillStyle = "#1a241f";
        ctx.font = "700 28px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "left";
        ctx.fillText(ln.l, paperX + padX - 10, cy);
        ctx.textAlign = "right";
        ctx.fillText(ln.r, paperX + paperW - padX + 10, cy);
        cy += 44;
      } else {
        ctx.fillStyle = "#2a2926";
        ctx.font = `${ln.bold ? "700" : "400"} 22px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.textAlign = "left";
        ctx.fillText(ln.l.length > 34 ? ln.l.slice(0, 33) + "…" : ln.l, paperX + padX - 10, cy);
        if (ln.r) {
          ctx.textAlign = "right";
          ctx.fillText(ln.r, paperX + paperW - padX + 10, cy);
        }
        cy += 36;
      }
    });

    /* Barcode */
    const bx0 = paperX + padX - 10;
    const bwTotal = paperW - (padX - 10) * 2;
    const step = bwTotal / 55;
    ctx.fillStyle = "#2a2926";
    for (let i = 0; i < 55; i++) {
      const w = BAR_WIDTHS[(i * 13 + seed + ((i * i) % 7)) % 6];
      if (w > 0) ctx.fillRect(bx0 + i * step, cy + 12, (w / 4) * step, 62);
    }
    cy += 110;
    ctx.fillStyle = "#46443d";
    ctx.font = "400 20px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.fillText(`Thank you · ${STUDIO_IG}`, W / 2, cy);

    const safeName = String(b.client_name || "client").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "booking";
    const a = document.createElement("a");
    a.download = `clickastra-receipt-${safeName}-${b.event_date || "date"}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
  }

  function ensureModal() {
    if (modal) return;
    modal = document.createElement("div");
    modal.className = "rp-modal";
    modal.id = "receiptModal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Booking Receipt Printer");
    modal.hidden = true;

    modal.innerHTML = `
      <div class="rp-backdrop" data-rp-close="true"></div>
      <div class="rp-stage">
        <div class="rp-close-row">
          <span class="rp-modal-label">Booking Receipt Printer</span>
          <button type="button" class="rp-close-btn" data-rp-close="true" aria-label="Close receipt printer">&times;</button>
        </div>

        <div class="rp-wrap">
          <div class="rp-printer" id="rpPrinter">
            <div class="rp-lcd">
              <div>
                <p class="rp-lcd__label" id="rpLcdLabel">Balance Due</p>
                <p class="rp-lcd__amount" id="rpLcdAmount">&#8377;0</p>
              </div>
              <p class="rp-status" role="status">
                <span id="rpStatusText">Ready</span>
                <span class="rp-led" id="rpLed" aria-hidden="true"></span>
              </p>
            </div>

            <div class="rp-presets" role="radiogroup" aria-label="Advance payment preset">
              <button type="button" class="rp-preset is-selected" role="radio" aria-checked="true" data-preset="actual">Actual</button>
              <button type="button" class="rp-preset" role="radio" aria-checked="false" data-preset="25">25%</button>
              <button type="button" class="rp-preset" role="radio" aria-checked="false" data-preset="50">50%</button>
              <button type="button" class="rp-preset" role="radio" aria-checked="false" data-preset="100">Full</button>
            </div>

            <button type="button" class="rp-action-btn" id="rpActionBtn">
              <span class="rp-action-label">Print receipt</span>
            </button>

            <div class="rp-slot" aria-hidden="true">
              <span class="rp-stub" id="rpStub" hidden></span>
            </div>
          </div>

          <div class="rp-paper-clip">
            <div class="rp-paper-mover" id="rpMover" role="group" aria-hidden="true">
              <div class="rp-paper-shadow">
                <span class="rp-paper-roll" id="rpRoll" aria-hidden="true"></span>
                <div class="rp-paper" id="rpPaper"></div>
              </div>
            </div>
            <span class="rp-paper-shade is-hidden" id="rpShade" aria-hidden="true"></span>
          </div>
        </div>

        <p class="rp-hint" id="rpHint"></p>

        <div class="rp-extras">
          <button type="button" class="rp-extra-btn rp-extra-btn--dl" id="rpDownloadBtn">
            Download PNG
          </button>
          <a class="rp-extra-btn rp-extra-btn--wa" id="rpWaBtn" href="https://wa.me/${STUDIO_WA}" target="_blank" rel="noopener noreferrer">
            WhatsApp Share
          </a>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    els = {
      printer: modal.querySelector("#rpPrinter"),
      lcdLabel: modal.querySelector("#rpLcdLabel"),
      lcdAmount: modal.querySelector("#rpLcdAmount"),
      statusText: modal.querySelector("#rpStatusText"),
      led: modal.querySelector("#rpLed"),
      presets: Array.from(modal.querySelectorAll(".rp-preset")),
      actionBtn: modal.querySelector("#rpActionBtn"),
      stub: modal.querySelector("#rpStub"),
      mover: modal.querySelector("#rpMover"),
      roll: modal.querySelector("#rpRoll"),
      paper: modal.querySelector("#rpPaper"),
      shade: modal.querySelector("#rpShade"),
      hint: modal.querySelector("#rpHint"),
      dlBtn: modal.querySelector("#rpDownloadBtn"),
      waBtn: modal.querySelector("#rpWaBtn")
    };

    modal.querySelectorAll("[data-rp-close]").forEach((btn) => {
      btn.addEventListener("click", close);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal && !modal.hidden) close();
    });

    els.presets.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (phase !== "idle") return;
        preset = btn.dataset.preset;
        updateUI();
      });
    });

    els.actionBtn.addEventListener("click", () => {
      if (phase === "idle") doPrint();
      else if (phase === "printed") {
        doTear();
        settlePaper(0, 260);
      } else if (phase === "torn") {
        doNewReceipt();
      }
    });

    els.dlBtn.addEventListener("click", downloadReceiptPng);

    /* Pointer Drag / Tear-off Physics */
    els.mover.addEventListener("pointerdown", (e) => {
      if ((phase !== "printed" && phase !== "torn") || drag || (e.pointerType === "mouse" && e.button !== 0)) return;
      try { els.mover.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      stopX?.(); stopY?.(); stopR?.(); stopGrip?.();
      gripVal = 0;
      lastVelX = 0;
      lastVelY = 0;
      lastMoveT = e.timeStamp;
      drag = {
        id: e.pointerId,
        sx: e.clientX,
        sy: e.clientY,
        lx: e.clientX,
        ly: e.clientY,
        bx: px,
        by: phase === "torn" ? py : 0,
        dx: 0,
        dy: 0,
        free: phase === "torn",
        held: 0
      };
    });

    els.mover.addEventListener("pointermove", (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dt = Math.max(8, e.timeStamp - lastMoveT) / 1000;
      lastVelX = (e.clientX - drag.lx) / dt;
      lastVelY = (e.clientY - drag.ly) / dt;
      drag.lx = e.clientX;
      drag.ly = e.clientY;
      lastMoveT = e.timeStamp;
      drag.dx = e.clientX - drag.sx;
      drag.dy = e.clientY - drag.sy;
      if (!drag.free && drag.dy > TEAR) {
        drag.held = drag.dy * (1 - HOLD);
        drag.free = true;
        gripVal = 1;
        stopGrip = runSpring(1, 0, 0, 260, 24, (v) => {
          gripVal = v;
          followDrag();
        });
        doTear();
      }
      followDrag();
    });

    function endDrag(e) {
      if (!drag || drag.id !== e.pointerId) return;
      const wasFree = drag.free;
      drag = null;
      stopGrip?.();
      if (wasFree) return settlePaper(lastVelX, lastVelY);
      stopX = runSpring(px, 0, 0, 210, 18, (v) => { px = v; applyPaperTransform(); });
      stopY = runSpring(py, 0, 0, 210, 18, (v) => { py = v; applyPaperTransform(); });
      stopR = runSpring(pr, 0, 0, 210, 18, (v) => { pr = v; applyPaperTransform(); });
    }

    els.mover.addEventListener("pointerup", endDrag);
    els.mover.addEventListener("pointercancel", endDrag);
  }

  function open(booking, opts = {}) {
    if (!booking) return;
    ensureModal();
    stopAllAnims();
    activeBooking = booking;
    activeOpts = {
      isAdmin: Boolean(opts.isAdmin),
      studioName: opts.studioName || STUDIO_NAME,
      studioWa: opts.studioWa || STUDIO_WA
    };
    phase = "idle";
    preset = "actual";
    fedVal = 0;
    px = 0;
    py = 0;
    pr = 0;
    pFade = 1;
    gripVal = 0;
    drag = null;
    curBalShown = computeNumbers().balance;
    applyPaperTransform();
    updateUI();

    modal.hidden = false;
    document.body.classList.add("no-scroll");

    autoTimer = window.setTimeout(() => {
      autoTimer = null;
      if (modal && !modal.hidden && phase === "idle") doPrint();
    }, 320);
  }

  function close() {
    if (!modal) return;
    stopAllAnims();
    drag = null;
    modal.hidden = true;
    document.body.classList.remove("no-scroll");
  }

  window.ClickAstraReceipt = { open, close };
})();
