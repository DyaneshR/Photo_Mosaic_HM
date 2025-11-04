import React from "react";

export default function SettingsPanel({ settings, onChange }) {
  return (
    <div className="p-4 bg-white rounded shadow space-y-4">
      <h3 className="font-semibold text-sm text-gray-700">Settings</h3>

      <div>
        <label className="text-xs block text-gray-500 mb-1">
          Tile Size: <span className="font-medium">{settings.tileSize}</span>
        </label>
        <input
          type="range"
          min="5"
          max="100"
          value={settings.tileSize}
          onChange={(e) =>
            onChange({ ...settings, tileSize: parseInt(e.target.value) })
          }
          className="w-full"
        />
      </div>

      <div>
        <label className="text-xs block text-gray-500 mb-1">
          Blend: <span className="font-medium">{settings.blendStrength}%</span>
        </label>
        <input
          type="range"
          min="0"
          max="100"
          value={settings.blendStrength}
          onChange={(e) =>
            onChange({ ...settings, blendStrength: parseInt(e.target.value) })
          }
          className="w-full"
        />
      </div>
    </div>
  );
}
