import express from 'express';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import Papa from 'papaparse';
import { StatementReport, Transaction, TransactionType } from './src/types';
import { SAMPLE_PDF_REPORT, SAMPLE_CSV_REPORT } from './src/lib/sampleStatements';
import { determineCategory } from './src/lib/determineCategory';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));

// Helper for lazy Gemini client initialization
let genaiClient: GoogleGenAI | null = null;
function getGenAIClient(): GoogleGenAI {
  if (!genaiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is required');
    }
    genaiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return genaiClient;
}

// API Routes

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Endpoint to parse PDF statements using Gemini 3.6 Flash multimodal OCR & structured extraction
app.post('/api/parse-pdf', async (req, res) => {
  try {
    const { base64Data, filename } = req.body;
    if (!base64Data) {
      return res.status(400).json({ success: false, error: 'No PDF base64 data provided' });
    }

    const ai = getGenAIClient();

    // Remove data URL prefix if present
    const cleanBase64 = base64Data.replace(/^data:application\/pdf;base64,/, '');

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        accountName: { type: Type.STRING, description: 'Account name or number from statement' },
        bankName: { type: Type.STRING, description: 'Bank institution name' },
        statementPeriod: { type: Type.STRING, description: 'Statement date range e.g. Oct 1, 2025 - Oct 31, 2025' },
        currency: { type: Type.STRING, description: '3-letter currency code e.g. USD, EUR, GBP' },
        openingBalance: { type: Type.NUMBER, description: 'Starting or opening balance for the period' },
        endingBalance: { type: Type.NUMBER, description: 'Ending or closing balance for the period' },
        totalIncome: { type: Type.NUMBER, description: 'Total credits or income during the period' },
        totalExpense: { type: Type.NUMBER, description: 'Total debits or expenses during the period' },
        transactions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              date: { type: Type.STRING, description: 'Transaction date in YYYY-MM-DD format' },
              description: { type: Type.STRING, description: 'Clean description or payee of the transaction' },
              category: {
                type: Type.STRING,
                description: 'Categorize into one of: Salary & Payroll, Investments, Freelance & Consulting, Refunds & Cashbacks, Transfers In, Other Income, Housing & Rent, Groceries & Supermarket, Dining & Restaurants, Utilities & Bills, Transportation & Fuel, Shopping & Electronics, Healthcare & Medical, Entertainment & Subscriptions, Insurance & Finance, Transfers Out, Other Expense',
              },
              type: { type: Type.STRING, description: 'Either "income" or "expense"' },
              amount: { type: Type.NUMBER, description: 'Positive numeric amount of the transaction' },
              balance: { type: Type.NUMBER, description: 'Running balance after this transaction if shown on statement' },
            },
            required: ['date', 'description', 'category', 'type', 'amount'],
          },
        },
      },
      required: [
        'accountName',
        'bankName',
        'statementPeriod',
        'currency',
        'openingBalance',
        'endingBalance',
        'totalIncome',
        'totalExpense',
        'transactions',
      ],
    };

    const result = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'application/pdf',
              data: cleanBase64,
            },
          },
          {
            text: `Analyze this bank statement PDF document with high precision and extract:
1. Account name, bank name, statement period, and currency.
2. Accurate opening balance, ending balance, total income (all credit transactions summed), and total expense (all debit transactions summed).
3. Complete chronological list of every transaction on the statement.
4. Extract full particulars into description and assign precise categories:
   - "Kling" -> category "POS Purchase Kling AI"
   - "Shopify" -> category "POS Payment Shopify"
   - "Bachat Mall" -> category "POS Payment Bachat Mall"
   - "Mehak Ali Khan" / "Mehak" -> category "Transfer Mehak Ali Khan"
   - "JazzCash" / "Jaz cash" -> category "Subscription JazzCash"
   - "JSBL" -> category "Transfer In JSBL" (for credits) or "Transfer Out JSBL" (for debits)
   - Groceries / Supermarkets -> category "Groceries & Supermarket"
   - Other transfers -> "Transfers Out" or "Transfers In"
   - Credits & Deposits -> "Credits & Inflows" or "Salary & Payroll"
Ensure every amount is a positive number. Return valid JSON matching the schema.`,
          },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema,
        temperature: 0.1,
      },
    });

    const jsonText = result.text;
    if (!jsonText) {
      throw new Error('No structured response returned from AI document analyzer.');
    }

    const parsedData = JSON.parse(jsonText);

    // Validate and enrich transactions
    let calculatedIncome = 0;
    let calculatedExpense = 0;

    const formattedTransactions: Transaction[] = (parsedData.transactions || []).map(
      (tx: any, idx: number) => {
        const amount = Math.abs(Number(tx.amount) || 0);
        const txType: TransactionType = tx.type === 'income' ? 'income' : 'expense';
        if (txType === 'income') {
          calculatedIncome += amount;
        } else {
          calculatedExpense += amount;
        }

        return {
          id: `tx-pdf-${Date.now()}-${idx + 1}`,
          date: tx.date || new Date().toISOString().split('T')[0],
          description: tx.description || 'Transaction',
          category: tx.category || determineCategory(tx.description || '', amount, txType),
          type: txType,
          amount,
          balance: typeof tx.balance === 'number' ? tx.balance : undefined,
          source: 'pdf',
        };
      }
    );

    const openingBalance = Number(parsedData.openingBalance) || 0;
    const endingBalance = Number(parsedData.endingBalance) || (openingBalance + calculatedIncome - calculatedExpense);
    const totalIncome = parsedData.totalIncome > 0 ? Number(parsedData.totalIncome) : calculatedIncome;
    const totalExpense = parsedData.totalExpense > 0 ? Number(parsedData.totalExpense) : calculatedExpense;

    const report: StatementReport = {
      id: `report-pdf-${Date.now()}`,
      filename: filename || 'Bank_Statement.pdf',
      fileType: 'pdf',
      uploadDate: new Date().toISOString().split('T')[0],
      accountName: parsedData.accountName || 'Bank Account Statement',
      bankName: parsedData.bankName || 'Banking Institution',
      statementPeriod: parsedData.statementPeriod || 'Current Statement Period',
      currency: parsedData.currency || 'USD',
      openingBalance,
      endingBalance,
      totalIncome,
      totalExpense,
      netChange: endingBalance - openingBalance,
      transactions: formattedTransactions,
    };

    res.json({ success: true, report });
  } catch (error: any) {
    console.error('Error parsing PDF statement:', error);
    // If Gemini key wasn't set or failed, provide fallback message
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to analyze PDF statement',
    });
  }
});

