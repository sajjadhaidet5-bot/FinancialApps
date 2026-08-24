import React, { useState } from 'react';
import { Layers, ArrowUpRight, ArrowDownRight, Download, FileText, Sparkles, Wand2 } from 'lucide-react';
import { StatementReport, CategorySummary } from '../types';
import { formatCurrency } from '../lib/utils';
import { getCategoryColor } from '../lib/constants';
import { exportCategoriesPDF } from '../lib/pdfExport';

interface CategoryTotalsTableProps {
  report: StatementReport;
  onOpenRulesTab?: () => void;
}

export const CategoryTotalsTable: React.FC<CategoryTotalsTableProps> = ({ report, onOpenRulesTab }) => {
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');

  const handleDownloadPDF = () => {
    exportCategoriesPDF(report);
  };

  // Compute total for each category and collect particulars samples
  const catMap = new Map<
    string,
    { type: 'income' | 'expense'; amount: number; count: number; particularsList: string[] }
  >();

  report.transactions.forEach((tx) => {
    const existing = catMap.get(`${tx.category}-${tx.type}`);
    const detail = tx.particulars || tx.description;
    if (existing) {
      existing.amount += tx.amount;
      existing.count += 1;
      if (detail && !existing.particularsList.includes(detail)) {
        existing.particularsList.push(detail);
      }
    } else {
      catMap.set(`${tx.category}-${tx.type}`, {
        type: tx.type,
        amount: tx.amount,
        count: 1,
        particularsList: detail ? [detail] : [],
      });
    }
  });

  const allCategorySummaries: (CategorySummary & { particularsList: string[] })[] = Array.from(
    catMap.entries()
  ).map(([key, val]) => {
    const categoryName = key.split('-')[0];
    const denom = val.type === 'income' ? report.totalIncome : report.totalExpense;
    const percentage = denom > 0 ? Math.round((val.amount / denom) * 100) : 0;
    return {
      category: categoryName,
      type: val.type,
      amount: val.amount,
      count: val.count,
      percentage,
      color: getCategoryColor(categoryName, val.type),
      particularsList: val.particularsList,
    };
  });

  const filteredCategories = allCategorySummaries
    .filter((c) => (typeFilter === 'all' ? true : c.type === typeFilter))
    .sort((a, b) => b.amount - a.amount);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
      {/* Header, PDF Download & Type Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-base">
              Category-Wise Totals & Particulars Report
            </h3>
            <p className="text-xs text-slate-500">
              Aggregated cashflow, POS sales, transfer references, and credit senders
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Manage Rules Button */}
          {onOpenRulesTab && (
            <button
              type="button"
              onClick={onOpenRulesTab}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold transition-all shadow-2xs hover:shadow-xs active:scale-95"
            >
              <Wand2 className="w-3.5 h-3.5 text-purple-600" />
              <span>Category Rules</span>
            </button>
          )}

          {/* PDF Download Button */}
          <button
            type="button"
            onClick={handleDownloadPDF}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-xs hover:shadow-md active:scale-95"
          >
            <Download className="w-3.5 h-3.5 text-blue-400" />
            <span>Download Categories PDF</span>
          </button>

          {/* Type Filter Buttons */}
          <div className="inline-flex items-center rounded-xl bg-slate-100 p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                typeFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({allCategorySummaries.length})
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter('income')}
              className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 ${
                typeFilter === 'income'
                  ? 'bg-white text-emerald-700 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Income</span>
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter('expense')}
              className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 ${
                typeFilter === 'expense'
                  ? 'bg-white text-rose-700 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowDownRight className="w-3.5 h-3.5" />
              <span>Expense</span>
            </button>
          </div>
        </div>
      </div>

      {/* Categories Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-50/50">
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Particulars Details (POS / Transfers / Credits)</th>
              <th className="py-3 px-4">Share</th>
              <th className="py-3 px-4 text-right">Total Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {filteredCategories.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-400 text-xs">
                  No category records match the selected filter.
                </td>
              </tr>
            ) : (
              filteredCategories.map((item) => (
                <tr
                  key={`${item.category}-${item.type}`}
                  className="hover:bg-slate-50/80 transition-colors group"
                >
                  {/* Category Name & Color indicator */}
                  <td className="py-3.5 px-4 font-medium text-slate-900 shrink-0">
                    <div className="flex items-center space-x-2.5">
                      <span
                        className="w-3.5 h-3.5 rounded-md shrink-0 shadow-2xs"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate font-bold">{item.category}</span>
                    </div>
                  </td>

                  {/* Type Badge */}
                  <td className="py-3.5 px-4 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        item.type === 'income'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                          : 'bg-rose-50 text-rose-700 border border-rose-200/80'
                      }`}
                    >
                      {item.type === 'income' ? (
                        <ArrowUpRight className="w-3 h-3" />
                      ) : (
                        <ArrowDownRight className="w-3 h-3" />
                      )}
                      <span className="capitalize">{item.type}</span>
                    </span>
                  </td>

                  {/* Particulars Samples (POS Sale, Transfer ref, Credit from) */}
                  <td className="py-3.5 px-4 text-slate-600 text-xs max-w-xs">
                    <div className="flex flex-wrap gap-1">
                      {item.particularsList.slice(0, 2).map((part, pIdx) => (
                        <span
                          key={pIdx}
                          className="inline-block px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/60 font-mono text-[11px] text-slate-700 truncate max-w-[260px]"
                          title={part}
                        >
                          {part}
                        </span>
                      ))}
                      {item.particularsList.length > 2 && (
                        <span className="text-[10px] text-slate-400 font-medium self-center">
                          +{item.particularsList.length - 2} more
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Proportion Progress Bar */}
                  <td className="py-3.5 px-4 w-36">
                    <div className="flex items-center space-x-2">
                      <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(100, Math.max(4, item.percentage))}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                      <span className="text-xs font-mono font-semibold text-slate-600 w-8 text-right">
                        {item.percentage}%
                      </span>
                    </div>
                  </td>

                  {/* Total Amount */}
                  <td className="py-3.5 px-4 text-right font-bold text-slate-900 font-mono">
                    {formatCurrency(item.amount, report.currency)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
