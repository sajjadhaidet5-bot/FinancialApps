import { StatementReport, RecurringPayment } from '../types';

/**
 * Keywords and category matches commonly associated with recurring subscriptions or regular bills.
 */
const RECURRING_KEYWORDS = [
  'netflix',
  'spotify',
  'adobe',
  'aws',
  'amazon web services',
  'google cloud',
  'github',
  'zoom',
  'slack',
  'notion',
  'figma',
  'microsoft',
  'apple',
  'hulu',
  'disney',
  'insurance',
  'rent',
  'mortgage',
  'utility',
  'electric',
  'water',
  'internet',
  'verizon',
  't-mobile',
  'att',
  'gym',
  'fitness',
  'membership',
  'saas',
  'cloud',
  'hosting',
  'salesforce',
];

/**
 * Analyzes transactions from a statement report to detect recurring subscriptions and bills.
 */
export function detectRecurringPayments(report: StatementReport): RecurringPayment[] {
  const { transactions } = report;
  const recurringMap = new Map<string, RecurringPayment>();

  transactions.forEach((tx) => {
    if (tx.type !== 'expense') return;

    const descLower = tx.description.toLowerCase();
    const catLower = tx.category.toLowerCase();

    // Determine if it matches common subscription/bill keywords or categories
    const isKeywordMatch = RECURRING_KEYWORDS.some((kw) => descLower.includes(kw));
    const isCategoryMatch =
      catLower.includes('subscription') ||
      catLower.includes('utility') ||
      catLower.includes('utilities') ||
      catLower.includes('rent') ||
      catLower.includes('insurance') ||
      catLower.includes('software');

    // Also check if multiple transactions have similar description or exact amount
    if (isKeywordMatch || isCategoryMatch) {
      // Normalize merchant name
      let merchantName = tx.description
        .replace(/\b(inc|llc|corp|ltd|co|com|card|visa|mc|pos|auth|recurring|autopay)\b/gi, '')
        .replace(/[0-9*#]/g, '')
        .trim();

      if (!merchantName || merchantName.length < 3) {
        merchantName = tx.description.split(' ')[0] || tx.description;
      }

      const key = `${merchantName.toLowerCase()}_${tx.amount}`;
      const existing = recurringMap.get(key);

      if (existing) {
        existing.occurrenceCount += 1;
        if (new Date(tx.date) > new Date(existing.lastChargedDate)) {
          existing.lastChargedDate = tx.date;
        }
      } else {
        // Estimate frequency based on amount or description
        let frequency: RecurringPayment['frequency'] = 'Monthly';
        if (descLower.includes('annual') || descLower.includes('yearly') || tx.amount > 500) {
          frequency = 'Annual';
        } else if (descLower.includes('weekly')) {
          frequency = 'Weekly';
        }

        const annualizedImpact =
          frequency === 'Annual'
            ? tx.amount
            : frequency === 'Weekly'
            ? tx.amount * 52
            : tx.amount * 12;

        recurringMap.set(key, {
          id: `rec-${Math.random().toString(36).substring(2, 9)}`,
          merchant: merchantName.charAt(0).toUpperCase() + merchantName.slice(1),
          category: tx.category,
          amount: tx.amount,
          type: tx.type,
          frequency,
          occurrenceCount: 1,
          lastChargedDate: tx.date,
          annualizedImpact,
          status: tx.amount > 250 ? 'review' : 'active',
        });
      }
    }
  });

  // Sort by highest annualized impact
  return Array.from(recurringMap.values()).sort(
    (a, b) => b.annualizedImpact - a.annualizedImpact
  );
}
