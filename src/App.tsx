import React, { useState, useMemo } from 'react';
import { Navbar } from './components/Navbar';
import { SummaryCards } from './components/SummaryCards';
import { ChartsSection } from './components/ChartsSection';
import { CategoryTotalsTable } from './components/CategoryTotalsTable';
import { TransactionsTable } from './components/TransactionsTable';
import { UploadModal } from './components/UploadModal';
import { AICfoSection } from './components/AICfoSection';
import { BudgetSection } from './components/BudgetSection';
import { RecurringSection } from './components/RecurringSection';
import { ComparisonSection } from './components/ComparisonSection';
import { CategoryRulesSection } from './components/CategoryRulesSection';
import { SAMPLE_PDF_REPORT, SAMPLE_CSV_REPORT } from './lib/sampleStatements';
import {
  getSavedReports,
  saveReportToStorage,
  deleteReportFromStorage,
} from './lib/storage';
import {
  filterReportByDate,
  DateFilterConfig,
} from './lib/filterUtils';
import {
  getSavedCategoryRules,
  saveCategoryRule,
  deleteCategoryRule,
  toggleCategoryRule,
  saveCategoryRulesToStorage,
  resetCategoryRulesToDefault,
  applyCategoryRulesToReport,
} from './lib/categoryRules';
import { StatementReport, CategoryRule, Transaction } from './types';
import {
  FileText,
  FileSpreadsheet,
  Sparkles,
  CheckCircle2,
  Lock,
  Landmark,
  LayoutDashboard,
  Target,
  RefreshCw,
  Scale,
  TableProperties,
  Calendar,
  Wand2,
} from 'lucide-react';

type NavigationTab = 'overview' | 'aicfo' | 'budgets' | 'recurring' | 'compare' | 'rules' | 'ledger';

