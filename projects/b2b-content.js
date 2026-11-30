const posterWall = document.querySelector("[data-poster-wall]");
// Replace this sample list with the archive covers when they are ready.
const archiveCovers = [
  "founder-ip/01-intro.jpg",
  "founder-ip/02-eighteen.jpg",
  "founder-ip/03-steelcase.jpg",
  "founder-ip/04-warehouse.webp",
  "light-shadow-poster.jpg",
  "ciff-red-cover.jpg",
  "ai-creative-cover.jpg",
  "starship-cover.jpg",
  "founder-cover-story.jpg",
  "founder-cover-team.jpg",
  "founder-ip/04-calculator.jpg",
];

if (posterWall) {
  const posters = document.createDocumentFragment();
  for (let index = 0; index < Math.max(48, archiveCovers.length); index += 1) {
    const image = document.createElement("img");
    image.src = new URL("../assets/b2b/" + archiveCovers[index % archiveCovers.length], document.baseURI).href;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    posters.append(image);
  }
  posterWall.append(posters);
}

const dialog = document.querySelector(".b2b-film-dialog");
if (typeof dialog?.showModal === "function") {
  const video = dialog.querySelector("video");
  const title = dialog.querySelector("h2");
  const note = dialog.querySelector(".b2b-dialog-note");
  let opener;

  for (const link of document.querySelectorAll(".b2b-film[data-film-poster]")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      title.textContent = link.querySelector(".b2b-film-title").textContent;
      note.textContent = link.dataset.filmNote || "";
      note.hidden = !note.textContent;
      video.poster = link.dataset.filmPoster;
      video.src = link.href;
      video.volume = .5;
      dialog.showModal();
      video.play().catch(() => {});
    });
  }

  dialog.addEventListener("close", () => {
    video.pause();
    video.removeAttribute("src");
    video.load();
    opener?.focus({ preventScroll: true });
  });

  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
}
