import { CategoryRule, RuleMatchField, RuleMatchType, StatementReport, Transaction, TransactionType } from '../types';

export const CATEGORY_RULES_STORAGE_KEY = 'bank_statement_category_rules_v1';

export const DEFAULT_CATEGORY_RULES: CategoryRule[] = [
  {
    id: 'rule-kling-ai',
    name: 'Kling AI Subscription & POS',
    pattern: 'kling',
    matchField: 'any',
    matchType: 'contains',
    caseSensitive: false,
    targetCategory: 'POS Purchase Kling AI',
    type: 'all',
    enabled: true,
    color: '#8b5cf6', // Violet
    priority: 1,
    createdAt: '2025-01-01T00:00:00.000Z',
  },
  {
    id: 'rule-shopify-pos',
    name: 'Shopify E-commerce & POS Checkout',
    pattern: 'shopify',
    matchField: 'any',
    matchType: 'contains',
    caseSensitive: false,
    targetCategory: 'POS Payment Shopify',
    type: 'all',
    enabled: true,
    color: '#10b981', // Emerald
    priority: 2,
    createdAt: '2025-01-01T00:00:00.000Z',
  },
  {
    id: 'rule-bachat-mall',
    name: 'Bachat Mall POS Purchases',
    pattern: 'bachat',
    matchField: 'any',
    matchType: 'contains',
    caseSensitive: false,
    targetCategory: 'POS Payment Bachat Mall',
    type: 'all',
    enabled: true,
    color: '#f59e0b', // Amber
    priority: 3,
    createdAt: '2025-01-01T00:00:00.000Z',
  },
  {
    id: 'rule-mehak-khan',
    name: 'Mehak Ali Khan Transfers',
    pattern: 'mehak',
    matchField: 'any',
    matchType: 'contains',
    caseSensitive: false,
    targetCategory: 'Transfer Mehak Ali Khan',
    type: 'all',
    enabled: true,
    color: '#ec4899', // Pink
    priority: 4,
    createdAt: '2025-01-01T00:00:00.000Z',
  },
  {
    id: 'rule-jazzcash-sub',
    name: 'JazzCash Wallet & Subscriptions',
    pattern: 'jaz cash|jazzcash|jazz cash|jazcash',
    matchField: 'any',
    matchType: 'regex',
    caseSensitive: false,
    targetCategory: 'Subscription JazzCash',
    type: 'all',
    enabled: true,
    color: '#06b6d4', // Cyan
    priority: 5,
    createdAt: '2025-01-01T00:00:00.000Z',
  },
  {
    id: 'rule-jsbl-in',
    name: 'JSBL Bank Inward Transfers',
    pattern: 'jsbl',
    matchField: 'any',
    matchType: 'contains',
    caseSensitive: false,
    targetCategory: 'Transfer In JSBL',
    type: 'income',
    enabled: true,
    color: '#3b82f6', // Blue
    priority: 6,
    createdAt: '2025-01-01T00:00:00.000Z',
  },
  {
    id: 'rule-jsbl-out',
    name: 'JSBL Bank Outward Transfers',
    pattern: 'jsbl',
    matchField: 'any',
    matchType: 'contains',
    caseSensitive: false,
    targetCategory: 'Transfer Out JSBL',
    type: 'expense',
    enabled: true,
    color: '#6366f1', // Indigo
    priority: 7,
    createdAt: '2025-01-01T00:00:00.000Z',
  },
  {
    id: 'rule-groceries',
    name: 'Supermarket & Groceries',
    pattern: 'grocery|supermarket|whole foods|trader|kroger|mart',
    matchField: 'any',
    matchType: 'regex',
    caseSensitive: false,
    targetCategory: 'Groceries & Supermarket',
    type: 'expense',
    enabled: true,
    color: '#14b8a6', // Teal
    priority: 8,
    createdAt: '2025-01-01T00:00:00.000Z',
  },
  {
    id: 'rule-housing-rent',
    name: 'Apartment Rent & Housing',
    pattern: 'rent|mortgage|apartment|housing|wework',
    matchField: 'any',
    matchType: 'regex',
    caseSensitive: false,
    targetCategory: 'Housing & Rent',
    type: 'expense',
    enabled: true,
    color: '#f97316', // Orange
    priority: 9,
    createdAt: '2025-01-01T00:00:00.000Z',
  },
  {
    id: 'rule-dining',
    name: 'Restaurants & Coffee Shops',
    pattern: 'restaurant|cafe|coffee|dining|starbucks|sweetgreen|carbone',
    matchField: 'any',
    matchType: 'regex',
    caseSensitive: false,
    targetCategory: 'Dining & Restaurants',
    type: 'expense',
    enabled: true,
    color: '#e11d48', // Rose
    priority: 10,
    createdAt: '2025-01-01T00:00:00.000Z',
  },
  {
    id: 'rule-utilities-cloud',
    name: 'Utilities & Cloud Infrastructure',
    pattern: 'electric|con edison|water|gas|utility|aws|cloud',
    matchField: 'any',
    matchType: 'regex',
    caseSensitive: false,
    targetCategory: 'Utilities & Bills',
    type: 'expense',
    enabled: true,
    color: '#64748b', // Slate
    priority: 11,
    createdAt: '2025-01-01T00:00:00.000Z',
  },
  {
    id: 'rule-payroll-salary',
    name: 'Salary & Direct Payroll Deposit',
    pattern: 'salary|payroll|direct dep|employer',
    matchField: 'any',
    matchType: 'regex',
    caseSensitive: false,
    targetCategory: 'Salary & Payroll',
    type: 'income',
    enabled: true,
    color: '#22c55e', // Green
    priority: 12,
    createdAt: '2025-01-01T00:00:00.000Z',
  },
];

