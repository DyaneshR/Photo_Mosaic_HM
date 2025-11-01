import React from "react";

/**
 * UploadPanel — expects these props from App.js:
 * setMemoryImages, setMemoryColorData, setProgress, setStatusMessage, memoryImages
 *
 * This version uses batching and resizing and updates progress via props (keeps UI responsive).
 */

export default function UploadPanel({
  setMemoryImages,
  setMemoryColorData,
  setProgress,
  setStatusMessage,
  memoryImages,
}) {
  const resizeAndCompressImage = (img, maxSize = 100, quality = 0.7) => {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, w, h);
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    const resized = new Image();
    resized.src = dataUrl;
    return resized;
  };

  const getAverageColor = (img) => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const W = Math.max(1, Math.round(img.width));
    const H = Math.max(1, Math.round(img.height));
    canvas.width = W;
    canvas.height = H;
    ctx.drawImage(img, 0, 0, W, H);
    const d = ctx.getImageData(0, 0, W, H).data;
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) {
      r += d[i]; g += d[i + 1]; b += d[i + 2];
    }
    const px = d.length / 4;
    return { r: Math.round(r / px), g: Math.round(g / px), b: Math.round(b / px) };
  };

  // batch loader with micro-yields
  const handleMemoryUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setStatusMessage(`Loading ${files.length} photos...`);
    setProgress(0);

    const newImages = [];
    const newColors = [];
    const batchSize = 25;
    let loaded = 0;

    const processFile = (file) =>
      new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          const img = new Image();
          img.onload = () => {
            const resized = resizeAndCompressImage(img, 100, 0.7);
            resized.onload = () => {
              newImages.push({ img: resized, url: resized.src });
              newColors.push(getAverageColor(resized));
              loaded++;
              setProgress(Math.round((loaded / files.length) * 100));
              setStatusMessage(`Loaded ${loaded}/${files.length}`);
              resolve();
            };
            // safety fallback
            setTimeout(() => {
              if (!resized.complete) {
                newImages.push({ img: resized, url: resized.src });
                newColors.push(getAverageColor(resized));
                loaded++;
                setProgress(Math.round((loaded / files.length) * 100));
                setStatusMessage(`Loaded ${loaded}/${files.length}`);
                resolve();
              }
            }, 1500);
          };
          img.onerror = () => { loaded++; resolve(); };
          img.src = ev.target.result;
        };
        reader.onerror = () => resolve();
        reader.readAsDataURL(file);
      });

    for (let i = 0; i < files.length; i += batchSize) {
      const batch = files.slice(i, i + batchSize);
      await Promise.all(batch.map(processFile));
      // give browser a breath
      await new Promise((r) => setTimeout(r, 40));
    }

    setMemoryImages((prev) => [...prev, ...newImages]);
    setMemoryColorData((prev) => [...prev, ...newColors]);
    setStatusMessage(`✓ ${files.length} photos added! Total: ${memoryImages.length + files.length}`);
    setProgress(100);
    setTimeout(() => setStatusMessage(""), 2500);
  };

  return (
    <div className="bg-white p-4 rounded shadow">
      <h2 className="font-semibold mb-2 text-center">Upload Memory Photos</h2>
      <input type="file" accept="image/*" multiple onChange={handleMemoryUpload} />
      <p className="text-xs text-gray-500 mt-2">Tip: upload many compressed photos for best speed.</p>
    </div>
  );
}
