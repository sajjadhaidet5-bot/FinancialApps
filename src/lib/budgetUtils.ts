import { StatementReport, BudgetGoal } from '../types';
import { getSavedBudgets } from './storage';

/**
 * Default monthly budget guidelines per category for standard corporate or personal accounts.
 */
const DEFAULT_CATEGORY_LIMITS: Record<string, number> = {
  'Software & Subscriptions': 800,
  'Cloud Infrastructure': 2500,
  'Payroll & Contractor': 15000,
  'Office Rent & Utilities': 3500,
  'Marketing & Ads': 5000,
  'Travel & Entertainment': 2000,
  'Legal & Accounting': 1800,
  'Equipment & Hardware': 3000,
  'Bank Fees & Interest': 200,
  'Meals & Entertainment': 800,
  'Utilities': 600,
  'Uncategorized': 500,
};

/**
 * Calculates budget goals for all expense categories in a Statement Report,
 * merging saved user limits from localStorage with smart defaults.
 */
export function calculateBudgetGoals(
  report: StatementReport,
  savedBudgets: Record<string, number> = getSavedBudgets()
): BudgetGoal[] {
  const categorySpendMap: Record<string, number> = {};

  report.transactions.forEach((tx) => {
    if (tx.type === 'expense') {
      categorySpendMap[tx.category] = (categorySpendMap[tx.category] || 0) + tx.amount;
    }
  });

  // Ensure every category present in transactions or saved limits is included
  const allCategories = new Set([
    ...Object.keys(categorySpendMap),
    ...Object.keys(savedBudgets),
  ]);

  const goals: BudgetGoal[] = [];

  allCategories.forEach((cat) => {
    const spent = categorySpendMap[cat] || 0;
    // Determine limit: saved limit -> default limit -> fallback (spent * 1.25 or $1,000)
    let limit = savedBudgets[cat];
    if (limit === undefined || limit === null || limit === 0) {
      limit = DEFAULT_CATEGORY_LIMITS[cat] || Math.max(1000, Math.ceil(spent * 1.2 / 100) * 100);
    }

    const percentage = limit > 0 ? Math.round((spent / limit) * 100) : 0;
    let status: BudgetGoal['status'] = 'safe';
    if (percentage >= 100) {
      status = 'exceeded';
    } else if (percentage >= 80) {
      status = 'warning';
    }

    goals.push({
      category: cat,
      limit,
      spent,
      percentage,
      status,
    });
  });

  // Sort: exceeded first, then warning, then highest spend
  return goals.sort((a, b) => {
    const statusScore = (s: BudgetGoal['status']) =>
      s === 'exceeded' ? 3 : s === 'warning' ? 2 : 1;
    const diff = statusScore(b.status) - statusScore(a.status);
    if (diff !== 0) return diff;
    return b.spent - a.spent;
  });
}
