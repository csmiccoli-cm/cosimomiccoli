// Cosimo Miccoli — homepage motion
(function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var body = document.body;

  // ---------- Clock: Italian time, "UTC+1 - HH:MM:SS" (UTC+2 in summer) ----------
  (function () {
    var el = document.querySelector("[data-clock]");
    if (!el) return;
    var timeFmt, zoneFmt;
    try {
      timeFmt = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
      });
      zoneFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", timeZoneName: "shortOffset" });
    } catch (e) { return; }

    function tick() {
      var d = new Date();
      var zone = "UTC+1";
      var part = zoneFmt.formatToParts(d).filter(function (p) { return p.type === "timeZoneName"; })[0];
      if (part) zone = part.value.replace("GMT", "UTC");
      el.textContent = zone + " - " + timeFmt.format(d);
    }
    tick();
    setInterval(tick, 1000);
  })();

  // The page a link points to, without folder or extension. Netlify rewrites
  // "about.html" as "/about", so links are never compared as they are written.
  function pageName(href) {
    var m = /^\/?([\w-]+)(?:\.html)?$/.exec(href || "");
    return m ? m[1] : "";
  }

  // ---------- Into the game: the screen fills with black before it opens ----------
  document.querySelectorAll('a[href*="catch-the-ant"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (reduceMotion || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault();
      var panel = document.createElement("div");
      panel.className = "to-black";
      document.body.appendChild(panel);
      requestAnimationFrame(function () { requestAnimationFrame(function () { panel.classList.add("is-in"); }); });
      setTimeout(function () { location.href = a.href; }, 750);
    });
  });
  // coming back with the browser's Back button: no black left over
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) document.querySelectorAll(".to-black").forEach(function (p) { p.remove(); });
  });

  // ---------- Menu ----------
  (function () {
    var toggle = document.querySelector(".menu-toggle");
    if (!toggle) return;
    function set(open) {
      body.classList.toggle("is-menu-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    }
    toggle.addEventListener("click", function () { set(!body.classList.contains("is-menu-open")); });
    document.querySelectorAll(".menu-list a").forEach(function (a) {
      a.addEventListener("click", function () { set(false); });
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
  })();

  // ---------- Words that rise out of a blur, one after another ----------
  function splitWords(el) {
    var text = el.textContent;
    el.setAttribute("aria-label", text);
    el.textContent = "";
    var words = [];
    text.split(" ").forEach(function (word, i) {
      if (i) el.appendChild(document.createTextNode(" "));
      var span = document.createElement("span");
      span.className = "w";
      span.setAttribute("aria-hidden", "true");
      span.textContent = word;
      el.appendChild(span);
      words.push(span);
    });
    return words;
  }

  function playWords(words, start, step) {
    words.forEach(function (w, i) {
      setTimeout(function () {
        w.classList.add("is-in");
        w.addEventListener("animationend", function () {
          w.classList.remove("is-in");
          w.classList.add("is-done");
        }, { once: true });
      }, start + i * step);
    });
    return start + words.length * step;
  }

  // ---------- Works appear as they scroll into view ----------
  var items = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));

  // Works side by side come in one after another
  document.querySelectorAll(".row").forEach(function (row) {
    row.querySelectorAll("[data-reveal]").forEach(function (el, i) {
      el.style.setProperty("--delay", (i * 0.12).toFixed(2));
    });
  });

  var observer = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!body.classList.contains("is-ready")) return;
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      } else if (entry.boundingClientRect.bottom < 0) {
        // scrolled past quickly: just be there, no animation left behind
        entry.target.classList.add("is-visible", "is-instant");
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: "0px 0px -8% 0px" }) : null;

  // anything already scrolled past (a fast scroll, a jump) is simply there
  function skipPassed(scope, top) {
    scope.querySelectorAll("[data-reveal]:not(.is-visible)").forEach(function (el) {
      if (el.getBoundingClientRect().bottom < top) {
        el.classList.add("is-visible", "is-instant");
        if (observer) observer.unobserve(el);
      }
    });
  }
  var skipTick = false;
  window.addEventListener("scroll", function () {
    if (skipTick || !body.classList.contains("is-ready")) return;
    skipTick = true;
    setTimeout(function () { skipTick = false; skipPassed(document, 0); }, 120);
  }, { passive: true });

  function revealVisible() {
    items.forEach(function (el) {
      if (!observer || el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-visible");
      else observer.observe(el);
    });
  }

  // ---------- Landing: words appear, then the black screen lifts ----------
  var landing = document.querySelector(".landing");
  var timers = [];

  function ready() {
    if (body.classList.contains("is-ready")) return;
    body.classList.add("is-ready");
    revealVisible();
  }

  function leave() {
    if (!landing || landing.classList.contains("is-leaving")) return;
    timers.forEach(clearTimeout);
    // Works in the first screen are already in place under the black
    items.forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-visible", "is-instant");
    });
    ready();
    landing.classList.add("is-leaving");
    body.classList.remove("is-intro");
    landing.addEventListener("transitionend", function () {
      landing.classList.add("is-gone");
    }, { once: true });
  }

  // ---------- Filters: All / Branding / Editorial / Packaging & Product ----------
  // Each work lists its categories in data-cats. "All" keeps the composed
  // layout; a filter shows its works in an even grid. The choice goes in the
  // address (#works/editorial) so it can be shared, and survives a project visit.
  (function () {
    var bar = document.querySelector("[data-filters]");
    var list = document.querySelector("[data-works-list]");
    if (!bar || !list) return;
    var works = Array.prototype.slice.call(list.querySelectorAll(".work"));
    var buttons = Array.prototype.slice.call(bar.querySelectorAll("[data-filter]"));
    var names = buttons.map(function (b) { return b.getAttribute("data-filter"); });
    function matches(w, f) { return f === "all" || (" " + w.getAttribute("data-cats") + " ").indexOf(" " + f + " ") >= 0; }

    buttons.forEach(function (b) {
      var n = works.filter(function (w) { return matches(w, b.getAttribute("data-filter")); }).length;
      var sup = document.createElement("sup");
      sup.textContent = n;
      b.appendChild(sup);
    });

    var current = "all";
    function apply(f) {
      current = f;
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-filter") === f)); });
      var shown = 0;
      works.forEach(function (w) {
        var on = matches(w, f);
        w.hidden = !on;
        if (on) shown++;
        if (on && f !== "all") w.classList.add("is-visible", "is-instant");
      });
      list.classList.toggle("is-filtered", f !== "all");
      list.style.setProperty("--cols", Math.min(3, shown));
      // phones: the chosen filter comes to the middle of its sliding line
      if (bar.scrollWidth > bar.clientWidth) {
        var act = buttons[names.indexOf(f)];
        bar.scrollLeft = act.offsetLeft - (bar.clientWidth - act.offsetWidth) / 2;
      }
      try { sessionStorage.setItem("works-filter", f); } catch (e) {}
    }

    function choose(f) {
      if (f === current) return;
      history.replaceState(history.state, "", f === "all" ? "#works" : "#works/" + f);
      if (reduceMotion) { apply(f); return; }
      list.classList.add("is-switching");
      setTimeout(function () {
        apply(f);
        // deep in the list: start again from the filters
        var top = bar.getBoundingClientRect().top;
        if (top < 0) window.scrollTo(0, window.scrollY + top - 175);
        list.classList.remove("is-switching");
      }, 300);
    }
    buttons.forEach(function (b) {
      b.addEventListener("click", function () { choose(b.getAttribute("data-filter")); });
    });

    // from the address, or the one left before opening a project
    var m = /^#works\/([a-z-]+)/.exec(location.hash);
    var start = m ? m[1] : null;
    if (!start && document.documentElement.classList.contains("is-back")) {
      try { start = sessionStorage.getItem("works-filter"); } catch (e) {}
    }
    apply(names.indexOf(start) >= 0 ? start : "all");
    if (!m && current !== "all") history.replaceState(history.state, "", "#works/" + current);
    // the address changed by hand (or a link to #works): follow it
    window.addEventListener("hashchange", function () {
      var h = /^#works(?:\/([a-z-]+))?$/.exec(location.hash);
      if (!h) return;
      var f = h[1] && names.indexOf(h[1]) >= 0 ? h[1] : "all";
      if (f !== current) apply(f);
    });
    // a shared link: straight to the list
    if (m && !document.documentElement.classList.contains("is-back")) {
      var go = function () { window.scrollTo(0, window.scrollY + bar.getBoundingClientRect().top - 175); };
      requestAnimationFrame(go);
    }
  })();

  // Coming back from a project page (index.html#works): no intro
  var skipIntro = reduceMotion || location.hash.indexOf("#works") === 0 || !landing;

  // Opening a project from Works: remember where the list was
  document.querySelectorAll(".works a[href]").forEach(function (a) {
    a.addEventListener("click", function () {
      try { sessionStorage.setItem("works-y", String(Math.round(window.scrollY))); } catch (e) {}
    });
  });

  // Back from the end of a project: same spot in the list, no animations again
  if (document.documentElement.classList.contains("is-back")) {
    var y = 0;
    try {
      y = parseInt(sessionStorage.getItem("works-y"), 10) || 0;
      sessionStorage.removeItem("works-back");
    } catch (e) {}
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    items.forEach(function (el) { el.classList.add("is-visible", "is-instant"); });
    if (y) {
      var restore = function () { window.scrollTo(0, y); };
      restore();
      requestAnimationFrame(restore);
      window.addEventListener("load", restore, { once: true });
    }
  }

  if (skipIntro) {
    if (landing) landing.classList.add("is-gone");
    document.querySelectorAll("[data-words] .w").forEach(function (w) { w.classList.add("is-done"); });
    ready();
  } else {
    body.classList.add("is-intro");
    var words = splitWords(landing.querySelector("[data-words]"));
    var start = function () {
      var end = playWords(words, 300, 260);
      timers.push(setTimeout(leave, end + 1300));
    };
    var started = false;
    var go = function () { if (!started) { started = true; start(); } };
    // Wait for the font so the words don't jump when it arrives
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(go); setTimeout(go, 700); }
    else go();
    landing.addEventListener("click", leave);
    window.addEventListener("wheel", leave, { passive: true, once: true });
    window.addEventListener("keydown", leave, { once: true });
  }

  // ---------- Proposal page: cover parallax and the bottom bar ----------
  (function () {
    var bar = document.querySelector(".pj-bar");
    var cover = document.querySelector("[data-parallax]");
    if (!bar || !cover) return;
    var img = cover.querySelector("img, video");
    var title = cover.querySelector(".pj-title");
    var footer = document.querySelector(".site-footer");
    var footerIn = false;
    if (footer && "IntersectionObserver" in window) {
      // hidden over the footer and the last "back to Works" screen
      var seen = new Set();
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
        footerIn = seen.size > 0; update();
      });
      io.observe(footer);
      var back = document.querySelector("[data-return]");
      if (back) io.observe(back);
    }
    var ticking = false;
    function update() {
      ticking = false;
      var y = window.scrollY, h = cover.offsetHeight;
      bar.classList.toggle("is-shown", y > h * 0.6 && !footerIn);
      if (reduceMotion || y > h) return;
      // "translate" is separate from "transform", so it doesn't fight the cover's entry animation
      img.style.translate = "0 " + (y * 0.35).toFixed(1) + "px";
      if (title) title.style.opacity = Math.max(0, 1 - y / (h * 0.5)).toFixed(3);
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  })();

  // ---------- Text pages: paragraphs one after another ----------
  (function () {
    var label = document.querySelector(".page-label h1");
    if (!label) return;
    label.innerHTML = "<span>" + label.textContent + "</span>";
    var items = document.querySelectorAll(
      ".page-body > p, .page-body > .block-gap > p, .page-body .page-cols > div, .page-body .contact-list > div");
    Array.prototype.forEach.call(items, function (el, i) {
      el.setAttribute("data-stagger", "");
      el.style.animationDelay = (1.2 + Math.min(i, 10) * 0.12).toFixed(2) + "s";
    });
  })();

  // ---------- Works: a project opens as a sheet over the list ----------
  // Like a page laid on top: scroll it, and past its end it slides away
  // revealing Works exactly where it was. The URL changes to the project's,
  // so links can be shared; opened directly, a project is a normal page.
  (function () {
    var works = document.querySelector(".works");
    if (!works || !window.fetch || !window.DOMParser || !history.pushState) return;
    var html = document.documentElement;
    var layer = null, homeY = 0, returning = false;

    works.addEventListener("click", function (e) {
      var a = e.target.closest("a[href]");
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      var href = a.getAttribute("href");
      if (!pageName(href)) return;
      e.preventDefault();
      open(href, true);
    });

    function open(href, push, instant) {
      if (layer) return;
      homeY = window.scrollY;
      fetch(href).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (text) {
        var doc = new DOMParser().parseFromString(text, "text/html");
        var main = doc.querySelector("main.project");
        if (!main) throw 0;
        if (push) history.pushState({ sheet: href }, "", href);
        document.title = doc.title;
        build(main, doc.querySelector(".pj-bar"), instant);
      }).catch(function () { location.href = href; });
    }

    function build(main, barSrc, instant) {
      layer = document.createElement("div");
      layer.className = "pj-layer pj";
      var sheet = document.createElement("div");
      sheet.className = "pj-sheet";
      sheet.appendChild(document.adoptNode(main));
      var gap = document.createElement("div");
      gap.className = "pj-gap";
      layer.appendChild(sheet);
      layer.appendChild(gap);
      var bar = barSrc ? document.adoptNode(barSrc) : null;
      if (bar) layer.appendChild(bar);
      document.body.appendChild(layer);
      html.classList.add("is-sheet");
      layer.querySelectorAll("video").forEach(function (v) { v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); });
      if (instant) {
        window.scrollTo(0, homeY);
        layer.style.transition = "none";
        layer.classList.add("is-in");
        requestAnimationFrame(function () { requestAnimationFrame(function () { if (layer) layer.style.transition = ""; }); });
      } else {
        requestAnimationFrame(function () { requestAnimationFrame(function () { layer.classList.add("is-in"); }); });
      }

      // images appear as they come into view, inside the sheet
      var reveals = layer.querySelectorAll("[data-reveal]");
      var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
          else if (en.rootBounds && en.boundingClientRect.bottom < en.rootBounds.top) { en.target.classList.add("is-visible", "is-instant"); io.unobserve(en.target); }
        });
      }, { root: layer, rootMargin: "0px 0px -8% 0px" }) : null;
      reveals.forEach(function (el) { if (io) io.observe(el); else el.classList.add("is-visible"); });

      var cover = layer.querySelector("[data-parallax]");
      var img = cover && cover.querySelector("img, video");
      var title = cover && cover.querySelector(".pj-title");
      var close = bar && bar.querySelector(".pj-bar-close");
      if (close) close.addEventListener("click", function (e) { e.preventDefault(); history.back(); });

      var ticking = false, done = false;
      function update() {
        ticking = false;
        if (!layer || done) return;
        var y = layer.scrollTop, h = cover ? cover.offsetHeight : 0;
        var endStart = sheet.offsetHeight - layer.clientHeight; // where the gap starts to show
        if (bar) bar.classList.toggle("is-shown", y > h * 0.6 && y < endStart - 40);
        if (cover && !reduceMotion && y <= h) {
          img.style.translate = "0 " + (y * 0.35).toFixed(1) + "px";
          if (title) title.style.opacity = Math.max(0, 1 - y / (h * 0.5)).toFixed(3);
        }
        // the sheet has slid completely off the top: Works is all that's left
        if (y >= layer.scrollHeight - layer.clientHeight - 2) {
          done = true;
          remove();
          history.back();
        }
      }
      var skipT = false;
      layer.addEventListener("scroll", function () {
        if (!skipT) { skipT = true; setTimeout(function () { skipT = false; if (layer) skipPassed(layer, 0); }, 120); }
        if (!ticking) { ticking = true; requestAnimationFrame(update); }
      }, { passive: true });
    }

    function remove() {
      if (!layer) return;
      layer.remove();
      layer = null;
      html.classList.remove("is-sheet");
      window.scrollTo(0, homeY);
      returning = true;
      document.title = homeTitle;
    }
    var homeTitle = document.title;

    // Back button, "Close", Escape: the sheet slides down
    function slideAway() {
      if (!layer) return;
      var l = layer;
      l.classList.add("is-out");
      setTimeout(function () { if (layer === l) remove(); }, reduceMotion ? 0 : 700);
    }
    window.addEventListener("popstate", function (e) {
      if (layer) slideAway();
      else if (e.state && e.state.sheet) open(e.state.sheet, false);
      // going back to #works must not jump to the top of the list
      if (returning || layer) { window.scrollTo(0, homeY); requestAnimationFrame(function () { window.scrollTo(0, homeY); }); }
      returning = false;
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && layer) history.back();
    });
    // "Works" in the menu, or the name block, while a project is open
    document.querySelectorAll('.menu-list a[href="#works"], .menu-list a[href="index.html#works"], .menu-list a[href="/#works"], .block--name').forEach(function (a) {
      a.addEventListener("click", function (e) { if (layer) { e.preventDefault(); history.back(); } });
    });
  })();

  // ---------- A project opened from its own address (Google, a shared link) ----------
  // A page of its own, that never sends anyone elsewhere on load. Works is laid
  // underneath only while scrolling, so that going past the end of the project
  // uncovers the list, like the sheet above; then the real Works takes over.
  (function () {
    var main = document.querySelector("body > main.project");
    if (!main || !window.fetch || !window.DOMParser) return;
    var html = document.documentElement;
    var here = pageName(location.pathname.split("/").pop());
    var under = null, loading = null, leaving = false;

    function lay() {
      if (loading) return loading;
      loading = fetch("index.html").then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (text) {
        var works = new DOMParser().parseFromString(text, "text/html").querySelector(".works");
        if (!works) throw 0;
        works.querySelectorAll("[data-reveal]").forEach(function (el) { el.classList.add("is-visible", "is-instant"); });
        // the numbers beside the filters
        works.querySelectorAll("[data-filter]").forEach(function (b) {
          var f = b.getAttribute("data-filter");
          var sup = document.createElement("sup");
          sup.textContent = works.querySelectorAll(f === "all" ? ".work" : '.work[data-cats~="' + f + '"]').length;
          b.appendChild(sup);
        });
        var box = document.createElement("div");
        box.className = "pj-under";
        box.setAttribute("aria-hidden", "true");
        box.inert = true;
        box.appendChild(document.adoptNode(works));
        var foot = document.querySelector("body > .site-footer");
        if (foot) { foot = foot.cloneNode(true); foot.removeAttribute("id"); box.appendChild(foot); }
        document.body.insertBefore(box, document.body.firstChild);
        var gap = document.createElement("div");
        gap.className = "pj-gap";
        main.parentNode.insertBefore(gap, main.nextSibling);
        html.classList.add("is-under");
        box.querySelectorAll("video").forEach(function (v) { v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); });
        under = box;
        place();
      });
      return loading;
    }

    // Works waits at this project's place in the list
    function place() {
      if (!under) return;
      var card = Array.prototype.find.call(under.querySelectorAll(".work a[href]"), function (a) { return pageName(a.getAttribute("href")) === here; });
      if (card) under.scrollTop += card.closest(".work").getBoundingClientRect().top - under.getBoundingClientRect().top - 120;
    }
    window.addEventListener("resize", place);

    function leave() {
      if (leaving) return;
      leaving = true;
      try {
        if (under) sessionStorage.setItem("works-y", String(Math.round(under.scrollTop)));
        else sessionStorage.removeItem("works-y");
        sessionStorage.setItem("works-back", "1");
        sessionStorage.setItem("works-filter", "all");
      } catch (e) {}
      location.replace("index.html#works");
    }

    // "Close", "Works", the name block, Escape: the project slides down
    function close(e) {
      if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button)) return;
      if (e) e.preventDefault();
      if (html.classList.contains("is-closing")) return;
      html.classList.add("is-closing");
      lay().then(function () {
        if (reduceMotion) { leave(); return; }
        // only the part on screen moves
        main.style.clipPath = "inset(" + Math.max(0, window.scrollY - main.offsetTop) + "px 0 0 0)";
        main.style.transition = "transform .7s cubic-bezier(.76, 0, .24, 1)";
        void main.offsetHeight;
        main.style.transform = "translateY(" + window.innerHeight + "px)";
        setTimeout(leave, 720);
      }).catch(leave);
    }
    document.querySelectorAll('.pj-bar-close, .block--name, .menu-list a[href="index.html#works"], .menu-list a[href="/#works"]').forEach(function (a) {
      a.addEventListener("click", close);
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });

    var ticking = false;
    function update() {
      ticking = false;
      if (leaving) return;
      var y = window.scrollY, vh = window.innerHeight, total = html.scrollHeight;
      if (!under) {
        if (y > 0 && total - y - vh < vh * 3) lay().catch(function () {});
        return;
      }
      html.classList.toggle("is-past", y > main.offsetTop + main.offsetHeight - vh - 40);
      if (y >= total - vh - 2 && !html.classList.contains("is-closing")) leave();
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });

    // reloaded while open over Works, then Back: the address changes but the
    // page doesn't, so load what the address asks for
    window.addEventListener("popstate", function () {
      if (pageName(location.pathname.split("/").pop()) !== here) location.reload();
    });
  })();

})();
