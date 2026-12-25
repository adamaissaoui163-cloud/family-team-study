// Opens lessons inside the page, without a download button.
const PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/";
const ASSETS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/";

const style = document.createElement("style");
style.textContent = `
#viewer{position:fixed;inset:0;z-index:50;background:#0b0a10;display:flex;flex-direction:column;user-select:none;-webkit-user-select:none}
#viewer header{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:10px 16px;direction:ltr;overflow-wrap:anywhere}
#viewer .pages{flex:1;overflow:auto;text-align:center;padding:8px}
#viewer .page{width:min(900px,100%);margin:0 auto 12px;background:#fff;min-height:200px}
#viewer canvas{display:block;width:100%;pointer-events:none}
#viewer video{max-width:100%;max-height:100%}
@media print{body{display:none}}`;
document.head.append(style);

let close = null;

function open_(href, title, type) {
  const box = document.createElement("div"), head = document.createElement("header");
  const name = document.createElement("span"), x = document.createElement("button"), pages = document.createElement("div");
  box.id = "viewer"; pages.className = "pages"; name.textContent = title; x.textContent = "\u2715 Close";
  head.append(name, x); box.append(head, pages); document.body.append(box);
  document.body.style.overflow = "hidden";
  let task = null, watcher = null;
  close = () => { if (watcher) watcher.disconnect(); if (task) task.destroy(); box.remove(); document.body.style.overflow = ""; close = null; };
  x.onclick = close;
  box.oncontextmenu = e => e.preventDefault();

  if (type === "video") {
    const v = document.createElement("video");
    v.src = href; v.controls = true; v.setAttribute("controlslist", "nodownload"); v.disablePictureInPicture = true;
    pages.append(v); return;
  }
  if (type !== "pdf") { pages.textContent = "This file type cannot be shown here."; return; }

  pages.textContent = "Loading...";
  (async () => {
    const lib = await import(PDFJS + "pdf.min.mjs");
    lib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.mjs";
    if (!box.isConnected) return;
    task = lib.getDocument({ url: href, isEvalSupported: false, cMapUrl: ASSETS + "cmaps/", cMapPacked: true,
                             standardFontDataUrl: ASSETS + "standard_fonts/" });
    const pdf = await task.promise;
    pages.textContent = "";
    watcher = new IntersectionObserver(list => list.forEach(async entry => {
      if (!entry.isIntersecting) return;   // draw a page only when it gets close
      watcher.unobserve(entry.target);
      const page = await pdf.getPage(Number(entry.target.dataset.n));
      const size = page.getViewport({ scale: 1 });
      const view = page.getViewport({ scale: Math.min(1800, entry.target.clientWidth * (window.devicePixelRatio || 1)) / size.width });
      const canvas = document.createElement("canvas");
      canvas.width = view.width; canvas.height = view.height;
      entry.target.append(canvas);
      entry.target.style.minHeight = "0";
      await page.render({ canvasContext: canvas.getContext("2d"), viewport: view }).promise;
    }), { root: pages, rootMargin: "600px" });
    for (let n = 1; n <= pdf.numPages; n++) {
      const holder = document.createElement("div");
      holder.className = "page"; holder.dataset.n = n;
      pages.append(holder); watcher.observe(holder);
    }
  })().catch(() => { if (box.isConnected) pages.textContent = "Could not open this file."; });
}

function handle(e) {
  const card = e.target.closest("#files a.card");
  if (!card) return;
  e.preventDefault();
  if (e.type !== "click") return;
  const href = card.getAttribute("href"), path = href.toLowerCase();
  const type = path.endsWith(".pdf") ? "pdf" : /\.(mp4|webm)$/.test(path) ? "video" : "other";
  if (close) close();
  open_(href, card.querySelector("div").textContent, type);
}
for (const kind of ["click", "auxclick", "contextmenu", "dragstart"]) document.addEventListener(kind, handle);

document.addEventListener("keydown", e => {
  if (!close) return;
  if (e.key === "Escape") close();
  if ((e.ctrlKey || e.metaKey) && ["s", "p"].includes(e.key.toLowerCase())) e.preventDefault();
});