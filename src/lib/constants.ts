import { TransactionType } from '../types';

export const CATEGORY_COLORS: Record<string, string> = {
  // Income categories (Greens, Teals, Blues)
  'Salary & Payroll': '#10b981',
  'Investments': '#059669',
  'Freelance & Consulting': '#0d9488',
  'Refunds & Cashbacks': '#14b8a6',
  'Transfers In': '#0284c7',
  'Other Income': '#3b82f6',

  // Expense categories (Warm / Vibrant colors)
  'Housing & Rent': '#ef4444',
  'Groceries & Supermarket': '#f97316',
  'Dining & Restaurants': '#f59e0b',
  'Utilities & Bills': '#8b5cf6',
  'Transportation & Fuel': '#06b6d4',
  'Shopping & Electronics': '#ec4899',
  'Healthcare & Medical': '#14b8a6',
  'Entertainment & Subscriptions': '#6366f1',
  'Insurance & Finance': '#64748b',
  'Transfers Out': '#a855f7',
  'Other Expense': '#94a3b8',
};

export const DEFAULT_INCOME_COLOR = '#10b981';
export const DEFAULT_EXPENSE_COLOR = '#ef4444';

export function getCategoryColor(category: string, type: TransactionType): string {
  if (CATEGORY_COLORS[category]) {
    return CATEGORY_COLORS[category];
  }
  // Deterministic color generation based on string hash
  let hash = 0;
  for (let i = 0; i < category.length; i++) {
    hash = category.charCodeAt(i) + ((hash << 5) - hash);
  }
  const incomeColors = ['#10b981', '#059669', '#0d9488', '#14b8a6', '#0284c7', '#3b82f6'];
  const expenseColors = [
    '#ef4444',
    '#f97316',
    '#f59e0b',
    '#8b5cf6',
    '#06b6d4',
    '#ec4899',
    '#6366f1',
    '#e11d48',
  ];
  const palette = type === 'income' ? incomeColors : expenseColors;
  return palette[Math.abs(hash) % palette.length];
}

export const STANDARD_INCOME_CATEGORIES = [
  'Salary & Payroll',
  'Investments',
  'Freelance & Consulting',
  'Refunds & Cashbacks',
  'Transfers In',
  'Other Income',
];

export const STANDARD_EXPENSE_CATEGORIES = [
  'Housing & Rent',
  'Groceries & Supermarket',
  'Dining & Restaurants',
  'Utilities & Bills',
  'Transportation & Fuel',
  'Shopping & Electronics',
  'Healthcare & Medical',
  'Entertainment & Subscriptions',
  'Insurance & Finance',
  'Transfers Out',
  'Other Expense',
];
