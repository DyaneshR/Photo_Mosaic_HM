import React from "react";

export default function SettingsPanel({ settings, onChange }) {
  return (
    <div className="bg-white p-3 rounded shadow">
      <h3 className="font-medium mb-2">Settings</h3>
      <label className="block text-sm">
        Tile Size: <input type="range" min="10" max="80" value={settings.tileSize} onChange={(e) => onChange({...settings, tileSize: Number(e.target.value)})} />
      </label>
      <label className="block text-sm mt-2">
        Blend: <input type="range" min="0" max="100" value={settings.blendStrength} onChange={(e) => onChange({...settings, blendStrength: Number(e.target.value)})} />
      </label>
    </div>
  );
}
