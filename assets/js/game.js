// Cosimo Miccoli — Catch the Ant.
// 30 seconds, one ant at a time; each one caught makes the next quicker
// and more wary. The ant itself comes from ant.js (window.CMAnt).
(function () {
  var root = document.querySelector("[data-game]");
  if (!root || !window.CMAnt) return;

  var DURATION = 30;
  var intro = root.querySelector("[data-game-intro]");
  var end = root.querySelector("[data-game-end]");
  var result = root.querySelector("[data-game-result]");
  var scoreEl = root.querySelector("[data-game-score]");
  var timeEl = root.querySelector("[data-game-time]");
  var bestEl = root.querySelector("[data-game-best]");
  var header = document.querySelector(".site-header");
  var bar = root.querySelector(".game-bar");

  var best = 0;
  try { best = parseInt(localStorage.getItem("ant-best"), 10) || 0; } catch (e) {}
  bestEl.textContent = best;

  var score = 0, left = DURATION, timer = null, current = null, playing = false;

  // where the ant may walk: below the header (or the link home), above the bar
  function bounds() {
    var home = document.querySelector(".game-home");
    var top = header ? header.getBoundingClientRect().bottom + 30 : home ? home.getBoundingClientRect().bottom + 30 : 30;
    var bottom = bar ? bar.getBoundingClientRect().top - 30 : window.innerHeight - 30;
    return { l: 30, t: top, r: window.innerWidth - 30, b: Math.max(top + 80, bottom) };
  }

  function clock(s) { return "0:" + (s < 10 ? "0" : "") + s; }

  function next() {
    if (!playing) return;
    var level = score;
    current = window.CMAnt.spawn({
      speed: Math.min(2.6, 1 + level * 0.09),
      fear: Math.min(150, 90 + level * 5),
      bounds: bounds,
      onCatch: caught
    });
  }

  function caught(x, y) {
    if (!playing) return;
    score++;
    scoreEl.textContent = score;
    pop(x, y);
    current = null;
    setTimeout(next, 350);
  }

  // a small "+1" where it was caught
  function pop(x, y) {
    var n = document.createElement("span");
    n.className = "game-pop";
    n.textContent = "+1";
    n.style.left = x + "px";
    n.style.top = y + "px";
    document.body.appendChild(n);
    setTimeout(function () { n.remove(); }, 900);
  }

  function start() {
    score = 0;
    left = DURATION;
    scoreEl.textContent = "0";
    timeEl.textContent = clock(left);
    intro.hidden = true;
    end.hidden = true;
    root.classList.add("is-playing");
    playing = true;
    next();
    timer = setInterval(function () {
      left--;
      timeEl.textContent = clock(Math.max(0, left));
      if (left <= 0) finish();
    }, 1000);
  }

  function finish() {
    playing = false;
    clearInterval(timer);
    if (current) { current.stop(); current = null; }
    root.classList.remove("is-playing");
    var record = score > best;
    if (record) {
      best = score;
      bestEl.textContent = best;
      try { localStorage.setItem("ant-best", String(best)); } catch (e) {}
    }
    result.textContent = (score === 1 ? "1 ant caught." : score + " ants caught.") + (record && score ? " New best." : "");
    end.hidden = false;
  }

  root.querySelector("[data-game-start]").addEventListener("click", start);
  root.querySelector("[data-game-again]").addEventListener("click", start);
})();
