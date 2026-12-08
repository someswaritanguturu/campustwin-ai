import React, { useState } from 'react';
import { Building, Alert, Equipment, CampusProfile } from '../types';
import { FileText, Download, Printer } from 'lucide-react';

interface ReportsViewProps {
  summary: any;
  activeCampus?: CampusProfile | null;
  buildings: Building[];
  alerts: Alert[];
  equipment: Equipment[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  summary,
  activeCampus,
  buildings,
  alerts,
  equipment
}) => {
  const [reportGenerated, setReportGenerated] = useState(false);

  const handleDownloadCSV = () => {
    const headers = ['Building Code', 'Building Name', 'Type', 'Occupancy', 'Capacity', 'Energy (kW)', 'Temp (°C)', 'CO2 (ppm)', 'Status'];
    const rows = buildings.map(b => [
      b.code,
      `"${b.name}"`,
      `"${b.type}"`,
      b.currentOccupancy,
      b.capacity,
      b.energyConsumptionKwh,
      b.temperatureCelsius,
      b.co2Ppm,
      b.status
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `CampusTwin_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 bg-slate-950 text-slate-100 min-h-full">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 sm:p-5 rounded-2xl">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-400 shrink-0" />
            <span>Executive Sustainability & Audit Report</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Generate formal sustainability audits, energy compliance documentation, and telemetry data exports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            onClick={handleDownloadCSV}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Download className="w-4 h-4 text-blue-400 shrink-0" />
            Export CSV
          </button>
          <button
            onClick={handlePrintReport}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap shadow-lg shadow-blue-600/20 transition-colors"
          >
            <Printer className="w-4 h-4 shrink-0" />
            Print Audit
          </button>
        </div>
      </div>

      {/* Generated Report Card */}
      <div className="p-4 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 space-y-6 text-slate-200 print:bg-white print:text-slate-900 print:p-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-extrabold text-white">
              {activeCampus ? `${activeCampus.collegeName} — Executive Audit` : 'CampusTwin AI Executive Summary'}
            </h1>
            <p className="text-xs text-slate-400">Generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}</p>
          </div>
          <span className="text-xs font-mono font-bold text-blue-400 bg-blue-950 px-3 py-1 rounded-lg border border-blue-800 whitespace-nowrap self-start sm:self-auto">
            OFFICIAL AUDIT REPORT
          </span>
        </div>

        {/* Executive Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-[10px] text-slate-400 font-mono uppercase">Total Campus Occupancy</span>
            <div className="text-xl font-bold font-mono text-white">{(summary?.totalOccupancy ?? 0).toLocaleString()} Persons</div>
            <p className="text-[10px] text-slate-500">{summary?.occupancyPercentage ?? 0}% Campus Capacity Utilization</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-[10px] text-slate-400 font-mono uppercase">Daily Electrical Load</span>
            <div className="text-xl font-bold font-mono text-amber-400">{(summary?.totalEnergyKwhToday ?? 0).toLocaleString()} kWh</div>
            <p className="text-[10px] text-slate-500">Peak Demand Rate: {summary?.currentEnergyRateKw ?? 0} kW</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-[10px] text-slate-400 font-mono uppercase">Carbon Footprint</span>
            <div className="text-xl font-bold font-mono text-emerald-400">{(summary?.co2EmissionsKgToday ?? 0).toLocaleString()} kg CO₂</div>
            <p className="text-[10px] text-slate-500">{activeCampus?.co2FactorKgPerKwh ?? 0.82} kg/kWh Grid Intensity</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-[10px] text-slate-400 font-mono uppercase">Equipment Risk Flagged</span>
            <div className="text-xl font-bold font-mono text-purple-400">{equipment.filter(e => e.status !== 'healthy').length} Units</div>
            <p className="text-[10px] text-slate-500">Predictive Maintenance Active</p>
          </div>
        </div>

        {/* Facility Breakdown Table */}
        <div className="space-y-3 pt-4 border-t border-slate-800">
          <h3 className="text-sm font-bold text-white uppercase font-mono">Facility Telemetry Breakdown</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono whitespace-nowrap">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[11px] border-b border-slate-800">
                <tr>
                  <th className="p-3.5">Building Code</th>
                  <th className="p-3.5">Name</th>
                  <th className="p-3.5">Occupancy</th>
                  <th className="p-3.5">Energy Draw</th>
                  <th className="p-3.5">Indoor Temp</th>
                  <th className="p-3.5">CO₂ Level</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {buildings.map((b) => (
                  <tr key={b.id}>
                    <td className="p-3.5 font-bold text-blue-400">{b.code}</td>
                    <td className="p-3.5 font-sans font-semibold text-white">{b.name}</td>
                    <td className="p-3.5">{b.currentOccupancy} / {b.capacity}</td>
                    <td className="p-3.5 text-amber-400">{b.energyConsumptionKwh} kW</td>
                    <td className="p-3.5">{b.temperatureCelsius}°C</td>
                    <td className="p-3.5">{b.co2Ppm} ppm</td>
                    <td className="p-3.5 uppercase text-[11px] font-bold">{b.status.replace('_', ' ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
