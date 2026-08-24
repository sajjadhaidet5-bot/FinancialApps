export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  date: string;
  description: string;
  particulars?: string;
  reference?: string;
  provider?: string;
  category: string;
  type: TransactionType;
  amount: number;
  balance?: number;
  notes?: string;
  source: 'pdf' | 'csv';
}

export interface StatementReport {
  id: string;
  filename: string;
  fileType: 'pdf' | 'csv';
  uploadDate: string;
  accountName: string;
  bankName: string;
  statementPeriod: string;
  currency: string;
  openingBalance: number;
  endingBalance: number;
  totalIncome: number;
  totalExpense: number;
  netChange: number;
  transactions: Transaction[];
}

export interface CategorySummary {
  category: string;
  type: TransactionType;
  amount: number;
  count: number;
  percentage: number;
  color: string;
}

export interface ChartDataPoint {
  name: string;
  income: number;
  expense: number;
  net: number;
}

export interface StatementFilterState {
  searchQuery: string;
  typeFilter: 'all' | 'income' | 'expense';
  categoryFilter: string;
  sortBy: 'date' | 'amount' | 'description' | 'category';
  sortOrder: 'asc' | 'desc';
}

export interface ParseResponse {
  success: boolean;
  report?: StatementReport;
  error?: string;
}

export interface BudgetGoal {
  category: string;
  limit: number;
  spent: number;
  percentage: number;
  status: 'safe' | 'warning' | 'exceeded';
}

export interface RecurringPayment {
  id: string;
  merchant: string;
  category: string;
  amount: number;
  type: TransactionType;
  frequency: 'Monthly' | 'Quarterly' | 'Weekly' | 'Annual' | 'Variable Repeating';
  occurrenceCount: number;
  lastChargedDate: string;
  annualizedImpact: number;
  status: 'active' | 'review';
}

export interface AICfoInsight {
  id: string;
  category: string;
  title: string;
  summary: string;
  severity: 'positive' | 'warning' | 'critical' | 'info';
  actionableRecommendation?: string;
  metricLabel?: string;
  metricValue?: string;
}

export interface AICfoBriefing {
  healthScore: number; // 0 to 100
  runwayMonths: number | 'Infinite';
  burnRateMonthly: number;
  savingsRate: number; // percentage
  topExpenseCategory: string;
  insights: AICfoInsight[];
  summaryNarrative: string;
}

export type RuleMatchField = 'any' | 'description' | 'particulars' | 'reference' | 'provider';
export type RuleMatchType = 'contains' | 'exact' | 'starts_with' | 'ends_with' | 'regex';

export interface CategoryRule {
  id: string;
  name: string;
  pattern: string;
  matchField: RuleMatchField;
  matchType: RuleMatchType;
  caseSensitive?: boolean;
  targetCategory: string;
  type: 'all' | 'income' | 'expense';
  enabled: boolean;
  color?: string;
  priority: number;
  createdAt: string;
}