// Endpoint to parse CSV statements (fast deterministic parser + optional Gemini categorization)
app.post('/api/parse-csv', async (req, res) => {
  try {
    const { csvContent, filename, useAi = true } = req.body;
    if (!csvContent) {
      return res.status(400).json({ success: false, error: 'No CSV content provided' });
    }

    const parsed = Papa.parse<Record<string, string>>(csvContent, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim().toLowerCase(),
    });

    if (!parsed.data || parsed.data.length === 0) {
      return res.status(400).json({ success: false, error: 'CSV file has no valid transaction rows' });
    }

    // Try to find columns for Date, Description, Amount, Type/Debit/Credit, Balance, Category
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

      // Check if separate debit/credit columns exist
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
          // Check typeKey or sign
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
            // Default based on sign if amount can be negative
            if (rawAmountStr.startsWith('-') || rawAmountStr.startsWith('(')) {
              type = 'expense';
            } else {
              // Check description keywords or category
              type = rawNum > 0 ? (determineCategory(descStr, rawNum, 'income') === 'Salary & Payroll' ? 'income' : 'expense') : 'expense';
              if (row['type']?.toLowerCase() === 'income') type = 'income';
            }
          }
        }
      }

      if (amount <= 0 && amountKey) {
        // Fallback parse
        const val = parseFloat((row[amountKey] || '0').replace(/[$,]/g, ''));
        if (!isNaN(val) && val !== 0) {
          amount = Math.abs(val);
          type = val > 0 ? 'income' : 'expense';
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
            // First transaction balance minus this transaction impact gives opening balance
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
        id: `tx-csv-${Date.now()}-${i + 1}`,
        date: dateStr,
        description: descStr,
        category,
        type,
        amount,
        balance,
        source: 'csv',
      });
    }

    // Determine Opening and Ending Balance if balance column wasn't present
    if (openingBalance === null || endingBalance === null) {
      openingBalance = 15000; // sensible default for uploaded statement without balance column
      endingBalance = openingBalance + totalIncome - totalExpense;
    }

    let report: StatementReport = {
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

    // If useAi is requested and API key is present, let's use Gemini 3.6 Flash to review categories and statement metadata!
    if (useAi && process.env.GEMINI_API_KEY && transactions.length > 0) {
      try {
        const ai = getGenAIClient();
        const snippet = transactions.slice(0, 30).map(t => `${t.date} | ${t.description} | ${t.type} | ${t.amount} | ${t.category}`).join('\n');
        const aiRes = await ai.models.generateContent({
          model: 'gemini-3.6-flash',
          contents: `Review this list of CSV bank transactions and refine any ambiguous categories. Return a JSON array of refined categories matching the order of the items:
${snippet}`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                accountName: { type: Type.STRING },
                bankName: { type: Type.STRING },
                categories: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              },
              required: ['accountName', 'bankName', 'categories']
            }
          }
        });
        const aiData = JSON.parse(aiRes.text || '{}');
        if (aiData.accountName) report.accountName = aiData.accountName;
        if (aiData.bankName) report.bankName = aiData.bankName;
        if (Array.isArray(aiData.categories)) {
          aiData.categories.forEach((cat: string, idx: number) => {
            if (transactions[idx] && cat) {
              transactions[idx].category = cat;
            }
          });
        }
      } catch (aiErr) {
        // Fallback silently if AI enhancement failed
        console.warn('AI enhancement of CSV skipped:', aiErr);
      }
    }

    res.json({ success: true, report });
  } catch (error: any) {
    console.error('Error parsing CSV statement:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to parse CSV statement',
    });
  }
});

// Endpoint to load sample statements
app.get('/api/sample-statement/:type', (req, res) => {
  const { type } = req.params;
  if (type === 'csv') {
    return res.json({ success: true, report: SAMPLE_CSV_REPORT });
  }
  return res.json({ success: true, report: SAMPLE_PDF_REPORT });
});

// Vite middleware setup
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Full-stack Server running on http://localhost:${PORT}`);
  });
}

startServer();
