/* ==========================================================================
   PREETU & PRANAV — ROYAL MAROON WEDDING INVITATION INTERACTIONS
   ========================================================================== */
(() => {
  "use strict";

  const root = document.getElementById("rvRoot");
  const cover = document.getElementById("rvCover");
  const mainEl = document.getElementById("rvMain");
  const sealBtn = document.getElementById("rvSeal");
  const bgMusic = document.getElementById("bgMusic");
  const musicBtn = document.getElementById("musicBtn");

  const q = (key) => root.querySelector(`[data-rv="${key}"]`);
  const qa = (sel) => Array.from(root.querySelectorAll(sel));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isDesktopQuery = () =>
    window.matchMedia("(min-width:900px) and (pointer:fine), (min-width:1100px)").matches;

  const PETAL_PATHS = {
    r: "M8 0C14 2 16 9 12 15C10 17 6 17 4 15C0 9 2 2 8 0Z",
    m: "M5 0C9 3 10 10 5 16C1 10 0 3 5 0Z",
  };

  let lenis = null;
  let opened = false;
  let audioFadeId = null;

  /* ------------------------------------------------------------------------
     1. AUDIO CONTROLLER (BAPS Shloka + Flute Track with 1.5s fade-in)
     ------------------------------------------------------------------------ */
  function setMusicUI(playing) {
    if (!musicBtn) return;
    musicBtn.classList.toggle("is-playing", playing);
    musicBtn.setAttribute("aria-pressed", playing ? "true" : "false");
  }

  function startMusicWithFade() {
    if (!bgMusic) return;
    if (musicBtn) musicBtn.hidden = false;
    bgMusic.volume = 0;
    const playPromise = bgMusic.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          setMusicUI(true);
          const start = performance.now();
          const duration = 1500;
          const targetVol = 0.78;
          if (audioFadeId) cancelAnimationFrame(audioFadeId);
          const step = (now) => {
            const t = Math.min(1, (now - start) / duration);
            bgMusic.volume = targetVol * t * t;
            if (t < 1 && !bgMusic.paused) {
              audioFadeId = requestAnimationFrame(step);
            }
          };
          audioFadeId = requestAnimationFrame(step);
        })
        .catch(() => {
          setMusicUI(false);
        });
    }
  }

  if (musicBtn && bgMusic) {
    musicBtn.addEventListener("click", () => {
      if (bgMusic.paused) {
        startMusicWithFade();
      } else {
        if (audioFadeId) cancelAnimationFrame(audioFadeId);
        bgMusic.pause();
        setMusicUI(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. PETAL PHYSICS HELPER (Rose & Marigold SVG Petals)
     ------------------------------------------------------------------------ */
  function createPetalEl(container, type, size) {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", type === "r" ? "0 0 16 17" : "0 0 10 16");
    svg.setAttribute("class", "rv-petal");
    svg.style.width = `${type === "r" ? size : size * 0.62}px`;
    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", PETAL_PATHS[type]);
    path.setAttribute("fill", type === "r" ? "url(#rv-rose)" : "url(#rv-mari)");
    svg.appendChild(path);
    container.appendChild(svg);
    return svg;
  }

  function burstPetals(originX, originY, count = 26) {
    const fxLayer = q("fx");
    if (reducedMotion || !fxLayer || typeof gsap === "undefined") return;
    for (let i = 0; i < count; i++) {
      const petal = createPetalEl(fxLayer, i % 3 === 1 ? "m" : "r", 11 + ((7 * i) % 8));
      const angle = gsap.utils.random(-150, -30) * (Math.PI / 180);
      const dist = gsap.utils.random(90, 230);
      gsap.set(petal, {
        x: originX,
        y: originY,
        scale: 0.3,
        opacity: 0,
        rotation: gsap.utils.random(0, 360),
      });
      gsap
        .timeline({ delay: 0.015 * i, onComplete: () => petal.remove() })
        .to(petal, {
          x: originX + Math.cos(angle) * dist,
          y: originY + Math.sin(angle) * dist,
          scale: 1,
          opacity: 0.95,
          duration: 0.6,
          ease: "power2.out",
        })
        .to(
          petal,
          {
            y: `+=${gsap.utils.random(260, 440)}`,
            x: `+=${gsap.utils.random(-70, 70)}`,
            rotation: `+=${gsap.utils.random(-280, 280)}`,
            opacity: 0,
            duration: gsap.utils.random(1.8, 2.8),
            ease: "power1.in",
          },
          "-=0.1"
        );
    }
  }

  function spawnAmbientSavePetal() {
    const container = q("save-petals");
    if (reducedMotion || !container || typeof gsap === "undefined") return;
    const rect = container.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) return;
    const type = Math.random() < 0.65 ? "r" : "m";
    const petal = createPetalEl(container, type, gsap.utils.random(11, 17));
    const startX = gsap.utils.random(20, Math.max(80, rect.width - 20));
    gsap.set(petal, {
      x: startX,
      y: -24,
      opacity: 0,
      rotation: gsap.utils.random(0, 360),
    });
    gsap
      .timeline({ onComplete: () => petal.remove() })
      .to(petal, { opacity: 0.85, duration: 0.5, ease: "power1.out" })
      .to(
        petal,
        {
          y: rect.height + 30,
          x: startX + gsap.utils.random(-90, 90),
          rotation: `+=${gsap.utils.random(-320, 320)}`,
          duration: gsap.utils.random(4.8, 7.2),
          ease: "none",
        },
        0
      )
      .to(petal, { opacity: 0, duration: 1.0, ease: "power1.in" }, "-=1.0");
  }

  /* ------------------------------------------------------------------------
     3. DESKTOP POINTER TILT ON CLOSED ENVELOPE
     ------------------------------------------------------------------------ */
  const envEl = q("env");
  let tiltCleanup = () => {};

  function setupEnvelopeTilt() {
    if (reducedMotion || !envEl || typeof gsap === "undefined") return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const rotY = gsap.quickTo(envEl, "rotationY", { duration: 0.9, ease: "power3.out" });
    const rotX = gsap.quickTo(envEl, "rotationX", { duration: 0.9, ease: "power3.out" });
    const onMove = (e) => {
      if (opened) return;
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      rotY(nx * 9);
      rotX(-ny * 7);
    };
    const onLeave = () => {
      if (opened) return;
      rotY(0);
      rotX(0);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    tiltCleanup = () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }

  /* ------------------------------------------------------------------------
     4. EXACT 3D 4-FLAP ENVELOPE OPENING SEQUENCE (GSAP timeScale 0.75)
     ------------------------------------------------------------------------ */
  function finishUnlock() {
    cover.hidden = true;
    document.documentElement.classList.remove("rv-locked");
    mainEl.removeAttribute("inert");
    if (musicBtn) musicBtn.hidden = false;

    // Initialize smooth scrolling with Lenis if loaded
    if (!reducedMotion && typeof Lenis !== "undefined") {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined") {
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add((time) => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
      } else {
        const raf = (t) => {
          lenis.raf(t);
          requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
      }
    }

    if (typeof ScrollTrigger !== "undefined") {
      ScrollTrigger.refresh();
    }
    initScrollObservers();
  }

  function makeFlapHandle(key, axis) {
    const el = q(key);
    return {
      el,
      axis,
      front: el ? el.querySelector(".rv-front") : null,
      back: el ? el.querySelector(".rv-back") : null,
    };
  }

  function flapShadingUpdater(flap) {
    return () => {
      if (!flap.el || typeof gsap === "undefined") return;
      const deg = Number(gsap.getProperty(flap.el, flap.axis === "x" ? "rotationX" : "rotationY")) || 0;
      const rad = (deg * Math.PI) / 180;
      if (flap.front) {
        flap.front.style.filter = `brightness(${(0.6 + 0.4 * Math.cos(rad)).toFixed(3)})`;
      }
      if (flap.back) {
        flap.back.style.filter = `brightness(${(0.7 + 0.3 * Math.max(0, -Math.cos(rad))).toFixed(3)})`;
      }
    };
  }

  function openEnvelope() {
    if (opened) return;
    opened = true;
    tiltCleanup();
    cover.classList.add("rv-opening");
    startMusicWithFade();

    const heroEls = qa("[data-hero]");

    if (reducedMotion || typeof gsap === "undefined") {
      heroEls.forEach((el) => {
        el.style.opacity = "1";
      });
      finishUnlock();
      return;
    }

    const desktop = isDesktopQuery();
    const flapT = makeFlapHandle("flap-t", "x");
    const flapL = makeFlapHandle("flap-l", "y");
    const flapR = makeFlapHandle("flap-r", "y");
    const flapB = makeFlapHandle("flap-b", "x");

    // Prepare glowing V-seam paths for stroke-dashoffset draw-in
    qa(".rv-seams path").forEach((p) => {
      const len = p.getTotalLength();
      p.style.strokeDasharray = String(len);
      p.style.strokeDashoffset = String(len);
    });

    const seamsTopPaths = qa('[data-rv="seams-top"] path');
    const seamsLowPaths = qa('[data-rv="seams-low"] path');
    const seamGlows = qa(".rv-seams .rv-glow");

    gsap.killTweensOf(envEl);
    const envRect = envEl.getBoundingClientRect();

    gsap.set(flapL.el, { z: 1 });
    gsap.set(flapR.el, { z: 1 });
    gsap.set(flapB.el, { z: 2 });
    gsap.set(flapT.el, { z: 3 });

    const hl = q("hl");
    const heroMid = hl ? hl.querySelector(".rv-l-mid") : null;
    if (hl && heroMid) {
      gsap.set(heroMid, { transformOrigin: "50% 65%", scale: desktop ? 0.88 : 0.95, force3D: true });
      gsap.set(hl, { filter: "brightness(1.22) saturate(0.92)" });
    }

    const burst = q("burst");
    const burstCore = q("burst-core");
    const burstRays = q("burst-rays");
    const sealGlow = q("seal-glow");
    gsap.set(burst, { z: 0.5 });

    const tl = gsap.timeline({ defaults: { ease: "power2.inOut" } });
    tl.timeScale(0.75);
    tl.add(finishUnlock, 2.6);

    tl.to(envEl, { rotationX: 0, rotationY: 0, duration: 0.4, ease: "power2.out" }, 0)
      .to(q("cover-text"), { autoAlpha: 0, y: 12, duration: 0.4, ease: "power2.out" }, 0)
      .to(sealBtn, { scale: 0.9, duration: 0.12, ease: "power2.out" }, 0)
      .to(sealBtn, { scale: 1.06, duration: 0.35, ease: "back.out(3)" }, 0.12)
      .to(sealGlow, { opacity: 1, scale: 1.15, duration: 0.35, ease: "power2.out" }, 0.1)
      .to([q("sheen"), q("seal-sheen")], { autoAlpha: 0, duration: 0.25, ease: "none" }, 0)
      .set(q("seams-top"), { opacity: 1 }, 0.3)
      .to(seamsTopPaths, { strokeDashoffset: 0, duration: 0.5, ease: "power2.out" }, 0.3)
      .to(seamGlows, { strokeWidth: 30, opacity: 0.95, duration: 0.45, ease: "power2.out" }, 0.45)
      .set(burst, { opacity: 1 }, 0.5)
      .fromTo(burstCore, { scale: 0.1, opacity: 0 }, { scale: 0.45, opacity: 1, duration: 0.5, ease: "power2.out" }, 0.55)
      .fromTo(burstRays, { scale: 0.35, opacity: 0, rotation: -10 }, { scale: 1.15, opacity: 1, rotation: 10, duration: 1.7, ease: "power2.out" }, 0.65)
      .to(burstCore, { scale: 3.4, duration: 0.85, ease: "power2.in" }, 1.15)
      .to(burst, { opacity: 0, duration: 0.55, ease: "power1.inOut" }, 1.95)
      .add(() => cover.classList.add("rv-split"), 0.5)
      .set(q("env-full"), { autoAlpha: 0 }, 0.5)
      .set(q("cover-bg"), { autoAlpha: desktop ? 1 : 0 }, 0.5)
      .to(flapT.el, { rotationX: 9, duration: 0.22, ease: "power1.out", onUpdate: flapShadingUpdater(flapT) }, 0.62)
      .to(sealGlow, { opacity: 0, duration: 0.5 }, 0.7)
      .to(
        flapT.el,
        desktop
          ? { rotationX: 58, y: -(envRect.bottom + 40), duration: 0.85, ease: "power1.in", onUpdate: flapShadingUpdater(flapT) }
          : { rotationX: 90, yPercent: -6, duration: 0.85, ease: "power2.in", onUpdate: flapShadingUpdater(flapT) },
        0.84
      )
      .set(flapT.el, { autoAlpha: 0 }, 1.69)
      .to(q("seams-top"), { opacity: 0, duration: 0.35, ease: "none" }, 0.95)
      .set(q("seams-low"), { opacity: 1 }, 1.2)
      .to(seamsLowPaths, { strokeDashoffset: 0, duration: 0.4, ease: "power2.out" }, 1.2)
      .to(
        flapL.el,
        desktop
          ? { rotationY: -58, x: -(envRect.left + 0.75 * envRect.width), duration: 0.95, ease: "power1.in", onUpdate: flapShadingUpdater(flapL) }
          : { rotationY: -90, xPercent: -14, duration: 0.9, ease: "power2.in", onUpdate: flapShadingUpdater(flapL) },
        1.45
      )
      .to(
        flapR.el,
        desktop
          ? { rotationY: 58, x: window.innerWidth - envRect.right + 0.75 * envRect.width, duration: 0.95, ease: "power1.in", onUpdate: flapShadingUpdater(flapR) }
          : { rotationY: 90, xPercent: 14, duration: 0.9, ease: "power2.in", onUpdate: flapShadingUpdater(flapR) },
        1.45
      )
      .to(
        flapB.el,
        desktop
          ? { rotationX: -48, y: window.innerHeight - envRect.top + 60, duration: 1.0, ease: "power1.in", onUpdate: flapShadingUpdater(flapB) }
          : { rotationX: -90, yPercent: 8, duration: 0.95, ease: "power2.in", onUpdate: flapShadingUpdater(flapB) },
        1.55
      )
      .set([flapL.el, flapR.el], { autoAlpha: 0 }, 2.35)
      .set(flapB.el, { autoAlpha: 0 }, 2.5)
      .to(q("seams-low"), { opacity: 0, duration: 0.3, ease: "none" }, 1.7)
      .to(q("env-shadow"), { opacity: 0, duration: 0.8, ease: "power1.inOut" }, 1.5);

    if (hl && heroMid) {
      tl.to(hl, { filter: "brightness(1) saturate(1)", duration: 1.5, ease: "power2.out", clearProps: "filter" }, 1.85);
      tl.to(heroMid, { scale: 1, duration: 2.8, ease: "power2.out", clearProps: "transform" }, 0.7);
    }

    if (desktop) {
      tl.to(q("cover-bg"), { autoAlpha: 0, duration: 1.2, ease: "power2.inOut" }, 1.05);
    }

    tl.fromTo(
      heroEls,
      { autoAlpha: 0, y: 24 },
      { autoAlpha: 1, y: 0, duration: 0.8, ease: "power2.out", stagger: 0.14 },
      2.35
    );
  }

  cover.addEventListener("click", openEnvelope);
  if (sealBtn) {
    sealBtn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openEnvelope();
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. SCROLL OBSERVERS ([data-r], .reveal-item, .event-card 3D hinge swing)
     ------------------------------------------------------------------------ */
  function initScrollObservers() {
    // Royal Envelope [data-r] reveals
    const revealEls = qa("[data-r]");
    const revIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("rv-in");
            revIO.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.05 }
    );
    revealEls.forEach((el) => revIO.observe(el));

    // Royal Azure .reveal-item (Couple Invite Card + Events Header)
    const azureItems = qa(".reveal-item");
    const azIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            azIO.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16, rootMargin: "0px 0px -6% 0px" }
    );
    azureItems.forEach((el) => azIO.observe(el));

    // Royal Azure 3D Hinged Door-Swing Event Cards
    const eventCards = qa(".event-card");
    const cardIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-open");
          }
        });
      },
      { threshold: 0.22, rootMargin: "0px 0px -6% 0px" }
    );
    eventCards.forEach((card) => cardIO.observe(card));
  }

  /* ------------------------------------------------------------------------
     6. GOLD FOIL SCRATCH-TO-REVEAL DATE CARD
     ------------------------------------------------------------------------ */
  function initScratchCard() {
    const scratchWrap = q("scratch");
    const canvas = q("foil");
    const hintEl = q("foil-hint");
    const keyBtn = q("foil-key");
    const closerEl = q("closer");
    const dayEl = q("day");
    if (!scratchWrap || !canvas) return;

    const ctx = canvas.getContext("2d");
    let width = 320;
    let height = 280;
    let cols = 32;
    let rows = 28;
    let grid = null;
    let totalCells = 0;
    let erasedCells = 0;
    let isDrawing = false;
    let lastPt = null;
    let strokeDist = 0;
    let started = false;
    let done = false;
    let ambientTimer = null;

    const foilImg = new Image();
    let imgReady = false;
    foilImg.onload = () => {
      imgReady = true;
      if (!done) drawFoilBase();
    };
    foilImg.src = "assets/foil-arch.webp";

    function isInsideArch(x, y) {
      const r = width / 2;
      if (y >= r) return x >= 4 && x <= width - 4 && y <= height - 4;
      const dx = x - r;
      const dy = y - r;
      return dx * dx + dy * dy <= (r - 4) * (r - 4);
    }

    function drawFoilBase() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = scratchWrap.getBoundingClientRect();
      width = Math.max(240, Math.round(rect.width || 320));
      height = Math.max(210, Math.round(rect.height || 280));
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.save();
      ctx.beginPath();
      const r = width / 2;
      ctx.moveTo(0, height);
      ctx.lineTo(0, r);
      ctx.arc(r, r, r, Math.PI, 0, false);
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.clip();

      if (imgReady) {
        ctx.drawImage(foilImg, 0, 0, width, height);
      } else {
        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, "#DFBF6C");
        grad.addColorStop(0.5, "#B88E37");
        grad.addColorStop(1, "#94701F");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.restore();

      // Build tracking grid (10x10px cells inside arch)
      cols = Math.ceil(width / 10);
      rows = Math.ceil(height / 10);
      grid = new Uint8Array(cols * rows);
      totalCells = 0;
      erasedCells = 0;
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          if (isInsideArch(gx * 10 + 5, gy * 10 + 5)) {
            grid[gy * cols + gx] = 1;
            totalCells++;
          }
        }
      }
    }

    function spawnFleck(x, y, spread = 24) {
      if (reducedMotion || typeof gsap === "undefined") return;
      const f = document.createElement("i");
      f.className = "rv-fleck";
      scratchWrap.appendChild(f);
      gsap.set(f, {
        x,
        y,
        rotation: gsap.utils.random(0, 360),
        scale: gsap.utils.random(0.6, 1.4),
      });
      gsap.to(f, {
        x: x + gsap.utils.random(-spread, spread),
        y: y + gsap.utils.random(60, 150),
        rotation: `+=${gsap.utils.random(-300, 300)}`,
        opacity: 0,
        duration: gsap.utils.random(0.7, 1.2),
        ease: "power1.in",
        onComplete: () => f.remove(),
      });
    }

    function completeReveal() {
      if (done) return;
      done = true;
      isDrawing = false;
      scratchWrap.classList.add("rv-done");
      if (keyBtn) keyBtn.hidden = true;
      if (hintEl) hintEl.style.opacity = "0";

      if (closerEl) {
        closerEl.style.opacity = "0";
        setTimeout(() => {
          closerEl.textContent = closerEl.dataset.done || "Every moment brings us closer";
          closerEl.style.opacity = "1";
        }, 350);
      }

      if (typeof gsap !== "undefined" && !reducedMotion) {
        for (let i = 0; i < 32; i++) {
          const rx = gsap.utils.random(width * 0.15, width * 0.85);
          const ry = gsap.utils.random(height * 0.2, height * 0.85);
          gsap.delayedCall(0.012 * i, () => spawnFleck(rx, ry, 42));
        }
        gsap.to(canvas, {
          opacity: 0,
          scale: 1.03,
          duration: 0.6,
          ease: "power2.out",
          onComplete: () => {
            canvas.style.display = "none";
          },
        });
        if (dayEl) {
          gsap.fromTo(dayEl, { scale: 1.16 }, { scale: 1, duration: 0.9, ease: "elastic.out(1, 0.5)" });
        }
      } else {
        canvas.style.display = "none";
      }

      const rect = scratchWrap.getBoundingClientRect();
      burstPetals(rect.left + rect.width / 2, rect.top + rect.height * 0.45, 27);

      if (!ambientTimer && !reducedMotion) {
        ambientTimer = setInterval(spawnAmbientSavePetal, 2100);
      }
    }

    function scratchSegment(x1, y1, x2, y2) {
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 38;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2 + 0.01, y2);
      ctx.stroke();
      ctx.globalCompositeOperation = "source-over";

      const minC = Math.max(0, Math.floor((Math.min(x1, x2) - 24) / 10));
      const maxC = Math.min(cols - 1, Math.floor((Math.max(x1, x2) + 24) / 10));
      const minR = Math.max(0, Math.floor((Math.min(y1, y2) - 24) / 10));
      const maxR = Math.min(rows - 1, Math.floor((Math.max(y1, y2) + 24) / 10));
      const vx = x2 - x1;
      const vy = y2 - y1;
      const denom = vx * vx + vy * vy || 1;

      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          const idx = r * cols + c;
          if (grid[idx] !== 1) continue;
          const cx = c * 10 + 5;
          const cy = r * 10 + 5;
          const t = Math.max(0, Math.min(1, ((cx - x1) * vx + (cy - y1) * vy) / denom));
          const dx = x1 + t * vx - cx;
          const dy = y1 + t * vy - cy;
          if (dx * dx + dy * dy <= 361) {
            grid[idx] = 2;
            erasedCells++;
          }
        }
      }

      strokeDist += Math.hypot(x2 - x1, y2 - y1);
      if (strokeDist > 16 && isInsideArch(x2, y2)) {
        strokeDist = 0;
        spawnFleck(x2, y2, 24);
      }

      if (!started) {
        started = true;
        if (hintEl) hintEl.style.opacity = "0";
      }

      if (totalCells > 0 && erasedCells / totalCells >= 0.44) {
        completeReveal();
      }
    }

    function getLocalPoint(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }

    canvas.addEventListener("pointerdown", (e) => {
      if (done) return;
      isDrawing = true;
      canvas.classList.add("rv-on");
      canvas.setPointerCapture(e.pointerId);
      const pt = getLocalPoint(e);
      lastPt = pt;
      scratchSegment(pt.x, pt.y, pt.x + 0.5, pt.y + 0.5);
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!isDrawing || done || !lastPt) return;
      const pt = getLocalPoint(e);
      scratchSegment(lastPt.x, lastPt.y, pt.x, pt.y);
      lastPt = pt;
    });

    const endDraw = () => {
      isDrawing = false;
      lastPt = null;
      canvas.classList.remove("rv-on");
    };
    canvas.addEventListener("pointerup", endDraw);
    canvas.addEventListener("pointercancel", endDraw);

    if (keyBtn) {
      keyBtn.addEventListener("click", completeReveal);
    }

    drawFoilBase();
    if (typeof ResizeObserver !== "undefined") {
      let lastW = width;
      const ro = new ResizeObserver(() => {
        if (done) return;
        const w = Math.round(scratchWrap.getBoundingClientRect().width);
        if (Math.abs(w - lastW) > 6) {
          lastW = w;
          drawFoilBase();
        }
      });
      ro.observe(scratchWrap);
    }
  }

  /* ------------------------------------------------------------------------
     7. LIVE COUNTDOWN TO 26 JANUARY 2027, 6:00 PM IST
     ------------------------------------------------------------------------ */
  function initCountdown() {
    const targetMs = new Date("2027-01-26T18:00:00+05:30").getTime();
    const els = {
      d: document.getElementById("cdDays"),
      h: document.getElementById("cdHours"),
      m: document.getElementById("cdMins"),
      s: document.getElementById("cdSecs"),
    };
    if (!els.d) return;

    function updateUnit(el, val) {
      const str = String(val).padStart(2, "0");
      if (el.textContent !== str) {
        el.textContent = str;
        el.classList.add("is-tick");
        setTimeout(() => el.classList.remove("is-tick"), 220);
      }
    }

    function tick() {
      const diff = Math.max(0, targetMs - Date.now());
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      updateUnit(els.d, days);
      updateUnit(els.h, hours);
      updateUnit(els.m, mins);
      updateUnit(els.s, secs);
    }

    tick();
    setInterval(tick, 1000);
  }

  /* ------------------------------------------------------------------------
     8. INTERACTIVE RSVP FORM & COPY HASHTAG
     ------------------------------------------------------------------------ */
  function initRSVP() {
    const form = document.getElementById("rsvpForm");
    const moreWrap = document.getElementById("rsvpMore");
    const nameInput = document.getElementById("guestName");
    const nameErr = document.getElementById("nameErr");
    const qtyMinus = document.getElementById("qtyMinus");
    const qtyPlus = document.getElementById("qtyPlus");
    const qtyVal = document.getElementById("qtyVal");
    const thanksBox = document.getElementById("rsvpThanks");
    const thanksHeading = document.getElementById("thanksHeading");
    const thanksMsg = document.getElementById("thanksMsg");
    const editBtn = document.getElementById("rsvpEditBtn");
    const submitBtn = document.getElementById("rsvpSubmit");

    if (!form) return;

    let qty = 1;
    function syncQty() {
      if (qtyVal) qtyVal.textContent = String(qty);
      if (qtyMinus) qtyMinus.disabled = qty <= 1;
      if (qtyPlus) qtyPlus.disabled = qty >= 20;
    }

    if (qtyMinus) {
      qtyMinus.addEventListener("click", () => {
        if (qty > 1) {
          qty--;
          syncQty();
        }
      });
    }
    if (qtyPlus) {
      qtyPlus.addEventListener("click", () => {
        if (qty < 20) {
          qty++;
          syncQty();
        }
      });
    }

    // Sync radio toggle & smooth collapse of guest/event section
    const attendRadios = Array.from(form.querySelectorAll('input[name="attend"]'));
    function syncAttend() {
      const attending = form.querySelector('input[name="attend"]:checked')?.value === "yes";
      if (moreWrap) moreWrap.classList.toggle("rv-shut", !attending);
      attendRadios.forEach((r) => {
        r.closest(".rv-chip")?.classList.toggle("is-checked", r.checked);
      });
    }
    attendRadios.forEach((r) => r.addEventListener("change", syncAttend));
    syncAttend();

    // Sync checkbox pills for browsers without :has()
    form.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      const sync = () => cb.closest(".rv-chip")?.classList.toggle("is-checked", cb.checked);
      cb.addEventListener("change", sync);
      sync();
    });

    if (nameInput) {
      nameInput.addEventListener("input", () => {
        nameInput.removeAttribute("aria-invalid");
        if (nameErr) nameErr.hidden = true;
      });
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const guestName = (nameInput?.value || "").trim();
      if (!guestName) {
        nameInput?.setAttribute("aria-invalid", "true");
        if (nameErr) nameErr.hidden = false;
        nameInput?.focus();
        return;
      }

      const attending = form.querySelector('input[name="attend"]:checked')?.value === "yes";
      const chosenEvents = Array.from(form.querySelectorAll('input[name="events"]:checked')).map((el) => el.value);

      form.hidden = true;
      if (thanksBox) thanksBox.hidden = false;

      if (attending) {
        if (thanksHeading) thanksHeading.textContent = "With heartfelt joy!";
        const evText = chosenEvents.length ? ` for ${chosenEvents.join(", ")}` : "";
        if (thanksMsg) {
          thanksMsg.textContent = `Thank you, ${guestName}! We are delighted to welcome ${qty === 1 ? "you" : `your party of ${qty}`}${evText} at Shanti Resort, Valsad. Jai Swaminarayan!`;
        }
        const rect = (submitBtn || thanksBox).getBoundingClientRect();
        burstPetals(rect.left + rect.width / 2, rect.top, 26);
      } else {
        if (thanksHeading) thanksHeading.textContent = "We will miss you";
        if (thanksMsg) {
          thanksMsg.textContent = `Thank you for letting us know, ${guestName}. Your warm blessings mean the world to Preetu & Pranav. Jai Swaminarayan!`;
        }
      }
    });

    if (editBtn) {
      editBtn.addEventListener("click", () => {
        if (thanksBox) thanksBox.hidden = true;
        form.hidden = false;
      });
    }

    // Hashtag copy button
    const copyBtn = document.getElementById("copyHashBtn");
    const copyLabel = document.getElementById("copyHashLabel");
    if (copyBtn && copyLabel) {
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText("#PranavKiPreet");
        } catch (_) {
          /* fallback silent */
        }
        copyLabel.textContent = "Copied #PranavKiPreet!";
        setTimeout(() => {
          copyLabel.textContent = "Copy #PranavKiPreet";
        }, 2200);
      });
    }
  }

  /* ------------------------------------------------------------------------
     9. BOOTSTRAP
     ------------------------------------------------------------------------ */
  function init() {
    if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined") {
      gsap.registerPlugin(ScrollTrigger);
    }
    setupEnvelopeTilt();
    initScratchCard();
    initCountdown();
    initRSVP();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
