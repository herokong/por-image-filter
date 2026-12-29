const $ = (id) => document.getElementById(id);
const icons = {
  undo: "M9 4 3 10l6 6M3 10h11a6 6 0 0 1 0 12",
  redo: "M15 4l6 6-6 6m6-6H10a6 6 0 0 0 0 12",
  compare: "M12 2v20M8 5H3v14h5M16 5h5v14h-5",
  folder: "M3 19V5h7l2 3h9v3M3 19l3-8h17l-3 8Z",
  download: "M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5",
  image: "M3 4h18v16H3ZM3 17l5-5 4 4 5-6 4 5M9 8h.1",
  minus: "M5 12h14",
  plus: "M5 12h14M12 5v14",
  fit: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  reset: "M3 5v6h6M3 11a9 9 0 1 1 2 7",
  sliders:
    "M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  layers: "M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  close: "M5 5l14 14M19 5 5 19",
  sun: "M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
  contrast: "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18v18M15 4v16M18 6v12",
  drop: "M12 2Q5 10 5 14a7 7 0 0 0 14 0Q19 10 12 2ZM9 14q0 3 3 3",
  hue: "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18v9l8 4M12 12l-8 4",
  blur: "M12 2Q5 10 5 14a7 7 0 0 0 14 0Q19 10 12 2ZM6 14h12M8 17h8",
  leaf: "M3 21 15 9M6 18Q-1 5 21 3q0 21-15 15Z",
  invert: "M3 7h18l-4-4M21 17H3l4 4",
};
function addIcon(el, key) {
  el.insertAdjacentHTML(
    "afterbegin",
    '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
      icons[key] +
      '"/></svg>',
  );
}
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => addIcon(el, el.dataset.icon));

const settings = [
  ["Brightness", "sun", 200, 100, "%"],
  ["Contrast", "contrast", 200, 100, "%"],
  ["Saturation", "drop", 200, 100, "%"],
  ["Hue", "hue", 360, 0, "°"],
  ["Blur", "blur", 100, 0, "px"],
  ["Sepia", "leaf", 100, 0, "%"],
  ["Grayscale", "contrast", 100, 0, "%"],
  ["Invert", "invert", 100, 0, "%"],
];
const filters = [
  "original",
  "evening",
  "ocean",
  "solange",
  "wood",
  "aeon",
  "perfume",
  "crimson",
  "lix",
  "pink_aura",
  "bluescale",
  "offset_green",
  "horizontal_lines",
  "extreme_offset_green",
  "specks_redscale",
  "green_min_noise",
];
const canvas = document.querySelector("canvas");
const viewport = $("viewport");
const dialog = document.querySelector("dialog");
const defaults = () => ({
  filter: "original",
  values: settings.map((s) => s[3]),
});
let source,
  state = defaults(),
  historyStack = [state],
  index = 0,
  comparing = false,
  zoom = 1;
let cachedFilter,
  cachedLayer,
  frame,
  loadId = 0;

const sliders = settings.map(([name, icon, max, value, unit], i) => {
  const row = document.createElement("div");
  row.className = "control";
  row.innerHTML =
    '<label for="' +
    name +
    '">' +
    name +
    '<output></output></label><input type="range" id="' +
    name +
    '" max="' +
    max +
    '" value="' +
    value +
    '">';
  addIcon(row.firstChild, icon);
  $("controls").append(row);
  const input = row.lastChild;
  input.oninput = () => {
    const values = state.values.slice();
    values[i] = Number(input.value);
    state = { ...state, values };
    comparing = false;
    refresh();
  };
  input.onchange = () => commit(state);
  return input;
});

function commit(next) {
  if (JSON.stringify(historyStack[index]) !== JSON.stringify(next)) {
    historyStack.splice(index + 1);
    historyStack.push(next);
    if (historyStack.length > 80) historyStack.shift();
    index = historyStack.length - 1;
  }
  restore(index);
}
function restore(i) {
  index = i;
  state = historyStack[i];
  comparing = false;
  refresh();
}
$("undo").onclick = () => restore(index - 1);
$("redo").onclick = () => restore(index + 1);
$("reset").onclick = () => commit(defaults());
$("compare").onclick = () => {
  comparing = !comparing;
  refresh();
};
$("theme").onclick = () => document.body.classList.toggle("light");

function applyPreset(target, key) {
  if (key === "original") return;
  const ctx = target.getContext("2d");
  const data = ctx.getImageData(0, 0, target.width, target.height);
  ctx.putImageData(pixelsJS.filterImgData(data, key), 0, 0);
}
function buildStrip() {
  $("strip").replaceChildren();
  for (const key of filters) {
    const button = document.createElement("button");
    const thumb = document.createElement("canvas");
    thumb.width = 264;
    thumb.height = 168;
    const scale = Math.max(264 / source.width, 168 / source.height);
    const w = source.width * scale,
      h = source.height * scale;
    thumb
      .getContext("2d")
      .drawImage(source, (264 - w) / 2, (168 - h) / 2, w, h);
    applyPreset(thumb, key);
    button.dataset.filter = key;
    button.append(
      thumb,
      key.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    );
    button.onclick = () => commit({ ...state, filter: key });
    $("strip").append(button);
  }
  $("strip").scrollLeft = 0;
  arrows();
}
function arrows() {
  const strip = $("strip");
  $("prev").disabled = strip.scrollLeft < 1;
  $("next").disabled =
    strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1;
}
$("strip").onscroll = arrows;
for (const id of ["prev", "next"])
  $(id).onclick = () =>
    $("strip").scrollBy({
      left: (id === "next" ? 1 : -1) * $("strip").clientWidth * 0.8,
      behavior: "smooth",
    });

