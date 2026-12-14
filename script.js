const ascii = document.getElementById("ascii");
const stage = document.getElementById("stage");
const dimensions = document.getElementById("dimensions");
const runButton = document.getElementById("runButton");
const replayButton = document.getElementById("replayButton");
const progressBar = document.getElementById("progressBar");
const progressText = document.getElementById("progressText");
const status = document.getElementById("status");
const phase = document.getElementById("phase");
const codeBox = document.querySelector("#code code");

const ramp = "@%#*+=-:. ";
const sourceLines = [
  "const image = new Image();",
  "image.src = 'media.jpg';",
  "const canvas = document.createElement('canvas');",
  "const context = canvas.getContext('2d');",
  "const columns = Math.floor(stage.clientWidth / characterWidth);",
  "const rows = Math.floor(stage.clientHeight / characterHeight);",
  "context.drawImage(image, cropX, cropY, cropWidth, cropHeight, 0, 0, columns, rows);",
  "for (let y = 0; y < rows; y++) {",
  "  let line = '';",
  "  for (let x = 0; x < columns; x++) {",
  "    const brightness = pixels[(y * columns + x) * 4];",
  "    const characterIndex = Math.floor((brightness / 255) * (ramp.length - 1));",
  "    line += ramp[characterIndex];",
  "  }",
  "  output.push(line);",
  "}",
  "await revealRows(output, 95);"
];
codeBox.textContent = sourceLines.join("\n");

let rows = [];
let timer = null;
let imageReady = false;

function setPhase(name, message) {
  phase.textContent = `// PHASE: ${name} — ${message}`;
  status.textContent = message;
}
function stopTimer() {
  if (timer) clearTimeout(timer);
  timer = null;
}
function makeGrid(image) {
  const rect = stage.getBoundingClientRect();
  const width = Math.max(300, rect.width);
  const height = Math.max(300, rect.height);

  // Use a dense grid that fits the phone's actual display dimensions.
  const fontSize = Math.max(5.2, Math.min(9.5, width / 76));
  const charWidth = fontSize * 0.61;
  const lineHeight = fontSize * 1.08;
  const columns = Math.max(54, Math.floor(width / charWidth));
  const rowLimit = Math.max(28, Math.floor(height / lineHeight));

  // Fill the tall output window without distorting the source:
  // cover-crop its center to the stage's portrait-ish display ratio.
  const targetRatio = (columns * charWidth) / (rowLimit * lineHeight);
  const sourceRatio = image.naturalWidth / image.naturalHeight;
  let sx = 0, sy = 0, sw = image.naturalWidth, sh = image.naturalHeight;

  if (sourceRatio > targetRatio) {
    sw = image.naturalHeight * targetRatio;
    sx = (image.naturalWidth - sw) / 2;
  } else {
    sh = image.naturalWidth / targetRatio;
    sy = (image.naturalHeight - sh) / 2;
  }

  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rowLimit;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, columns, rowLimit);
  const pixels = ctx.getImageData(0, 0, columns, rowLimit).data;

  ascii.style.setProperty("--ascii-font", `${fontSize}px`);
  ascii.style.padding = "0";
  const result = [];
  for (let y = 0; y < rowLimit; y++) {
    let line = "";
    for (let x = 0; x < columns; x++) {
      const i = (y * columns + x) * 4;
      const brightness = (pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114);
      const index = Math.floor((brightness / 255) * (ramp.length - 1));
      line += ramp[index];
    }
    result.push(line);
  }
  dimensions.textContent = `${columns} COLUMNS / ${rowLimit} ROWS`;
  return result;
}

function reveal() {
  stopTimer();
  ascii.innerHTML = "";
  progressBar.style.width = "0%";
  progressText.textContent = "0%";
  runButton.disabled = true;
  replayButton.disabled = true;
  setPhase("REVEAL_ROWS", "RENDERING CHARACTER GRID");

  let index = 0;
  const showNext = () => {
    if (index >= rows.length) {
      progressBar.style.width = "100%";
      progressText.textContent = "100%";
      runButton.disabled = false;
      replayButton.disabled = false;
      setPhase("COMPLETE", "SOURCE EXECUTION COMPLETE");
      return;
    }
    const row = document.createElement("span");
    row.className = "ascii-row";
    row.textContent = rows[index];
    ascii.appendChild(row);
    index++;
    const percent = Math.round((index / rows.length) * 100);
    progressBar.style.width = `${percent}%`;
    progressText.textContent = `${percent}%`;
    // Deliberately slower, steady reveal.
    timer = setTimeout(showNext, 95);
  };
  showNext();
}

function loadImage() {
  const image = new Image();
  image.onload = () => {
    imageReady = true;
    rows = makeGrid(image);
    setPhase("IMAGE_MAPPED", "CHARACTER GRID GENERATED");
    reveal();
  };
  image.onerror = () => {
    ascii.textContent = "media.jpg NOT FOUND — KEEP IT IN THE SAME FOLDER AS index.html";
    dimensions.textContent = "IMAGE NOT FOUND";
    setPhase("ERROR", "MEDIA FILE MISSING");
  };
  image.src = `media.jpg?v=${Date.now()}`;
}

runButton.addEventListener("click", () => {
  if (imageReady) reveal();
});
replayButton.addEventListener("click", () => {
  if (imageReady) reveal();
});

let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (!imageReady) return;
    const image = new Image();
    image.onload = () => { rows = makeGrid(image); reveal(); };
    image.src = "media.jpg";
  }, 180);
});

loadImage();
