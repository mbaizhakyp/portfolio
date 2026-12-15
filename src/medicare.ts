import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import metrics from "./metrics.json";

export function initMedicare() {
  const root = document.querySelector<HTMLElement>("#medicare")!;
  const matrix = root.querySelector<SVGSVGElement>("#matrix")!;
  const strategies =
    root.querySelectorAll<HTMLButtonElement>(".strategy button");
  const groups = root.querySelectorAll<HTMLButtonElement>(".legend button");
  const text = (id: string, value: string) =>
    (document.getElementById(id)!.textContent = value);
  // Recover integer counts from the aggregate report. No individual ranks are available.
  const total = metrics.n_pos_test;
  const result = metrics.classification_report.Fraud;
  const hits = Math.round(result.recall * total);
  const queues = [
    { size: 100, found: Math.round(metrics.precision_at_100 * 100) },
    { size: Math.round(hits / result.precision), found: hits },
  ];
  let strategy = 0,
    selection = 0;
  const points = Array.from({ length: 100 }, (_, i) => {
    const circle = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "circle",
    );
    circle.setAttribute("cx", String(15 + 30 * (i % 10)));
    circle.setAttribute("cy", String(15 + 30 * Math.floor(i / 10)));
    circle.setAttribute("r", "9");
    matrix.append(circle);
    return circle;
  });
  function show() {
    const { size, found } = queues[strategy];
    const missed = total - found;
    const precision =
      ((100 * found) / size).toLocaleString("en-US", {
        maximumFractionDigits: 1,
      }) + "%";
    text("queued", String(size));
    text("precision", precision);
    text("recall", (100 * found) / total + "%");
    text(
      "finding",
      strategy === 0
        ? "The 100 highest scores include 2 of the 20 providers on the exclusion list. Can a smaller queue find as many?"
        : "The cutoff flags 17 providers. It finds the same 2 matches with 83 fewer reviews, but still misses 18.",
    );
    const explanations = [
      `${found} of ${size} shortlisted providers matched the exclusion list. Each filled dot represents one provider, grouped by outcome.`,
      `${size - found} of ${size} shortlisted providers had no exclusion match. Their scores alone cannot establish wrongdoing.`,
      `${missed} of the ${total} excluded providers fell outside this queue. The chart now shows all ${total} exclusions, including the ${found} found.`,
    ];
    text("explain", explanations[selection]);
    matrix.setAttribute("aria-label", explanations[selection]);
    root.querySelector(".review .status span")!.textContent =
      selection === 2 ? "All exclusions" : "Review queue";
    strategies.forEach((b, i) =>
      b.setAttribute("aria-pressed", String(strategy === i)),
    );
    groups.forEach((b, i) => {
      b.setAttribute("aria-pressed", String(selection === i));
      b.textContent = [
        `${found} matches`,
        `${size - found} unmatched`,
        `${missed} missed`,
      ][i];
    });
    points.forEach((dot, i) => {
      const kind =
        i < found
          ? "hit"
          : selection === 2
            ? i < total
              ? "miss"
              : "empty"
            : i < size
              ? "other"
              : "empty";
      dot.setAttribute("class", kind);
      dot.style.opacity = selection === 1 && kind === "hit" ? ".38" : "1";
    });
  }
  strategies.forEach(
    (button, i) =>
      (button.onclick = () => {
        strategy = i;
        show();
      }),
  );
  groups.forEach(
    (button, i) =>
      (button.onclick = () => {
        selection = i;
        show();
      }),
  );
  show();
  const dispatch = document.querySelector<HTMLElement>(".dispatch")!;
  const city = document.querySelector<HTMLElement>("#city")!;
  const media = gsap.matchMedia();
  media.add("(prefers-reduced-motion: no-preference)", () => {
    // Lift points from the dispatch map and settle them into the chart in scroll order.
    const layer = document.createElement("canvas");
    layer.className = "transfer";
    layer.setAttribute("aria-hidden", "true");
    document.body.append(layer);
    const ctx = layer.getContext("2d")!;
    const clamp = gsap.utils.clamp(0, 1);
    function measure() {
      dispatch.style.top =
        Math.min(0, innerHeight - dispatch.offsetHeight) + "px";
      const dpr = Math.min(devicePixelRatio, 2);
      layer.width = innerWidth * dpr;
      layer.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    measure();
    function draw(p: number) {
      const moving = p > 0 && p < 1;
      layer.hidden = !moving;
      const opacity = clamp((p - 0.79) / 0.15);
      root.style.setProperty("--blend", String(clamp(p * 5)));
      dispatch.querySelector<HTMLElement>(".demo")!.style.visibility =
        p >= 0.56 ? "hidden" : "";
      matrix.style.opacity = String(opacity);
      city.style.opacity = String(1 - clamp(p * 2.8));
      dispatch.querySelector<HTMLElement>(".demo")!.style.opacity = String(
        1 - clamp(p * 1.9),
      );
      if (!moving) return;
      const from = city.getBoundingClientRect(),
        to = matrix.getBoundingClientRect();
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      const radius = (9 * to.width) / 300;
      for (let i = 0; i < 100; i++) {
        const phase = i * 2.39996;
        const spread = Math.sqrt(i / 100);
        const x0 =
          from.left + from.width * (0.5 + 0.41 * spread * Math.cos(phase));
        const y0 =
          from.top + from.height * (0.5 + 0.42 * spread * Math.sin(phase));
        const t = clamp((p - (0.11 * (i % 7)) / 6) / 0.8);
        const ease = t * t * (3 - 2 * t);
        const x = gsap.utils.interpolate(
          x0,
          to.left + (to.width * ((i % 10) + 0.5)) / 10,
          ease,
        );
        const y = gsap.utils.interpolate(
          y0,
          to.top + (to.height * (Math.floor(i / 10) + 0.5)) / 10,
          ease,
        );
        const wave = Math.sin(Math.PI * t);
        ctx.fillStyle = i < 2 ? "#7df5cc" : p < 0.26 ? "#ff925e" : "#969ffc";
        ctx.globalAlpha = clamp(p * 7) * (1 - opacity) * (i < 2 ? 1 : 0.72);
        ctx.beginPath();
        ctx.arc(
          x + Math.cos(phase) * wave * 38,
          y - wave * innerHeight * 0.17,
          2 + (radius - 2) * ease,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
    const trigger = ScrollTrigger.create({
      trigger: root,
      start: "top bottom",
      end: "top top",
      onRefreshInit: measure,
      onRefresh: (s) => draw(s.progress),
      onUpdate: (s) => draw(s.progress),
    });
    const observer = new ResizeObserver(() => ScrollTrigger.refresh());
    observer.observe(dispatch);
    return () => {
      observer.disconnect();
      trigger.kill();
      layer.remove();
      matrix.style.opacity =
        city.style.opacity =
        dispatch.querySelector<HTMLElement>(".demo")!.style.opacity =
          "";
      dispatch.style.top = dispatch.querySelector<HTMLElement>(
        ".demo",
      )!.style.visibility = "";
    };
  });
}