// Keep the preset separate so slider changes never compound or erase it.
function paint(original = comparing) {
  if (!source) return;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (original) {
    ctx.drawImage(source, 0, 0);
    return;
  }
  if (cachedFilter !== state.filter) {
    cachedLayer = document.createElement("canvas");
    cachedLayer.width = source.width;
    cachedLayer.height = source.height;
    cachedLayer.getContext("2d").drawImage(source, 0, 0);
    applyPreset(cachedLayer, state.filter);
    cachedFilter = state.filter;
  }
  const [b, c, s, h, r, t, g, i] = state.values;
  ctx.save();
  ctx.filter =
    "brightness(" +
    b +
    "%) contrast(" +
    c +
    "%) saturate(" +
    s +
    "%) hue-rotate(" +
    h +
    "deg) blur(" +
    r +
    "px) sepia(" +
    t +
    "%) grayscale(" +
    g +
    "%) invert(" +
    i +
    "%)";
  ctx.drawImage(cachedLayer, 0, 0);
  ctx.restore();
}
function refresh() {
  sliders.forEach((input, i) => {
    input.value = state.values[i];
    input.style.setProperty(
      "--progress",
      (100 * input.value) / input.max + "%",
    );
    input.previousSibling.querySelector("output").value =
      input.value + settings[i][4];
  });
  for (const button of $("strip").children)
    button.setAttribute("aria-pressed", button.dataset.filter === state.filter);
  $("undo").disabled = index === 0;
  $("redo").disabled = index === historyStack.length - 1;
  $("original").hidden = !comparing;
  $("compare").setAttribute("aria-pressed", comparing);
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => paint());
}
function resize(value = zoom) {
  if (!source) return;
  zoom = Math.min(4, Math.max(0.5, value));
  const available =
    viewport.clientWidth -
    2 * parseFloat(getComputedStyle(viewport).paddingLeft);
  const ratio =
    Math.min(available / source.width, viewport.clientHeight / source.height) *
    zoom;
  canvas.style.width = source.width * ratio + "px";
  canvas.style.height = source.height * ratio + "px";
  $("scale").textContent = Math.round(zoom * 100) + "%";
  $("minus").disabled = zoom <= 0.5;
  $("plus").disabled = zoom >= 4;
  arrows();
}
$("plus").onclick = () => resize(zoom + 0.25);
$("minus").onclick = () => resize(zoom - 0.25);
$("fit").onclick = $("scale").onclick = () => resize(1);
new ResizeObserver(() => resize()).observe(viewport);

let timeout;
function notify(message) {
  const status = document.querySelector("[role=status]");
  status.textContent = message;
  status.hidden = false;
  clearTimeout(timeout);
  timeout = setTimeout(() => (status.hidden = true), 3500);
}
async function load(file) {
  const id = ++loadId;
  const url = file ? URL.createObjectURL(file) : sample;
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (id !== loadId) return;
    if (!img.width || !img.height || img.width * img.height > 32000000)
      return notify("Choose an image up to 32 megapixels.");
    source = img;
    cachedFilter = null;
    canvas.width = img.width;
    canvas.height = img.height;
    $("filename").textContent = file ? file.name : "Dolomites.jpg";
    addIcon($("filename"), "image");
    $("dimensions").textContent = img.width + " × " + img.height + " px";
    $("name").value =
      $("filename").textContent.replace(/\.[^.]+$/, "") + "-por";
    historyStack = [defaults()];
    buildStrip();
    resize(1);
    restore(0);
  } catch (error) {
    console.error(error);
    notify("Unable to open this image. Try a JPEG or PNG.");
  } finally {
    if (file) URL.revokeObjectURL(url);
  }
}
$("open").onclick = () => $("file").click();
$("file").onchange = (e) => {
  if (e.target.files.length) load(e.target.files[0]);
  e.target.value = "";
};
document.ondragover = (e) => {
  e.preventDefault();
  viewport.classList.add("drag");
};
document.ondragleave = () => viewport.classList.remove("drag");
document.ondrop = (e) => {
  e.preventDefault();
  viewport.classList.remove("drag");
  if (e.dataTransfer.files.length) load(e.dataTransfer.files[0]);
};
$("export").onclick = () => {
  if (source) dialog.showModal();
};
$("close").onclick = () => dialog.close();
dialog.querySelector("form").onsubmit = (e) => {
  e.preventDefault();
  if (!$("name").reportValidity()) return;
  const format = $("format").value;
  const name = $("name").value.trim() || "photo";
  paint(false);
  canvas.toBlob(
    (blob) => {
      if (!blob) return notify("Export failed. Try a smaller photo.");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download =
        name + "." + blob.type.split("/")[1].replace("jpeg", "jpg");
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      dialog.close();
    },
    "image/" + format,
    0.94,
  );
  if (comparing) paint();
};
let held = false;
document.onkeydown = (e) => {
  if (dialog.open) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    $(e.shiftKey ? "redo" : "undo").click();
  }
  if (
    e.code === "Space" &&
    !e.target.closest("button") &&
    !e.repeat &&
    !comparing
  ) {
    e.preventDefault();
    held = true;
    $("compare").click();
  }
};
function release() {
  if (held) {
    held = false;
    comparing = false;
    refresh();
  }
}
document.onkeyup = (e) => {
  if (e.code === "Space") release();
};
window.onblur = release;
load();
