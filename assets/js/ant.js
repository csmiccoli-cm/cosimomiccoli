// Cosimo Miccoli — the ant, a small easter egg.
// It always crosses the landing; on other pages it shows up only now and then,
// walks in from one edge, wanders a little, runs from the pointer and leaves.
//
// The body is drawn here as SVG so that it can move like a real ant:
// - six legs in two tripods (front + back on one side, middle on the other)
//   that take turns: one tripod stands, the other swings forward;
// - every foot stays planted on the page while the body moves over it,
//   and the knee bends on its own (two-segment inverse kinematics);
// - the antennae are elbowed and keep feeling the way, faster when walking,
//   slower and wider when the ant stops to look around.
//
// The game page ("Catch the Ant") uses the same ant through window.CMAnt.
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var gamePage = document.body.hasAttribute("data-ant-game");

  var CHANCE = 0.35;   // chance it appears on a page other than the landing
  var SIZE = 44;       // px, the element's width and height
  var VIEW = 50;       // drawing units across the element
  var K = SIZE / VIEW; // px per drawing unit
  var NS = "http://www.w3.org/2000/svg";

  var landing = document.querySelector(".landing");
  var onLanding = landing && !landing.classList.contains("is-gone");

  if (reduce || gamePage) {
    // no wandering ant
  } else if (onLanding) {
    setTimeout(spawn, 400);
  } else if (Math.random() < CHANCE) {
    setTimeout(spawn, 6000 + Math.random() * 14000);
  }

  // ---------------------------------------------------------------- the body
  // Drawing units, head pointing to +x, the ant's left side at -y.
  // hip: where the leg joins the thorax; rest: where its foot likes to be;
  // a, b: thigh and shin lengths; group: which tripod it belongs to.
  var LEGS = [
    // bend: which way the knee points (forward/back, outward), so legs never cross
    { hip: [4.6, -1.0], rest: [12.2, -8.4],  a: 6.0, b: 7.6,  bend: 0.9,  group: 0 },
    { hip: [2.6, -1.2], rest: [3.0, -12.6],  a: 6.6, b: 8.2,  bend: 0.35, group: 1 },
    { hip: [0.6, -1.1], rest: [-9.2, -12.2], a: 8.0, b: 10.0, bend: -0.3, group: 0 },
    { hip: [4.6, 1.0],  rest: [12.2, 8.4],   a: 6.0, b: 7.6,  bend: 0.9,  group: 1 },
    { hip: [2.6, 1.2],  rest: [3.0, 12.6],   a: 6.6, b: 8.2,  bend: 0.35, group: 0 },
    { hip: [0.6, 1.1],  rest: [-9.2, 12.2],  a: 8.0, b: 10.0, bend: -0.3, group: 1 }
  ];
  var STEP = 4.4; // how far a foot may drift from its rest point before it steps

  function svgEl(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  function build(el) {
    var h = VIEW / 2;
    var svg = svgEl("svg", { viewBox: -h + " " + -h + " " + VIEW + " " + VIEW, width: SIZE, height: SIZE });
    var legs = svgEl("g", { fill: "none", stroke: "currentColor", "stroke-linecap": "round", "stroke-linejoin": "round" }, svg);
    var parts = LEGS.map(function () {
      return {
        thigh: svgEl("path", { "stroke-width": 0.95 }, legs),
        shin: svgEl("path", { "stroke-width": 0.6 }, legs)
      };
    });
    var antennae = [svgEl("path", { "stroke-width": 0.5 }, legs), svgEl("path", { "stroke-width": 0.5 }, legs)];
    var body = svgEl("g", { fill: "currentColor" }, svg);
    // gaster, a little pointed at the back
    svgEl("path", { d: "M-2.9 0 C-3.6 -3.9 -8.4 -5.4 -11.6 -4 C-14.6 -2.7 -15.6 -0.9 -15.8 0 C-15.6 0.9 -14.6 2.7 -11.6 4 C-8.4 5.4 -3.6 3.9 -2.9 0 Z" }, body);
    // petiole node and waist
    svgEl("ellipse", { cx: -1.9, cy: 0, rx: 1.15, ry: 1.05 }, body);
    svgEl("rect", { x: -2.9, y: -0.45, width: 2.4, height: 0.9, rx: 0.45 }, body);
    // thorax, narrow in the middle
    svgEl("path", { d: "M-0.8 0 C-0.8 -1.2 0.6 -1.4 1.6 -1.1 C2.6 -0.8 3.2 -1.9 4.4 -1.7 C5.6 -1.5 5.9 -0.6 5.9 0 C5.9 0.6 5.6 1.5 4.4 1.7 C3.2 1.9 2.6 0.8 1.6 1.1 C0.6 1.4 -0.8 1.2 -0.8 0 Z" }, body);
    // head, wider at the back, with mandibles
    svgEl("path", { d: "M5.6 0 C5.6 -2.2 7 -2.9 8.3 -2.8 C9.9 -2.6 10.6 -1.4 10.7 0 C10.6 1.4 9.9 2.6 8.3 2.8 C7 2.9 5.6 2.2 5.6 0 Z" }, body);
    svgEl("path", { d: "M10.3 -1.2 L11.9 -0.5 L10.6 -0.15 Z M10.3 1.2 L11.9 0.5 L10.6 0.15 Z" }, body);
    el.appendChild(svg);
    return { parts: parts, antennae: antennae };
  }

  // Knee for a two-segment leg from hip to foot, on the side the leg bends to
  function knee(hx, hy, fx, fy, a, b, kx, ky) {
    var dx = fx - hx, dy = fy - hy;
    var d = Math.min(Math.hypot(dx, dy), a + b - 0.01);
    d = Math.max(d, Math.abs(a - b) + 0.01);
    var base = Math.atan2(dy, dx);
    var cosA = (a * a + d * d - b * b) / (2 * a * d);
    var ang = Math.acos(Math.max(-1, Math.min(1, cosA)));
    var k1 = [hx + Math.cos(base + ang) * a, hy + Math.sin(base + ang) * a];
    var k2 = [hx + Math.cos(base - ang) * a, hy + Math.sin(base - ang) * a];
    var d1 = (k1[0] - hx) * kx + (k1[1] - hy) * ky, d2 = (k2[0] - hx) * kx + (k2[1] - hy) * ky;
    return d1 > d2 ? k1 : k2;
  }

  function f(n) { return n.toFixed(2); }

  // ---------------------------------------------------------------- one walk
  // opts (game only): speed (x), fear (px), bounds() -> {l,t,r,b}, onCatch(x, y)
  function spawn(opts) {
    if (!opts || opts.type) opts = null; // called by a timer or an event
    var game = !!opts;
    if (!game && document.hidden) { document.addEventListener("visibilitychange", function () { spawn(); }, { once: true }); return; }
    var speedX = game ? opts.speed || 1 : 1;
    var fear = game ? opts.fear || 90 : 90;
    var alive = true;

    var el = document.createElement("div");
    el.className = "ant";
    el.setAttribute("aria-hidden", "true");
    var rig = build(el);
    // White while it walks on the black landing
    if (landing && !landing.classList.contains("is-gone") && !landing.classList.contains("is-leaving")) {
      el.classList.add("ant--light");
    }
    document.body.appendChild(el);

    var W = window.innerWidth, H = window.innerHeight;
    var edges = ["left", "right", "top", "bottom"];
    var inEdge = edges[Math.floor(Math.random() * 4)];
    var outEdge = edges.filter(function (e) { return e !== inEdge; })[Math.floor(Math.random() * 3)];

    function offscreen(edge) {
      var m = 40;
      if (edge === "left")   return { x: -m,    y: H * (0.2 + Math.random() * 0.6) };
      if (edge === "right")  return { x: W + m, y: H * (0.2 + Math.random() * 0.6) };
      if (edge === "top")    return { x: W * (0.15 + Math.random() * 0.7), y: -m };
      return                        { x: W * (0.15 + Math.random() * 0.7), y: H + m };
    }

    function bounds() {
      var b = game && opts.bounds ? opts.bounds() : null;
      return b || { l: 30, t: 30, r: window.innerWidth - 30, b: window.innerHeight - 30 };
    }
    function somewhere() {
      if (game) {
        var b = bounds();
        return { x: b.l + Math.random() * (b.r - b.l), y: b.t + Math.random() * (b.b - b.t) };
      }
      return { x: W * (0.12 + Math.random() * 0.76), y: H * (0.18 + Math.random() * 0.64) };
    }
    function inside(p) {
      if (!game) return p;
      var b = bounds();
      return { x: Math.max(b.l, Math.min(b.r, p.x)), y: Math.max(b.t, Math.min(b.b, p.y)) };
    }

    var start = offscreen(inEdge);
    var route = [];
    var stops = 2 + Math.floor(Math.random() * 3);
    for (var i = 0; i < stops; i++) route.push(somewhere());
    if (!game) route.push(offscreen(outEdge));

    var ant = { x: start.x, y: start.y, heading: 0, speed: 0, pause: 0, flee: 0, scared: null, t: Math.random() * 100 };
    ant.heading = Math.atan2(route[0].y - start.y, route[0].x - start.x);

    // Body frame <-> page
    function toWorld(p) {
      var c = Math.cos(ant.heading), s = Math.sin(ant.heading);
      return { x: ant.x + (p[0] * c - p[1] * s) * K, y: ant.y + (p[0] * s + p[1] * c) * K };
    }
    function toBody(w) {
      var c = Math.cos(ant.heading), s = Math.sin(ant.heading);
      var dx = (w.x - ant.x) / K, dy = (w.y - ant.y) / K;
      return [dx * c + dy * s, -dx * s + dy * c];
    }

    // Every foot starts planted at its rest point
    var feet = LEGS.map(function (L) {
      return { world: toWorld(L.rest), swing: null };
    });
    var swinging = -1; // tripod in the air, or -1

    var pointer = null;
    function track(e) { pointer = { x: e.clientX, y: e.clientY }; }
    function forget() { pointer = null; }
    // a finger is only "there" while it touches
    function lift(e) { if (e.pointerType !== "mouse") setTimeout(forget, 250); }
    window.addEventListener("pointerup", lift);
    window.addEventListener("pointermove", track);
    window.addEventListener("pointerdown", track);
    document.addEventListener("pointerleave", forget);

    // Tapping it sends it running off the nearest edge
    el.addEventListener("pointerdown", function (e) {
      e.stopPropagation();
      if (game) {
        if (!alive) return;
        alive = false;
        el.classList.add("ant--caught");
        if (opts.onCatch) opts.onCatch(ant.x, ant.y);
        setTimeout(stop, 500);
        return;
      }
      var exits = [
        { d: ant.x, p: { x: -60, y: ant.y } },
        { d: W - ant.x, p: { x: W + 60, y: ant.y } },
        { d: ant.y, p: { x: ant.x, y: -60 } },
        { d: H - ant.y, p: { x: ant.x, y: H + 60 } }
      ].sort(function (a, b) { return a.d - b.d; });
      route = [exits[0].p];
      ant.flee = 3;
      ant.pause = 0;
    });
    // Don't let a click on the ant skip the landing
    el.addEventListener("click", function (e) { e.stopPropagation(); });

    function angleDiff(a, b) {
      var d = a - b;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return d;
    }

    // ---- where it goes
    function move(dt) {
      if (el.classList.contains("ant--light") && landing &&
          (landing.classList.contains("is-leaving") || landing.classList.contains("is-gone"))) {
        el.classList.remove("ant--light");
      }

      if (!alive) { ant.speed = 0; return true; }
      if (pointer) {
        var px = ant.x - pointer.x, py = ant.y - pointer.y, pd = Math.hypot(px, py);
        if (pd < fear) {
          ant.flee = 0.7;
          ant.pause = 0;
          var away = { x: ant.x + px / (pd || 1) * 160, y: ant.y + py / (pd || 1) * 160 };
          if (game) {
            // cornered against the edge: slip sideways along it
            var safe = inside(away);
            if (Math.hypot(safe.x - away.x, safe.y - away.y) > 60) {
              var side = (Math.random() < 0.5 ? 1 : -1);
              safe = inside({ x: ant.x - py / (pd || 1) * 160 * side, y: ant.y + px / (pd || 1) * 160 * side });
            }
            away = safe;
          }
          ant.scared = away;
        }
      }
      ant.flee = Math.max(0, ant.flee - dt);
      if (!ant.flee) ant.scared = null;

      if (ant.pause > 0) {
        ant.pause -= dt;
        ant.speed = Math.max(0, ant.speed - 400 * dt);
        // stops to look around: small turns on the spot
        if (Math.random() < dt * 0.8) ant.turnTo = ant.heading + (Math.random() - 0.5) * 0.9;
        if (ant.turnTo != null) {
          var td = angleDiff(ant.turnTo, ant.heading);
          ant.heading += Math.max(-2 * dt, Math.min(2 * dt, td));
          if (Math.abs(td) < 0.02) ant.turnTo = null;
        }
        return true;
      }
      ant.turnTo = null;

      var target = ant.scared || route[0];
      if (!target) return false;
      var dx = target.x - ant.x, dy = target.y - ant.y, dist = Math.hypot(dx, dy);

      if (dist < 5) {
        if (target === ant.scared) { ant.scared = null; return true; }
        route.shift();
        if (game && !route.length) route.push(somewhere()); // in the game it never leaves
        if (!route.length) return false; // gone
        ant.pause = Math.random() < 0.3 ? 0.8 + Math.random() * 1.6 : Math.random() * 0.4;
        return true;
      }

      var want = Math.atan2(dy, dx) + Math.sin(ant.t * 5.5) * 0.25;
      var turn = angleDiff(want, ant.heading);
      var maxTurn = (ant.flee ? 9 : 5) * dt;
      ant.heading += Math.max(-maxTurn, Math.min(maxTurn, turn));

      var top = (ant.flee ? 240 : 70) * speedX;
      var wanted = Math.abs(turn) > 1.2 ? top * 0.3 : top;
      ant.speed += (wanted - ant.speed) * Math.min(1, dt * 6);

      ant.x += Math.cos(ant.heading) * ant.speed * dt;
      ant.y += Math.sin(ant.heading) * ant.speed * dt;
      if (game && ant.entered) { var c = inside(ant); ant.x = c.x; ant.y = c.y; }
      if (game && !ant.entered) { var b = bounds(); ant.entered = ant.x > b.l && ant.x < b.r && ant.y > b.t && ant.y < b.b; }
      return true;
    }

    // ---- the legs: tripods take turns, feet stay planted while standing
    function gait(dt) {
      var v = ant.speed / K; // drawing units per second
      // A step lasts a little less than the time the body needs to cover it
      var swingTime = Math.max(0.045, Math.min(0.16, (STEP * 1.1) / Math.max(v, 1)));
      var lead = Math.min(STEP * 0.8, v * swingTime * 0.9); // place the foot ahead

      if (swinging >= 0) {
        var done = true;
        LEGS.forEach(function (L, i) {
          var ft = feet[i];
          if (!ft.swing) return;
          ft.swing.t = Math.min(1, ft.swing.t + dt / swingTime);
          if (ft.swing.t < 1) done = false;
        });
        if (done) {
          LEGS.forEach(function (L, i) {
            var ft = feet[i];
            if (!ft.swing) return;
            ft.world = toWorld(ft.swing.to);
            ft.swing = null;
          });
          swinging = -1;
        }
      }

      if (swinging < 0) {
        // Which tripod is most out of place?
        var need = [0, 0];
        LEGS.forEach(function (L, i) {
          var b = toBody(feet[i].world);
          need[L.group] = Math.max(need[L.group], Math.hypot(b[0] - L.rest[0], b[1] - L.rest[1]));
        });
        var g = need[0] >= need[1] ? 0 : 1;
        // Walking: step when a foot has drifted; standing: settle the feet now and then
        var limit = ant.speed > 4 ? STEP : 1.6;
        if (need[g] > limit) {
          swinging = g;
          LEGS.forEach(function (L, i) {
            if (L.group !== g) return;
            var fromB = toBody(feet[i].world);
            feet[i].swing = { from: fromB, to: [L.rest[0] + lead, L.rest[1]], t: 0 };
          });
        }
      }
    }

    // ---- the antennae: feeling the way
    function antenna(side, t) {
      var walking = Math.min(1, ant.speed / 60);
      var fast = 7 + 5 * walking, slow = 1.6;
      var ph = side > 0 ? 1.7 : 0;
      // the scape swings outward and back; the tip bends in and taps
      var scape = side * (1.0 + 0.22 * Math.sin(t * (slow + walking * 2) + ph) + 0.08 * Math.sin(t * fast + ph * 2)
        - walking * 0.25 + (1 - walking) * 0.18 * Math.sin(t * 0.9 + ph * 3));
      var bend = -side * (0.72 + 0.22 * Math.sin(t * (slow * 1.3) + ph + 1) + 0.15 * Math.sin(t * fast * 0.8 + ph));
      var bx = 9.9, by = side * 1.3;
      var ex = bx + Math.cos(scape) * 4.6, ey = by + Math.sin(scape) * 4.6;
      var tip = scape + bend;
      var mx = ex + Math.cos(tip) * 3.2, my = ey + Math.sin(tip) * 3.2;
      var tx = mx + Math.cos(tip + side * 0.15) * 3.4, ty = my + Math.sin(tip + side * 0.15) * 3.4;
      return "M" + f(bx) + " " + f(by) + "L" + f(ex) + " " + f(ey) + "Q" + f(mx) + " " + f(my) + " " + f(tx) + " " + f(ty);
    }

    function draw() {
      var body = 0;
      LEGS.forEach(function (L, i) {
        var ft = feet[i], p;
        if (ft.swing) {
          var s = ft.swing, e = s.t * s.t * (3 - 2 * s.t);
          p = [s.from[0] + (s.to[0] - s.from[0]) * e, s.from[1] + (s.to[1] - s.from[1]) * e];
          // a raised foot comes a touch closer to the body
          var lift = Math.sin(Math.PI * s.t) * 0.12;
          p[0] -= (p[0] - L.hip[0]) * lift;
          p[1] -= (p[1] - L.hip[1]) * lift;
        } else {
          p = toBody(ft.world);
        }
        var side = L.hip[1] < 0 ? -1 : 1;
        var kn = knee(L.hip[0], L.hip[1], p[0], p[1], L.a, L.b, L.bend, side);
        // keep the foot where the shin can reach
        var kx = p[0] - kn[0], ky = p[1] - kn[1], kd = Math.hypot(kx, ky) || 1;
        var fx = kn[0] + kx / kd * L.b, fy = kn[1] + ky / kd * L.b;
        rig.parts[i].thigh.setAttribute("d", "M" + f(L.hip[0]) + " " + f(L.hip[1]) + "L" + f(kn[0]) + " " + f(kn[1]));
        rig.parts[i].shin.setAttribute("d", "M" + f(kn[0]) + " " + f(kn[1]) + "L" + f(fx) + " " + f(fy));
        // the body rolls very slightly toward the tripod that is standing
        if (ft.swing) body += (L.group === 0 ? 1 : -1) * Math.sin(Math.PI * ft.swing.t);
      });
      rig.antennae[0].setAttribute("d", antenna(-1, ant.t));
      rig.antennae[1].setAttribute("d", antenna(1, ant.t + 0.37));
      var yaw = body / 3 * 0.04;
      el.style.transform = "translate(" + f(ant.x) + "px," + f(ant.y) + "px) rotate(" + (ant.heading + yaw).toFixed(4) + "rad)";
    }

    var stopped = false;
    function stop() {
      if (stopped) return;
      stopped = true;
      el.remove();
      window.removeEventListener("pointermove", track);
      window.removeEventListener("pointerdown", track);
      window.removeEventListener("pointerup", lift);
      document.removeEventListener("pointerleave", forget);
    }

    var last = performance.now();
    function frame(now) {
      if (stopped) return;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ant.t += dt;
      if (!move(dt)) { stop(); return; }
      gait(dt);
      draw();
      requestAnimationFrame(frame);
    }
    draw();
    requestAnimationFrame(frame);
    return { stop: stop };
  }

  window.CMAnt = { spawn: spawn };
})();
