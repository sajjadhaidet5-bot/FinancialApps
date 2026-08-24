import React, { useMemo } from 'react';
import { StatementReport, RecurringPayment } from '../types';
import { detectRecurringPayments } from '../lib/recurringUtils';
import { formatCurrency, formatDate } from '../lib/utils';
import {
  RefreshCw,
  Calendar,
  Tag,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  Briefcase,
  Flame,
} from 'lucide-react';

interface RecurringSectionProps {
  report: StatementReport;
}

export const RecurringSection: React.FC<RecurringSectionProps> = ({ report }) => {
  const recurringItems = useMemo(() => {
    return detectRecurringPayments(report);
  }, [report]);

  const { totalAnnualized, totalMonthlyEst, reviewCount } = useMemo(() => {
    let annual = 0;
    let review = 0;
    recurringItems.forEach((r) => {
      annual += r.annualizedImpact;
      if (r.status === 'review') review += 1;
    });
    return {
      totalAnnualized: annual,
      totalMonthlyEst: Math.round(annual / 12),
      reviewCount: review,
    };
  }, [recurringItems]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Recurring KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Detected Subscriptions & Bills
              </p>
              <RefreshCw className="w-4 h-4 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              {recurringItems.length} Active Items
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-2 font-medium">
            Software, utilities, rent & insurance detected
          </p>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Annual Subscription Run-Rate
              </p>
              <Flame className="w-4 h-4 text-rose-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              {formatCurrency(totalAnnualized, report.currency)}
              <span className="text-xs font-normal text-slate-400 ml-1">/yr</span>
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-2 font-medium">
            Est. {formatCurrency(totalMonthlyEst, report.currency)} / month recurring burn
          </p>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                High-Ticket Subscriptions
              </p>
              <Briefcase className="w-4 h-4 text-amber-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              {reviewCount === 0 ? 'All Standard' : `${reviewCount} For Audit`}
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-2 font-medium">
            {reviewCount === 0
              ? 'No unusual large subscriptions'
              : 'Items exceeding $250 / charge flagged for review'}
          </p>
        </div>
      </div>

      {/* Recurring Payments Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-slate-50/50">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              Detected Recurring Subscriptions & Fixed Outflows
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-200/80 text-slate-700">
                {recurringItems.length} items
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Automated AI frequency estimation and annualized cost projections
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-5">Merchant / Vendor</th>
                <th className="py-3 px-5">Category</th>
                <th className="py-3 px-5">Billing Frequency</th>
                <th className="py-3 px-5">Last Charged Date</th>
                <th className="py-3 px-5 text-right">Charge Amount</th>
                <th className="py-3 px-5 text-right">Annualized Impact</th>
                <th className="py-3 px-5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {recurringItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    <p className="text-sm font-medium">
                      No recurring subscriptions or utilities detected in this statement period.
                    </p>
                  </td>
                </tr>
              ) : (
                recurringItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-slate-900">{item.merchant}</div>
                      <div className="text-[11px] text-slate-400">
                        Observed {item.occurrenceCount} time(s)
                      </div>
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                        <Tag className="w-3 h-3 text-slate-400" />
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                        <RefreshCw className="w-3 h-3 text-blue-600" />
                        {item.frequency}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {formatDate(item.lastChargedDate)}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                      {formatCurrency(item.amount, report.currency)}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono font-bold text-rose-600 whitespace-nowrap">
                      {formatCurrency(item.annualizedImpact, report.currency)}
                      <span className="text-[10px] text-slate-400 ml-0.5">/yr</span>
                    </td>
                    <td className="py-3.5 px-5 text-center whitespace-nowrap">
                      {item.status === 'review' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-200">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                          Review
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Active
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
