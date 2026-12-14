(() => {
  const image = document.getElementById('sourceImage');
  const canvas = document.getElementById('asciiCanvas');
  const ctx = canvas.getContext('2d');
  const startButton = document.getElementById('startButton');
  const buttonText = document.getElementById('buttonText');
  const stageMessage = document.getElementById('stageMessage');
  const screenState = document.getElementById('screenState');
  const renderInfo = document.getElementById('renderInfo');
  const codeSection = document.getElementById('codeSection');
  const minimizeButton = document.getElementById('minimizeButton');
  const minimizeLabel = document.getElementById('minimizeLabel');

  // Dark pixels become dense symbols; bright pixels become lighter symbols.
  const ramp = '@%#*+=-:. ';
  const columns = 150;
  let animationFrame = 0;
  let isRendering = false;

  function makeCharacterGrid() {
    const aspect = image.naturalWidth / image.naturalHeight;
    const rows = Math.max(20, Math.round(columns / aspect * 0.48));
    const sample = document.createElement('canvas');
    sample.width = columns;
    sample.height = rows;
    const sampleCtx = sample.getContext('2d', { willReadFrequently: true });
    sampleCtx.drawImage(image, 0, 0, columns, rows);
    const pixels = sampleCtx.getImageData(0, 0, columns, rows).data;
    const grid = [];

    for (let y = 0; y < rows; y++) {
      let line = '';
      for (let x = 0; x < columns; x++) {
        const p = (y * columns + x) * 4;
        const brightness = 0.299 * pixels[p] + 0.587 * pixels[p + 1] + 0.114 * pixels[p + 2];
        const index = Math.min(ramp.length - 1, Math.floor((brightness / 255) * (ramp.length - 1)));
        line += ramp[index];
      }
      grid.push(line);
    }
    return grid;
  }

  function drawRows(grid, visibleRows) {
    const cellWidth = 8;
    const cellHeight = 13;
    const width = grid[0].length * cellWidth;
    const height = grid.length * cellHeight;
    const scale = Math.min(1, 1200 / width);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(scale, scale);
    ctx.font = '10px "Courier New", monospace';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#e8eee9';
    for (let y = 0; y < Math.min(visibleRows, grid.length); y++) {
      ctx.fillText(grid[y], 0, y * cellHeight);
    }
    ctx.restore();
  }

  function startAnimation() {
    if (!image.complete || !image.naturalWidth || isRendering) return;
    cancelAnimationFrame(animationFrame);
    isRendering = true;
    startButton.disabled = true;
    buttonText.textContent = 'RENDERING...';
    stageMessage.hidden = true;
    screenState.textContent = 'RENDERING';
    screenState.classList.add('active');
    renderInfo.textContent = 'TRANSLATING PIXELS INTO CHARACTERS';

    const grid = makeCharacterGrid();
    let visibleRows = 0;
    const step = Math.max(1, Math.ceil(grid.length / 65));

    function reveal() {
      visibleRows = Math.min(grid.length, visibleRows + step);
      drawRows(grid, visibleRows);
      if (visibleRows < grid.length) {
        animationFrame = requestAnimationFrame(reveal);
      } else {
        isRendering = false;
        startButton.disabled = false;
        buttonText.textContent = 'REPLAY ANIMATION';
        screenState.textContent = 'COMPLETE';
        renderInfo.textContent = `${grid[0].length} COLUMNS · ${grid.length} ROWS · DONE`;
      }
    }
    reveal();
  }

  startButton.addEventListener('click', startAnimation);

  minimizeButton.addEventListener('click', () => {
    const collapsed = codeSection.classList.toggle('collapsed');
    minimizeButton.setAttribute('aria-expanded', String(!collapsed));
    minimizeLabel.textContent = collapsed ? 'SHOW CODE' : 'MINIMIZE CODE';
    minimizeButton.querySelector('.chevron').textContent = collapsed ? '⌄' : '⌃';
  });

  image.addEventListener('load', () => {
    renderInfo.textContent = 'IMAGE LOADED · READY TO START';
  });
  image.addEventListener('error', () => {
    screenState.textContent = 'MEDIA NOT FOUND';
    renderInfo.textContent = 'CHECK THAT media.jpg IS IN THE SAME FOLDER';
  });
})();
