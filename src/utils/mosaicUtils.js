export async function generateMosaic({
  targetImage,
  memoryImages,
  memoryColorData,
  settings,
  maskCanvasRef,
  setStatusMessage,
}) {
  if (!targetImage || memoryImages.length === 0) {
    setStatusMessage("⚠️ Upload both target image and memory images first!");
    return null;
  }

  setStatusMessage("🧩 Generating realistic mosaic... please wait.");

  const { tileSize = 25, blendStrength = 50 } = settings;

  // Load target image
  const targetImg = new Image();
  targetImg.src = targetImage;
  await new Promise((res) => (targetImg.onload = res));

  // Base canvas
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = targetImg.width;
  canvas.height = targetImg.height;
  ctx.drawImage(targetImg, 0, 0);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);

  // Mask
  let maskData = null;
  if (maskCanvasRef?.current) {
    const maskCtx = maskCanvasRef.current.getContext("2d");
    const mask = maskCtx.getImageData(
      0,
      0,
      maskCanvasRef.current.width,
      maskCanvasRef.current.height
    );
    maskData = mask.data;
  }

  const tilesX = Math.ceil(canvas.width / tileSize);
  const tilesY = Math.ceil(canvas.height / tileSize);

  const outputCanvas = document.createElement("canvas");
  outputCanvas.width = canvas.width;
  outputCanvas.height = canvas.height;
  const octx = outputCanvas.getContext("2d");

  // --- Helpers ---
  const getTileColor = (x, y) => {
    let r = 0, g = 0, b = 0, count = 0;
    for (let ty = 0; ty < tileSize; ty++) {
      for (let tx = 0; tx < tileSize; tx++) {
        const px = ((y + ty) * canvas.width + (x + tx)) * 4;
        if (px < data.length) {
          r += data[px];
          g += data[px + 1];
          b += data[px + 2];
          count++;
        }
      }
    }
    return { r: r / count, g: g / count, b: b / count };
  };

  const closestMatch = (color) => {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < memoryColorData.length; i++) {
      const m = memoryColorData[i];
      const dist =
        (color.r - m.r) ** 2 + (color.g - m.g) ** 2 + (color.b - m.b) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return memoryImages[bestIdx].img;
  };

  // --- Main Loop ---
  for (let y = 0; y < tilesY; y++) {
    for (let x = 0; x < tilesX; x++) {
      const tileX = x * tileSize;
      const tileY = y * tileSize;

      // Mask check
      let shouldDraw = true;
      if (maskData) {
        const maskPxIndex = ((tileY + tileSize / 2) * canvas.width + (tileX + tileSize / 2)) * 4;
        const maskValue = maskData[maskPxIndex];
        shouldDraw = maskValue > 128;
      }

      if (shouldDraw) {
        const tileColor = getTileColor(tileX, tileY);
        const match = closestMatch(tileColor);

        // Random jitter (slight offset)
        const jitter = Math.floor(Math.random() * 3) - 1; // -1, 0, 1 pixel shift
        const drawX = tileX + jitter;
        const drawY = tileY + jitter;

        // Draw and color correct
        octx.drawImage(match, drawX, drawY, tileSize, tileSize);
        const overlay = `rgba(${tileColor.r}, ${tileColor.g}, ${tileColor.b}, 0.15)`;
        octx.fillStyle = overlay;
        octx.fillRect(drawX, drawY, tileSize, tileSize);
      } else {
        octx.drawImage(
          targetImg,
          tileX,
          tileY,
          tileSize,
          tileSize,
          tileX,
          tileY,
          tileSize,
          tileSize
        );
      }
    }

    if (y % 5 === 0) {
      setStatusMessage(`Refining row ${y + 1}/${tilesY}...`);
      await new Promise((r) => setTimeout(r, 10));
    }
  }

  // --- Soft blending with base image ---
  if (blendStrength > 0) {
    octx.globalAlpha = blendStrength / 100;
    octx.drawImage(targetImg, 0, 0, canvas.width, canvas.height);
    octx.globalAlpha = 1;
  }

  // --- Gentle Gaussian blur (for realism) ---
  try {
    octx.filter = "blur(0.5px)";
    octx.drawImage(outputCanvas, 0, 0);
    octx.filter = "none";
  } catch (err) {
    console.warn("Canvas blur not supported, skipping smooth pass");
  }

  setStatusMessage("✅ Realistic mosaic generation complete!");
  return outputCanvas.toDataURL("image/jpeg", 0.9);
}
