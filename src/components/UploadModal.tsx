import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  FileText,
  FileSpreadsheet,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Download,
} from 'lucide-react';
import { StatementReport } from '../types';
import { SAMPLE_PDF_REPORT, SAMPLE_CSV_REPORT, SAMPLE_CSV_RAW } from '../lib/sampleStatements';
import { parseCSVClientSide } from '../lib/utils';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReportLoaded: (report: StatementReport) => void;
  defaultTab?: 'pdf' | 'csv' | 'both';
}

export const UploadModal: React.FC<UploadModalProps> = ({
  isOpen,
  onClose,
  onReportLoaded,
  defaultTab = 'both',
}) => {
  const [activeTab, setActiveTab] = useState<'pdf' | 'csv' | 'both'>(defaultTab);

  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(defaultTab || 'both');
    }
  }, [isOpen, defaultTab]);

  // Separate states for PDF and CSV uploads
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [csvFile, setCsvFile] = useState<File | null>(null);

  const [loadingPdf, setLoadingPdf] = useState(false);
  const [loadingCsv, setLoadingCsv] = useState(false);

  const [errorPdf, setErrorPdf] = useState<string | null>(null);
  const [errorCsv, setErrorCsv] = useState<string | null>(null);

  const [useAiForCsv, setUseAiForCsv] = useState(true);

  const pdfInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Handle PDF file selection
  const handlePdfFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.name.toLowerCase().endsWith('.pdf')) {
        setErrorPdf('Please select a valid .PDF file');
        return;
      }
      setPdfFile(file);
      setErrorPdf(null);
    }
  };

  // Handle CSV file selection
  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.name.toLowerCase().endsWith('.csv')) {
        setErrorCsv('Please select a valid .CSV file');
        return;
      }
      setCsvFile(file);
      setErrorCsv(null);
    }
  };

  // Upload & parse PDF via server endpoint /api/parse-pdf
  const handleUploadPdf = async () => {
    if (!pdfFile) return;
    setLoadingPdf(true);
    setErrorPdf(null);

    try {
      // Read file as base64 string
      const reader = new FileReader();
      reader.onload = async () => {
        const base64Data = reader.result as string;
        try {
          const res = await fetch('/api/parse-pdf', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              base64Data,
              filename: pdfFile.name,
            }),
          });
          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.error || 'Failed to analyze PDF statement.');
          }
          onReportLoaded(data.report);
          onClose();
        } catch (err: any) {
          console.warn('PDF server endpoint error, loading sample fallback if needed:', err);
          setErrorPdf(
            err.message ||
              'Could not parse PDF. Ensure GEMINI_API_KEY is configured in Settings > Secrets or use Sample PDF.'
          );
        } finally {
          setLoadingPdf(false);
        }
      };
      reader.onerror = () => {
        setErrorPdf('Error reading PDF file.');
        setLoadingPdf(false);
      };
      reader.readAsDataURL(pdfFile);
    } catch (err: any) {
      setErrorPdf(err.message || 'Error processing PDF');
      setLoadingPdf(false);
    }
  };

  // Upload & parse CSV via server endpoint /api/parse-csv or client-side fallback
  const handleUploadCsv = async () => {
    if (!csvFile) return;
    setLoadingCsv(true);
    setErrorCsv(null);

    try {
      const text = await csvFile.text();
      try {
        const res = await fetch('/api/parse-csv', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            csvContent: text,
            filename: csvFile.name,
            useAi: useAiForCsv,
          }),
        });
        const data = await res.json();
        if (res.ok && data.success && data.report) {
          onReportLoaded(data.report);
          onClose();
          return;
        }
      } catch (serverErr) {
        console.warn('Server CSV parser unreachable, falling back to local client parser:', serverErr);
      }

      // Client-side fallback if server offline
      const localReport = parseCSVClientSide(text, csvFile.name);
      onReportLoaded(localReport);
      onClose();
    } catch (err: any) {
      setErrorCsv(err.message || 'Failed to parse CSV file');
    } finally {
      setLoadingCsv(false);
    }
  };

  const downloadSampleCsv = () => {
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

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative w-full max-w-5xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4 bg-slate-50/60">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              Upload Bank Statement
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose a dedicated uploader for your <span className="font-semibold text-blue-600">.PDF</span> or <span className="font-semibold text-emerald-600">.CSV</span> bank statement file.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Tab Filter */}
            <div className="flex bg-slate-200/70 p-1 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab('both')}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  activeTab === 'both' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Both Uploaders
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('pdf')}
                className={`px-3 py-1 rounded-lg transition-colors flex items-center gap-1 ${
                  activeTab === 'pdf' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                .PDF Only
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('csv')}
                className={`px-3 py-1 rounded-lg transition-colors flex items-center gap-1 ${
                  activeTab === 'csv' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                .CSV Only
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: Two Separate Uploaders */}
        <div
          className={`p-6 grid gap-6 ${
            activeTab === 'both' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 max-w-xl mx-auto'
          }`}
        >
          {/* ======================= PDF STATEMENT UPLOADER ======================= */}
          {(activeTab === 'both' || activeTab === 'pdf') && (
            <div className="flex flex-col rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/30 hover:bg-blue-50/60 transition-all p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 text-base">
                      .PDF Statement Uploader
                    </h3>
                    <span className="text-xs font-medium text-blue-600">
                      AI Multimodal Document Extraction
                    </span>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800">
                  PDF Only
                </span>
              </div>

              <p className="text-xs text-slate-600 mb-4">
                Uploads bank PDF statements and uses Gemini 3.6 Flash to extract Opening Balance, Income, Expense, Ending Balance cards and categorize transactions.
              </p>

              {/* Drag Zone / File Selector */}
              <div
                onClick={() => pdfInputRef.current?.click()}
                className="border border-blue-200 rounded-xl bg-white/80 hover:bg-white p-5 text-center cursor-pointer transition-all shadow-2xs mb-4 group"
              >
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handlePdfFileChange}
                  className="hidden"
                />
                <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 mx-auto flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <Upload className="w-5 h-5" />
                </div>
                {pdfFile ? (
                  <div>
                    <div className="text-sm font-semibold text-slate-900 truncate max-w-[240px] mx-auto">
                      {pdfFile.name}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {(pdfFile.size / 1024 / 1024).toFixed(2)} MB • PDF Document
                    </div>
                  </div>
                ) : (
                  <div>
                    <span className="text-sm font-semibold text-blue-600">
                      Click to select .PDF
                    </span>
                    <p className="text-xs text-slate-400 mt-1">
                      or drag and drop your bank statement PDF
                    </p>
                  </div>
                )}
              </div>

              {/* Error Display */}
              {errorPdf && (
                <div className="mb-4 p-3 rounded-lg bg-rose-100/80 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span className="flex-1">{errorPdf}</span>
                </div>
              )}

              {/* Actions */}
              <div className="mt-auto space-y-2">
                <button
                  type="button"
                  disabled={!pdfFile || loadingPdf}
                  onClick={handleUploadPdf}
                  className="w-full py-2.5 px-4 rounded-xl font-semibold text-sm text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 shadow-xs"
                >
                  {loadingPdf ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Analyzing PDF with Gemini...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Analyze .PDF Statement</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                  onReportLoaded(SAMPLE_PDF_REPORT);
                  onClose();
                }}
                className="w-full py-2 px-3 rounded-xl text-xs font-medium text-slate-600 bg-white hover:bg-slate-100 border border-slate-200 transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Or load Sample Chase .PDF Report (14 tx)</span>
              </button>
            </div>
          </div>
          )}

          {/* ======================= CSV STATEMENT UPLOADER ======================= */}
          {(activeTab === 'both' || activeTab === 'csv') && (
            <div className="flex flex-col rounded-xl border-2 border-dashed border-emerald-200 bg-emerald-50/30 hover:bg-emerald-50/60 transition-all p-5">
              <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 text-base">
                    .CSV Statement Uploader
                  </h3>
                  <span className="text-xs font-medium text-emerald-600">
                    Fast Deterministic & Smart CSV Parser
                  </span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700">
                CSV Only
              </span>
            </div>

            <p className="text-xs text-slate-600 mb-4">
              Parses CSV bank exports instantly. Auto-detects Date, Payee/Description, Amount, Debit/Credit columns and assigns clean categories.
            </p>

            {/* Drag Zone / File Selector */}
            <div
              onClick={() => csvInputRef.current?.click()}
              className="border border-emerald-200 rounded-xl bg-white/80 hover:bg-white p-5 text-center cursor-pointer transition-all shadow-2xs mb-4 group"
            >
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv,text/csv,application/vnd.ms-excel"
                onChange={handleCsvFileChange}
                className="hidden"
              />
              <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                <Upload className="w-5 h-5" />
              </div>
              {csvFile ? (
                <div>
                  <div className="text-sm font-semibold text-slate-900 truncate max-w-[240px] mx-auto">
                    {csvFile.name}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {(csvFile.size / 1024).toFixed(1)} KB • CSV Spreadsheet
                  </div>
                </div>
              ) : (
                <div>
                  <span className="text-sm font-medium text-emerald-600">
                    Click to select .CSV
                  </span>
                  <p className="text-xs text-slate-400 mt-1">
                    or drag and drop your bank CSV export
                  </p>
                </div>
              )}
            </div>

            {/* AI Enhancement Toggle */}
            <label className="flex items-center space-x-2.5 mb-4 text-xs text-slate-600 cursor-pointer select-none bg-white/70 px-3 py-2 rounded-lg border border-emerald-100">
              <input
                type="checkbox"
                checked={useAiForCsv}
                onChange={(e) => setUseAiForCsv(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 border-slate-300"
              />
              <span className="flex items-center gap-1 font-medium text-slate-700">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                Refine CSV Categories with Gemini AI
              </span>
            </label>

            {/* Error Display */}
            {errorCsv && (
              <div className="mb-4 p-3 rounded-lg bg-rose-100/80 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="flex-1">{errorCsv}</span>
              </div>
            )}

            {/* Actions */}
            <div className="mt-auto space-y-2">
              <button
                type="button"
                disabled={!csvFile || loadingCsv}
                onClick={handleUploadCsv}
                className="w-full py-2.5 px-4 rounded-xl font-semibold text-sm text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                {loadingCsv ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Parsing CSV Statement...</span>
                  </>
                ) : (
                  <>
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Parse .CSV Statement</span>
                  </>
                )}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onReportLoaded(SAMPLE_CSV_REPORT);
                    onClose();
                  }}
                  className="py-2 px-2.5 rounded-xl text-xs font-medium text-slate-600 bg-white hover:bg-slate-100 border border-slate-200 transition-colors flex items-center justify-center truncate"
                >
                  <span>Sample BofA .CSV</span>
                </button>
                <button
                  type="button"
                  onClick={downloadSampleCsv}
                  className="py-2 px-2.5 rounded-xl text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors flex items-center justify-center gap-1 truncate"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Download .CSV</span>
                </button>
              </div>
            </div>
          </div>
          )}
        </div>

        {/* Modal Footer Note */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Statements are processed securely. Supports standard multi-column bank formats.</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-600 hover:text-slate-900 font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
