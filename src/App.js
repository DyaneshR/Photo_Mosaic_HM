import React, { useRef, useState } from "react";
import UploadPanel from "./components/UploadPanel";
import MaskPanel from "./components/MaskPanel";
import SettingsPanel from "./components/SettingsPanel";
import ResultPanel from "./components/ResultPanel";
import "./App.css";
import { generateMosaic } from "./utils/mosaicUtils"; // at top near other imports

export default function App() {
  const [memoryImages, setMemoryImages] = useState([]); // {img, url}
  const [memoryColorData, setMemoryColorData] = useState([]);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState("");
  const [targetImage, setTargetImage] = useState(null);
  const [mosaicResult, setMosaicResult] = useState(null);
  const maskCanvasRef = useRef(null);
  const [settings, setSettings] = useState({ tileSize: 25, blendStrength: 50 });

  // Minimal target upload handler (keeps dataURL)
  const handleTargetUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setTargetImage(ev.target.result);
    reader.readAsDataURL(file);
  };

  // placeholder generate (we'll keep mosaic util minimal)

const handleGenerate = async () => {
  if (!targetImage || memoryImages.length === 0) {
    setStatusMessage("⚠️ Please upload both memory and target images first.");
    return;
  }

  const result = await generateMosaic({
    targetImage,
    memoryImages,
    memoryColorData,
    settings,
    maskCanvasRef,
    setStatusMessage,
  });
  if (result) setMosaicResult(result);
};



  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 p-6">
      <h1 className="text-2xl font-bold mb-4 text-center">Photo Mosaic — Minimal</h1>

      <div className="max-w-4xl mx-auto space-y-6">
        <UploadPanel
          setMemoryImages={setMemoryImages}
          setMemoryColorData={setMemoryColorData}
          setProgress={setProgress}
          setStatusMessage={setStatusMessage}
          memoryImages={memoryImages}
        />

        {/* status + progress */}
        {statusMessage && <div className="text-center text-sm">{statusMessage}</div>}
        {progress > 0 && progress < 100 && (
          <div className="w-full bg-gray-200 rounded-full h-2 mt-2 overflow-hidden">
            <div style={{ width: `${progress}%` }} className="h-full bg-blue-500 transition-all" />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm mb-2">Upload Target Image</label>
            <input type="file" accept="image/*" onChange={handleTargetUpload} />
            {targetImage && <img src={targetImage} alt="target" className="mt-3 max-w-full rounded shadow" />}
          </div>

          <div>
            <MaskPanel targetImage={targetImage} maskCanvasRef={maskCanvasRef} />
            <canvas ref={maskCanvasRef} style={{ display: "none" }} />
          </div>
        </div>

        <SettingsPanel settings={settings} onChange={setSettings} />
        
        {/* --- Add these sliders + preview toggle below --- */}
<div className="settings-sliders mt-4 space-y-3">
  <div>
    <label className="block text-sm font-medium mb-1">
      Tile Size: {settings.tileSize}
    </label>
    <input
      type="range"
      min="10"
      max="50"
      step="1"
      value={settings.tileSize}
      onChange={(e) =>
        setSettings((prev) => ({
          ...prev,
          tileSize: parseInt(e.target.value),
        }))
      }
      className="w-full accent-blue-600"
    />
  </div>

  <div>
    <label className="block text-sm font-medium mb-1">
      Blend Strength: {settings.blendStrength}
    </label>
    <input
      type="range"
      min="0"
      max="100"
      step="1"
      value={settings.blendStrength}
      onChange={(e) =>
        setSettings((prev) => ({
          ...prev,
          blendStrength: parseInt(e.target.value),
        }))
      }
      className="w-full accent-green-600"
    />
  </div>

  {/* Preview Mode Toggle */}
  <div className="flex items-center gap-2 mt-3">
    <input
      id="preview-toggle"
      type="checkbox"
      onChange={(e) =>
        setSettings((prev) => ({ ...prev, previewMode: e.target.checked }))
      }
    />
    <label htmlFor="preview-toggle" className="text-sm font-medium">
      Preview Mode (compare mosaic with original)
    </label>
  </div>
</div>

        <div className="flex gap-3">
          <button onClick={handleGenerate} className="px-4 py-2 bg-green-600 text-white rounded">
            Generate Mosaic (placeholder)
          </button>
          <button
            onClick={() => {
              setMemoryImages([]);
              setMemoryColorData([]);
              setProgress(0);
              setStatusMessage("");
            }}
            className="px-4 py-2 bg-red-500 text-white rounded"
          >
            Clear Memories
          </button>
        </div>

        
{/* show result below */}
<ResultPanel mosaic={mosaicResult} settings={settings} target={targetImage} />



        {/* small thumbnail grid for memory images */}
        {memoryImages.length > 0 && (
          <div>
            <h3 className="font-semibold mt-4">Memory thumbnails</h3>
            <div className="grid grid-cols-6 gap-2 mt-2">
              {memoryImages.map((m, i) => (
                <img key={i} src={m.url} alt={`mem-${i}`} className="w-full h-16 object-cover rounded" />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
