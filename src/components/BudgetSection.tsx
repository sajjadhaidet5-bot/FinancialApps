import React, { useState, useMemo } from 'react';
import { StatementReport, BudgetGoal } from '../types';
import { calculateBudgetGoals } from '../lib/budgetUtils';
import { saveCategoryBudget } from '../lib/storage';
import { formatCurrency } from '../lib/utils';
import {
  Target,
  Edit2,
  Check,
  X,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  PiggyBank,
  TrendingUp,
  ShieldAlert,
} from 'lucide-react';

interface BudgetSectionProps {
  report: StatementReport;
}

export const BudgetSection: React.FC<BudgetSectionProps> = ({ report }) => {
  const [budgetVersion, setBudgetVersion] = useState(0);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editLimitValue, setEditLimitValue] = useState<string>('');

  const budgetGoals = useMemo(() => {
    return calculateBudgetGoals(report);
  }, [report, budgetVersion]);

  // Aggregate summary
  const { totalLimit, totalSpent, totalRemaining, overBudgetCount } = useMemo(() => {
    let lim = 0;
    let spent = 0;
    let overCount = 0;
    budgetGoals.forEach((g) => {
      lim += g.limit;
      spent += g.spent;
      if (g.status === 'exceeded') overCount += 1;
    });
    return {
      totalLimit: lim,
      totalSpent: spent,
      totalRemaining: lim - spent,
      overBudgetCount: overCount,
    };
  }, [budgetGoals]);

  const overallPercent = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;

  const handleStartEdit = (goal: BudgetGoal) => {
    setEditingCategory(goal.category);
    setEditLimitValue(goal.limit.toString());
  };

  const handleSaveEdit = (category: string) => {
    const numericLimit = parseFloat(editLimitValue);
    if (!isNaN(numericLimit) && numericLimit >= 0) {
      saveCategoryBudget(category, numericLimit);
      setBudgetVersion((v) => v + 1);
    }
    setEditingCategory(null);
  };

  const getStatusBadge = (status: BudgetGoal['status']) => {
    switch (status) {
      case 'exceeded':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <AlertCircle className="w-3 h-3 text-rose-600" />
            Exceeded
          </span>
        );
      case 'warning':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <AlertTriangle className="w-3 h-3 text-amber-600" />
            Near Limit
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            On Track
          </span>
        );
    }
  };

  const getProgressBarColor = (status: BudgetGoal['status']) => {
    if (status === 'exceeded') return 'bg-rose-500';
    if (status === 'warning') return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Budget KPI Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Total Budget Ceiling
              </p>
              <Target className="w-4 h-4 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              {formatCurrency(totalLimit, report.currency)}
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-2 font-medium">
            Combined target across {budgetGoals.length} categories
          </p>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Actual Period Spend
              </p>
              <TrendingUp className="w-4 h-4 text-slate-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              {formatCurrency(totalSpent, report.currency)}
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-2 font-medium">
            {overallPercent}% of total budgeted ceiling
          </p>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Remaining Budget
              </p>
              <PiggyBank className="w-4 h-4 text-emerald-600" />
            </div>
            <h2
              className={`text-2xl font-bold ${
                totalRemaining >= 0 ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              {totalRemaining >= 0 ? '+' : ''}
              {formatCurrency(totalRemaining, report.currency)}
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-2 font-medium">
            {totalRemaining >= 0
              ? 'Unspent budget available'
              : 'Over total monthly budget ceiling'}
          </p>
        </div>

        <div
          className={`border p-5 rounded-xl shadow-sm flex flex-col justify-between text-white ${
            overBudgetCount === 0
              ? 'bg-emerald-600 border-emerald-600'
              : 'bg-rose-600 border-rose-600'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-bold text-white/80 uppercase tracking-wider">
                Budget Compliance
              </p>
              <ShieldAlert className="w-4 h-4 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-white">
              {overBudgetCount === 0 ? '100% Safe' : `${overBudgetCount} Over Limit`}
            </h2>
          </div>
          <p className="text-xs text-white/80 mt-2 font-medium">
            {overBudgetCount === 0
              ? 'All categories within target'
              : `${overBudgetCount} category requires cost reduction`}
          </p>
        </div>
      </div>

      {/* Category Budgets Grid */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              Category Budget Tracker & Limit Editor
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {budgetGoals.length} categories
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click the edit icon on any category to customize your monthly target limit. Stored locally in your browser.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {budgetGoals.map((goal) => {
            const isEditing = editingCategory === goal.category;

            return (
              <div
                key={goal.category}
                className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 hover:bg-white transition-all shadow-2xs"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 truncate">
                    <span className="text-sm font-bold text-slate-900 truncate">
                      {goal.category}
                    </span>
                    {getStatusBadge(goal.status)}
                  </div>

                  {/* Limit Editor Controls */}
                  {isEditing ? (
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-bold text-slate-400">$</span>
                      <input
                        type="number"
                        value={editLimitValue}
                        onChange={(e) => setEditLimitValue(e.target.value)}
                        className="w-24 px-2 py-1 text-xs font-bold bg-white border border-blue-500 rounded text-slate-900 focus:outline-none"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(goal.category)}
                        className="p-1 rounded bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
                        title="Save limit"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCategory(null)}
                        className="p-1 rounded bg-slate-200 text-slate-600 hover:bg-slate-300 transition-colors"
                        title="Cancel"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-500">
                        Target: {formatCurrency(goal.limit, report.currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(goal)}
                        className="p-1 rounded hover:bg-slate-200/80 text-slate-400 hover:text-slate-700 transition-colors"
                        title="Edit monthly limit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Amount Spend vs Limit */}
                <div className="flex items-baseline justify-between text-xs mb-1.5 font-medium">
                  <span className="text-slate-600">
                    Spent:{' '}
                    <span className="font-bold text-slate-900">
                      {formatCurrency(goal.spent, report.currency)}
                    </span>
                  </span>
                  <span
                    className={`font-mono font-bold ${
                      goal.status === 'exceeded'
                        ? 'text-rose-600'
                        : goal.status === 'warning'
                        ? 'text-amber-600'
                        : 'text-emerald-600'
                    }`}
                  >
                    {goal.percentage}% used
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-slate-200/80 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 rounded-full ${getProgressBarColor(
                      goal.status
                    )}`}
                    style={{ width: `${Math.min(100, Math.max(4, goal.percentage))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
