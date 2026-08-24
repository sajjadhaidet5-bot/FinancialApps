import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import Papa from 'papaparse';
import { StatementReport, Transaction, TransactionType } from '../types';
import { determineCategory } from '../lib/determineCategory';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

export function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export function exportTransactionsToCSV(transactions: Transaction[], filename = 'transactions_report.csv'): void {
  const csvData = transactions.map((t) => ({
    Date: t.date,
    Description: t.description,
    Category: t.category,
    Type: t.type.toUpperCase(),
    Amount: t.amount.toFixed(2),
    Balance: t.balance !== undefined ? t.balance.toFixed(2) : '',
    Source: t.source.toUpperCase(),
  }));

  const csvString = Papa.unparse(csvData);
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseCSVClientSide(csvText: string, filename: string): StatementReport {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim().toLowerCase(),
  });

  if (!parsed.data || parsed.data.length === 0) {
    throw new Error('CSV file has no valid transaction rows');
  }

  const sampleRow = parsed.data[0];
  const keys = Object.keys(sampleRow);

  const dateKey = keys.find((k) => k.includes('date') || k.includes('time')) || keys[0];
  const descKey = keys.find((k) => k.includes('desc') || k.includes('memo') || k.includes('payee') || k.includes('name') || k.includes('details')) || keys[1];
  const categoryKey = keys.find((k) => k.includes('category') || k.includes('type') || k.includes('tag'));
  const typeKey = keys.find((k) => k === 'type' || k.includes('tx_type'));
  const amountKey = keys.find((k) => k.includes('amount') || k.includes('value') || k.includes('amt'));
  const debitKey = keys.find((k) => k.includes('debit') || k.includes('out') || k.includes('withdrawal'));
  const creditKey = keys.find((k) => k.includes('credit') || k.includes('in') || k.includes('deposit'));
  const balanceKey = keys.find((k) => k.includes('balance') || k.includes('bal'));

  let totalIncome = 0;
  let totalExpense = 0;
  let openingBalance: number | null = null;
  let endingBalance: number | null = null;

  const transactions: Transaction[] = [];

  for (let i = 0; i < parsed.data.length; i++) {
    const row = parsed.data[i];
    const dateStr = dateKey && row[dateKey] ? row[dateKey].trim() : `Row ${i + 1}`;
    const descStr = descKey && row[descKey] ? row[descKey].trim() : 'Transaction';

    let amount = 0;
    let type: TransactionType = 'expense';

    if (debitKey && row[debitKey] && !isNaN(parseFloat(row[debitKey].replace(/[$,]/g, '')))) {
      const debitVal = Math.abs(parseFloat(row[debitKey].replace(/[$,]/g, '')));
      if (debitVal > 0) {
        amount = debitVal;
        type = 'expense';
      }
    } else if (creditKey && row[creditKey] && !isNaN(parseFloat(row[creditKey].replace(/[$,]/g, '')))) {
      const creditVal = Math.abs(parseFloat(row[creditKey].replace(/[$,]/g, '')));
      if (creditVal > 0) {
        amount = creditVal;
        type = 'income';
      }
    } else if (amountKey && row[amountKey]) {
      const rawAmountStr = row[amountKey].replace(/[$,]/g, '').trim();
      const rawNum = parseFloat(rawAmountStr);
      if (!isNaN(rawNum)) {
        amount = Math.abs(rawNum);
        if (typeKey && row[typeKey]) {
          const tStr = row[typeKey].toLowerCase();
          if (tStr.includes('inc') || tStr.includes('cred') || tStr.includes('dep') || tStr.includes('in')) {
            type = 'income';
          } else if (tStr.includes('exp') || tStr.includes('deb') || tStr.includes('out') || tStr.includes('with')) {
            type = 'expense';
          } else {
            type = rawNum >= 0 ? 'income' : 'expense';
          }
        } else {
          if (rawAmountStr.startsWith('-') || rawAmountStr.startsWith('(')) {
            type = 'expense';
          } else {
            type = rawNum > 0 ? (determineCategory(descStr, rawNum, 'income') === 'Salary & Payroll' ? 'income' : 'expense') : 'expense';
            if (row['type']?.toLowerCase() === 'income') type = 'income';
          }
        }
      }
    }

    const rowCategory = categoryKey && row[categoryKey] ? row[categoryKey].trim() : '';
    const category = rowCategory || determineCategory(descStr, amount, type);

    let balance: number | undefined = undefined;
    if (balanceKey && row[balanceKey]) {
      const balNum = parseFloat(row[balanceKey].replace(/[$,]/g, ''));
      if (!isNaN(balNum)) {
        balance = balNum;
        if (openingBalance === null) {
          openingBalance = type === 'income' ? balance - amount : balance + amount;
        }
        endingBalance = balance;
      }
    }

    if (type === 'income') {
      totalIncome += amount;
    } else {
      totalExpense += amount;
    }

    transactions.push({
      id: `tx-client-${Date.now()}-${i + 1}`,
      date: dateStr,
      description: descStr,
      category,
      type,
      amount,
      balance,
      source: 'csv',
    });
  }

  if (openingBalance === null || endingBalance === null) {
    openingBalance = 15000;
    endingBalance = openingBalance + totalIncome - totalExpense;
  }

  return {
    id: `report-csv-${Date.now()}`,
    filename: filename || 'Bank_Statement.csv',
    fileType: 'csv',
    uploadDate: new Date().toISOString().split('T')[0],
    accountName: 'CSV Bank Account Statement',
    bankName: 'CSV Import Institution',
    statementPeriod:
      transactions.length > 0
        ? `${transactions[0].date} - ${transactions[transactions.length - 1].date}`
        : 'Current Statement Period',
    currency: 'USD',
    openingBalance,
    endingBalance,
    totalIncome,
    totalExpense,
    netChange: endingBalance - openingBalance,
    transactions,
  };
}
