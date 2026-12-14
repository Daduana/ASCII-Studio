(() => {
  "use strict";

  const image = document.getElementById("sourceImage");
  const output = document.getElementById("ascii");
  const welcome = document.getElementById("welcome");
  const runButton = document.getElementById("run");
  const replayButton = document.getElementById("replay");
  const status = document.getElementById("status");
  const dimensions = document.getElementById("dimensions");
  const progress = document.getElementById("progress");
  const progressText = document.getElementById("progressText");
  const codePanel = document.getElementById("code");
  const gutter = document.getElementById("gutter");
  const phaseLabel = document.getElementById("phase");

  const ramp = "  .,:;irsXA253hMHGS#9B&@";
  let rows = [];
  let currentRow = 0;
  let timer = null;
  let activeLine = -1;

  // PHASE: LOAD_IMAGE
  function loadImage() {
    setPhase("LOAD_IMAGE", "LOADING EMBEDDED IMAGE");
    if (image.complete && image.naturalWidth) {
      prepareImage();
      return;
    }
    image.addEventListener("load", prepareImage, { once: true });
    image.addEventListener("error", () => {
      status.textContent = "IMAGE NOT FOUND";
      phaseLabel.textContent = "CHECK THAT media.jpg IS IN THE REPOSITORY ROOT";
      welcome.innerHTML = '<span class="prompt">!</span><span>media.jpg COULD NOT BE LOADED</span>';
    }, { once: true });
  }

  // PHASE: SAMPLE_PIXELS
  function prepareImage() {
    setPhase("SAMPLE_PIXELS", "SAMPLING IMAGE PIXELS");
    const isMobile = window.matchMedia("(max-width: 600px)").matches;
    const columns = isMobile ? 92 : 150;
    // A taller character grid fills the render window instead of leaving
    // a small strip of ASCII floating in a large black area.
    const rowCount = isMobile ? 44 : 58;
    const canvas = document.createElement("canvas");
    canvas.width = columns;
    canvas.height = rowCount;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    // Crop to the character-grid shape (cover), keeping the image undistorted.
    const sourceRatio = image.naturalWidth / image.naturalHeight;
    const targetRatio = (columns * 0.60) / rowCount;
    let sx = 0, sy = 0, sw = image.naturalWidth, sh = image.naturalHeight;
    if (sourceRatio > targetRatio) {
      sw = image.naturalHeight * targetRatio;
      sx = (image.naturalWidth - sw) / 2;
    } else {
      sh = image.naturalWidth / targetRatio;
      sy = (image.naturalHeight - sh) / 2;
    }
    context.drawImage(image, sx, sy, sw, sh, 0, 0, columns, rowCount);
    const pixels = context.getImageData(0, 0, columns, rowCount).data;
    rows = [];

    // PHASE: MAP_CHARACTERS
    for (let y = 0; y < rowCount; y++) {
      let line = "";
      for (let x = 0; x < columns; x++) {
        const index = (y * columns + x) * 4;
        const brightness = (
          pixels[index] * 0.299 +
          pixels[index + 1] * 0.587 +
          pixels[index + 2] * 0.114
        );
        const characterIndex = Math.floor((brightness / 255) * (ramp.length - 1));
        line += ramp[characterIndex];
      }
      rows.push(line);
    }

    dimensions.textContent = `${columns} COLUMNS / ${rowCount} ROWS`;
    setPhase("MAP_CHARACTERS", "CHARACTER GRID GENERATED");
    runButton.disabled = false;
    replayButton.disabled = false;
    status.textContent = "READY TO RUN";
  }

  // PHASE: REVEAL_ROWS
  function startRendering() {
    if (!rows.length) return;
    clearInterval(timer);
    currentRow = 0;
    output.textContent = "";
    welcome.hidden = true;
    runButton.disabled = true;
    replayButton.disabled = true;
    status.textContent = "RUNNING";
    setPhase("REVEAL_ROWS", "EXECUTING CHARACTER REVEAL");
    const total = rows.length;

    timer = setInterval(() => {
      if (currentRow >= total) {
        clearInterval(timer);
        timer = null;
        status.textContent = "COMPLETE";
        phaseLabel.textContent = "RENDER COMPLETE";
        runButton.disabled = false;
        replayButton.disabled = false;
        runButton.innerHTML = "<span>▶</span> RUN AGAIN";
        return;
      }

      output.textContent += (currentRow ? "\n" : "") + rows[currentRow];
      currentRow++;
      const percent = Math.round((currentRow / total) * 100);
      progress.style.width = percent + "%";
      progressText.textContent = percent + "%";
      output.scrollTop = output.scrollHeight;
    }, 150);
  }

  // PHASE: SOURCE_VIEW
  async function loadSourceCode() {
    try {
      const response = await fetch("script.js");
      const source = await response.text();
      const lines = source.split("\n");
      codePanel.replaceChildren();
      gutter.textContent = lines.map((_, index) => String(index + 1).padStart(2, "0")).join("\n");

      lines.forEach((line, index) => {
        const span = document.createElement("span");
        span.className = "code-line";
        span.textContent = line || " ";
        span.dataset.line = index;
        codePanel.appendChild(span);
      });
      highlightPhase("LOAD_IMAGE");
    } catch {
      codePanel.textContent = "// Source preview unavailable in this browser.";
    }
  }

  function setPhase(name, label) {
    phaseLabel.textContent = label;
    highlightPhase(name);
  }

  function highlightPhase(name) {
    const markers = {
      LOAD_IMAGE: "// PHASE: LOAD_IMAGE",
      SAMPLE_PIXELS: "// PHASE: SAMPLE_PIXELS",
      MAP_CHARACTERS: "// PHASE: MAP_CHARACTERS",
      REVEAL_ROWS: "// PHASE: REVEAL_ROWS",
      SOURCE_VIEW: "// PHASE: SOURCE_VIEW"
    };
    const target = markers[name];
    if (!target) return;
    const spans = [...codePanel.querySelectorAll(".code-line")];
    const found = spans.find(span => span.textContent.includes(target));
    if (!found) return;
    spans.forEach(span => span.classList.remove("active"));
    found.classList.add("active");
    found.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  runButton.addEventListener("click", startRendering);
  replayButton.addEventListener("click", startRendering);

  loadSourceCode();
  loadImage();
})(); 