/**
 * Retrieve saved category rules from localStorage or default seed.
 */
export function getSavedCategoryRules(): CategoryRule[] {
  try {
    const raw = localStorage.getItem(CATEGORY_RULES_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(CATEGORY_RULES_STORAGE_KEY, JSON.stringify(DEFAULT_CATEGORY_RULES));
      return DEFAULT_CATEGORY_RULES;
    }
    const parsed: CategoryRule[] = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_CATEGORY_RULES;
    }
    return parsed.sort((a, b) => a.priority - b.priority);
  } catch (err) {
    console.error('Failed to load category rules from localStorage:', err);
    return DEFAULT_CATEGORY_RULES;
  }
}

/**
 * Save complete category rules list to localStorage.
 */
export function saveCategoryRulesToStorage(rules: CategoryRule[]): CategoryRule[] {
  try {
    const sorted = [...rules].sort((a, b) => a.priority - b.priority);
    localStorage.setItem(CATEGORY_RULES_STORAGE_KEY, JSON.stringify(sorted));
    return sorted;
  } catch (err) {
    console.error('Failed to save category rules:', err);
    return rules;
  }
}

/**
 * Add or update an individual category rule.
 */
export function saveCategoryRule(rule: CategoryRule): CategoryRule[] {
  const current = getSavedCategoryRules();
  const index = current.findIndex((r) => r.id === rule.id);
  let updated: CategoryRule[];
  if (index >= 0) {
    updated = current.map((r) => (r.id === rule.id ? rule : r));
  } else {
    // Determine priority
    const maxPriority = current.reduce((max, r) => Math.max(max, r.priority || 0), 0);
    const newRuleWithPriority = {
      ...rule,
      priority: rule.priority || maxPriority + 1,
    };
    updated = [newRuleWithPriority, ...current];
  }
  return saveCategoryRulesToStorage(updated);
}

/**
 * Delete a category rule by ID.
 */
export function deleteCategoryRule(id: string): CategoryRule[] {
  const current = getSavedCategoryRules();
  const updated = current.filter((r) => r.id !== id);
  return saveCategoryRulesToStorage(updated);
}

/**
 * Toggle enable/disable status for a category rule.
 */
export function toggleCategoryRule(id: string, enabled: boolean): CategoryRule[] {
  const current = getSavedCategoryRules();
  const updated = current.map((r) => (r.id === id ? { ...r, enabled } : r));
  return saveCategoryRulesToStorage(updated);
}

/**
 * Reset category rules back to original system defaults.
 */
