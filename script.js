// Rajeev Bearings website
// 1. bearings that roll  2. 3D bearing  3. three-wheeler  4. bearing finder
// 5. enquiry form  6. steel balls
// 7. things that move once  8. open or closed

const WHATSAPP = "919829015259";
const noMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- 1. Bearings that roll ----------
// The rings stay still so that the light on them does not move.
// Only the engraving and the balls go round.
function turnBearing(svg, degrees) {
  const text = svg.querySelector(".engraving");
  if (text) {
    text.setAttribute("transform", "rotate(" + degrees + ")");
  }
  const balls = svg.querySelectorAll(".ball");
  balls.forEach(function (ball, i) {
    // in a real bearing the balls travel slower than the ring
    const angle = (degrees * 0.6 + i * 360 / balls.length) * Math.PI / 180;
    ball.setAttribute("cx", 64 * Math.cos(angle));
    ball.setAttribute("cy", 64 * Math.sin(angle));
  });
}

// distance rolled = angle x radius, so angle = distance / radius
function rollTo(svg, x) {
  const radius = svg.clientWidth / 2;
  svg.style.transform = "translateX(" + x + "px)";
  turnBearing(svg, x / radius * 180 / Math.PI);
}

const hero = document.getElementById("hero-bearing");
const roller = document.getElementById("roller");
let rollInX = 0;

function onScroll() {
  const scrolled = window.scrollY;
  const longest = document.documentElement.scrollHeight - window.innerHeight;

  // small bearing on the menu line shows how far down the page you are
  const share = longest > 0 ? Math.min(scrolled / longest, 1) : 0;
  rollTo(roller, share * (document.documentElement.clientWidth - roller.clientWidth));

  if (hero && !noMotion) {
    rollTo(hero, rollInX + scrolled * 0.9);
  }
  document.querySelectorAll(".title .bearing").forEach(function (svg) {
    turnBearing(svg, scrolled * 0.6);
  });
  moveParts();
}

if (hero && !noMotion) {
  const heroName = document.querySelector("#hero h1");
  const start = performance.now();
  const from = -window.innerWidth;
  function rollIn(now) {
    const t = Math.min((now - start) / 2000, 1);
    const slowing = 1 - Math.pow(1 - t, 3);
    rollInX = from * (1 - slowing);
    rollTo(hero, rollInX + window.scrollY * 0.9);
    // the name appears only where the bearing has already passed
    const box = heroName.getBoundingClientRect();
    const middle = hero.getBoundingClientRect().left + hero.clientWidth / 2;
    const hidden = Math.max(0, box.right - middle);
    heroName.style.clipPath = t < 1 ? "inset(-20% " + hidden + "px -20% 0)" : "none";
    if (t < 1) {
      requestAnimationFrame(rollIn);
    }
  }
  requestAnimationFrame(rollIn);
}

// ---------- 2. A 3D bearing that comes apart ----------
// Each ring is drawn many times, one slice behind the other, so it looks thick.
// Turning by an angle: sideways = x * cos(angle) + depth * sin(angle)
const parts = document.getElementById("parts");
let partsOpen = 0;
let partsTurn = 0;      // extra turn from dragging
let partsRoll = 0;

function ringPath(R, r) {
  return "M" + R + " 0A" + R + " " + R + " 0 1 0 " + -R + " 0A" + R + " " + R + " 0 1 0 " + R + " 0Z" +
    "M" + r + " 0A" + r + " " + r + " 0 1 1 " + -r + " 0A" + r + " " + r + " 0 1 1 " + r + " 0Z";
}

