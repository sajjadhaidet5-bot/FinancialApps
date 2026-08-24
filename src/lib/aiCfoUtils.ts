import { StatementReport, AICfoBriefing, AICfoInsight } from '../types';
import { formatCurrency } from './utils';

/**
 * Computes an Executive AI CFO Briefing from a bank statement report.
 * Evaluates cashflow health, runway, burn rate, savings rate, and strategic risks/opportunities.
 */
export function generateAICfoBriefing(report: StatementReport): AICfoBriefing {
  const { totalIncome, totalExpense, endingBalance, transactions } = report;

  // Monthly Burn Rate (assuming statement covers a standard monthly period)
  const burnRateMonthly = totalExpense;

  // Savings Rate
  const savingsAmount = totalIncome - totalExpense;
  const savingsRate =
    totalIncome > 0 ? Math.round((savingsAmount / totalIncome) * 100) : totalExpense === 0 ? 100 : -10;

  // Runway in months based on ending balance and burn rate
  let runwayMonths: number | 'Infinite' = 'Infinite';
  if (burnRateMonthly > 0) {
    const calcRunway = Number((endingBalance / burnRateMonthly).toFixed(1));
    runwayMonths = calcRunway > 99 ? 'Infinite' : calcRunway;
  }

  // Find Top Expense Category
  const categorySpend: Record<string, number> = {};
  transactions.forEach((tx) => {
    if (tx.type === 'expense') {
      categorySpend[tx.category] = (categorySpend[tx.category] || 0) + tx.amount;
    }
  });

  let topExpenseCategory = 'General Expense';
  let topExpenseAmount = 0;
  Object.entries(categorySpend).forEach(([cat, amount]) => {
    if (amount > topExpenseAmount) {
      topExpenseAmount = amount;
      topExpenseCategory = cat;
    }
  });

  // Calculate Health Score (0 to 100)
  let healthScore = 70;
  if (savingsRate >= 25) healthScore += 18;
  else if (savingsRate >= 10) healthScore += 10;
  else if (savingsRate < 0) healthScore -= 25;

  if (typeof runwayMonths === 'number') {
    if (runwayMonths >= 6) healthScore += 12;
    else if (runwayMonths >= 3) healthScore += 5;
    else if (runwayMonths < 1.5) healthScore -= 20;
  } else {
    healthScore += 12;
  }

  // Cap score between 10 and 98
  healthScore = Math.max(10, Math.min(98, healthScore));

  // Generate actionable AI CFO Insights
  const insights: AICfoInsight[] = [];

  // 1. Savings & Cashflow Insight
  if (savingsRate >= 20) {
    insights.push({
      id: 'cfo-1',
      category: 'Cashflow Optimization',
      title: 'Strong Positive Operating Cashflow',
      summary: `You generated a net positive surplus of ${formatCurrency(
        savingsAmount,
        report.currency
      )} this period (${savingsRate}% savings rate).`,
      severity: 'positive',
      actionableRecommendation:
        'Consider sweeping 50% of the cash surplus into a high-yield treasury or short-term yield account to optimize capital efficiency.',
      metricLabel: 'Savings Margin',
      metricValue: `${savingsRate}%`,
    });
  } else if (savingsRate < 0) {
    insights.push({
      id: 'cfo-1-warn',
      category: 'Cashflow Alert',
      title: 'Negative Operating Cashflow',
      summary: `Expenses exceeded incoming receipts by ${formatCurrency(
        Math.abs(savingsAmount),
        report.currency
      )} during this statement period.`,
      severity: 'critical',
      actionableRecommendation:
        'Conduct an immediate review of non-essential discretionary vendor spend and delay planned capital expenditures until monthly cashflow stabilizes.',
      metricLabel: 'Net Deficit',
      metricValue: formatCurrency(Math.abs(savingsAmount), report.currency),
    });
  } else {
    insights.push({
      id: 'cfo-1-neutral',
      category: 'Cashflow Balance',
      title: 'Stable Operating Cashflow',
      summary: `Your cash inflow is slightly ahead of burn by ${formatCurrency(
        savingsAmount,
        report.currency
      )}, reflecting a modest ${savingsRate}% buffer.`,
      severity: 'info',
      actionableRecommendation:
        'Review top expense drivers to identify 5–10% efficiency gains that can strengthen operating margin.',
      metricLabel: 'Net Margin',
      metricValue: `${savingsRate}%`,
    });
  }

  // 2. Concentration & Category Risk
  if (topExpenseAmount > 0) {
    const topCategoryPercent =
      totalExpense > 0 ? Math.round((topExpenseAmount / totalExpense) * 100) : 0;
    const isHighConcentration = topCategoryPercent >= 40;

    insights.push({
      id: 'cfo-2',
      category: 'Expense Concentration',
      title: isHighConcentration
        ? `High Spend Concentration in ${topExpenseCategory}`
        : `Primary Outflow: ${topExpenseCategory}`,
      summary: `${topExpenseCategory} accounted for ${formatCurrency(
        topExpenseAmount,
        report.currency
      )} (${topCategoryPercent}% of total debits).`,
      severity: isHighConcentration ? 'warning' : 'info',
      actionableRecommendation: isHighConcentration
        ? `Benchmark vendors in ${topExpenseCategory} or negotiate annual enterprise contracts to lower recurring unit costs.`
        : `Track ${topExpenseCategory} month-over-month to ensure budget compliance.`,
      metricLabel: 'Category Share',
      metricValue: `${topCategoryPercent}%`,
    });
  }

  // 3. Runway & Liquidity Assessment
  const runwayDisplay =
    typeof runwayMonths === 'number' ? `${runwayMonths} Months` : 'Infinite Runway';
  if (typeof runwayMonths === 'number' && runwayMonths < 3) {
    insights.push({
      id: 'cfo-3',
      category: 'Liquidity Risk',
      title: 'Restricted Working Capital Runway',
      summary: `At the current monthly burn of ${formatCurrency(
        burnRateMonthly,
        report.currency
      )}, current liquid reserves provide ${runwayMonths} months of buffer.`,
      severity: 'warning',
      actionableRecommendation:
        'Ensure access to credit facilities or accelerate client receivable collections to maintain at least 4 months of operating liquidity.',
      metricLabel: 'Runway',
      metricValue: `${runwayMonths} mo`,
    });
  } else {
    insights.push({
      id: 'cfo-3-healthy',
      category: 'Liquidity Health',
      title: 'Robust Liquidity & Runway Buffer',
      summary: `With ${formatCurrency(
        endingBalance,
        report.currency
      )} in liquid ending balance and current burn rates, runway is ${runwayDisplay.toLowerCase()}.`,
      severity: 'positive',
      actionableRecommendation:
        'Liquid reserves are healthy. Ensure accounts are FDIC/SIPC insured across banking partners if balances exceed statutory limits.',
      metricLabel: 'Liquid Reserve',
      metricValue: formatCurrency(endingBalance, report.currency),
    });
  }

  // 4. Anomaly / High Ticket Transaction Check
  const highTicketTxs = transactions.filter(
    (tx) => tx.type === 'expense' && tx.amount > totalExpense * 0.25 && totalExpense > 0
  );
  if (highTicketTxs.length > 0) {
    const largestTx = highTicketTxs[0];
    insights.push({
      id: 'cfo-4',
      category: 'Large Outflows',
      title: 'High-Ticket Outflow Detected',
      summary: `A major transaction of ${formatCurrency(
        largestTx.amount,
        report.currency
      )} (${largestTx.description}) represents over 25% of period debits.`,
      severity: 'warning',
      actionableRecommendation:
        'Verify whether this is a one-time capital expense or recurring billing item, and amortize across quarterly budgets if applicable.',
      metricLabel: 'Largest Debit',
      metricValue: formatCurrency(largestTx.amount, report.currency),
    });
  }

  // Generate Summary Narrative
  const summaryNarrative = `Executive analysis of ${report.accountName} (${
    report.bankName
  }) for period ${report.statementPeriod} indicates a Financial Health Score of ${healthScore}/100. Total receipts reached ${formatCurrency(
    totalIncome,
    report.currency
  )} against debits of ${formatCurrency(
    totalExpense,
    report.currency
  )}, yielding a ${savingsRate}% net cashflow margin and ending liquid position of ${formatCurrency(
    endingBalance,
    report.currency
  )}.`;

  return {
    healthScore,
    runwayMonths,
    burnRateMonthly,
    savingsRate,
    topExpenseCategory,
    insights,
    summaryNarrative,
  };
}
