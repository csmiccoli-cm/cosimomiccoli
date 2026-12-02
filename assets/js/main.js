// Live UTC clock in the header: "UTC+0 – HH:MM:SS"
(function () {
  var clocks = document.querySelectorAll("[data-clock]");
  if (!clocks.length) return;

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function tick() {
    var d = new Date();
    var text =
      "UTC+0 – " +
      pad(d.getUTCHours()) + ":" +
      pad(d.getUTCMinutes()) + ":" +
      pad(d.getUTCSeconds());
    for (var i = 0; i < clocks.length; i++) clocks[i].textContent = text;
  }

  tick();
  setInterval(tick, 1000);
})();

// Arriving from another page with #work: jump straight to the grid
(function () {
  if (!location.hash) return;
  var target = document.getElementById(location.hash.slice(1));
  if (!target) return;
  window.addEventListener("load", function () {
    target.scrollIntoView({ behavior: "instant", block: "start" });
  });
})();

// Landing: show the navigation once the visitor starts scrolling
(function () {
  var body = document.body;
  if (!body.classList.contains("is-landing")) return;

  function update() {
    body.classList.toggle("is-scrolled", window.scrollY > window.innerHeight * 0.4);
  }

  update();
  window.addEventListener("scroll", update, { passive: true });
})();

// Landing intro: letters start scattered across the screen, slide
// horizontally to their column, then drop into their line. When they have
// all landed, a trail of work images follows the mouse.
(function () {
  var landing = document.querySelector(".landing");
  var title = landing && landing.querySelector(".landing-title");
  if (!title) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Split the title into one span per letter (spaces and line breaks stay text)
  var text = title.textContent;
  title.setAttribute("aria-label", text.replace(/\s+/g, " ").trim());
  title.textContent = "";
  var chars = [];
  for (var i = 0; i < text.length; i++) {
    var ch = text[i];
    if (ch === " " || ch === "\n") {
      title.appendChild(document.createTextNode(ch));
    } else {
      var span = document.createElement("span");
      span.className = "char";
      span.setAttribute("aria-hidden", "true");
      span.textContent = ch;
      title.appendChild(span);
      chars.push(span);
    }
  }

  function startTrail() {
    landing.classList.add("is-ready");
    if (reduceMotion) return;
    initTrail(landing);
  }

  if (reduceMotion || !title.animate) {
    title.classList.add("is-ready");
    startTrail();
    return;
  }

  // Gentle curves: the horizontal slide eases in and out, the final drop
  // into the line decelerates slowly (no bounce).
  var EASE_SLIDE = "cubic-bezier(.45,0,.55,1)";
  var EASE_SETTLE = "cubic-bezier(.16,1,.3,1)";
  var DURATION = 3800;

  // Start positions on a shuffled grid: one letter per cell, so no two
  // letters can overlap at the start.
  function scatterPositions(count, box, charW, charH) {
    var padX = box.width * 0.06;
    var padY = box.height * 0.1;
    var w = box.width - padX * 2;
    var h = box.height - padY * 2;
    var cols = Math.max(1, Math.ceil(Math.sqrt(count * (w / h))));
    var rows = Math.ceil(count / cols);
    while (cols * rows < count) rows++;
    var cellW = w / cols;
    var cellH = h / rows;

    var cells = [];
    for (var c = 0; c < cols * rows; c++) cells.push(c);
    for (var s = cells.length - 1; s > 0; s--) {
      var j = Math.floor(Math.random() * (s + 1));
      var tmp = cells[s]; cells[s] = cells[j]; cells[j] = tmp;
    }

    // Free room inside a cell once the letter itself is placed
    var roomX = Math.max(0, cellW - charW * 1.2);
    var roomY = Math.max(0, cellH - charH * 1.2);

    return cells.slice(0, count).map(function (cell) {
      var col = cell % cols;
      var row = Math.floor(cell / cols);
      return {
        x: padX + col * cellW + cellW / 2 + (Math.random() - 0.5) * roomX,
        y: padY + row * cellH + cellH / 2 + (Math.random() - 0.5) * roomY
      };
    });
  }

  function run() {
    var box = landing.getBoundingClientRect();
    var rects = chars.map(function (el) { return el.getBoundingClientRect(); });
    var charW = Math.max.apply(null, rects.map(function (r) { return r.width; }));
    var charH = Math.max.apply(null, rects.map(function (r) { return r.height; }));
    var starts = scatterPositions(chars.length, box, charW, charH);

    var animations = chars.map(function (el, i) {
      var r = rects[i];
      var dx = starts[i].x - (r.left + r.width / 2 - box.left);
      var dy = starts[i].y - (r.top + r.height / 2 - box.top);

      return el.animate(
        [
          { transform: "translate(" + dx + "px," + dy + "px)", easing: EASE_SLIDE },
          { transform: "translate(0px," + dy + "px)", offset: 0.45, easing: EASE_SETTLE },
          { transform: "translate(0px,0px)" }
        ],
        {
          duration: DURATION,
          delay: Math.random() * 350,
          fill: "backwards"
        }
      );
    });

    title.classList.add("is-ready");

    Promise.all(animations.map(function (a) { return a.finished; }))
      .then(startTrail, startTrail);
  }

  // Measure with the real font, but never wait more than a moment for it
  var started = false;
  function go() { if (!started) { started = true; run(); } }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(go);
    setTimeout(go, 300);
  } else {
    go();
  }
})();

// Trail of work images that follows the mouse over the landing
function initTrail(landing) {
  var sources = Array.prototype.map.call(
    document.querySelectorAll(".works img"),
    function (img) { return img.getAttribute("src"); }
  );
  if (!sources.length) return;

  // Preload so the trail never shows empty frames
  sources.forEach(function (src) { new Image().src = src; });

  var index = 0;
  var last = null;
  var spacing = 90; // px of mouse travel between two images

  landing.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    var box = landing.getBoundingClientRect();
    var x = e.clientX - box.left;
    var y = e.clientY - box.top;

    if (last && Math.hypot(x - last.x, y - last.y) < spacing) return;
    last = { x: x, y: y };

    var img = document.createElement("img");
    img.className = "trail-img";
    img.src = sources[index];
    img.alt = "";
    img.style.left = x + "px";
    img.style.top = y + "px";
    landing.appendChild(img);
    index = (index + 1) % sources.length;

    img.addEventListener("animationend", function () { img.remove(); });
  });

  landing.addEventListener("pointerleave", function () { last = null; });
}

// Images appear one after another as they enter the screen
(function () {
  var groups = [
    document.querySelectorAll(".works-row .work-card"),
    document.querySelectorAll(".work-card--wide"),
    document.querySelectorAll(".project-gallery > *")
  ];

  var items = [];
  groups.forEach(function (list) {
    for (var i = 0; i < list.length; i++) {
      list[i].setAttribute("data-reveal", "");
      // Small stagger inside each row (0s, 0.12s, 0.24s)
      list[i].style.setProperty("--delay", ((i % 3) * 0.12).toFixed(2));
      items.push(list[i]);
    }
  });

  if (!items.length) return;

  if (!("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("is-visible"); });
    return;
  }

  // Anything already on screen (or above it) shows right away
  items.forEach(function (el) {
    if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-visible");
  });

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: "0px 0px -10% 0px" });

  items.forEach(function (el) { observer.observe(el); });
})();