function drawParts() {
  const turn = Math.max(-75, Math.min(75, 58 * Math.min(partsOpen * 2, 1) + partsTurn)) * Math.PI / 180;
  const cos = Math.cos(turn), sin = Math.sin(turn);
  const gap = 172 * Math.max(0, partsOpen * 2 - 1);
  const list = [
    { name: "Outer ring", R: 98, r: 76, thick: 46, side: "side", face: "steel" },
    { name: "Balls" },
    { name: "Cage", R: 69, r: 59, thick: 26, side: "brass", face: "brass" },
    { name: "Inner ring", R: 52, r: 33, thick: 46, side: "side", face: "steel" }
  ];
  let svg = "";
  list.map(function (part, i) {
    part.depth = (i - 1.5) * gap;
    return part;
  }).sort(function (a, b) {
    return sin >= 0 ? a.depth - b.depth : b.depth - a.depth;
  }).forEach(function (part) {
    if (part.name === "Balls") {
      for (let i = 0; i < 9; i++) {
        const a = (partsRoll + i * 40) * Math.PI / 180;
        svg += '<circle cx="' + (64 * Math.cos(a) * cos + part.depth * sin).toFixed(1) + '" cy="' +
          (64 * Math.sin(a)).toFixed(1) + '" r="14" fill="url(#ball)"/>';
      }
    } else {
      const slices = 16;
      for (let i = 0; i <= slices; i++) {
        // the last slice is the one nearest to us
        const z = part.depth + (i / slices - 0.5) * part.thick * (sin >= 0 ? 1 : -1);
        const last = i === slices;
        svg += '<path transform="translate(' + (z * sin).toFixed(1) + ' 0) scale(' + cos.toFixed(3) + ' 1)" d="' +
          ringPath(part.R, part.r) + '" fill="url(#' + (last ? part.face : part.side) + ')"' +
          (last ? ' stroke="#4b565c" stroke-width="0.8"' : "") + '/>';
      }
    }
    if (partsOpen > 0.93) {
      svg += '<text x="' + (part.depth * sin).toFixed(1) + '" y="134">' + part.name + "</text>";
    }
  });
  parts.innerHTML = svg;
}

function moveParts() {
  if (!parts) return;
  const top = parts.getBoundingClientRect().top;
  const h = window.innerHeight;
  const open = noMotion ? 1 : Math.max(0, Math.min((h * 0.85 - top) / (h * 0.6), 1));
  if (open === partsOpen && parts.innerHTML) return;
  partsOpen = open;
  partsRoll = open * 200;
  drawParts();
}

