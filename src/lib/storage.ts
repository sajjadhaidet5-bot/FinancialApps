import { StatementReport } from '../types';
import { SAMPLE_PDF_REPORT, SAMPLE_CSV_REPORT } from './sampleStatements';

const REPORTS_STORAGE_KEY = 'bank_statement_analyzer_reports_v1';
const BUDGET_STORAGE_KEY = 'bank_statement_analyzer_budgets_v1';

/**
 * Load all saved statement reports from browser localStorage.
 * Automatically seeds with sample PDF and CSV reports if storage is empty.
 */
export function getSavedReports(): StatementReport[] {
  try {
    const raw = localStorage.getItem(REPORTS_STORAGE_KEY);
    if (!raw) {
      // Seed initial samples
      const initial = [SAMPLE_PDF_REPORT, SAMPLE_CSV_REPORT];
      localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed: StatementReport[] = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [SAMPLE_PDF_REPORT, SAMPLE_CSV_REPORT];
    }
    return parsed;
  } catch (err) {
    console.error('Failed to load saved reports from localStorage:', err);
    return [SAMPLE_PDF_REPORT, SAMPLE_CSV_REPORT];
  }
}

/**
 * Save a new statement report to browser localStorage so it stays in the dropdown list.
 * If report with identical ID exists, update it.
 */
export function saveReportToStorage(newReport: StatementReport): StatementReport[] {
  try {
    const existing = getSavedReports();
    const index = existing.findIndex((r) => r.id === newReport.id);
    let updated: StatementReport[];
    if (index >= 0) {
      updated = existing.map((r) => (r.id === newReport.id ? newReport : r));
    } else {
      updated = [newReport, ...existing];
    }
    localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.error('Failed to save report to localStorage:', err);
    return getSavedReports();
  }
}

/**
 * Delete a report from localStorage by ID.
 * Protects against deleting all reports; ensures at least one sample remains if empty.
 */
export function deleteReportFromStorage(id: string): StatementReport[] {
  try {
    const existing = getSavedReports();
    const filtered = existing.filter((r) => r.id !== id);
    const finalReports = filtered.length > 0 ? filtered : [SAMPLE_PDF_REPORT, SAMPLE_CSV_REPORT];
    localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(finalReports));
    return finalReports;
  } catch (err) {
    console.error('Failed to delete report from localStorage:', err);
    return getSavedReports();
  }
}

/**
 * Reset localStorage reports back to default sample reports.
 */
export function resetReportsToDefault(): StatementReport[] {
  const initial = [SAMPLE_PDF_REPORT, SAMPLE_CSV_REPORT];
  try {
    localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(initial));
  } catch (err) {
    console.error('Failed to reset localStorage reports:', err);
  }
  return initial;
}

/**
 * Load category budget limits from localStorage.
 */
export function getSavedBudgets(): Record<string, number> {
  try {
    const raw = localStorage.getItem(BUDGET_STORAGE_KEY);
    if (!raw) {
      return {};
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error('Failed to load saved budgets:', err);
    return {};
  }
}

/**
 * Save custom category budget limit to localStorage.
 */
export function saveCategoryBudget(category: string, limit: number): Record<string, number> {
  try {
    const current = getSavedBudgets();
    current[category] = limit;
    localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(current));
    return current;
  } catch (err) {
    console.error('Failed to save category budget:', err);
    return getSavedBudgets();
  }
}
