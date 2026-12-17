import "./trailer";
import "./tracker";
import { initMedicare } from "./medicare";
import {
  ScanSearch,
  Package,
  createIcons,
  ArrowUpRight,
  ArrowDownRight,
  FileText,
  ArrowDown,
  RotateCcw,
  Monitor,
} from "lucide";
import { inject } from "@vercel/analytics";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

createIcons({
  icons: {
    ScanSearch,
    Package,
    ArrowUpRight,
    ArrowDownRight,
    FileText,
    ArrowDown,
    RotateCcw,
    Monitor,
  },
});
document.querySelector("[data-year]")!.textContent = String(
  new Date().getFullYear(),
);
if (import.meta.env.PROD) inject();
gsap.registerPlugin(ScrollTrigger);
initMedicare();
const motion = matchMedia("(prefers-reduced-motion: reduce)");
if (!motion.matches) {
  const scroll = new Lenis({ anchors: false, autoRaf: true });
  scroll.on("scroll", ScrollTrigger.update);
  // A keyboard focus change can scroll the viewport before Lenis sees the event.
  document.addEventListener("click", (event) => {
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey ||
      !(event.target instanceof Element)
    )
      return;
    const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    const target = link && document.getElementById(link.hash.slice(1));
    if (!target || !link) return;
    event.preventDefault();
    scroll.resize();
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    scroll.scrollTo(target, {
      onComplete: () => {
        if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
        target.focus({ preventScroll: true });
      },
    });
  });
  gsap.from(".copy > *", {
    y: 14,
    opacity: 0,
    duration: 0.55,
    stagger: 0.08,
    ease: "power2.out",
  });
}
import("./workspace")
  .then(({ mount }) => {
    const fly = mount(motion);
    const landing = document.querySelector<HTMLElement>(".landing")!;
    const flight = document.querySelector<HTMLElement>(".flight")!;
    const tracker = document.querySelector<HTMLElement>(".dispatch")!;
    const display = document.querySelector<HTMLElement>("#stage canvas")!;
    const fade = gsap.utils.toArray<HTMLElement>(
      "header,.copy,.controls,.rail",
    );
    const clamp = gsap.utils.clamp(0, 1);
    function reset() {
      flight.classList.remove("enabled");
      landing.inert = false;
      tracker.inert = false;
      tracker.style.removeProperty("opacity");
      fade.forEach((el) => el.style.removeProperty("opacity"));
      fly(0);
    }
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      flight.classList.add("enabled");
      const measure = () =>
        (landing.style.top =
          Math.min(0, innerHeight - landing.offsetHeight) + "px");
      measure();
      const draw = (p: number) => {
        fade.forEach((el) => (el.style.opacity = String(1 - clamp(p / 0.25))));
        landing.inert = p > 0.27;
        tracker.inert = p < 0.87;
        tracker.style.opacity = String(clamp((p - 0.72) / 0.22));
        fly(clamp(p / 0.86));
      };
      const trigger = ScrollTrigger.create({
        trigger: flight,
        start: () => Math.max(0, landing.offsetHeight - innerHeight),
        end: "bottom bottom",
        onRefreshInit: measure,
        onRefresh: (self) => draw(self.progress),
        onUpdate: (self) => draw(self.progress),
      });
      const observer = new ResizeObserver(() => ScrollTrigger.refresh());
      observer.observe(landing);
      return () => {
        observer.disconnect();
        trigger.kill();
        reset();
      };
    });
    // The lazy scene adds scroll distance after the browser resolves the URL fragment.
    const anchor = document.getElementById(location.hash.slice(1));
    if (anchor?.closest("main")) anchor.scrollIntoView();
    display.addEventListener("webglcontextlost", () => media.revert());
  })
  .catch((error) => console.warn("Using workspace image", error));