// calls "turned" with the sideways distance while something is dragged
function onDrag(thing, turned) {
  let last = null;
  thing.addEventListener("pointerdown", function (event) {
    last = event.clientX;
    thing.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  thing.addEventListener("pointermove", function (event) {
    if (last === null) return;
    turned(event.clientX - last);
    last = event.clientX;
  });
  ["pointerup", "pointercancel"].forEach(function (name) {
    thing.addEventListener(name, function () { last = null; });
  });
}

if (parts) {
  onDrag(parts, function (distance) {
    partsTurn = Math.max(-133, Math.min(17, partsTurn + distance * 0.5));
    partsRoll += distance;
    drawParts();
  });
}

const cube = document.getElementById("cube");
if (cube) {
  let angle = -28;
  onDrag(document.getElementById("laks-box"), function (distance) {
    angle += distance * 0.6;
    cube.style.transform = "rotateX(-7deg) rotateY(" + angle + "deg)";
  });
}

// ---------- 3. Three-wheeler ----------
// what part of the drawing to show: x, y, width, height
const FULL = [0, 0, 640, 350];
const CLOSE = {
  "m-front": [18, 214, 201, 110],
  "m-steer": [43, 121, 201, 110],
  "m-engine": [300, 185, 201, 110],
  "m-rear": [379, 214, 201, 110]
};
const autoSvg = document.getElementById("auto-svg");
let view = FULL.slice();
let zoomId = 0;

function zoomTo(target) {
  if (noMotion) {
    view = target.slice();
    autoSvg.setAttribute("viewBox", view.join(" "));
    return;
  }
  const from = view.slice();
  const start = performance.now();
  const id = ++zoomId;
  function step(now) {
    if (id !== zoomId) return;
    const t = Math.min((now - start) / 900, 1);
    const eased = 1 - Math.pow(1 - t, 4);
    view = from.map(function (n, i) { return n + (target[i] - n) * eased; });
    autoSvg.setAttribute("viewBox", view.join(" "));
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// the bearing in the chosen place keeps turning while it is on the screen
if (autoSvg && !noMotion) {
  let seen = false;
  new IntersectionObserver(function (entries) {
    const was = seen;
    seen = entries[0].isIntersecting;
    if (seen && !was) requestAnimationFrame(spin);
  }).observe(autoSvg);
  function spin(now) {
    if (!seen) return;
    turnBearing(document.querySelector(".marker.on"), now * 0.12);
    requestAnimationFrame(spin);
  }
}

const wholeAuto = document.getElementById("whole-auto");
if (wholeAuto) {
  wholeAuto.addEventListener("click", function () {
    zoomTo(FULL);
    wholeAuto.hidden = true;
  });
}

document.querySelectorAll(".spot").forEach(function (button) {
  button.addEventListener("click", function () {
    document.querySelectorAll(".spot").forEach(function (other) {
      const on = other === button;
      other.setAttribute("aria-expanded", on);
      document.getElementById(other.dataset.info).classList.toggle("open", on);
      document.getElementById(other.dataset.marker).classList.toggle("on", on);
    });
    zoomTo(CLOSE[button.dataset.marker]);
    wholeAuto.hidden = false;
    // on phones the drawing is above the list, so bring it back into view
    if (window.innerWidth <= 720) {
      autoSvg.scrollIntoView({ behavior: noMotion ? "auto" : "smooth", block: "start" });
    }
  });
});

const auto = document.getElementById("auto-drive");
if (auto && !noMotion) {
  // drives in the first time it is seen, wheels turning
  const watcher = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting) return;
    watcher.disconnect();
    const start = performance.now();
    function drive(now) {
      const t = Math.min((now - start) / 2200, 1);
      const x = 660 * Math.pow(1 - t, 3);
      auto.setAttribute("transform", "translate(" + x + " 0)");
      auto.querySelectorAll(".wheel").forEach(function (wheel) {
        wheel.setAttribute("transform", "rotate(" + x / 38 * 180 / Math.PI + ")");
      });
      if (t < 1) requestAnimationFrame(drive);
    }
    requestAnimationFrame(drive);
  }, { threshold: 0.3 });
  watcher.observe(document.getElementById("auto"));
}

// ---------- 4. Bearing finder ----------
// standard metric sizes: number: [inside, outside, width] in mm
const SIZES = {
  "6000": [10, 26, 8], "6001": [12, 28, 8], "6002": [15, 32, 9], "6003": [17, 35, 10],
  "6004": [20, 42, 12], "6005": [25, 47, 12], "6006": [30, 55, 13], "6007": [35, 62, 14],
  "6008": [40, 68, 15], "6009": [45, 75, 16], "6010": [50, 80, 16],
  "6200": [10, 30, 9], "6201": [12, 32, 10], "6202": [15, 35, 11], "6203": [17, 40, 12],
  "6204": [20, 47, 14], "6205": [25, 52, 15], "6206": [30, 62, 16], "6207": [35, 72, 17],
  "6208": [40, 80, 18], "6209": [45, 85, 19], "6210": [50, 90, 20],
  "6300": [10, 35, 11], "6301": [12, 37, 12], "6302": [15, 42, 13], "6303": [17, 47, 14],
  "6304": [20, 52, 15], "6305": [25, 62, 17], "6306": [30, 72, 19], "6307": [35, 80, 21],
  "6308": [40, 90, 23], "6309": [45, 100, 25], "6310": [50, 110, 27]
};

function readEnding(text) {
  if (/2RS|2RZ|DDU|LLU/.test(text)) return "Rubber seals on both sides";
  if (/ZZ|2Z/.test(text)) return "Metal shields on both sides";
  if (/RS/.test(text)) return "Rubber seal on one side";
  if (/Z/.test(text)) return "Metal shield on one side";
  return "";
}

// draws the bearing to scale, so a bigger bearing really looks bigger
function drawBearing(inside, outside) {
  const R = 55 + outside * 0.75;
  const r = R * inside / outside;
  const middle = (R + r) / 2;
  const ball = (R - r) * 0.29;
  const count = Math.floor(2 * Math.PI * middle / (ball * 2.7));
  let balls = "";
  for (let i = 0; i < count; i++) {
    const a = i * 2 * Math.PI / count;
    balls += '<circle cx="' + middle * Math.cos(a) + '" cy="' + middle * Math.sin(a) +
      '" r="' + ball + '" fill="url(#ball)"/>';
  }
  const ring = (R - r) * 0.22;
  return '<svg viewBox="-150 -150 300 330" role="img" aria-label="Front view drawing with sizes">' +
    '<g class="rolls"><circle r="' + (R - ring / 2) + '" fill="none" stroke="url(#steel)" stroke-width="' + ring + '"/>' +
    '<circle r="' + (r + ring / 2) + '" fill="none" stroke="url(#steel)" stroke-width="' + ring + '"/>' +
    '<circle r="' + middle + '" fill="none" stroke="#5c676d" stroke-width="' + (R - r - 2 * ring) + '"/>' +
    balls + '</g>' +
    '<g class="sizes-in"><g stroke="#0c1f3f" stroke-width="2"><path d="M' + -r + ' 0H' + r + '"/>' +
    '<path d="M' + -R + ' 0V158M' + R + ' 0V158" stroke-width="1"/><path d="M' + -R + ' 152H' + R + '"/></g>' +
    '<g font-family="Barlow, Arial" font-size="17" font-weight="600" text-anchor="middle" fill="#0c1f3f">' +
    '<text y="-7">' + inside + '</text><text y="173">' + outside + ' mm</text></g></g></svg>';
}

function row(name, value) {
  return "<tr><td>" + name + "</td><td>" + value + "</td></tr>";
}

const finder = document.getElementById("finder-form");
if (finder) {
  const result = document.getElementById("finder-result");
  const numberBox = document.getElementById("number");
  const sizeBoxes = ["inside", "outside", "width"].map(function (id) {
    return document.getElementById(id);
  });

  function show(number, ending, warning, typedText) {
    const s = SIZES[number];
    result.innerHTML = drawBearing(s[0], s[1]) +
      "<h2>" + number + "</h2>" + (warning ? "<p>" + warning + "</p>" : "") + "<table>" +
      row("Type", "Deep groove ball bearing") +
      row("Inside (shaft)", s[0] + " mm") +
      row("Outside", s[1] + " mm") +
      row("Width", s[2] + " mm") +
      (ending ? row("Cover", ending) : "") +
      '</table><a class="button button-main" href="contact.html?bearing=' + encodeURIComponent(typedText || number) +
      '">Ask for price and stock</a>';
  }

  function notFound(heading, message) {
    result.innerHTML = '<h2>' + heading + '</h2><p class="error">' + message + "</p>" +
      "<p>This finder has the 6000, 6200 and 6300 series up to a 50 mm shaft. For anything else, please call.</p>" +
      '<a class="button button-main" href="tel:+919829015259">Call 98290 15259</a>';
  }

  finder.addEventListener("submit", function (event) {
    event.preventDefault();
    const typed = numberBox.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (typed) {
      // optional brand name, then the number, then nothing or a letter ending
      const found = typed.match(/^(?:NBC|SKF|LAKS|TATA)?(6[023](?:0\d|10))(?=$|[A-Z]|2[A-Z])/);
      if (found && SIZES[found[1]]) {
        show(found[1], readEnding(typed.replace(found[1], "")), "", numberBox.value.trim());
      } else {
        notFound("Not in this list", "That number is not in this finder.");
      }
      return;
    }
    const size = sizeBoxes.map(function (box) { return Number(box.value); });
    if (size.includes(0)) {
      notFound("Nothing to search yet", "Type a number, or fill in all three sizes.");
      return;
    }
    const match = Object.keys(SIZES).find(function (key) {
      return SIZES[key].every(function (value, i) { return value === size[i]; });
    });
    if (match) {
      show(match, "", "This is the ball bearing in this size. Other types can have the same size, so check the old one before you buy.");
    } else {
      notFound("Not in this list", "No bearing here is " + size.join(" x ") + " mm. Please measure again.");
    }
  });

  // typing in one half clears the other half
  numberBox.addEventListener("input", function () {
    sizeBoxes.forEach(function (box) { box.value = ""; });
  });
  sizeBoxes.forEach(function (box) {
    box.addEventListener("input", function () { numberBox.value = ""; });
  });

  show("6205", "Rubber seals on both sides");
}

// ---------- 5. Enquiry form: opens WhatsApp with the message ready ----------
const enquiry = document.getElementById("enquiry");
if (enquiry) {
  const wanted = new URLSearchParams(location.search).get("bearing");
  if (wanted) {
    enquiry.elements.bearing.value = wanted.slice(0, 40) + ", 1 piece";
  }
  enquiry.addEventListener("submit", function (event) {
    event.preventDefault();
    const f = enquiry.elements;
    // spaces alone do not count as an answer
    const empty = [f.customer, f.bearing].find(function (box) { return box.value.trim() === ""; });
    if (empty) {
      document.getElementById("sent").textContent = "Please fill in your name and the bearings you need.";
      empty.focus();
      return;
    }
    const message = "Hello Rajeev Bearings,\n" +
      "Name: " + f.customer.value + "\n" +
      "Buying for: " + f.buyer.value + "\n" +
      "Bearings: " + f.bearing.value +
      (f.note.value ? "\nNote: " + f.note.value : "");
    window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(message), "_blank");
    document.getElementById("sent").textContent =
      "WhatsApp should be open with your message. Press send there. If it did not open, please call 98290 15259.";
  });
}

