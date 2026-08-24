import { TransactionType } from '../types';
import { getSavedCategoryRules, evaluateTransactionCategory } from './categoryRules';

export function determineCategory(desc: string, amount: number, type: TransactionType): string {
  // 1. Evaluate custom user-defined category rules first!
  try {
    const customResult = evaluateTransactionCategory({
      description: desc,
      amount,
      type,
    });
    if (customResult.matchedRule) {
      return customResult.category;
    }
  } catch (err) {
    // Ignore storage/evaluation errors in fallback
  }

  const lower = desc.toLowerCase();

  // 2. High-Precision Specific Vendor / Merchant / Transfer Rules requested by user
  if (lower.includes('kling')) {
    return 'POS Purchase Kling AI';
  }
  if (lower.includes('shopify')) {
    return 'POS Payment Shopify';
  }
  if (lower.includes('bachat')) {
    return 'POS Payment Bachat Mall';
  }
  if (lower.includes('jaz cash') || lower.includes('jazzcash') || lower.includes('jazz cash') || lower.includes('jazcash')) {
    return 'Subscription JazzCash';
  }
  if (lower.includes('mehak')) {
    return 'Transfer Mehak Ali Khan';
  }
  if (lower.includes('jsbl')) {
    return type === 'income' ? 'Transfer In JSBL' : 'Transfer Out JSBL';
  }

  // 2. Income Specific Category Detection
  if (type === 'income') {
    if (lower.includes('payroll') || lower.includes('salary') || lower.includes('employer') || lower.includes('direct dep')) {
      return 'Salary & Payroll';
    }
    if (lower.includes('stripe') || lower.includes('client') || lower.includes('invoice') || lower.includes('consult')) {
      return 'Freelance & Consulting';
    }
    if (lower.includes('credit') || lower.includes('received from') || lower.includes('payout') || lower.includes('deposit from')) {
      return 'Credits & Inflows';
    }
    if (lower.includes('dividend') || lower.includes('interest') || lower.includes('vanguard') || lower.includes('fidelity')) {
      return 'Investments';
    }
    if (lower.includes('refund') || lower.includes('cashback') || lower.includes('rebate')) {
      return 'Refunds & Cashbacks';
    }
    if (lower.includes('pos sale') || lower.includes('pos payment') || lower.includes('pos') || lower.includes('square') || lower.includes('clover')) {
      return 'POS Sales & Merchant';
    }
    if (lower.includes('transfer') || lower.includes('zelle') || lower.includes('venmo') || lower.includes('wire')) {
      return 'Transfers In';
    }
    return 'Other Income';
  }

  // 3. Expense Specific Category Detection
  if (lower.includes('rent') || lower.includes('mortgage') || lower.includes('apartment') || lower.includes('housing') || lower.includes('wework')) {
    return 'Housing & Rent';
  }
  if (lower.includes('whole foods') || lower.includes('trader') || lower.includes('grocery') || lower.includes('supermarket') || lower.includes('kroger') || lower.includes('mart')) {
    return 'Groceries & Supermarket';
  }
  if (lower.includes('restaurant') || lower.includes('cafe') || lower.includes('coffee') || lower.includes('dining') || lower.includes('starbucks') || lower.includes('sweetgreen')) {
    return 'Dining & Restaurants';
  }
  if (lower.includes('electric') || lower.includes('con edison') || lower.includes('water') || lower.includes('gas') || lower.includes('utility') || lower.includes('aws') || lower.includes('cloud')) {
    return 'Utilities & Bills';
  }
  if (lower.includes('uber') || lower.includes('lyft') || lower.includes('shell') || lower.includes('chevron') || lower.includes('delta') || lower.includes('airline') || lower.includes('hotel')) {
    return 'Transportation & Fuel';
  }
  if (lower.includes('amazon') || lower.includes('apple') || lower.includes('target') || lower.includes('walmart') || lower.includes('shopping')) {
    return 'Shopping & Electronics';
  }
  if (lower.includes('doctor') || lower.includes('pharmacy') || lower.includes('hospital') || lower.includes('equinox') || lower.includes('fitness') || lower.includes('health')) {
    return 'Healthcare & Medical';
  }
  if (lower.includes('netflix') || lower.includes('spotify') || lower.includes('hulu') || lower.includes('prime') || lower.includes('github') || lower.includes('subscription')) {
    return 'Entertainment & Subscriptions';
  }
  if (lower.includes('insurance') || lower.includes('allstate') || lower.includes('geico') || lower.includes('bank fee') || lower.includes('wire fee')) {
    return 'Insurance & Finance';
  }
  if (lower.includes('transfer') || lower.includes('withdrawal') || lower.includes('zelle') || lower.includes('wire')) {
    return 'Transfers Out';
  }

  return 'Other Expense';
}

/**
 * Extracts and formats full particulars, provider, and reference details from transaction descriptions.
 */
export function extractParticularsInfo(description: string, type: TransactionType) {
  const lower = description.toLowerCase();
  let provider = '';
  let reference = '';
  let particulars = description;

  if (lower.includes('kling')) provider = 'Kling AI';
  else if (lower.includes('shopify')) provider = 'Shopify';
  else if (lower.includes('bachat')) provider = 'Bachat Mall';
  else if (lower.includes('jaz cash') || lower.includes('jazzcash')) provider = 'JazzCash';
  else if (lower.includes('jsbl')) provider = 'JSBL Bank';
  else if (lower.includes('mehak')) provider = 'Mehak Ali Khan';
  else if (lower.includes('square')) provider = 'Square Terminal';
  else if (lower.includes('stripe')) provider = 'Stripe Gateway';
  else if (lower.includes('zelle')) provider = 'Zelle Transfer';
  else if (lower.includes('venmo')) provider = 'Venmo Pay';
  else if (lower.includes('pos')) provider = 'POS Terminal';

  // Extract reference pattern e.g. #1234 or Ref: XYZ
  const refMatch = description.match(/(?:ref|#|id|txn|inv)[:\s]*([a-zA-Z0-9-]+)/i);
  if (refMatch) {
    reference = refMatch[0];
  }

  return {
    provider,
    reference,
    particulars,
  };
}
