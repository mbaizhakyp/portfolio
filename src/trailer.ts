import "./trailer.css";

const preview = document.querySelector<HTMLButtonElement>(".rush-preview")!;
const trailer = document.createElement("dialog");
trailer.className = "rush-player";
trailer.setAttribute("aria-label", "Rival Rush trailer");
trailer.setAttribute("data-lenis-prevent", "");
trailer.innerHTML = `
  <video controls playsinline aria-label="Rival Rush promotional video"></video>
  <div>
    <a href="https://rival-rush.app.space/" target="_blank" rel="noopener noreferrer">Play Rival Rush ↗</a>
    <button type="button">Close ×</button>
  </div>`;
document.body.append(trailer);
const video = trailer.querySelector("video")!;
preview.onclick = () => {
  const portrait = matchMedia("(max-aspect-ratio: 4/5)").matches;
  video.src = portrait ? "/rush-Portrait.mp4" : "/rush-Landscape.mp4";
  trailer.classList.toggle("rush-vertical", portrait);
  trailer.showModal();
  // Native controls remain available if the browser blocks playback.
  video.play().catch(() => {});
};
trailer.querySelector("button")!.onclick = () => trailer.close();
trailer.onclick = (event) => {
  if (event.target === trailer) trailer.close();
};
trailer.onclose = () => {
  video.pause();
  video.removeAttribute("src");
  video.load();
};
window.addEventListener("hashchange", () => trailer.close());
