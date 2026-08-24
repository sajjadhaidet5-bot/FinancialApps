import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { StatementReport } from '../types';
import { formatCurrency, formatDate } from './utils';

export function exportCategoriesPDF(report: StatementReport) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const currency = report.currency || 'USD';

  // 1. Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, 210, 32, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('STATEMENT CATEGORY & CASHFLOW REPORT', 14, 16);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text(`Generated on ${new Date().toLocaleDateString()} | Multi-Category Particulars Breakdown`, 14, 23);

  // 2. Statement Metadata Card
  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.roundedRect(14, 38, 182, 28, 3, 3, 'FD');

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text(`Bank: ${report.bankName}`, 20, 46);
  doc.text(`Account: ${report.accountName}`, 20, 52);
  doc.text(`Period: ${report.statementPeriod}`, 20, 58);

  doc.text(`Total Income: ${formatCurrency(report.totalIncome, currency)}`, 115, 46);
  doc.text(`Total Expense: ${formatCurrency(report.totalExpense, currency)}`, 115, 52);
  doc.text(`Net Change: ${formatCurrency(report.netChange, currency)}`, 115, 58);

  let currentY = 74;

  // Compute Income Categories
  const incomeCatMap = new Map<string, { amount: number; count: number; particulars: Set<string> }>();
  // Compute Expense Categories
  const expenseCatMap = new Map<string, { amount: number; count: number; particulars: Set<string> }>();

  report.transactions.forEach((tx) => {
    const targetMap = tx.type === 'income' ? incomeCatMap : expenseCatMap;
    const existing = targetMap.get(tx.category);
    if (existing) {
      existing.amount += tx.amount;
      existing.count += 1;
      if (tx.particulars || tx.description) {
        existing.particulars.add(tx.particulars || tx.description);
      }
    } else {
      targetMap.set(tx.category, {
        amount: tx.amount,
        count: 1,
        particulars: new Set([tx.particulars || tx.description]),
      });
    }
  });

  // 3. Income Categories Table
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(5, 150, 105); // emerald-600
  doc.text('1. INCOME CATEGORIES & CREDIT SOURCES', 14, currentY);
  currentY += 4;

  const incomeRows = Array.from(incomeCatMap.entries())
    .map(([cat, val]) => {
      const percentage = report.totalIncome > 0 ? ((val.amount / report.totalIncome) * 100).toFixed(1) + '%' : '0%';
      const sampleParticulars = Array.from(val.particulars).slice(0, 2).join('; ');
      return [cat, val.count.toString(), sampleParticulars, percentage, formatCurrency(val.amount, currency)];
    })
    .sort((a, b) => parseFloat(b[4].replace(/[^0-9.-]+/g, '')) - parseFloat(a[4].replace(/[^0-9.-]+/g, '')));

  if (incomeRows.length === 0) {
    incomeRows.push(['No Income Categories', '0', 'N/A', '0%', formatCurrency(0, currency)]);
  }

  autoTable(doc, {
    startY: currentY,
    head: [['Income Category', 'Tx Count', 'Sample Particulars / Senders', 'Share', 'Total Amount']],
    body: incomeRows,
    theme: 'grid',
    headStyles: {
      fillColor: [16, 185, 129], // emerald-500
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    styles: { fontSize: 8, cellPadding: 2.5 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 42 },
      1: { halign: 'center', cellWidth: 18 },
      2: { cellWidth: 70 },
      3: { halign: 'center', cellWidth: 18 },
      4: { halign: 'right', fontStyle: 'bold', cellWidth: 34 },
    },
  });

  currentY = (doc as any).lastAutoTable.finalY + 12;

  // 4. Expense Categories Table
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(225, 29, 72); // rose-600
  doc.text('2. EXPENSE CATEGORIES & POS / TRANSFER DETAILS', 14, currentY);
  currentY += 4;

  const expenseRows = Array.from(expenseCatMap.entries())
    .map(([cat, val]) => {
      const percentage = report.totalExpense > 0 ? ((val.amount / report.totalExpense) * 100).toFixed(1) + '%' : '0%';
      const sampleParticulars = Array.from(val.particulars).slice(0, 2).join('; ');
      return [cat, val.count.toString(), sampleParticulars, percentage, formatCurrency(val.amount, currency)];
    })
    .sort((a, b) => parseFloat(b[4].replace(/[^0-9.-]+/g, '')) - parseFloat(a[4].replace(/[^0-9.-]+/g, '')));

  if (expenseRows.length === 0) {
    expenseRows.push(['No Expense Categories', '0', 'N/A', '0%', formatCurrency(0, currency)]);
  }

  autoTable(doc, {
    startY: currentY,
    head: [['Expense Category', 'Tx Count', 'Sample Particulars (POS/Transfers)', 'Share', 'Total Amount']],
    body: expenseRows,
    theme: 'grid',
    headStyles: {
      fillColor: [225, 29, 72], // rose-600
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    styles: { fontSize: 8, cellPadding: 2.5 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 42 },
      1: { halign: 'center', cellWidth: 18 },
      2: { cellWidth: 70 },
      3: { halign: 'center', cellWidth: 18 },
      4: { halign: 'right', fontStyle: 'bold', cellWidth: 34 },
    },
  });

  currentY = (doc as any).lastAutoTable.finalY + 12;

  // 5. Itemized Particulars Ledger (Full Detail)
  if (currentY > 230) {
    doc.addPage();
    currentY = 20;
  }

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('3. DETAILED PARTICULARS & LEDGER BREAKDOWN', 14, currentY);
  currentY += 4;

  const transactionLedgerRows = report.transactions.map((tx) => [
    formatDate(tx.date),
    tx.description,
    tx.category,
    tx.type.toUpperCase(),
    formatCurrency(tx.amount, currency),
  ]);

  autoTable(doc, {
    startY: currentY,
    head: [['Date', 'Particulars & Full Description', 'Category', 'Type', 'Amount']],
    body: transactionLedgerRows,
    theme: 'striped',
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    styles: { fontSize: 8, cellPadding: 2 },
    columnStyles: {
      0: { cellWidth: 24 },
      1: { cellWidth: 80 },
      2: { cellWidth: 38 },
      3: { halign: 'center', cellWidth: 16 },
      4: { halign: 'right', fontStyle: 'bold', cellWidth: 24 },
    },
  });

  // Footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text(`Bank Statement Category Analysis • Page ${i} of ${totalPages}`, 14, 287);
  }

  // Save PDF file
  const sanitizedFilename = report.filename.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`${sanitizedFilename}_Categories_Report.pdf`);
}
