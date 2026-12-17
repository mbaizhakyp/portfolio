import "./trailer.css";

const trailer = document.createElement("dialog");
trailer.className = "rush-player";

trailer.setAttribute("data-lenis-prevent", "");
trailer.innerHTML = `
  <video controls playsinline></video>
  <div>
    <a target="_blank" rel="noopener noreferrer"></a>
    <button type="button">Close ×</button>
  </div>`;
document.body.append(trailer);
const video = trailer.querySelector("video")!;
const action = trailer.querySelector("a")!;
document
  .querySelectorAll<HTMLButtonElement>(".rush-preview")
  .forEach((preview) => {
    preview.onclick = () => {
      const demo = preview.dataset.demo;
      const portrait = !demo && matchMedia("(max-aspect-ratio: 4/5)").matches;
      const label = preview.getAttribute("aria-label")!;
      trailer.setAttribute("aria-label", label);
      video.setAttribute("aria-label", label);
      action.href = preview.closest("article")!.querySelector("a")!.href;
      action.textContent = (preview.dataset.action ?? "Play Rival Rush") + " ↗";
      video.src =
        demo ?? (portrait ? "/rush-Portrait.mp4" : "/rush-Landscape.mp4");
      trailer.classList.toggle("rush-vertical", portrait);
      trailer.showModal();
      // Native controls remain available if the browser blocks playback.
      video.play().catch(() => {});
    };
  });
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
