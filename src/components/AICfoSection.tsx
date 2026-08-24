import React from 'react';
import { StatementReport } from '../types';
import { generateAICfoBriefing } from '../lib/aiCfoUtils';
import { formatCurrency } from '../lib/utils';
import {
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  AlertCircle,
  TrendingUp,
  Flame,
  PiggyBank,
  Briefcase,
  ArrowRight,
  CheckCircle2,
  Info,
} from 'lucide-react';

interface AICfoSectionProps {
  report: StatementReport;
}

export const AICfoSection: React.FC<AICfoSectionProps> = ({ report }) => {
  const briefing = React.useMemo(() => generateAICfoBriefing(report), [report]);

  const getHealthScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    if (score >= 60) return 'text-blue-600 bg-blue-50 border-blue-200';
    if (score >= 40) return 'text-amber-600 bg-amber-50 border-amber-200';
    return 'text-rose-600 bg-rose-50 border-rose-200';
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'positive':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Positive
          </span>
        );
      case 'critical':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
            Action Required
          </span>
        );
      case 'warning':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Monitor
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
            <Info className="w-3.5 h-3.5 text-blue-600" />
            Insight
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top AI Virtual CFO Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 rounded-2xl p-6 text-white shadow-md border border-slate-800">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <span>AI Virtual CFO • Executive Intelligence</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Executive Financial Health & Risk Assessment
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {briefing.summaryNarrative}
            </p>
          </div>

          {/* Health Score Gauge Box */}
          <div className="flex items-center gap-4 bg-white/10 backdrop-blur-sm px-5 py-4 rounded-2xl border border-white/10">
            <div className="text-right">
              <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                CFO Health Index
              </span>
              <span className="text-3xl font-black text-white">
                {briefing.healthScore}
                <span className="text-base font-normal text-slate-400">/100</span>
              </span>
            </div>
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg border ${getHealthScoreColor(
                briefing.healthScore
              )}`}
            >
              {briefing.healthScore >= 75 ? (
                <ShieldCheck className="w-7 h-7" />
              ) : (
                <AlertTriangle className="w-7 h-7" />
              )}
            </div>
          </div>
        </div>

        {/* 4 Key Financial Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/10">
          <div className="bg-white/5 rounded-xl p-3.5 border border-white/10">
            <div className="flex items-center gap-2 text-xs font-bold text-blue-300 uppercase tracking-wider mb-1">
              <Flame className="w-4 h-4 text-blue-400" />
              <span>Monthly Burn Rate</span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-white">
              {formatCurrency(briefing.burnRateMonthly, report.currency)}
            </div>
            <span className="text-[11px] text-slate-400">Total outgoing cashflow</span>
          </div>

          <div className="bg-white/5 rounded-xl p-3.5 border border-white/10">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300 uppercase tracking-wider mb-1">
              <PiggyBank className="w-4 h-4 text-emerald-400" />
              <span>Savings Rate</span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-white">
              {briefing.savingsRate}%
            </div>
            <span className="text-[11px] text-slate-400">Net operating surplus</span>
          </div>

          <div className="bg-white/5 rounded-xl p-3.5 border border-white/10">
            <div className="flex items-center gap-2 text-xs font-bold text-purple-300 uppercase tracking-wider mb-1">
              <Briefcase className="w-4 h-4 text-purple-400" />
              <span>Cash Runway</span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-white">
              {typeof briefing.runwayMonths === 'number'
                ? `${briefing.runwayMonths} Months`
                : briefing.runwayMonths}
            </div>
            <span className="text-[11px] text-slate-400">At current monthly burn</span>
          </div>

          <div className="bg-white/5 rounded-xl p-3.5 border border-white/10">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300 uppercase tracking-wider mb-1">
              <TrendingUp className="w-4 h-4 text-amber-400" />
              <span>Primary Outflow</span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-white truncate">
              {briefing.topExpenseCategory}
            </div>
            <span className="text-[11px] text-slate-400">Largest debit category</span>
          </div>
        </div>
      </div>

      {/* AI CFO Insights Grid */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              Strategic AI CFO Insights & Actionable Guidance
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {briefing.insights.length} recommendations
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Automated financial diagnostics evaluated against working capital benchmarks
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {briefing.insights.map((insight) => (
            <div
              key={insight.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white p-5 transition-all shadow-2xs hover:shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {insight.category}
                  </span>
                  {getSeverityBadge(insight.severity)}
                </div>

                <h4 className="text-base font-bold text-slate-900 mb-1">
                  {insight.title}
                </h4>

                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  {insight.summary}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                {insight.actionableRecommendation ? (
                  <div className="text-xs font-medium text-slate-700 flex items-start gap-1.5 flex-1">
                    <ArrowRight className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                    <span>{insight.actionableRecommendation}</span>
                  </div>
                ) : null}

                {insight.metricLabel && insight.metricValue ? (
                  <div className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-right shrink-0">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">
                      {insight.metricLabel}
                    </span>
                    <span className="text-xs font-bold text-slate-900 font-mono">
                      {insight.metricValue}
                    </span>
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
