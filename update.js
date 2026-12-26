// Reloads the page by itself when the website has a newer version (not while a lesson is open).
const WATCHED = [location.href.split("#")[0], "data.js", "team.js", "viewer.js"];
let checking = false;

async function read(url, cache) {
  const reply = await fetch(url, { cache });
  if (!reply.ok) throw new Error(url);
  return reply.text();
}

async function checkForUpdate() {
  if (checking || document.getElementById("viewer")) return;
  checking = true;
  try {
    let changed = false;
    for (const url of WATCHED) {
      const stored = await read(url, "force-cache");   // the copy this device already has
      const live = await read(url, "reload");          // the copy on the website now
      if (stored !== live) changed = true;
    }
    if (changed && !document.getElementById("viewer")) location.reload();
  } catch (error) {
    // offline: try again later
  } finally {
    checking = false;
  }
}

checkForUpdate();
setInterval(checkForUpdate, 5 * 60 * 1000);
window.addEventListener("focus", checkForUpdate);