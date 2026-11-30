// Small line-art truck that trails the mouse pointer.
// Shows only for real mouse movement (pointerType "mouse"), so touch-only phones and tablets
// never see it, while touchscreen laptops do when the touchpad or a mouse moves.
// Off for prefers-reduced-motion.
// Never takes clicks (pointer-events: none) and the loop sleeps once the truck parks.
// No inline style attributes (CSP style-src 'self'): styles are set through the CSSOM.
(() => {
  "use strict";
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  if (calm.matches) return;

  const NS = "http://www.w3.org/2000/svg";
  const W = 46, H = 30;            // drawn size in px
  const OFF_X = 14, OFF_Y = 16;    // parks below-right of the pointer tip
  const FOLLOW = 0.14;             // easing per frame at 60 fps
  const IDLE_MS = 2600;            // fade out after this long without movement

  // Original side-view cab-over truck in the site's line-art style: white strokes, red cab panel.
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 46 30");
  svg.setAttribute("width", String(W));
  svg.setAttribute("height", String(H));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.innerHTML = `
    <g fill="none" stroke="#f3f2ee" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">
      <path d="M2 21V6.5a1.5 1.5 0 0 1 1.5-1.5H25v16" />
      <path d="M2 9h23M2 13h23M2 17h23" stroke-width=".6" opacity=".45" />
      <path d="M25 21V7h9.5c1 0 1.9.6 2.3 1.5L41 17v4" fill="#ac0808" />
      <path d="M28 9.5h5.6l2.6 5.5H28z" fill="#12171d" stroke-width="1" />
      <path d="M41 17h2.3v4H41M1.2 21h42.5" />
      <path d="M36 11l-1.2-3.6" stroke-width=".8" />
    </g>
    <g class="w" stroke="#f3f2ee" stroke-width="1.3" fill="#12171d">
      <g><circle cx="10" cy="23.5" r="3.6" /><path d="M10 20.4v6.2M6.9 23.5h6.2" stroke-width=".7" /></g>
      <g><circle cx="17.5" cy="23.5" r="3.6" /><path d="M17.5 20.4v6.2M14.4 23.5h6.2" stroke-width=".7" /></g>
      <g><circle cx="35" cy="23.5" r="3.6" /><path d="M35 20.4v6.2M31.9 23.5h6.2" stroke-width=".7" /></g>
    </g>`;
  const wheels = [...svg.querySelectorAll(".w > g")];
  const hubs = [[10, 23.5], [17.5, 23.5], [35, 23.5]];

  const el = document.createElement("div");
  el.setAttribute("aria-hidden", "true");
  el.className = "truck-follow";
  const s = el.style;
  s.position = "fixed";
  s.left = "0";
  s.top = "0";
  s.width = W + "px";
  s.height = H + "px";
  s.pointerEvents = "none";
  s.zIndex = "2147483000";
  s.opacity = "0";
  s.transition = "opacity .25s ease";
  s.willChange = "transform, opacity";
  s.filter = "drop-shadow(0 2px 3px rgba(0,0,0,.45))";
  // Dark rounded chip so the white line art reads on both the dark hero and the light pages.
  const chip = document.createElement("div");
  const c = chip.style;
  c.position = "absolute";
  c.inset = "-3px -4px";
  c.borderRadius = "9px";
  c.background = "#12171d";
  c.border = "1px solid #2e3742";
  el.append(chip, svg);
  svg.style.position = "relative";
  svg.style.display = "block";

  let tx = -100, ty = -100;   // target
  let x = -100, y = -100;     // current
  let face = 1;               // 1 = right, -1 = left
  let tilt = 0, spin = 0;
  let raf = 0, last = 0, lastMove = 0, shown = false, mounted = false;

  const show = (on) => {
    if (on === shown) return;
    shown = on;
    s.opacity = on ? "1" : "0";
  };

  function frame(now) {
    const dt = Math.min(64, now - (last || now)) / 16.667;
    last = now;
    const k = 1 - Math.pow(1 - FOLLOW, dt);
    const dx = tx - x, dy = ty - y;
    const vx = dx * k, vy = dy * k;
    x += vx;
    y += vy;

    if (Math.abs(vx) > 0.35) face = vx > 0 ? 1 : -1;
    const wantTilt = Math.max(-14, Math.min(14, (vy / (Math.abs(vx) + 4)) * 9)) * face;
    tilt += (wantTilt - tilt) * Math.min(1, 0.2 * dt);
    spin += (Math.hypot(vx, vy) / 3.6) * (180 / Math.PI) * face;
    // Little engine bounce while driving.
    const bob = Math.hypot(vx, vy) > 0.6 ? Math.sin(now / 45) * 0.6 : 0;

    s.transform = `translate3d(${x.toFixed(1)}px, ${(y + bob).toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg) scaleX(${face})`;
    for (let i = 0; i < wheels.length; i++) {
      wheels[i].setAttribute("transform", `rotate(${(spin % 360).toFixed(1)} ${hubs[i][0]} ${hubs[i][1]})`);
    }

    if (now - lastMove > IDLE_MS) show(false);
    const parked = Math.abs(dx) < 0.3 && Math.abs(dy) < 0.3 && Math.abs(wantTilt - tilt) < 0.1;
    if (parked && !shown) { raf = 0; last = 0; return; }   // sleep until the mouse moves again
    raf = requestAnimationFrame(frame);
  }

  function onMove(e) {
    if (e.pointerType !== "mouse") return;
    if (!mounted) { document.body.append(el); mounted = true; }
    tx = e.clientX + OFF_X;
    ty = e.clientY + OFF_Y;
    if (!shown && x < -50) { x = tx; y = ty; }   // first appearance: start at the pointer
    lastMove = performance.now();
    show(true);
    if (!raf) raf = requestAnimationFrame(frame);
  }

  addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => show(false));
  addEventListener("blur", () => show(false));
  // A finger or pen on a touchscreen laptop: park the truck out of the way.
  addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") show(false); }, { passive: true });

  const stop = () => {
    if (!calm.matches) return;
    removeEventListener("pointermove", onMove);
    cancelAnimationFrame(raf);
    el.remove();
  };
  calm.addEventListener?.("change", stop);
})();
