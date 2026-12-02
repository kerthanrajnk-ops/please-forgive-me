const $ = (id) => document.getElementById(id);
let data = null;
let page = 0;
const fileKeys = ["coverImage","thoughtImage1","thoughtImage2","video","bgm"];
const textKeys = ["title","subtitle","thoughts","videoCaption","pointsTitle","thankYouTitle","thankYou"];
let objectUrls = [];

function setImage(id, value, placeholderId) {
  const img = $(id), placeholder = $(placeholderId);
  if (value) { img.src = value; img.hidden = false; placeholder.hidden = true; }
  else { img.hidden = true; placeholder.hidden = false; }
}
function render() {
  $("coverTitle").textContent = data.title || "";
  $("coverSubtitle").textContent = data.subtitle || "";
  setImage("coverImage", data.coverImage, "coverPlaceholder");
  $("thoughts").textContent = data.thoughts || "";
  ["thoughtImage1","thoughtImage2"].forEach(id => {
    const el = $(id), value = data[id];
    if (value) { el.src = value; el.hidden = false; } else { el.hidden = true; }
  });
  $("videoCaption").textContent = data.videoCaption || "";
  const video = $("memoryVideo"), placeholder = $("videoPlaceholder");
  if (video.src) { video.pause(); video.removeAttribute("src"); video.load(); }
  if (data.video) { video.src = data.video; video.hidden = false; placeholder.hidden = true; }
  else { video.hidden = true; placeholder.hidden = false; }
  $("pointsTitle").textContent = data.pointsTitle || "";
  $("pointsList").innerHTML = "";
  (data.points || []).forEach(point => { const li = document.createElement("li"); li.textContent = point; $("pointsList").appendChild(li); });
  $("thankYouTitle").textContent = data.thankYouTitle || "";
  $("thankYou").textContent = data.thankYou || "";
  const audio = $("bgmAudio");
  if (audio.src) { audio.pause(); audio.removeAttribute("src"); audio.load(); }
  if (data.bgm) { audio.src = data.bgm; $("musicBtn").disabled = false; $("musicBtn").textContent = "♫ Play our song"; }
  else { $("musicBtn").disabled = true; $("musicBtn").textContent = "♫ Add your song in Edit"; }
}
function showPage(n) {
  page = Math.max(0, Math.min(4, n));
  document.querySelectorAll(".page").forEach((el, i) => el.classList.toggle("active", i === page));
  $("progressFill").style.width = ((page + 1) * 20) + "%";
  $("pageCount").textContent = String(page + 1).padStart(2,"0") + " / 05";
  window.scrollTo({top:0,behavior:"smooth"});
}
document.querySelectorAll(".next").forEach(btn => btn.addEventListener("click", () => showPage(page + 1)));
$("musicBtn").addEventListener("click", async () => {
  const audio = $("bgmAudio");
  if (!data.bgm) return;
  if (audio.paused) {
    try { await audio.play(); $("musicBtn").textContent = "Ⅱ Pause music"; }
    catch(e) { $("musicBtn").textContent = "Tap to play ♫"; }
  } else { audio.pause(); $("musicBtn").textContent = "♫ Play our song"; }
});
$("bgmAudio").addEventListener("ended", () => $("musicBtn").textContent = "♫ Play our song");

function fillEditor() {
  textKeys.forEach(key => $("f-" + key).value = data[key] || "");
  $("f-points").value = (data.points || []).join("\n");
}
$("editBtn").addEventListener("click", () => { fillEditor(); $("editorBackdrop").hidden = false; });
$("closeEditor").addEventListener("click", () => $("editorBackdrop").hidden = true);
$("editorBackdrop").addEventListener("click", e => { if (e.target === $("editorBackdrop")) $("editorBackdrop").hidden = true; });
textKeys.forEach(key => $("f-" + key).addEventListener("input", e => { data[key] = e.target.value; render(); }));
$("f-points").addEventListener("input", e => { data.points = e.target.value.split("\n").map(x => x.trim()).filter(Boolean); render(); });
function readFile(file) {
  return new Promise((resolve,reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
fileKeys.forEach(key => $("f-" + key).addEventListener("change", async e => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  if (file.size > 18 * 1024 * 1024) {
    $("editorHint").textContent = "That file is larger than 18 MB. Please choose a smaller file so the exported content stays manageable.";
    e.target.value = ""; return;
  }
  $("editorHint").textContent = "Adding " + file.name + "…";
  try {
    data[key] = await readFile(file);
    render();
    $("editorHint").textContent = file.name + " added. Export content.json when you're finished.";
  } catch(err) { $("editorHint").textContent = "Couldn't read that file. Please try another one."; }
}));
$("resetBtn").addEventListener("click", async () => {
  if (!confirm("Discard your current preview edits and reload the published content?")) return;
  await loadContent(); fillEditor(); render();
  $("editorHint").textContent = "Preview reset to the currently published content.";
});
$("exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = "content.json"; a.click();
  URL.revokeObjectURL(url);
  $("editorHint").textContent = "Downloaded! Replace content.json in your GitHub repository with this file, then commit the change.";
});
async function loadContent() {
  try {
    const response = await fetch("content.json?cache=" + Date.now());
    if (!response.ok) throw new Error("content file not found");
    data = await response.json();
  } catch(e) {
    data = {title:"I'm truly sorry, my love ❤️",subtitle:"There are things my heart wants you to know...",coverImage:"",thoughts:"Write your own thoughts in the Edit dashboard.",thoughtImage1:"",thoughtImage2:"",video:"",videoCaption:"A little memory, just for you ❤️",pointsTitle:"Things I appreciate about you",points:[],thankYouTitle:"Thank you for being you ❤️",thankYou:"Write your final message in the Edit dashboard.",bgm:""};
  }
}
loadContent().then(render);
