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

  const { tileSize = 25, blendStrength = 50 } = settings;
  setStatusMessage("🧩 Generating mosaic... please wait.");

  // Load target image
  const targetImg = new Image();
  targetImg.src = targetImage;
  await new Promise((res) => (targetImg.onload = res));

  // Prepare canvases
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

  const outputCanvas = document.createElement("canvas");
  outputCanvas.width = canvas.width;
  outputCanvas.height = canvas.height;
  const octx = outputCanvas.getContext("2d");

  const actualTile = Math.max(5, Math.floor(tileSize));
  const tilesX = Math.ceil(canvas.width / actualTile);
  const tilesY = Math.ceil(canvas.height / actualTile);

  // Average tile color
  const getTileColor = (x, y) => {
    let r = 0, g = 0, b = 0, count = 0;
    for (let ty = 0; ty < actualTile; ty++) {
      for (let tx = 0; tx < actualTile; tx++) {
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

  // Closest color match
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

  // Build mosaic
  for (let y = 0; y < tilesY; y++) {
    for (let x = 0; x < tilesX; x++) {
      const tileX = x * actualTile;
      const tileY = y * actualTile;

      // Mask influence
      let opacity = 1.0;
      if (maskData) {
        const maskPx = ((tileY + actualTile / 2) * canvas.width + (tileX + actualTile / 2)) * 4;
        const maskValue = maskData[maskPx]; // red channel
        opacity = maskValue / 255; // use continuous alpha instead of threshold
      }

      if (opacity > 0.02) {
        const tileColor = getTileColor(tileX, tileY);
        const match = closestMatch(tileColor);
        octx.globalAlpha = opacity;
        octx.drawImage(match, tileX, tileY, actualTile, actualTile);
      } else {
        octx.globalAlpha = 1.0;
        octx.drawImage(
          targetImg,
          tileX,
          tileY,
          actualTile,
          actualTile,
          tileX,
          tileY,
          actualTile,
          actualTile
        );
      }
    }

    if (y % 5 === 0) {
      setStatusMessage(`Processing row ${y + 1}/${tilesY}...`);
      await new Promise((r) => setTimeout(r, 5));
    }
  }

  // Blend for realism
  if (blendStrength > 0) {
    octx.globalAlpha = blendStrength / 100;
    octx.drawImage(targetImg, 0, 0);
    octx.globalAlpha = 1.0;
  }

  setStatusMessage("✅ Mosaic generation complete!");
  return outputCanvas.toDataURL("image/jpeg", 0.9);
}
