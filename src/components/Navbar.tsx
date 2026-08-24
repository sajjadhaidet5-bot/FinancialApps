import React from 'react';
import {
  Landmark,
  FileSpreadsheet,
  FileText,
  Upload,
  Download,
  ChevronDown,
  Sparkles,
  Trash2,
  Calendar,
  CheckCircle2,
} from 'lucide-react';
import { StatementReport } from '../types';
import { SAMPLE_CSV_RAW } from '../lib/sampleStatements';
import { DateFilterConfig, DateRangePreset } from '../lib/filterUtils';

interface NavbarProps {
  activeReport: StatementReport;
  reportsHistory: StatementReport[];
  onSelectReport: (report: StatementReport) => void;
  onDeleteReport?: (id: string) => void;
  onOpenUploadPdf: () => void;
  onOpenUploadCsv: () => void;
  onLoadSamplePdf: () => void;
  onLoadSampleCsv: () => void;
  dateFilter?: DateFilterConfig;
  onDateFilterChange?: (config: DateFilterConfig) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeReport,
  reportsHistory,
  onSelectReport,
  onDeleteReport,
  onOpenUploadPdf,
  onOpenUploadCsv,
  onLoadSamplePdf,
  onLoadSampleCsv,
  dateFilter = { preset: 'all' },
  onDateFilterChange,
}) => {
  const [dropdownOpen, setDropdownOpen] = React.useState(false);

  const handleDownloadSampleCSV = () => {
    const blob = new Blob([SAMPLE_CSV_RAW], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'Sample_Bank_Statement.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDatePresetChange = (preset: DateRangePreset) => {
    if (onDateFilterChange) {
      onDateFilterChange({ preset });
    }
  };

  return (
    <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-40 shadow-xs">
      {/* Logo & Title */}
      <div className="flex items-center gap-3">
        <div className="bg-blue-600 p-2 rounded-lg text-white shadow-xs">
          <Landmark className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            BankStatement <span className="text-slate-400 font-normal">v2.4</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
              <Sparkles className="w-3 h-3" />
              AI Multimodal CFO
            </span>
          </h1>
          <p className="text-xs text-slate-500 hidden sm:block">
            Professional Financial Analytics • Saved Locally in Browser
          </p>
        </div>
      </div>

      {/* Center Group: Active Statement Switcher & Date Range Filter */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Active Statement Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-sm font-medium text-slate-700 transition-colors shadow-2xs"
          >
            {activeReport.fileType === 'pdf' ? (
              <FileText className="w-4 h-4 text-blue-600 shrink-0" />
            ) : (
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span className="max-w-[160px] sm:max-w-[220px] truncate font-semibold">
              {activeReport.filename}
            </span>
            <span className="hidden md:inline-flex px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-700 text-[10px] font-bold uppercase">
              {activeReport.fileType}
            </span>
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          {/* Dropdown Menu */}
          {dropdownOpen && (
            <div
              className="absolute left-0 sm:right-0 mt-2 w-80 sm:w-96 rounded-xl bg-white border border-slate-200 shadow-xl p-2.5 z-50 animate-in fade-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Saved Locally ({reportsHistory.length})
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  Auto-Saved
                </span>
              </div>
              <div className="max-h-64 overflow-y-auto py-1 space-y-1">
                {reportsHistory.map((rep) => {
                  const isActive = rep.id === activeReport.id;
                  const isSample = rep.id === 'sample-pdf-report' || rep.id === 'sample-csv-report';
                  return (
                    <div
                      key={rep.id}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
                        isActive
                          ? 'bg-blue-50 text-blue-900 font-medium border border-blue-200'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectReport(rep);
                          setDropdownOpen(false);
                        }}
                        className="flex items-center space-x-2.5 truncate flex-1 text-left"
                      >
                        {rep.fileType === 'pdf' ? (
                          <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                        ) : (
                          <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        <div className="truncate">
                          <div className="truncate font-medium flex items-center gap-1.5">
                            <span>{rep.filename}</span>
                            {!isSample && (
                              <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                                Saved
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400">
                            {rep.bankName} • {rep.transactions.length} tx
                          </div>
                        </div>
                      </button>

                      {onDeleteReport && !isSample && (
                        <button
                          type="button"
                          onClick={() => onDeleteReport(rep.id)}
                          className="p-1 rounded hover:bg-rose-100 text-slate-400 hover:text-rose-600 transition-colors shrink-0 ml-1"
                          title="Remove from saved list"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="pt-2 mt-1 border-t border-slate-100 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onLoadSamplePdf();
                    setDropdownOpen(false);
                  }}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Sample .PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLoadSampleCsv();
                    setDropdownOpen(false);
                  }}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Sample .CSV
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Date Range Filter Selector */}
        {onDateFilterChange && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
            <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <select
              value={dateFilter.preset}
              onChange={(e) => handleDatePresetChange(e.target.value as DateRangePreset)}
              className="bg-transparent font-bold text-slate-800 focus:outline-none cursor-pointer"
            >
              <option value="all">All Dates</option>
              <option value="last30">Last 30 Days</option>
              <option value="last90">Last 90 Days</option>
              <option value="q1">Q1 (Jan - Mar)</option>
              <option value="q2">Q2 (Apr - Jun)</option>
              <option value="q3">Q3 (Jul - Sep)</option>
              <option value="q4">Q4 (Oct - Dec)</option>
            </select>
          </div>
        )}
      </div>

      {/* Right Action Buttons: Separate Uploader for .PDF and .CSV */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleDownloadSampleCSV}
          title="Download Sample CSV file to test upload"
          className="hidden xl:inline-flex items-center gap-1 px-3 py-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-xs font-medium transition-colors border border-slate-200"
        >
          <Download className="w-3.5 h-3.5 text-slate-500" />
          <span>Sample CSV</span>
        </button>

        {/* Upload .PDF Statement button */}
        <button
          type="button"
          onClick={onOpenUploadPdf}
          className="flex items-center gap-2 border-2 border-dashed border-blue-200 bg-blue-50 px-4 py-2 rounded-lg cursor-pointer hover:bg-blue-100 transition-colors shadow-2xs group"
        >
          <FileText className="w-5 h-5 text-blue-600 group-hover:scale-105 transition-transform" />
          <span className="text-sm font-semibold text-blue-700">Upload .PDF Statement</span>
        </button>

        {/* Upload .CSV Data button */}
        <button
          type="button"
          onClick={onOpenUploadCsv}
          className="flex items-center gap-2 border-2 border-dashed border-emerald-200 bg-emerald-50 px-4 py-2 rounded-lg cursor-pointer hover:bg-emerald-100 transition-colors shadow-2xs group"
        >
          <FileSpreadsheet className="w-5 h-5 text-emerald-600 group-hover:scale-105 transition-transform" />
          <span className="text-sm font-semibold text-emerald-700">Upload .CSV Data</span>
        </button>
      </div>
    </header>
  );
};
