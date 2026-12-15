// A local replay of order_service, dispatch_service and ClaimOrder, using fictional shoppers.
let winner = "A";
const events = [
  [
    "Create",
    "Go + Postgres",
    "Created",
    "POST /orders",
    "The Go API saves the order in PostgreSQL before publishing an event.",
  ],
  [
    "Publish",
    "Kafka",
    "Queued",
    "orders.lifecycle",
    "Kafka carries ORDER_CREATED to the dispatch service, which loads the store location.",
  ],
  [
    "Find",
    "Redis Geo",
    "2 nearby",
    "15 km search radius",
    "Redis finds A and B within 15 km of the store. C is outside the search area and gets no offer.",
  ],
  [
    "Offer",
    "WebSocket",
    "Offered",
    "offers.dispatch",
    "Dispatch creates two offers. The WebSocket hub sends NEW_OFFER to each shopper. Both try to accept.",
  ],
  ["Claim", "PostgreSQL", "Claimed", "SELECT … FOR UPDATE", ""],
];
const get = (id: string) => document.getElementById(id)!;
const run = get("run");
const city = get("city");
const orange = "#ff783e",
  mint = "#91deac",
  gray = "#98a6a0";
const shoppers = [
  { id: "A", x: 218, y: 125, distance: "11 km" },
  { id: "B", x: 410, y: 262, distance: "12 km" },
  { id: "C", x: 543, y: 103, distance: "23 km" },
];
// A schematic street grid with a river and two bridges.
const map = `<defs>
 <pattern id="blocks" width="98" height="74" patternUnits="userSpaceOnUse" patternTransform="rotate(-19)">
 <rect width="98" height="74" fill="#29312e"/>
 <path d="M0 0H98V74H0Z M0 38H98M37 0V38M68 38V74" stroke="#151b1a" fill="none" stroke-width="6"/>
 <path d="M5 7H31V30H5ZM45 8H89V30H45ZM7 45H60V65H7Z" fill="#232b28"/>
 </pattern>
 </defs>
 <rect width="640" height="384" fill="url(#blocks)"/>
 <path d="M85 -20C200 115 31 154 112 254S315 270 329 410" fill="none" stroke="#112126" stroke-width="43"/>
 <path d="M85 -20C200 115 31 154 112 254S315 270 329 410" fill="none" stroke="#253e44" stroke-width="34"/>
 <g fill="none" stroke-linejoin="round">
 ${[14, 2].map((w) => `<path d="M-10 264L259 171L330 189L660 75M14 405L278 314L358 146L323 -20M390 410L440 308L650 236" stroke="${w === 14 ? "#121715" : "#515951"}" stroke-width="${w}"/>`).join("")}
 </g>`;
function draw(i: number) {
  const radius = i >= 2,
    offer = i >= 3,
    claimed = i === 4;
  city.innerHTML = `<svg viewBox="0 0 640 384" role="img" aria-label="Simulated dispatch map. Store at center. Shoppers A and B are in range and C is outside.">
 ${map}
 <circle cx="320" cy="192" r="147" stroke="${radius ? orange : "#89958f"}" stroke-dasharray="5 6" fill="${orange}" fill-opacity="${radius ? 0.08 : 0}"/>
 <text class="label" x="320" y="34" text-anchor="middle" fill="#e5e9df">15 km</text>
 ${shoppers
   .map(({ x, y, id, distance }, index) => {
     const inRange = index < 2;
     const color =
       claimed && id === winner
         ? mint
         : radius && inRange && !claimed
           ? orange
           : gray;
     const label =
       claimed && inRange
         ? id === winner
           ? "Claimed"
           : "Rejected"
         : offer && inRange
           ? "Offer"
           : distance;
     return `${offer && inRange ? `<path class="${claimed ? "" : "route"}" d="M320 192L${x} ${y}" stroke="${color}" stroke-width="3" opacity="${claimed && id !== winner ? 0.25 : 1}"/>` : ""}
    <g transform="translate(${x} ${y})"><circle r="21" fill="#111715" stroke="${color}" stroke-width="2"/>
     <text y="6" text-anchor="middle" fill="${color}">${id}</text>
     <rect x="-49" y="27" width="98" height="29" rx="6" fill="#111715"/>
     <text y="47" text-anchor="middle" fill="${color}">${label}</text></g>`;
   })
   .join("")}
 <g transform="translate(320 192)"><rect x="-25" y="-25" width="50" height="50" rx="12" fill="${claimed ? mint : orange}"/>
 <path d="M-13 -3L-10 -13H10L13 -3Q10 3 6 -2Q3 3 0 -2Q-3 3 -6 -2Q-10 3 -13 -3ZM-11 1V12H11V1M-3 12V4H3V12" fill="none" stroke="#171b19" stroke-width="2.4"/>
 <text y="48" text-anchor="middle" fill="white" stroke="#111715" stroke-width="5" paint-order="stroke">Store</text></g>
 </svg>`;
}
let step = -1,
  timer = 0;
const buttons = events.map(([name, tech], i) => {
  const button = document.createElement("button");
  button.className = "event";
  button.dataset.index = "0" + (i + 1);
  button.innerHTML = `${name}<small>${tech}</small>`;
  button.onclick = () => show(i, false);
  get("events").append(button);
  return button;
});
function show(i: number, play: boolean) {
  clearTimeout(timer);
  step = i;
  timer =
    play && i < events.length - 1
      ? window.setTimeout(() => show(i + 1, true), 2450)
      : 0;
  run.textContent = timer
    ? "Ⅱ  Pause"
    : i < 0
      ? "▶  Place order"
      : i === 4
        ? "↻  Replay order"
        : "▶  Resume";
  buttons.forEach((btn, j) => {
    if (i === j) btn.setAttribute("aria-current", "step");
    else btn.removeAttribute("aria-current");
    btn.classList.toggle("done", j < i);
  });
  const [, , status, topic, detail] = events[i] ?? [
    "",
    "",
    "Ready",
    "Waiting for an order",
    "Place a sample order or select a step to inspect how the backend handles it.",
  ];
  get("state").textContent = status;
  get("topic").textContent = topic;
  get("detail").textContent =
    i === 4
      ? `${winner} locks the order first and changes OFFERED to CLAIMED. ${winner === "A" ? "B" : "A"} waits, then sees the new status and cannot claim it.`
      : detail;
  draw(i);
}
run.onclick = () => show(step === 4 ? 0 : Math.max(step, 0), !timer);
get("restart").onclick = () => show(-1, false);
show(-1, false);

const choices = document.querySelectorAll<HTMLButtonElement>(".race button");
choices.forEach(
  (choice) =>
    (choice.onclick = () => {
      winner = choice.textContent!;
      choices.forEach((button) =>
        button.setAttribute("aria-pressed", String(choice === button)),
      );
      if (step === 4) show(4, false);
    }),
);
export function previewMap() {
  const svg = city.querySelector("svg")!.cloneNode(true) as SVGSVGElement;
  svg.setAttribute("width", "640");
  svg.setAttribute("height", "500");
  svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
  svg.setAttribute("font-family", "monospace");
  return (
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(new XMLSerializer().serializeToString(svg))
  );
}
