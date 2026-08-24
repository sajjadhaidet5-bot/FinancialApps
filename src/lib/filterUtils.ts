import { StatementReport, Transaction } from '../types';

export type DateRangePreset = 'all' | 'last30' | 'last90' | 'q1' | 'q2' | 'q3' | 'q4' | 'custom';

export interface DateFilterConfig {
  preset: DateRangePreset;
  startDate?: string;
  endDate?: string;
}

/**
 * Filters a StatementReport by a given date filter configuration,
 * recalculating income, expense, ending balance, and transaction list.
 */
export function filterReportByDate(
  report: StatementReport,
  config: DateFilterConfig
): StatementReport {
  if (config.preset === 'all' && !config.startDate && !config.endDate) {
    return report;
  }

  const filteredTransactions = report.transactions.filter((tx) => {
    const txDate = new Date(tx.date).getTime();
    if (isNaN(txDate)) return true; // keep invalid dates

    if (config.preset === 'last30') {
      const now = Date.now();
      const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
      return txDate >= now - thirtyDaysMs;
    }

    if (config.preset === 'last90') {
      const now = Date.now();
      const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;
      return txDate >= now - ninetyDaysMs;
    }

    if (config.preset.startsWith('q')) {
      const dateObj = new Date(tx.date);
      const month = dateObj.getMonth(); // 0 to 11
      if (config.preset === 'q1') return month >= 0 && month <= 2;
      if (config.preset === 'q2') return month >= 3 && month <= 5;
      if (config.preset === 'q3') return month >= 6 && month <= 8;
      if (config.preset === 'q4') return month >= 9 && month <= 11;
    }

    if (config.preset === 'custom') {
      let valid = true;
      if (config.startDate) {
        const start = new Date(config.startDate).getTime();
        if (!isNaN(start) && txDate < start) valid = false;
      }
      if (config.endDate) {
        const end = new Date(config.endDate).getTime();
        // Include the end of the day
        if (!isNaN(end) && txDate > end + 86400000 - 1) valid = false;
      }
      return valid;
    }

    return true;
  });

  // Re-calculate financial totals for the filtered subset
  let income = 0;
  let expense = 0;
  filteredTransactions.forEach((tx) => {
    if (tx.type === 'income') {
      income += tx.amount;
    } else {
      expense += tx.amount;
    }
  });

  const opening = report.openingBalance;
  const ending = opening + income - expense;

  return {
    ...report,
    totalIncome: income,
    totalExpense: expense,
    endingBalance: ending,
    transactions: filteredTransactions,
  };
}

export interface ComparisonDelta {
  openingBalanceDelta: number;
  totalIncomeDelta: number;
  totalExpenseDelta: number;
  endingBalanceDelta: number;
  netCashflowDelta: number;
  categoryDeltas: {
    category: string;
    reportAAmount: number;
    reportBAmount: number;
    delta: number;
    percentChange: number;
  }[];
}

/**
 * Compares Report A (Base/Current) against Report B (Benchmark/Previous),
 * returning absolute dollar deltas and percentage variances.
 */
export function compareReports(
  reportA: StatementReport,
  reportB: StatementReport
): ComparisonDelta {
  const openingBalanceDelta = reportA.openingBalance - reportB.openingBalance;
  const totalIncomeDelta = reportA.totalIncome - reportB.totalIncome;
  const totalExpenseDelta = reportA.totalExpense - reportB.totalExpense;
  const endingBalanceDelta = reportA.endingBalance - reportB.endingBalance;

  const netCashflowA = reportA.totalIncome - reportA.totalExpense;
  const netCashflowB = reportB.totalIncome - reportB.totalExpense;
  const netCashflowDelta = netCashflowA - netCashflowB;

  // Aggregate categories
  const catMapA: Record<string, number> = {};
  const catMapB: Record<string, number> = {};

  reportA.transactions.forEach((tx) => {
    if (tx.type === 'expense') {
      catMapA[tx.category] = (catMapA[tx.category] || 0) + tx.amount;
    }
  });

  reportB.transactions.forEach((tx) => {
    if (tx.type === 'expense') {
      catMapB[tx.category] = (catMapB[tx.category] || 0) + tx.amount;
    }
  });

  const allCategories = new Set([...Object.keys(catMapA), ...Object.keys(catMapB)]);
  const categoryDeltas = Array.from(allCategories).map((cat) => {
    const amountA = catMapA[cat] || 0;
    const amountB = catMapB[cat] || 0;
    const delta = amountA - amountB;
    const percentChange =
      amountB > 0 ? Math.round((delta / amountB) * 100) : amountA > 0 ? 100 : 0;

    return {
      category: cat,
      reportAAmount: amountA,
      reportBAmount: amountB,
      delta,
      percentChange,
    };
  });

  // Sort largest absolute delta first
  categoryDeltas.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

  return {
    openingBalanceDelta,
    totalIncomeDelta,
    totalExpenseDelta,
    endingBalanceDelta,
    netCashflowDelta,
    categoryDeltas,
  };
}
