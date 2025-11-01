import React, { useRef, useEffect, useState } from "react";

/**
 * MaskPanel
 * Props:
 * - targetImage: dataURL of the target (string)
 * - maskCanvasRef: React ref object (will receive the mask canvas at original resolution)
 *
 * Usage: <MaskPanel targetImage={targetImageUrl} maskCanvasRef={maskCanvasRef} />
 */
export default function MaskPanel({ targetImage, maskCanvasRef }) {
  const displayRef = useRef(null); // visible canvas
  const [isDrawing, setIsDrawing] = useState(false);
  const [brushSize, setBrushSize] = useState(30);
  const [mode, setMode] = useState("draw"); // 'draw' or 'erase'
  const [cursorPos, setCursorPos] = useState(null);

  const imgRef = useRef(null);
  const scaleRef = useRef({ sx: 1, sy: 1 }); // display->original scale

  // Initialize when targetImage changes
  useEffect(() => {
    if (!targetImage) return;

    const img = new Image();
    img.src = targetImage;
    img.onload = () => {
      imgRef.current = img;

      const displayCanvas = displayRef.current;
      const maxDisplayWidth = Math.min(window.innerWidth * 0.9, 800);
      const scale = Math.min(1, maxDisplayWidth / img.width);
      const displayW = Math.round(img.width * scale);
      const displayH = Math.round(img.height * scale);

      const dpr = window.devicePixelRatio || 1;
      displayCanvas.width = displayW * dpr;
      displayCanvas.height = displayH * dpr;
      displayCanvas.style.width = `${displayW}px`;
      displayCanvas.style.height = `${displayH}px`;

      const dctx = displayCanvas.getContext("2d");
      dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dctx.drawImage(img, 0, 0, displayW, displayH);

      // Create or reset mask at original size
      const mask = maskCanvasRef.current || document.createElement("canvas");
      mask.width = img.width;
      mask.height = img.height;

      const mctx = mask.getContext("2d");
      mctx.clearRect(0, 0, mask.width, mask.height);
      mctx.fillStyle = "black";
      mctx.fillRect(0, 0, mask.width, mask.height);
      maskCanvasRef.current = mask;

      scaleRef.current = {
        sx: img.width / displayW,
        sy: img.height / displayH,
      };

      drawDisplayOverlay();
    };
  }, [targetImage, maskCanvasRef]);

  // Draw mask overlay on display canvas
  const drawDisplayOverlay = () => {
  const displayCanvas = displayRef.current;
  const mask = maskCanvasRef.current;
  if (!displayCanvas || !imgRef.current) return;

  const dctx = displayCanvas.getContext("2d");
  const displayW = parseInt(displayCanvas.style.width, 10);
  const displayH = parseInt(displayCanvas.style.height, 10);

  // draw base image scaled
  dctx.clearRect(0, 0, displayW, displayH);
  dctx.drawImage(imgRef.current, 0, 0, displayW, displayH);

  // draw red overlay only where mask is white
  if (mask) {
    const overlay = document.createElement("canvas");
    overlay.width = displayW;
    overlay.height = displayH;
    const octx = overlay.getContext("2d");
    octx.imageSmoothingEnabled = true;

    // draw mask scaled to overlay
octx.drawImage(mask, 0, 0, overlay.width, overlay.height);

// extract mask pixels to control visibility
const maskData = octx.getImageData(0, 0, overlay.width, overlay.height);
const data = maskData.data;
for (let i = 0; i < data.length; i += 4) {
  const v = data[i]; // red channel of mask
  data[i] = 255;      // red
  data[i + 1] = 0;
  data[i + 2] = 0;
  data[i + 3] = v * 0.5; // transparency proportional to mask intensity
}
octx.putImageData(maskData, 0, 0);

dctx.drawImage(overlay, 0, 0);

    // now draw only where the mask has white
    dctx.drawImage(overlay, 0, 0);
  }

  // draw dashed brush circle (cursor)
  if (cursorPos) {
    dctx.save();
    dctx.beginPath();
    dctx.setLineDash([6, 6]);
    dctx.lineWidth = 2;
    dctx.strokeStyle = "white";
    dctx.arc(cursorPos.x, cursorPos.y, brushSize / 2, 0, Math.PI * 2);
    dctx.stroke();
    dctx.restore();
  }
};


  const drawPreviewCircle = (dispX, dispY) => {
    const displayCanvas = displayRef.current;
    if (!displayCanvas) return;
    const dctx = displayCanvas.getContext("2d");

    dctx.save();
    dctx.beginPath();
    dctx.setLineDash([6, 6]);
    dctx.lineWidth = 2;
    dctx.strokeStyle = "white";
    dctx.arc(dispX, dispY, brushSize / 2, 0, Math.PI * 2);
    dctx.stroke();
    dctx.restore();
  };

  const displayToMaskCoords = (dispX, dispY) => {
    const s = scaleRef.current;
    return { x: Math.round(dispX * s.sx), y: Math.round(dispY * s.sy) };
  };

  const paintAt = (dispX, dispY) => {
    const mask = maskCanvasRef.current;
    if (!mask) return;
    const mctx = mask.getContext("2d");

    const { x: mx, y: my } = displayToMaskCoords(dispX, dispY);
    const radius = Math.max(1, Math.round((brushSize / 2) * scaleRef.current.sx));

    mctx.save();
    mctx.fillStyle = mode === "draw" ? "white" : "black";
    mctx.globalCompositeOperation = "source-over";
    mctx.beginPath();
    mctx.arc(mx, my, radius, 0, Math.PI * 2);
    mctx.fill();
    mctx.restore();

    drawDisplayOverlay();
  };

  const clearMask = () => {
    const mask = maskCanvasRef.current;
    if (!mask) return;
    const mctx = mask.getContext("2d");
    mctx.fillStyle = "black";
    mctx.fillRect(0, 0, mask.width, mask.height);
    drawDisplayOverlay();
  };

  const handlePointerDown = (e) => {
    if (!imgRef.current) return;
    setIsDrawing(true);
    const rect = displayRef.current.getBoundingClientRect();
    const dispX = e.clientX - rect.left;
    const dispY = e.clientY - rect.top;
    setCursorPos({ x: dispX, y: dispY });
    paintAt(dispX, dispY);
  };

  const handlePointerMove = (e) => {
    if (!imgRef.current) return;
    const rect = displayRef.current.getBoundingClientRect();
    const dispX = e.clientX - rect.left;
    const dispY = e.clientY - rect.top;
    setCursorPos({ x: dispX, y: dispY });

    if (isDrawing) {
      paintAt(dispX, dispY);
    } else {
      drawDisplayOverlay();
    }
  };

  const handlePointerUp = () => {
    if (!imgRef.current) return;
    setIsDrawing(false);
    drawDisplayOverlay();
  };

  useEffect(() => {
    const c = displayRef.current;
    if (!c) return;
    c.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointerup", handlePointerUp);
    c.addEventListener("pointermove", handlePointerMove);
    return () => {
      c.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      c.removeEventListener("pointermove", handlePointerMove);
    };
  });

  useEffect(() => {
    drawDisplayOverlay();
  }, [brushSize, mode]);

  return (
    <div className="p-4 bg-white rounded shadow">
      <div className="flex items-center gap-3 mb-3">
        <label className="text-sm font-medium">Brush</label>
        <input
          type="range"
          min="5"
          max="200"
          value={brushSize}
          onChange={(e) => setBrushSize(parseInt(e.target.value))}
        />
        <button
          onClick={() => setMode((m) => (m === "draw" ? "erase" : "draw"))}
          className="px-3 py-1 bg-gray-200 rounded"
        >
          {mode === "draw" ? "Draw" : "Erase"}
        </button>
        <button onClick={clearMask} className="px-3 py-1 bg-red-200 rounded">
          Clear Mask
        </button>
      </div>

      <div style={{ maxWidth: 820, overflow: "auto" }}>
        <canvas
          ref={displayRef}
          style={{
            display: "block",
            border: "1px solid #ddd",
            width: "100%",
            height: "auto",
            touchAction: "none",
          }}
        />
      </div>
    </div>
  );
}
