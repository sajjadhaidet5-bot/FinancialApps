import React, { useState } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { PieChart as PieIcon, BarChart2, TrendingDown, TrendingUp } from 'lucide-react';
import { StatementReport, CategorySummary } from '../types';
import { formatCurrency } from '../lib/utils';
import { getCategoryColor } from '../lib/constants';

interface ChartsSectionProps {
  report: StatementReport;
}

export const ChartsSection: React.FC<ChartsSectionProps> = ({ report }) => {
  const [donutMode, setDonutMode] = useState<'expense' | 'income'>('expense');

  // Compute category summaries for Expenses and Income
  const expenseMap = new Map<string, { amount: number; count: number }>();
  const incomeMap = new Map<string, { amount: number; count: number }>();

  report.transactions.forEach((tx) => {
    if (tx.type === 'expense') {
      const curr = expenseMap.get(tx.category) || { amount: 0, count: 0 };
      expenseMap.set(tx.category, { amount: curr.amount + tx.amount, count: curr.count + 1 });
    } else {
      const curr = incomeMap.get(tx.category) || { amount: 0, count: 0 };
      incomeMap.set(tx.category, { amount: curr.amount + tx.amount, count: curr.count + 1 });
    }
  });

  const expenseCategories: CategorySummary[] = Array.from(expenseMap.entries())
    .map(([cat, val]) => ({
      category: cat,
      type: 'expense' as const,
      amount: val.amount,
      count: val.count,
      percentage: report.totalExpense > 0 ? Math.round((val.amount / report.totalExpense) * 100) : 0,
      color: getCategoryColor(cat, 'expense'),
    }))
    .sort((a, b) => b.amount - a.amount);

  const incomeCategories: CategorySummary[] = Array.from(incomeMap.entries())
    .map(([cat, val]) => ({
      category: cat,
      type: 'income' as const,
      amount: val.amount,
      count: val.count,
      percentage: report.totalIncome > 0 ? Math.round((val.amount / report.totalIncome) * 100) : 0,
      color: getCategoryColor(cat, 'income'),
    }))
    .sort((a, b) => b.amount - a.amount);

  const activeDonutData = donutMode === 'expense' ? expenseCategories : incomeCategories;
  const activeDonutTotal = donutMode === 'expense' ? report.totalExpense : report.totalIncome;

  // Prepare data for Bar Chart: comparison of Income vs Expense by top categories
  // Combine all categories that appear in either income or expense
  const allCategories = new Set<string>([...expenseMap.keys(), ...incomeMap.keys()]);
  const barChartData = Array.from(allCategories)
    .map((cat) => {
      const inc = incomeMap.get(cat)?.amount || 0;
      const exp = expenseMap.get(cat)?.amount || 0;
      return {
        category: cat,
        Income: Number(inc.toFixed(2)),
        Expense: Number(exp.toFixed(2)),
        Total: inc + exp,
      };
    })
    .sort((a, b) => b.Total - a.Total)
    .slice(0, 8); // top 8 categories

  // Custom Tooltip for Donut Chart
  const renderDonutTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data: CategorySummary = payload[0].payload;
      return (
        <div className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 shadow-lg text-xs">
          <div className="flex items-center space-x-2 font-semibold text-slate-800 mb-1">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: data.color }}
            />
            <span>{data.category}</span>
          </div>
          <div className="text-slate-600">
            Amount: <span className="font-bold text-slate-900">{formatCurrency(data.amount, report.currency)}</span>
          </div>
          <div className="text-slate-500 mt-0.5">
            Share: <span className="font-semibold text-slate-700">{data.percentage}%</span> • {data.count} tx
          </div>
        </div>
      );
    }
    return null;
  };

  // Custom Tooltip for Bar Chart
  const renderBarTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 shadow-lg text-xs">
          <div className="font-bold text-slate-900 mb-1.5 border-b border-slate-100 pb-1">
            {label}
          </div>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center justify-between gap-4 py-0.5">
              <span className="flex items-center gap-1.5 font-medium" style={{ color: entry.color }}>
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                {entry.name}:
              </span>
              <span className="font-bold text-slate-900">
                {formatCurrency(entry.value, report.currency)}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* ===================== LEFT: DONUT CHART WITH CATEGORY ===================== */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <PieIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Category Distribution
              </h3>
              <p className="text-xs text-slate-500">
                Donut breakdown by category
              </p>
            </div>
          </div>

          {/* Toggle buttons for Expense / Income donut */}
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setDonutMode('expense')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors flex items-center gap-1 ${
                donutMode === 'expense'
                  ? 'bg-white text-rose-600 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <TrendingDown className="w-3 h-3" />
              <span>Expenses</span>
            </button>
            <button
              type="button"
              onClick={() => setDonutMode('income')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors flex items-center gap-1 ${
                donutMode === 'income'
                  ? 'bg-white text-emerald-600 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <TrendingUp className="w-3 h-3" />
              <span>Income</span>
            </button>
          </div>
        </div>

        {/* Donut Chart Canvas */}
        <div className="h-[280px] w-full relative">
          {activeDonutData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={activeDonutData}
                  dataKey="amount"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={3}
                >
                  {activeDonutData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.color}
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip content={renderDonutTooltip} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs">
              <span>No {donutMode} transactions in this statement</span>
            </div>
          )}

          {/* Center Label inside Donut */}
          {activeDonutData.length > 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                Total {donutMode}
              </span>
              <span className="text-base font-bold text-slate-900">
                {formatCurrency(activeDonutTotal, report.currency)}
              </span>
            </div>
          )}
        </div>

        {/* Legend Slices List */}
        <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 max-h-40 overflow-y-auto pr-1">
          {activeDonutData.map((item) => (
            <div
              key={item.category}
              className="flex items-center justify-between text-xs py-1 px-2 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center space-x-2.5 truncate">
                <span
                  className="w-3 h-3 rounded-md shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="font-medium text-slate-700 truncate">
                  {item.category}
                </span>
              </div>
              <div className="flex items-center space-x-3 shrink-0">
                <span className="font-semibold text-slate-900">
                  {formatCurrency(item.amount, report.currency)}
                </span>
                <span className="text-slate-400 font-mono w-8 text-right">
                  {item.percentage}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ===================== RIGHT: BAR CHART WITH CATEGORY ===================== */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
              <BarChart2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Income vs. Expense by Category
              </h3>
              <p className="text-xs text-slate-500">
                Comparative bar chart across top categories
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-3 text-xs">
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
              <span className="text-slate-600 font-medium">Income</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
              <span className="text-slate-600 font-medium">Expense</span>
            </div>
          </div>
        </div>

        {/* Bar Chart Canvas */}
        <div className="h-[360px] w-full mt-2">
          {barChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={barChartData}
                margin={{ top: 10, right: 10, left: 10, bottom: 40 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="category"
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                  angle={-25}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickFormatter={(val) => `$${val > 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                />
                <Tooltip content={renderBarTooltip} />
                <Bar
                  dataKey="Income"
                  name="Income"
                  fill="#10b981"
                  radius={[4, 4, 0, 0]}
                  barSize={20}
                />
                <Bar
                  dataKey="Expense"
                  name="Expense"
                  fill="#ef4444"
                  radius={[4, 4, 0, 0]}
                  barSize={20}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-400 text-xs">
              No category transaction data available
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