export default function App() {
  const [reportsHistory, setReportsHistory] = useState<StatementReport[]>(() =>
    getSavedReports()
  );
  const [activeReport, setActiveReport] = useState<StatementReport>(() => {
    const saved = getSavedReports();
    return saved.length > 0 ? saved[0] : SAMPLE_PDF_REPORT;
  });

  const [categoryRules, setCategoryRules] = useState<CategoryRule[]>(() =>
    getSavedCategoryRules()
  );

  const [dateFilter, setDateFilter] = useState<DateFilterConfig>({ preset: 'all' });
  const [activeTab, setActiveTab] = useState<NavigationTab>('overview');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [defaultUploadTab, setDefaultUploadTab] = useState<'pdf' | 'csv' | 'both'>('both');

  // Filter the active report by the selected Date Range
  const filteredReport = useMemo(() => {
    return filterReportByDate(activeReport, dateFilter);
  }, [activeReport, dateFilter]);

  const handleSelectReport = (report: StatementReport) => {
    setActiveReport(report);
  };

  const handleReportLoaded = (newReport: StatementReport) => {
    // Re-apply current category rules to newly loaded report
    const processedReport = applyCategoryRulesToReport(newReport, categoryRules);
    // Save locally to localStorage so it stays in the drop-down list permanently
    const updatedHistory = saveReportToStorage(processedReport);
    setReportsHistory(updatedHistory);
    setActiveReport(processedReport);
  };

  const handleDeleteReport = (id: string) => {
    const updated = deleteReportFromStorage(id);
    setReportsHistory(updated);
    if (activeReport.id === id && updated.length > 0) {
      setActiveReport(updated[0]);
    }
  };

  const handleOpenUploadPdf = () => {
    setDefaultUploadTab('pdf');
    setIsUploadModalOpen(true);
  };

  const handleOpenUploadCsv = () => {
    setDefaultUploadTab('csv');
    setIsUploadModalOpen(true);
  };

  const handleLoadSamplePdf = () => {
    const processed = applyCategoryRulesToReport(SAMPLE_PDF_REPORT, categoryRules);
    setActiveReport(processed);
  };

  const handleLoadSampleCsv = () => {
    const processed = applyCategoryRulesToReport(SAMPLE_CSV_REPORT, categoryRules);
    setActiveReport(processed);
  };

  // Re-apply rules across reports and update state
  const reapplyRulesToAll = (rules: CategoryRule[]) => {
    const updatedActive = applyCategoryRulesToReport(activeReport, rules);
    setActiveReport(updatedActive);

    const updatedHistory = reportsHistory.map((r) =>
      r.id === activeReport.id ? updatedActive : applyCategoryRulesToReport(r, rules)
    );
    setReportsHistory(updatedHistory);
    try {
      localStorage.setItem('bank_statement_saved_reports_v1', JSON.stringify(updatedHistory));
    } catch (e) {
      console.warn('Storage save error:', e);
    }
  };

  // Category Rules Handlers
  const handleSaveRule = (rule: CategoryRule) => {
    const updatedRules = saveCategoryRule(rule);
    setCategoryRules(updatedRules);
    reapplyRulesToAll(updatedRules);
  };

  const handleDeleteRule = (id: string) => {
    const updatedRules = deleteCategoryRule(id);
    setCategoryRules(updatedRules);
    reapplyRulesToAll(updatedRules);
  };

  const handleToggleRule = (id: string, enabled: boolean) => {
    const updatedRules = toggleCategoryRule(id, enabled);
    setCategoryRules(updatedRules);
    reapplyRulesToAll(updatedRules);
  };

  const handleReorderRules = (newRules: CategoryRule[]) => {
    saveCategoryRulesToStorage(newRules);
    setCategoryRules(newRules);
    reapplyRulesToAll(newRules);
  };

  const handleResetRules = () => {
    const defaultRules = resetCategoryRulesToDefault();
    setCategoryRules(defaultRules);
    reapplyRulesToAll(defaultRules);
  };

  const handleImportRules = (imported: CategoryRule[]) => {
    saveCategoryRulesToStorage(imported);
    setCategoryRules(imported);
    reapplyRulesToAll(imported);
  };

  const handleApplyRulesToReport = () => {
    reapplyRulesToAll(categoryRules);
  };

  // Quick Rule Creation from Transaction Row
  const handleCreateRuleFromTransaction = (tx: Transaction) => {
    // Generate a starter rule from transaction text
    const cleanPattern = (tx.particulars || tx.description || '')
      .replace(/[0-9#\-_/:]/g, ' ')
      .trim()
      .split(/\s+/)
      .slice(0, 3)
      .join(' ')
      .toLowerCase();

    const newRule: CategoryRule = {
      id: `rule-${Date.now()}`,
      name: `Auto Rule: ${tx.category}`,
      pattern: cleanPattern || tx.description.slice(0, 15).toLowerCase(),
      matchField: 'any',
      matchType: 'contains',
      targetCategory: tx.category,
      type: tx.type,
      enabled: true,
      priority: categoryRules.length + 1,
      createdAt: new Date().toISOString(),
    };

    handleSaveRule(newRule);
    setActiveTab('rules');
  };

  // Direct Inline Transaction Category Update
  const handleUpdateTransactionCategory = (txId: string, newCategory: string) => {
    const updatedTransactions = activeReport.transactions.map((tx) =>
      tx.id === txId ? { ...tx, category: newCategory } : tx
    );
    const updatedReport = { ...activeReport, transactions: updatedTransactions };
    setActiveReport(updatedReport);
    saveReportToStorage(updatedReport);
  };

  const activeRulesCount = categoryRules.filter((r) => r.enabled).length;

  const navTabs: { id: NavigationTab; label: string; icon: React.ReactNode; badge?: string }[] = [
    {
      id: 'overview',
      label: 'Executive Overview',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'aicfo',
      label: 'AI Virtual CFO',
      icon: <Sparkles className="w-4 h-4" />,
      badge: 'AI Insights',
    },
    {
      id: 'rules',
      label: 'Custom Category Rules',
      icon: <Wand2 className="w-4 h-4" />,
      badge: `${activeRulesCount} Active`,
    },
    {
      id: 'budgets',
      label: 'Budget & Spend Targets',
      icon: <Target className="w-4 h-4" />,
    },
    {
      id: 'recurring',
      label: 'Recurring Subscriptions',
      icon: <RefreshCw className="w-4 h-4" />,
    },
    {
      id: 'compare',
      label: 'Statement Comparison',
      icon: <Scale className="w-4 h-4" />,
    },
    {
      id: 'ledger',
      label: 'Itemized Ledger & Categories',
      icon: <TableProperties className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900 flex flex-col font-sans selection:bg-blue-500/20 selection:text-blue-900">
      {/* Top Professional Polish Navbar */}
      <Navbar
        activeReport={activeReport}
        reportsHistory={reportsHistory}
        onSelectReport={handleSelectReport}
        onDeleteReport={handleDeleteReport}
        onOpenUploadPdf={handleOpenUploadPdf}
        onOpenUploadCsv={handleOpenUploadCsv}
        onLoadSamplePdf={handleLoadSamplePdf}
        onLoadSampleCsv={handleLoadSampleCsv}
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Top Active Report Switcher Banner */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 text-white shadow-md flex flex-wrap items-center justify-between gap-6 border border-slate-800">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-400/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Multimodal Financial Analyzer</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white flex items-center gap-2.5">
              <span>{activeReport.filename}</span>
              <span className="text-xs font-mono uppercase px-2 py-0.5 rounded bg-white/10 text-slate-300 border border-white/10">
                {activeReport.fileType.toUpperCase()}
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              {activeReport.fileType === 'pdf'
                ? 'Extracted via Gemini 3.6 Flash Multimodal Document Processing with itemized categorizations and cashflow verification.'
                : 'Processed using high-speed client-side CSV parsing engine with intelligent header matching and auto-balance reconciliation.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleOpenUploadPdf}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold transition-all shadow-sm flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              <span>Analyze PDF Statement</span>
            </button>
            <button
              type="button"
              onClick={handleOpenUploadCsv}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition-all shadow-sm flex items-center gap-2"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Import CSV Ledger</span>
            </button>
          </div>
        </div>

        {/* Executive Navigation Tab Bar */}
        <div className="border-b border-slate-200">
          <nav className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
            {navTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3 rounded-t-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all border-b-2 ${
                    isActive
                      ? 'border-blue-600 text-blue-600 bg-white shadow-2xs'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/60'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Date Filter Status Notice (if filter active) */}
        {dateFilter.preset !== 'all' && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-blue-900">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>
                Date Filter Active: Showing transactions matching{' '}
                <strong className="underline uppercase">{dateFilter.preset}</strong> ({filteredReport.transactions.length} of {activeReport.transactions.length} items)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDateFilter({ preset: 'all' })}
              className="text-xs font-bold text-blue-700 hover:underline"
            >
              Reset to All Dates
            </button>
          </div>
        )}

        {/* Dynamic Tab Content Views */}
        {activeTab === 'overview' && (
          <div className="space-y-8 animate-in fade-in duration-300">
            <SummaryCards report={filteredReport} />
            <ChartsSection report={filteredReport} />
          </div>
        )}

        {activeTab === 'aicfo' && (
          <AICfoSection report={filteredReport} />
        )}

        {activeTab === 'budgets' && (
          <BudgetSection report={filteredReport} />
        )}

        {activeTab === 'rules' && (
          <div className="animate-in fade-in duration-300">
            <CategoryRulesSection
              report={filteredReport}
              rules={categoryRules}
              onSaveRule={handleSaveRule}
              onDeleteRule={handleDeleteRule}
              onToggleRule={handleToggleRule}
              onReorderRules={handleReorderRules}
              onResetRules={handleResetRules}
              onImportRules={handleImportRules}
              onApplyRulesToReport={handleApplyRulesToReport}
            />
          </div>
        )}

        {activeTab === 'recurring' && (
          <RecurringSection report={filteredReport} />
        )}

        {activeTab === 'compare' && (
          <ComparisonSection currentReport={filteredReport} allReports={reportsHistory} />
        )}

        {activeTab === 'ledger' && (
          <div className="space-y-8 animate-in fade-in duration-300">
            <CategoryTotalsTable
              report={filteredReport}
              onOpenRulesTab={() => setActiveTab('rules')}
            />
            <TransactionsTable
              report={filteredReport}
              onCreateRuleFromTransaction={handleCreateRuleFromTransaction}
              onUpdateTransactionCategory={handleUpdateTransactionCategory}
              onOpenRulesManager={() => setActiveTab('rules')}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-blue-600 text-white flex items-center justify-center">
              <Landmark className="w-3.5 h-3.5" />
            </div>
            <span className="font-bold text-slate-700">BankStatement v2.4</span>
            <span>•</span>
            <span>AI Multimodal PDF Extraction & CSV Engine • Local Storage Persistent</span>
          </div>
          <div className="flex items-center gap-4 text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Lock className="w-3.5 h-3.5 text-blue-600" />
              Secure In-Memory & Local Storage
            </span>
            <span>•</span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Reconciled Cashflow
            </span>
          </div>
        </div>
      </footer>

      {/* Upload Modal with Default Tab Selection (.PDF or .CSV) */}
      <UploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onReportLoaded={handleReportLoaded}
        defaultTab={defaultUploadTab}
      />
    </div>
  );
}