export function resetCategoryRulesToDefault(): CategoryRule[] {
  try {
    localStorage.setItem(CATEGORY_RULES_STORAGE_KEY, JSON.stringify(DEFAULT_CATEGORY_RULES));
  } catch (err) {
    console.error('Failed to reset category rules:', err);
  }
  return DEFAULT_CATEGORY_RULES;
}

/**
 * Check if a single string matches a pattern according to matchType.
 */
export function checkPatternMatch(
  text: string,
  pattern: string,
  matchType: RuleMatchType,
  caseSensitive = false
): boolean {
  if (!text || !pattern) return false;

  const targetText = caseSensitive ? text : text.toLowerCase();
  const targetPattern = caseSensitive ? pattern : pattern.toLowerCase();

  switch (matchType) {
    case 'contains':
      return targetText.includes(targetPattern);
    case 'exact':
      return targetText.trim() === targetPattern.trim();
    case 'starts_with':
      return targetText.trim().startsWith(targetPattern.trim());
    case 'ends_with':
      return targetText.trim().endsWith(targetPattern.trim());
    case 'regex':
      try {
        const regex = new RegExp(pattern, caseSensitive ? '' : 'i');
        return regex.test(text);
      } catch (err) {
        console.warn('Invalid regex pattern:', pattern, err);
        return false;
      }
    default:
      return targetText.includes(targetPattern);
  }
}

/**
 * Test a rule against a transaction or transaction candidate.
 */
export function matchesCategoryRule(
  tx: Partial<Transaction>,
  rule: CategoryRule
): boolean {
  if (!rule.enabled) return false;

  // 1. Transaction Type Check
  if (rule.type !== 'all' && tx.type && tx.type !== rule.type) {
    return false;
  }

  // 2. Resolve field to test
  let textToTest = '';
  switch (rule.matchField) {
    case 'description':
      textToTest = tx.description || '';
      break;
    case 'particulars':
      textToTest = tx.particulars || '';
      break;
    case 'reference':
      textToTest = tx.reference || '';
      break;
    case 'provider':
      textToTest = tx.provider || '';
      break;
    case 'any':
    default:
      textToTest = [
        tx.description || '',
        tx.particulars || '',
        tx.reference || '',
        tx.provider || '',
      ]
        .filter(Boolean)
        .join(' ');
      break;
  }

  return checkPatternMatch(
    textToTest,
    rule.pattern,
    rule.matchType,
    rule.caseSensitive ?? false
  );
}

/**
 * Evaluate all enabled rules against a transaction and return the first matching rule and assigned category.
 */
export function evaluateTransactionCategory(
  tx: Partial<Transaction>,
  rules?: CategoryRule[]
): { category: string; matchedRule?: CategoryRule } {
  const activeRules = (rules || getSavedCategoryRules()).filter((r) => r.enabled);

  for (const rule of activeRules) {
    if (matchesCategoryRule(tx, rule)) {
      return {
        category: rule.targetCategory,
        matchedRule: rule,
      };
    }
  }

  return {
    category: tx.category || 'Uncategorized',
  };
}

/**
 * Apply all active category rules to every transaction within a StatementReport.
 */
export function applyCategoryRulesToReport(
  report: StatementReport,
  rules?: CategoryRule[]
): StatementReport {
  const activeRules = (rules || getSavedCategoryRules()).filter((r) => r.enabled);
  if (activeRules.length === 0) return report;

  const updatedTransactions = report.transactions.map((tx) => {
    const evalResult = evaluateTransactionCategory(tx, activeRules);
    if (evalResult.matchedRule) {
      return {
        ...tx,
        category: evalResult.category,
      };
    }
    return tx;
  });

  return {
    ...report,
    transactions: updatedTransactions,
  };
}

/**
 * Count matching transactions in a given report for each rule.
 */
export function calculateRuleMatchCounts(
  rules: CategoryRule[],
  transactions: Transaction[]
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const rule of rules) {
    counts[rule.id] = 0;
  }

  for (const tx of transactions) {
    for (const rule of rules) {
      if (matchesCategoryRule(tx, rule)) {
        counts[rule.id] = (counts[rule.id] || 0) + 1;
        break; // Count top matching rule
      }
    }
  }

  return counts;
}
