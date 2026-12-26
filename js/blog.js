/* ============================================================
   blog.js — interactions for the Night Drive theme
   No dependencies. Everything degrades gracefully.
   ============================================================ */
(function () {
  "use strict";

  var reduceMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;

  /* ---------- Theme toggle ---------- */
  var THEME_KEY = "blog-theme";

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    var btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.setAttribute(
        "aria-label",
        theme === "dark" ? "切换到浅色模式" : "切换到深色模式"
      );
      btn.setAttribute("title", theme === "dark" ? "切换到浅色" : "切换到深色");
    }
  }

  function initTheme() {
    var stored = null;
    try {
      stored = window.localStorage.getItem(THEME_KEY);
    } catch (e) {
      /* storage blocked — keep the default */
    }
    applyTheme(stored === "light" || stored === "dark" ? stored : root.getAttribute("data-theme") || "dark");

    var btn = document.getElementById("theme-toggle");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      try {
        window.localStorage.setItem(THEME_KEY, next);
      } catch (e) {
        /* ignore */
      }
    });
  }

  /* ---------- Header state + reading progress + back-to-top ---------- */
  function initScrollUi() {
    var header = document.querySelector(".site-header");
    var bar = document.getElementById("reading-progress");
    var toTop = document.getElementById("to-top");
    var article = document.querySelector(".prose");
    var ticking = false;

    function update() {
      var y = window.pageYOffset || document.documentElement.scrollTop;

      if (header) header.classList.toggle("scrolled", y > 12);
      if (toTop) toTop.classList.toggle("show", y > 520);

      if (bar && article) {
        var start = article.offsetTop - 140;
        var total = article.offsetHeight - window.innerHeight + 240;
        var pct = total > 0 ? (y - start) / total : 0;
        bar.style.width = Math.max(0, Math.min(1, pct)) * 100 + "%";
      }
      ticking = false;
    }

    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    window.addEventListener("resize", update, { passive: true });
    update();

    if (toTop) {
      toTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      });
    }
  }

  /* ---------- Mobile navigation ---------- */
  function initNav() {
    var toggle = document.getElementById("nav-toggle");
    var nav = document.getElementById("site-nav");
    if (!toggle || !nav) return;

    function close() {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    }

    toggle.addEventListener("click", function (event) {
      event.stopPropagation();
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    nav.addEventListener("click", function (event) {
      if (event.target.tagName === "A") close();
    });

    document.addEventListener("click", function (event) {
      if (nav.classList.contains("open") && !nav.contains(event.target) && event.target !== toggle) {
        close();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") close();
    });
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    var items = document.querySelectorAll(".reveal");
    if (!items.length) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      Array.prototype.forEach.call(items, function (el) {
        el.classList.add("in");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          var delay = Number(el.getAttribute("data-delay") || 0);
          window.setTimeout(function () {
            el.classList.add("in");
          }, delay);
          observer.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );

    Array.prototype.forEach.call(items, function (el) {
      observer.observe(el);
    });
  }

  /* ---------- Hero typewriter ---------- */
  function initTyping() {
    var el = document.getElementById("typing");
    if (!el) return;

    var phrases = (el.getAttribute("data-phrases") || "").split("|").filter(Boolean);
    if (!phrases.length) return;

    if (reduceMotion) {
      el.textContent = phrases[0];
      return;
    }

    var phraseIndex = 0;
    var charIndex = 0;
    var deleting = false;
    el.textContent = "";

    function tick() {
      var phrase = phrases[phraseIndex];
      var wait = deleting ? 45 : 95;

      if (!deleting) {
        charIndex += 1;
        el.textContent = phrase.slice(0, charIndex);
        if (charIndex >= phrase.length) {
          deleting = true;
          wait = 1700;
        }
      } else {
        charIndex -= 1;
        el.textContent = phrase.slice(0, charIndex);
        if (charIndex <= 0) {
          deleting = false;
          phraseIndex = (phraseIndex + 1) % phrases.length;
          wait = 320;
        }
      }
      window.setTimeout(tick, wait);
    }
    tick();
  }

  /* ---------- Pointer spotlight ---------- */
  function initSpotlight() {
    if (reduceMotion) return;
    var spot = document.getElementById("spotlight");
    if (!spot || !window.matchMedia("(hover: hover)").matches) return;

    var tx = 0;
    var ty = 0;
    var cx = 0;
    var cy = 0;
    var running = false;

    function loop() {
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      spot.style.transform = "translate3d(" + cx + "px," + cy + "px,0)";
      if (Math.abs(tx - cx) > 0.5 || Math.abs(ty - cy) > 0.5) {
        window.requestAnimationFrame(loop);
      } else {
        running = false;
      }
    }

    window.addEventListener(
      "pointermove",
      function (event) {
        if (event.pointerType === "touch") return;
        document.body.classList.add("has-pointer");
        tx = event.clientX;
        ty = event.clientY;
        if (!running) {
          running = true;
          window.requestAnimationFrame(loop);
        }
      },
      { passive: true }
    );
  }

  /* ---------- Constellation background ---------- */
  function initCanvas() {
    var canvas = document.getElementById("bg-canvas");
    if (!canvas || reduceMotion) return;

    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var width = 0;
    var height = 0;
    var points = [];
    var pointer = { x: -999, y: -999 };
    var rafId = null;

    function accentColors() {
      var light = root.getAttribute("data-theme") === "light";
      return light
        ? ["rgba(94,72,220,", "rgba(10,140,170,", "rgba(214,40,110,"]
        : ["rgba(160,140,255,", "rgba(90,220,245,", "rgba(255,120,170,"];
    }

    var colors = accentColors();

    function build() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var count = Math.max(26, Math.min(90, Math.round((width * height) / 26000)));
      points = [];
      for (var i = 0; i < count; i++) {
        points.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.28,
          r: Math.random() * 1.7 + 0.7,
          c: i % 3
        });
      }
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);
      var linkDist = 132;

      for (var i = 0; i < points.length; i++) {
        var p = points[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        if (p.y > height + 20) p.y = -20;

        // gentle attraction to the pointer
        var dx = pointer.x - p.x;
        var dy = pointer.y - p.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < 19000 && d2 > 1) {
          var f = 0.00016;
          p.vx += dx * f;
          p.vy += dy * f;
        }
        p.vx *= 0.995;
        p.vy *= 0.995;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = colors[p.c] + "0.55)";
        ctx.fill();

        for (var j = i + 1; j < points.length; j++) {
          var q = points[j];
          var qx = q.x - p.x;
          var qy = q.y - p.y;
          var dist = Math.sqrt(qx * qx + qy * qy);
          if (dist < linkDist) {
            var alpha = (1 - dist / linkDist) * 0.24;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = colors[p.c] + alpha + ")";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      rafId = window.requestAnimationFrame(draw);
    }

    function start() {
      if (rafId === null) {
        build();
        draw();
      }
    }

    function stop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    var resizeTimer = null;
    window.addEventListener(
      "resize",
      function () {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(function () {
          if (rafId !== null) build();
        }, 180);
      },
      { passive: true }
    );

    window.addEventListener(
      "pointermove",
      function (event) {
        pointer.x = event.clientX;
        pointer.y = event.clientY;
      },
      { passive: true }
    );

    window.addEventListener("pointerleave", function () {
      pointer.x = -999;
      pointer.y = -999;
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop();
      else start();
    });

    // refresh palette when the theme flips
    var observer = new MutationObserver(function () {
      colors = accentColors();
    });
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });

    start();
  }

  /* ---------- 3D tilt for cards ---------- */
  function initTilt() {
    if (reduceMotion || !window.matchMedia("(hover: hover)").matches) return;
    var cards = document.querySelectorAll("[data-tilt]");

    Array.prototype.forEach.call(cards, function (card) {
      card.addEventListener("pointermove", function (event) {
        var rect = card.getBoundingClientRect();
        var px = (event.clientX - rect.left) / rect.width - 0.5;
        var py = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.transform =
          "perspective(900px) rotateX(" +
          (-py * 6).toFixed(2) +
          "deg) rotateY(" +
          (px * 8).toFixed(2) +
          "deg) translateY(-8px)";
      });

      card.addEventListener("pointerleave", function () {
        card.style.transform = "";
      });
    });
  }

  /* ---------- Count-up numbers ---------- */
  function initCounters() {
    var nodes = document.querySelectorAll("[data-count]");
    if (!nodes.length) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      Array.prototype.forEach.call(nodes, function (node) {
        node.textContent = node.getAttribute("data-count");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var node = entry.target;
          var target = Number(node.getAttribute("data-count")) || 0;
          var start = null;
          var duration = 900;

          function step(ts) {
            if (start === null) start = ts;
            var progress = Math.min(1, (ts - start) / duration);
            var eased = 1 - Math.pow(1 - progress, 3);
            node.textContent = Math.round(target * eased);
            if (progress < 1) window.requestAnimationFrame(step);
          }
          window.requestAnimationFrame(step);
          observer.unobserve(node);
        });
      },
      { threshold: 0.4 }
    );

    Array.prototype.forEach.call(nodes, function (node) {
      observer.observe(node);
    });
  }

  /* ---------- Boot ---------- */
  function init() {
    initTheme();
    initScrollUi();
    initNav();
    initReveal();
    initTyping();
    initSpotlight();
    initCanvas();
    initTilt();
    initCounters();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
