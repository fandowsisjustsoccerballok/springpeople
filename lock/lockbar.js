(() => {
  // Geometry
  /** `+[TPBottomBar defaultHeight]` TelephonyUI 0x32b43168 */
  const BAR_H = 96;
  const BAR_W = 320;
  /** `-[TPBottomBar drawRect:]` slice table 0x3ab3d004 */
  const BAR_CAP = 39;
  /** `-[TPBottomLockBar knobTrackInsetLeft]` 0x32b45c90 */
  const KNOB_L = 22;
  /** `[_knobView setOrigin:]` 0x32b45168 */
  const KNOB_Y = 26;
  /** `-[TPLockKnobView mouseDragged:]` 0x32b44de8 */
  const KNOB_R = 23;
  const KNOB_W = 71;
  const KNOB_H = 47;
  const TRAVEL = BAR_W - KNOB_L - KNOB_R - KNOB_W;
  /** the well inside `bottombarbkgndlock@2x.png`, MEASURED */
  const WELL_X = 20;
  const WELL_Y = 22;
  const WELL_W = BAR_W - 2 * WELL_X;
  const WELL_H = 52;

  // Caption
  /** `-[TPBottomLockBar setLabel:]` 0x32b45778 */
  const LABEL_MARGIN = 8;
  const LABEL_BAND_INSET = 52;
  const LABEL_BAND_Y = 26;
  /** Spring's, by request */
  const LABEL_SIZE = 22.5;
  const LABEL_H = Math.ceil(LABEL_SIZE * 2441 / 2048);
  const LABEL_BASELINE = LABEL_SIZE * 1966 / 2048;
  /** `-[TPLockTextView drawRect:]` 0x32b447f0 */
  const LABEL_COLOR = "#545454";
  /** `-[TPLockTextView drawRect:]` 0x32b448c4 */
  const SHIMMER_MS = 1800;
  /** `-[TPLockTextView drawRect:]` 0x32b448f4 */
  const SHIMMER_X = -81;
  const SHIMMER_PAD = 162;
  /** `-[TPBottomLockBar knobDragged:]` 0x32b45800 */
  const FADE_SPAN = 0.3;

  // Slide back
  /** `-[TPBottomLockBar slideBack:]` 0x32b458d4 */
  const SLIDE_BACK_MS = 300;
  /** Spring's: how long the knob rests at the end before it returns */
  const HOLD_MS = 700;

  const S = 2;
  const base = new URL(".", document.currentScript.src).href;
  const img = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = base + n; });
  const font = new FontFace("Spring Neue UI", `url(${base}HelveticaNeueUI.ttf)`);
  document.fonts.add(font);
  const ready = Promise.all([img("well.png"), img("knob.png"), img("text_mask.png"), font.load()]);
  let click = null;
  try { click = new Audio(base + "unlock.m4a"); click.preload = "auto"; } catch (e) {}

  // Ease out
  function bezier(t, x1, x2) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let u = t;
    for (let i = 0; i < 8; i++) {
      const x = 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u - t;
      const d = 3 * (1 - u) * (1 - u) * x1 + 6 * (1 - u) * u * (x2 - x1) + 3 * u * u * (1 - x2);
      if (Math.abs(d) < 1e-6) break;
      u -= x / d;
    }
    return 3 * (1 - u) * u * u + u * u * u;
  }
  const easeOut = (t) => bezier(t, 0, 0.58);

  function mount(el, [bar, knob, mask]) {
    const label = el.dataset.label || "";
    const cv = document.createElement("canvas");
    cv.width = WELL_W * S;
    cv.height = WELL_H * S;
    el.appendChild(cv);
    const g = cv.getContext("2d");
    g.imageSmoothingEnabled = false;

    const cap = document.createElement("canvas");
    const cg = cap.getContext("2d");
    cg.font = `${LABEL_SIZE * S}px "Spring Neue UI"`;
    const labelW = Math.ceil(cg.measureText(label).width) + 1 * S;
    cap.width = labelW;
    cap.height = LABEL_H * S;
    const bandLeft = (KNOB_L + KNOB_W + LABEL_MARGIN) * S;
    const bandW = BAR_W * S - KNOB_R * S - bandLeft - LABEL_MARGIN * S;
    const capX = bandLeft + Math.floor((bandW - labelW) / 2);
    const capY = Math.floor((BAR_H * S - LABEL_BAND_INSET * S - LABEL_H * S) / 2) + LABEL_BAND_Y * S;

    const rest = KNOB_L * S;
    const max = rest + TRAVEL * S;
    let x = rest, grab = null, back = null, done = false;
    const t0 = performance.now();

    function drawBar() {
      const sw = bar.width, sh = bar.height, c = BAR_CAP * S;
      const y = WELL_Y * S, h = WELL_H * S;
      g.drawImage(bar, 0, 0, c, sh, 0, y, c, h);
      g.drawImage(bar, c, 0, sw - 2 * c, sh, c, y, BAR_W * S - 2 * c, h);
      g.drawImage(bar, sw - c, 0, c, sh, BAR_W * S - c, y, c, h);
    }

    function drawCaption(now) {
      const alpha = Math.min(1, Math.max(0, 1 - ((x - rest) / (max - rest)) / FADE_SPAN));
      if (alpha <= 0) return;
      cg.globalCompositeOperation = "source-over";
      cg.clearRect(0, 0, cap.width, cap.height);
      cg.font = `${LABEL_SIZE * S}px "Spring Neue UI"`;
      cg.fillStyle = LABEL_COLOR;
      cg.textBaseline = "alphabetic";
      cg.fillText(label, 0, LABEL_BASELINE * S);
      const p = ((now - t0) % SHIMMER_MS) / SHIMMER_MS;
      cg.globalCompositeOperation = "source-atop";
      cg.drawImage(mask, SHIMMER_X * S + (labelW + SHIMMER_PAD * S) * p, 0);
      g.globalAlpha = alpha;
      g.drawImage(cap, capX, capY);
      g.globalAlpha = 1;
    }

    function frame(now) {
      if (back) {
        const t = Math.min(1, (now - back.start) / SLIDE_BACK_MS);
        x = back.from + (rest - back.from) * easeOut(t);
        if (t >= 1) { x = rest; back = null; }
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
      g.setTransform(1, 0, 0, 1, -WELL_X * S, -WELL_Y * S);
      drawBar();
      drawCaption(now);
      g.drawImage(knob, Math.round(x), KNOB_Y * S);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    const toBar = (e) => {
      const r = cv.getBoundingClientRect();
      return { x: WELL_X * S + (e.clientX - r.left) * (WELL_W * S / r.width), y: WELL_Y * S + (e.clientY - r.top) * (WELL_H * S / r.height) };
    };

    const onKnob = (p) => p.x >= x && p.x <= x + KNOB_W * S && p.y >= KNOB_Y * S && p.y <= (KNOB_Y + KNOB_H) * S;
    const root = document.documentElement;
    cv.addEventListener("pointermove", (e) => {
      if (grab === null) cv.style.cursor = !done && onKnob(toBar(e)) ? "grab" : "";
    });
    cv.addEventListener("pointerleave", () => { if (grab === null) cv.style.cursor = ""; });

    cv.addEventListener("pointerdown", (e) => {
      if (done) return;
      const p = toBar(e);
      if (!onKnob(p)) return;
      root.style.cursor = cv.style.cursor = "grabbing";
      back = null;
      grab = p.x - x;
      pid = e.pointerId;
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
    });
    let pid = null;
    window.addEventListener("pointermove", (e) => {
      if (grab === null || e.pointerId !== pid) return;
      if (e.pointerType === "mouse" && e.buttons === 0) { up(); return; }
      x = Math.min(max, Math.max(rest, toBar(e).x - grab));
    });
    const up = (e) => {
      if (grab === null || (e && e.pointerId !== undefined && e.pointerId !== pid)) return;
      grab = null;
      pid = null;
      root.style.cursor = cv.style.cursor = "";
      if (x >= max) unlock();
      else back = { from: x, start: performance.now() };
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    cv.addEventListener("lostpointercapture", up);
    window.addEventListener("blur", () => up());

    function unlock() {
      done = true;
      if (click) { try { click.currentTime = 0; click.play().catch(() => {}); } catch (e) {} }
      const a = document.createElement("a");
      a.href = el.dataset.href;
      if (el.dataset.download) a.download = el.dataset.download;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => { back = { from: x, start: performance.now() }; done = false; }, HOLD_MS);
    }

    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", label);
    el.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && !done) { e.preventDefault(); x = max; unlock(); }
    });
  }

  ready.then((art) => document.querySelectorAll(".lockbar").forEach((el) => mount(el, art)));
})();
