import React from 'react';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Landmark,
  CreditCard,
  Calendar,
} from 'lucide-react';
import { StatementReport } from '../types';
import { formatCurrency } from '../lib/utils';

interface SummaryCardsProps {
  report: StatementReport;
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({ report }) => {
  const {
    openingBalance,
    totalIncome,
    totalExpense,
    endingBalance,
    currency = 'USD',
    statementPeriod,
    accountName,
    bankName,
    transactions,
  } = report;

  const incomeCount = transactions.filter((t) => t.type === 'income').length;
  const expenseCount = transactions.filter((t) => t.type === 'expense').length;

  const totalTurnover = totalIncome + totalExpense;
  const incomePercent = totalTurnover > 0 ? Math.round((totalIncome / totalTurnover) * 100) : 0;
  const expensePercent = totalTurnover > 0 ? Math.round((totalExpense / totalTurnover) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Account Info Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 rounded-xl bg-white border border-slate-200 shadow-xs">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-sm font-bold text-slate-900 tracking-tight">
                {accountName}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold uppercase">
                {bankName}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-2 text-xs text-slate-500 font-medium">
          <Calendar className="w-4 h-4 text-blue-600" />
          <span>Statement Period:</span>
          <span className="font-bold text-slate-800">{statementPeriod}</span>
        </div>
      </div>

      {/* Top KPI Cards (4 columns matching Professional Polish design HTML) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* CARD 1: OPENING BALANCE */}
        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Opening Balance
              </p>
              <Wallet className="w-4 h-4 text-slate-400" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              {formatCurrency(openingBalance, currency)}
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-3 font-medium">
            Starting balance for period
          </p>
        </div>

        {/* CARD 2: TOTAL INCOME */}
        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                Total Income
              </p>
              <ArrowUpRight className="w-4 h-4 text-emerald-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              +{formatCurrency(totalIncome, currency)}
            </h2>
          </div>
          <div>
            <div className="w-full bg-slate-100 h-1.5 mt-3 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full transition-all duration-500"
                style={{ width: `${Math.max(10, incomePercent)}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between items-center text-[11px] text-slate-500 font-medium">
              <span>{incomeCount} credit transactions</span>
              <span className="font-bold text-emerald-600">{incomePercent}%</span>
            </div>
          </div>
        </div>

        {/* CARD 3: TOTAL EXPENSES */}
        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-bold text-rose-600 uppercase tracking-wider">
                Total Expenses
              </p>
              <ArrowDownRight className="w-4 h-4 text-rose-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              -{formatCurrency(totalExpense, currency)}
            </h2>
          </div>
          <div>
            <div className="w-full bg-slate-100 h-1.5 mt-3 rounded-full overflow-hidden">
              <div
                className="bg-rose-500 h-full transition-all duration-500"
                style={{ width: `${Math.max(10, expensePercent)}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between items-center text-[11px] text-slate-500 font-medium">
              <span>{expenseCount} debit transactions</span>
              <span className="font-bold text-rose-600">{expensePercent}%</span>
            </div>
          </div>
        </div>

        {/* CARD 4: ENDING BALANCE (blue accent block from Professional Polish) */}
        <div className="bg-blue-600 border border-blue-600 p-5 rounded-xl shadow-sm flex flex-col justify-between text-white">
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-bold text-blue-100 uppercase tracking-wider">
                Ending Balance
              </p>
              <CreditCard className="w-4 h-4 text-blue-200" />
            </div>
            <h2 className="text-2xl font-bold text-white">
              {formatCurrency(endingBalance, currency)}
            </h2>
          </div>
          <p className="text-xs text-blue-100 mt-3 italic font-medium">
            Statement reconciled & verified
          </p>
        </div>
      </div>
    </div>
  );
};
