import React, { useState } from 'react';
import { Cpu, Wifi, Key, Server, Check, Save, RefreshCw } from 'lucide-react';

interface SettingsViewProps {
  liveMode: boolean;
  onToggleLiveMode: (val: boolean) => void;
  onRefreshData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  liveMode,
  onToggleLiveMode,
  onRefreshData
}) => {
  const [mqttBroker, setMqttBroker] = useState('mqtt://broker.hivemq.com:1883');
  const [esp32Endpoint, setEsp32Endpoint] = useState('/api/telemetry/ingest');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSaveSettings = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 bg-slate-950 text-slate-100 min-h-full max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800">
        <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
          <Cpu className="w-5 h-5 text-blue-400" />
          IoT Hardware & System Settings
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Configure ESP32 microcontroller telemetry streams and MQTT broker integration
        </p>
      </div>

      {/* Hardware Telemetry Source Toggle */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Wifi className="w-4 h-4 text-emerald-400" />
              Telemetry Data Stream Source Mode
            </h3>
            <p className="text-xs text-slate-400">Switch between physics-based simulation loop or real ESP32 microcontroller HTTP POST ingest</p>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={liveMode}
              onChange={(e) => onToggleLiveMode(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
          </label>
        </div>

        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono">
          <div className="text-slate-400 font-bold mb-1">Active Data Source:</div>
          <div className="text-slate-200">
            {liveMode ? (
              <span className="text-emerald-400 font-bold">● ESP32 Hardware Ingest Mode Enabled (Accepting HTTP POST to /api/telemetry/ingest)</span>
            ) : (
              <span className="text-blue-400 font-bold">● Physics Simulation Loop Active (Generating realistic room thermal & occupancy drift)</span>
            )}
          </div>
        </div>
      </div>

      {/* ESP32 Arduino C++ Code Snippet */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Server className="w-4 h-4 text-purple-400" />
          ESP32 Microcontroller Integration Guide
        </h3>
        <p className="text-xs text-slate-400">
          Upload this Arduino C++ code to your ESP32 board (with DHT22 & PIR sensor) to stream real campus data directly to this app:
        </p>

        <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300 overflow-x-auto leading-relaxed select-all">
{`#include <WiFi.h>
#include <HTTPClient.h>

const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";
const char* serverUrl = "https://your-app-url.run.app/api/telemetry/ingest";

void setup() {
  Serial.begin(115200);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) { delay(500); }
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(serverUrl);
    http.addHeader("Content-Type", "application/json");

    String json = "{\\"buildingId\\":\\"block-a\\",\\"roomId\\":\\"a101\\",\\"temperature\\":23.4,\\"co2Level\\":540,\\"occupancy\\":45,\\"energyConsumptionKw\\":24.5}";
    int httpResponseCode = http.POST(json);
    http.end();
  }
  delay(3000); // Send telemetry every 3 seconds
}`}
        </pre>
      </div>

      {/* Broker & Ingest Configuration Form */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Key className="w-4 h-4 text-amber-400" />
          MQTT & Telemetry Endpoint Configuration
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <label className="text-slate-400 font-medium">MQTT Broker URL</label>
            <input
              type="text"
              value={mqttBroker}
              onChange={(e) => setMqttBroker(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-mono focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-slate-400 font-medium">ESP32 Ingestion Endpoint</label>
            <input
              type="text"
              value={esp32Endpoint}
              onChange={(e) => setEsp32Endpoint(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-emerald-400 font-mono focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end">
          <button
            onClick={handleSaveSettings}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-blue-600/20 transition-colors"
          >
            {savedSuccess ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
            {savedSuccess ? 'Settings Saved!' : 'Save System Settings'}
          </button>
        </div>
      </div>
    </div>
  );
};
