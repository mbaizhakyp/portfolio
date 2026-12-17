import "./trailer";
import {
  createIcons,
  Waves, PanelsTopLeft, MessagesSquare,
  Package,
  Activity,
  Mail,
  FileText,
  SquareArrowOutUpRight,
} from "lucide";
import { inject } from "@vercel/analytics";
createIcons({
  icons: { Waves, PanelsTopLeft, MessagesSquare, Package, Activity, Mail, FileText, SquareArrowOutUpRight },
});
if (import.meta.env.PROD) inject();
const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!;
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const head = get(".head"),
  bubble = get(".bubble"),
  desktop = get("#desktop");
const shortcuts = document.querySelectorAll<HTMLAnchorElement>(".files a");
get("#year").textContent = String(new Date().getFullYear());
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Chicago",
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});
function tick() {
  get("time").textContent = clock.format(new Date()) + " CT";
}
tick();
setInterval(tick, 15000);
function route() {
  let page = location.hash.slice(1);
  if (["tracker", "medicare", "resume", "skills"].includes(page)) {
    location.replace("/workspace.html#" + page);
    return;
  }
  if (page === "projects") page = "work";
  if (!["home", "work", "about", "contact"].includes(page)) page = "home";
  document.querySelectorAll("section").forEach((el) => {
    el.hidden = el.id !== page;
    if (!el.hidden) {
      el.scrollTop = 0;
      if (!motion.matches)
        el.animate(
          [
            { opacity: 0, transform: "translateY(10px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 360, easing: "ease-out" },
        );
    }
  });
  document
    .querySelectorAll<HTMLAnchorElement>("nav a:not(.mark)")
    .forEach((a) => {
      if (a.hash === "#" + page) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  document.title =
    "Margulan Baizhakyp — " +
    (page === "home"
      ? "Software Engineer"
      : page[0].toUpperCase() + page.slice(1));
}
route();
addEventListener("hashchange", route);
get("#copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText("mbaizhakyp@gmail.com");
    get("#copy").textContent = "Copied!";
  } catch {
    get("#copy").textContent = "mbaizhakyp@gmail.com";
  }
  setTimeout(() => (get("#copy").textContent = "Copy email address"), 2000);
};
// Keep the native Notes frames decoded so a gesture never waits for an image request.
const faces = [
  "smile",
  "thumbs-up",
  "angry",
  "wink",
  "sad",
  "glance-left",
  "glance-right",
] as const;
type Face = (typeof faces)[number];
const frames = new Map<Face, HTMLImageElement>();
for (const face of faces) {
  const image =
    face === "smile" ? get<HTMLImageElement>(".head img") : new Image();
  image.dataset.face = face;
  image.alt = "";
  image.draggable = false;
  if (face === "smile") image.className = "current";
  else {
    image.src = "/memoji/" + face + ".png";
    head.append(image);
  }
  frames.set(face, image);
}
let current: Face = "smile",
  glance: Face = "smile",
  held: Face | undefined;
let release = 0,
  away = 0,
  dragging = false,
  overHead = false,
  shortcut = false;
function showFace() {
  const next = dragging
    ? "angry"
    : (held ?? (shortcut ? "thumbs-up" : overHead ? "wink" : glance));
  if (current === next) return;
  frames.get(current)!.classList.remove("current");
  frames.get(next)!.classList.add("current");
  current = next;
}
function react(face: Face, duration: number) {
  clearTimeout(release);
  held = face;
  showFace();
  release = window.setTimeout(() => {
    held = undefined;
    showFace();
  }, duration);
}
const reactions: [Face, string][] = [
  ["thumbs-up", "Nice to meet you!"],
  ["wink", "Try dragging an icon."],
  ["glance-left", "What’s up there?"],
  ["angry", "A merge conflict!"],
  ["sad", "Where did my code go?"],
  ["glance-right", "One more test…"],
  ["smile", "It passed!"],
];
let count = 0;
head.onclick = () => {
  const [face, line] = reactions[count++ % reactions.length];
  bubble.textContent = line;
  react(face, 1550);
  if (!motion.matches)
    head.animate(
      [{ translate: "0 0" }, { translate: "0 -9px" }, { translate: "0 0" }],
      { duration: 300 },
    );
};
head.onpointerenter = (e) => {
  overHead = e.pointerType !== "touch";
  showFace();
};
head.onpointerleave = () => {
  overHead = false;
  showFace();
};
desktop.onpointerenter = () => {
  clearTimeout(away);
  if (held === "sad") {
    held = undefined;
    showFace();
  }
};
addEventListener("hashchange", () => {
  clearTimeout(release);
  clearTimeout(away);
  dragging = overHead = shortcut = false;
  held = undefined;
  glance = "smile";
  showFace();
  bubble.textContent = "Hey there!";
  head.removeAttribute("style");
});
const canvas = get<HTMLCanvasElement>("#trail"),
  ctx = canvas.getContext("2d")!;
const particles: { x: number; y: number; t: number }[] = [];
let frame = 0;
function paint(now: number) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  while (particles.length && now - particles[0].t > 650) particles.shift();
  for (const dot of particles) {
    const life = 1 - (now - dot.t) / 650;
    ctx.fillStyle = "rgba(255,255,255," + life * 0.62 + ")";
    ctx.fillRect(dot.x, dot.y - 9 * (1 - life), 7 * life, 7 * life);
  }
  frame = particles.length ? requestAnimationFrame(paint) : 0;
}
function resize() {
  canvas.width = desktop.clientWidth;
  canvas.height = desktop.clientHeight;
  shortcuts.forEach((a) => a.style.removeProperty("translate"));
}
resize();
addEventListener("resize", resize);

desktop.onpointermove = (e) => {
  if (motion.matches || e.pointerType === "touch") return;
  const x = (e.clientX / innerWidth) * 2 - 1,
    y = (e.clientY / innerHeight) * 2 - 1;
  desktop.style.setProperty("--dx", x * 4 + "%");
  desktop.style.setProperty("--dy", y * 4 + "%");
  head.style.setProperty("--yaw", x * 18 + "deg");
  head.style.setProperty("--pitch", -y * 13 + "deg");
  head.style.setProperty("--roll", x * 4 + "deg");
  // A small dead zone prevents flicker when crossing the center line.
  if (y < -0.32) {
    if (x < -0.06) glance = "glance-left";
    else if (x > 0.06) glance = "glance-right";
  } else if (y > -0.22) glance = "smile";
  showFace();
  const box = desktop.getBoundingClientRect();
  particles.push({
    x: Math.round((e.clientX - box.left) / 9) * 9,
    y: Math.round((e.clientY - box.top) / 9) * 9,
    t: performance.now(),
  });
  if (!frame) frame = requestAnimationFrame(paint);
};
desktop.onpointerleave = () => {
  head.removeAttribute("style");
  glance = "smile";
  if (!motion.matches && !get("#home").hidden)
    away = window.setTimeout(() => react("sad", 1250), 150);
  showFace();
};
shortcuts.forEach((a) => {
  a.draggable = false;
  let drag = false,
    x = 0,
    y = 0,
    left = 0,
    top = 0;
  const hint = () => {
    shortcut = true;
    held = undefined;
    showFace();
    bubble.textContent = a.dataset.tip!;
  };
  const welcome = () => {
    shortcut = false;
    showFace();
    bubble.textContent = "Hey there!";
  };
  a.onpointerenter = hint;
  a.onfocus = hint;
  a.onblur = welcome;
  a.onpointerleave = welcome;
  a.onpointerdown = (e) => {
    if (e.button !== 0) return;
    drag = false;
    x = e.clientX;
    y = e.clientY;
    const rect = a.getBoundingClientRect(),
      area = get("#home").getBoundingClientRect();
    left = rect.left - area.left + rect.width / 2 - a.offsetLeft;
    top = rect.top - area.top + rect.height / 2 - a.offsetTop;
    a.setPointerCapture(e.pointerId);
  };
  a.onpointermove = (e) => {
    if (!a.hasPointerCapture(e.pointerId)) return;
    if (Math.hypot(e.clientX - x, e.clientY - y) > 6) drag = true;
    if (!drag) return;
    if (!dragging) {
      dragging = true;
      showFace();
      bubble.textContent = "Careful!";
    }
    const bounds = get("#home");
    const dx = Math.max(
      a.offsetWidth / 2 - a.offsetLeft,
      Math.min(
        left + e.clientX - x,
        bounds.clientWidth - a.offsetLeft - a.offsetWidth / 2,
      ),
    );
    const dy = Math.max(
      a.offsetHeight / 2 - a.offsetTop,
      Math.min(
        top + e.clientY - y,
        bounds.clientHeight - a.offsetTop - a.offsetHeight / 2,
      ),
    );
    a.style.translate = dx + "px " + dy + "px";
  };
  a.onlostpointercapture = () => {
    if (!dragging) return;
    dragging = false;
    welcome();
    react("wink", 750);
  };
  a.onclick = (e) => {
    if (drag && e.detail) {
      e.preventDefault();
      drag = false;
    }
  };
});
