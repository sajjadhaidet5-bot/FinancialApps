import React, { useState, useMemo } from 'react';
import { StatementReport } from '../types';
import { compareReports } from '../lib/filterUtils';
import { formatCurrency } from '../lib/utils';
import {
  Scale,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  TrendingDown,
  FileText,
  FileSpreadsheet,
  Calendar,
  Layers,
  Percent,
} from 'lucide-react';

interface ComparisonSectionProps {
  currentReport: StatementReport;
  allReports: StatementReport[];
}

export const ComparisonSection: React.FC<ComparisonSectionProps> = ({
  currentReport,
  allReports,
}) => {
  // Default benchmark report to the first report that isn't currentReport, or fallback to currentReport
  const [benchmarkId, setBenchmarkId] = useState<string>(() => {
    const other = allReports.find((r) => r.id !== currentReport.id);
    return other ? other.id : currentReport.id;
  });

  const benchmarkReport = useMemo(() => {
    const found = allReports.find((r) => r.id === benchmarkId);
    return found || currentReport;
  }, [allReports, benchmarkId, currentReport]);

  const comparison = useMemo(() => {
    return compareReports(currentReport, benchmarkReport);
  }, [currentReport, benchmarkReport]);

  const renderDeltaBadge = (delta: number, isExpense: boolean = false) => {
    if (delta === 0) {
      return <span className="text-xs font-mono text-slate-400">0% variance</span>;
    }

    // For expenses, an increase is bad (red), decrease is good (green)
    // For income/balance, an increase is good (green), decrease is bad (red)
    const isPositiveOutcome = isExpense ? delta < 0 : delta > 0;

    return (
      <span
        className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-bold font-mono ${
          isPositiveOutcome
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : 'bg-rose-50 text-rose-700 border border-rose-200'
        }`}
      >
        {delta > 0 ? '+' : ''}
        {formatCurrency(delta, currentReport.currency)}
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Benchmark Selector Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            Statement Variance & Benchmark Comparison
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              Side-by-Side Analysis
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Compare period cashflows, income growth, and expense shifts against any saved statement in your history
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-600">Benchmark Statement:</label>
          <select
            value={benchmarkId}
            onChange={(e) => setBenchmarkId(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            {allReports.map((r) => (
              <option key={r.id} value={r.id}>
                [{r.fileType.toUpperCase()}] {r.filename} ({r.statementPeriod})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4 Summary Variance KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Income Delta */}
        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Total Income Delta
              </p>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              {formatCurrency(currentReport.totalIncome, currentReport.currency)}
            </h2>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              vs. {formatCurrency(benchmarkReport.totalIncome, benchmarkReport.currency)}
            </span>
            {renderDeltaBadge(comparison.totalIncomeDelta, false)}
          </div>
        </div>

        {/* Total Expense Delta */}
        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Total Expense Delta
              </p>
              <TrendingDown className="w-4 h-4 text-rose-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              {formatCurrency(currentReport.totalExpense, currentReport.currency)}
            </h2>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              vs. {formatCurrency(benchmarkReport.totalExpense, benchmarkReport.currency)}
            </span>
            {renderDeltaBadge(comparison.totalExpenseDelta, true)}
          </div>
        </div>

        {/* Net Cashflow Delta */}
        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Net Cashflow Delta
              </p>
              <Scale className="w-4 h-4 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              {formatCurrency(
                currentReport.totalIncome - currentReport.totalExpense,
                currentReport.currency
              )}
            </h2>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              vs.{' '}
              {formatCurrency(
                benchmarkReport.totalIncome - benchmarkReport.totalExpense,
                benchmarkReport.currency
              )}
            </span>
            {renderDeltaBadge(comparison.netCashflowDelta, false)}
          </div>
        </div>

        {/* Ending Balance Delta */}
        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Ending Balance Delta
              </p>
              <Layers className="w-4 h-4 text-slate-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              {formatCurrency(currentReport.endingBalance, currentReport.currency)}
            </h2>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              vs. {formatCurrency(benchmarkReport.endingBalance, benchmarkReport.currency)}
            </span>
            {renderDeltaBadge(comparison.endingBalanceDelta, false)}
          </div>
        </div>
      </div>

      {/* Category-by-Category Shifts Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-slate-50/50">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              Category Expense Variance & Spend Shift Analysis
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-200/80 text-slate-700">
                {comparison.categoryDeltas.length} categories
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ranked by largest absolute dollar variance between current period and benchmark statement
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-5">Expense Category</th>
                <th className="py-3 px-5 text-right">Current Period</th>
                <th className="py-3 px-5 text-right">Benchmark Period</th>
                <th className="py-3 px-5 text-right">Dollar Variance</th>
                <th className="py-3 px-5 text-right">% Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {comparison.categoryDeltas.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <Scale className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    <p className="text-sm font-medium">No category expense variances to display.</p>
                  </td>
                </tr>
              ) : (
                comparison.categoryDeltas.map((cat) => {
                  const isCostIncrease = cat.delta > 0;
                  return (
                    <tr key={cat.category} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5 font-bold text-slate-900">
                        {cat.category}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono font-bold text-slate-900">
                        {formatCurrency(cat.reportAAmount, currentReport.currency)}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono text-slate-500">
                        {formatCurrency(cat.reportBAmount, benchmarkReport.currency)}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono font-bold whitespace-nowrap">
                        {cat.delta === 0 ? (
                          <span className="text-slate-400">$0.00</span>
                        ) : (
                          <span
                            className={
                              isCostIncrease ? 'text-rose-600' : 'text-emerald-600'
                            }
                          >
                            {cat.delta > 0 ? '+' : ''}
                            {formatCurrency(cat.delta, currentReport.currency)}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {cat.percentChange === 0 ? (
                          <span className="text-xs font-mono text-slate-400">0%</span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-xs font-bold font-mono ${
                              isCostIncrease
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {cat.percentChange > 0 ? '+' : ''}
                            {cat.percentChange}%
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