// ---------- 6. Steel balls that fall and can be pushed ----------
const tray = document.getElementById("tray");
if (tray) {
  const pen = tray.getContext("2d");
  const balls = [];
  let W, H, running = false;
  let finger = null;

  function sizeTray() {
    const sharp = Math.min(window.devicePixelRatio || 1, 2);
    W = tray.clientWidth;
    H = tray.clientHeight;
    tray.width = W * sharp;
    tray.height = H * sharp;
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
  }

  function addBalls(count) {
    for (let i = 0; i < count && balls.length < 110; i++) {
      const r = 13 + Math.random() * 19;
      balls.push({ x: r + Math.random() * (W - 2 * r), y: -r - i * 34, vx: 0, vy: 0, r: r });
    }
  }

  // the LAKS box is solid: find its nearest point and push the ball out from there
  const box = document.getElementById("laks-box");
  function hitBox(b) {
    if (box.classList.contains("waiting") && !box.classList.contains("reached")) return;
    const left = box.offsetLeft, right = left + box.offsetWidth, top = box.offsetTop;
    const nearX = Math.max(left, Math.min(b.x, right));
    const nearY = Math.max(top, b.y);
    let dx = b.x - nearX, dy = b.y - nearY;
    let d = Math.hypot(dx, dy);
    if (d >= b.r) return;
    if (d === 0) {
      // centre is inside the box: leave by the closest side
      dx = b.x - left < right - b.x ? -1 : 1;
      b.x = dx < 0 ? left - b.r : right + b.r;
      b.vx = dx * 2;
      return;
    }
    dx /= d; dy /= d;
    b.x += dx * (b.r - d);
    b.y += dy * (b.r - d);
    const speed = b.vx * dx + b.vy * dy;
    if (speed < 0) { b.vx -= dx * speed * 1.4; b.vy -= dy * speed * 1.4; }
  }

  function move() {
    balls.forEach(function (b) {
      b.vy += 0.5;                       // gravity
      b.vx *= 0.995;
      b.x += b.vx;
      b.y += b.vy;
      if (b.x < b.r) { b.x = b.r; b.vx *= -0.5; }
      if (b.x > W - b.r) { b.x = W - b.r; b.vx *= -0.5; }
      if (b.y > H - b.r) { b.y = H - b.r; b.vy *= -0.35; b.vx *= 0.98; }
      hitBox(b);
      if (finger) {
        const dx = b.x - finger.x, dy = b.y - finger.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < b.r + 46) { b.vx += dx / d * 2.4; b.vy += dy / d * 2.4; }
      }
    });
    // two balls cannot be in the same place, so push them apart
    for (let i = 0; i < balls.length; i++) {
      for (let k = i + 1; k < balls.length; k++) {
        const a = balls[i], b = balls[k];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        const overlap = a.r + b.r - d;
        if (overlap <= 0) continue;
        const nx = dx / d, ny = dy / d;
        a.x -= nx * overlap / 2; a.y -= ny * overlap / 2;
        b.x += nx * overlap / 2; b.y += ny * overlap / 2;
        const speed = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (speed < 0) {
          a.vx += nx * speed * 0.6; a.vy += ny * speed * 0.6;
          b.vx -= nx * speed * 0.6; b.vy -= ny * speed * 0.6;
        }
      }
    }
  }

  function draw() {
    pen.clearRect(0, 0, W, H);
    balls.forEach(function (b) {
      const light = pen.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.05, b.x, b.y, b.r);
      light.addColorStop(0, "#ffffff");
      light.addColorStop(0.35, "#ccd5d9");
      light.addColorStop(1, "#4c5860");
      pen.fillStyle = light;
      pen.beginPath();
      pen.arc(b.x, b.y, b.r, 0, 2 * Math.PI);
      pen.fill();
    });
  }

  function loop() {
    if (!running) return;
    move();
    draw();
    requestAnimationFrame(loop);
  }

  function place(event) {
    const box = tray.getBoundingClientRect();
    finger = { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  sizeTray();
  window.addEventListener("resize", sizeTray);
  const area = document.getElementById("laks");
  area.addEventListener("pointermove", place);
  area.addEventListener("pointerdown", place);
  ["pointerleave", "pointerup", "pointercancel"].forEach(function (name) {
    area.addEventListener(name, function () { finger = null; });
  });

  const more = document.getElementById("more-balls");
  if (noMotion) {
    // no falling: work out where they land and draw them once
    more.hidden = true;
    box.classList.add("reached");
    addBalls(26);
    for (let i = 0; i < 600; i++) move();
    draw();
  } else {
    more.addEventListener("click", function () { addBalls(12); });
    new IntersectionObserver(function (entries) {
      const seen = entries[0].isIntersecting;
      if (seen && !running) {
        running = true;
        box.classList.add("reached");
        if (balls.length === 0) addBalls(W < 720 ? 20 : 66);
        requestAnimationFrame(loop);
      }
      running = seen;
    }, { threshold: 0.15 }).observe(area);
  }
}

// ---------- 7. Things that move once, when you reach them ----------
const once = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (!entry.isIntersecting) return;
    entry.target.classList.add("reached");
    once.unobserve(entry.target);
  });
}, { threshold: 0.25 });
document.querySelectorAll(".product svg, #year, .box, #laks-box").forEach(function (item) {
  item.classList.add("waiting");
  if (item.id !== "laks-box") once.observe(item);
});

// ---------- 8. Is the shop open right now? ----------
// uses the time in India, wherever the visitor is
const inIndia = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
const day = inIndia.getDay();       // 0 is Sunday
const hour = inIndia.getHours();
let status;
if (day !== 0 && hour >= 10 && hour < 21) {
  status = "Open now, till around 9 pm";
} else if (day !== 0 && hour < 10) {
  status = "Closed now, opens today at 10 am";
} else {
  status = "Closed now, opens " + (day === 6 && hour >= 21 ? "Monday" : "tomorrow") + " at 10 am";
}
document.querySelectorAll(".open-now").forEach(function (line) {
  line.textContent = status;
});

window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);
onScroll();
