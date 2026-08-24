import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Sparkles,
  FileText,
  Tag,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Wand2,
  Edit3,
  Check,
  X,
} from 'lucide-react';
import { StatementReport, Transaction } from '../types';
import { formatCurrency, formatDate } from '../lib/utils';
import { getCategoryColor } from '../lib/constants';

interface TransactionsTableProps {
  report: StatementReport;
  onCreateRuleFromTransaction?: (tx: Transaction) => void;
  onUpdateTransactionCategory?: (txId: string, newCategory: string) => void;
  onOpenRulesManager?: () => void;
}

export const TransactionsTable: React.FC<TransactionsTableProps> = ({
  report,
  onCreateRuleFromTransaction,
  onUpdateTransactionCategory,
  onOpenRulesManager,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [newCatValue, setNewCatValue] = useState('');
  const itemsPerPage = 10;

  // Extract unique categories for dropdown
  const uniqueCategories = useMemo(() => {
    const set = new Set<string>();
    report.transactions.forEach((tx) => set.add(tx.category));
    return Array.from(set).sort();
  }, [report.transactions]);

  // Filter and search transactions
  const filteredTransactions = useMemo(() => {
    return report.transactions.filter((tx) => {
      const matchesSearch =
        tx.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tx.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (tx.notes && tx.notes.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesType = typeFilter === 'all' || tx.type === typeFilter;
      const matchesCategory = categoryFilter === 'all' || tx.category === categoryFilter;

      return matchesSearch && matchesType && matchesCategory;
    });
  }, [report.transactions, searchQuery, typeFilter, categoryFilter]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / itemsPerPage));
  const paginatedTransactions = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredTransactions.slice(start, start + itemsPerPage);
  }, [filteredTransactions, currentPage, itemsPerPage]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Table Header / Filters Bar */}
      <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-slate-50/50">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            Itemized Transactions
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-200/80 text-slate-700">
              {filteredTransactions.length} items
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Full itemized ledger with automatic category tags and amount classification
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search description..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 w-44 sm:w-60"
            />
          </div>

          {/* Type Selector */}
          <div className="flex bg-slate-200/70 p-0.5 rounded-lg text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setTypeFilter('all');
                setCurrentPage(1);
              }}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                typeFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => {
                setTypeFilter('income');
                setCurrentPage(1);
              }}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                typeFilter === 'income'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Income
            </button>
            <button
              type="button"
              onClick={() => {
                setTypeFilter('expense');
                setCurrentPage(1);
              }}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                typeFilter === 'expense'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Expenses
            </button>
          </div>

          {/* Category Dropdown */}
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="all">All Categories</option>
            {uniqueCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Transactions Table Content */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="py-3 px-5">Date</th>
              <th className="py-3 px-5">Description</th>
              <th className="py-3 px-5">Category</th>
              <th className="py-3 px-5">Type</th>
              <th className="py-3 px-5 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {paginatedTransactions.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-slate-400">
                  <FileText className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-medium">No transactions found matching your filters.</p>
                </td>
              </tr>
            ) : (
              paginatedTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-5 font-mono text-xs text-slate-600 whitespace-nowrap">
                    {formatDate(tx.date)}
                  </td>
                  <td className="py-3.5 px-5">
                    <div className="font-semibold text-slate-900">{tx.description}</div>
                    {(tx.particulars || tx.provider || tx.reference) && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {tx.provider && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                            {tx.provider}
                          </span>
                        )}
                        {tx.reference && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                            {tx.reference}
                          </span>
                        )}
                        {tx.particulars && tx.particulars !== tx.description && (
                          <span className="text-xs text-slate-500 font-normal italic">
                            {tx.particulars}
                          </span>
                        )}
                      </div>
                    )}
                    {tx.notes && (
                      <div className="text-xs text-slate-400 mt-0.5">{tx.notes}</div>
                    )}
                  </td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    {editingTxId === tx.id ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={newCatValue}
                          onChange={(e) => setNewCatValue(e.target.value)}
                          placeholder="Category name..."
                          className="px-2 py-1 bg-white border border-blue-400 rounded-md text-xs font-semibold focus:outline-hidden"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && newCatValue.trim()) {
                              onUpdateTransactionCategory?.(tx.id, newCatValue.trim());
                              setEditingTxId(null);
                            } else if (e.key === 'Escape') {
                              setEditingTxId(null);
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (newCatValue.trim()) {
                              onUpdateTransactionCategory?.(tx.id, newCatValue.trim());
                              setEditingTxId(null);
                            }
                          }}
                          className="p-1 rounded bg-emerald-600 text-white hover:bg-emerald-500"
                          title="Save category"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTxId(null)}
                          className="p-1 rounded bg-slate-200 text-slate-700 hover:bg-slate-300"
                          title="Cancel"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 group">
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
                          style={{
                            backgroundColor: `${getCategoryColor(tx.category, tx.type)}15`,
                            color: getCategoryColor(tx.category, tx.type),
                          }}
                        >
                          <Tag className="w-3 h-3" />
                          {tx.category}
                        </span>

                        {/* Quick Action Buttons on Hover */}
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1">
                          {onUpdateTransactionCategory && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTxId(tx.id);
                                setNewCatValue(tx.category);
                              }}
                              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors"
                              title="Edit transaction category"
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                          )}

                          {onCreateRuleFromTransaction && (
                            <button
                              type="button"
                              onClick={() => onCreateRuleFromTransaction(tx)}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 transition-colors"
                              title="Create persistent rule from this transaction"
                            >
                              <Wand2 className="w-3 h-3 text-purple-600" />
                              <span>Rule</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    {tx.type === 'income' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/60">
                        <ArrowUpRight className="w-3 h-3 text-emerald-600" />
                        Credit
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200/60">
                        <ArrowDownRight className="w-3 h-3 text-rose-600" />
                        Debit
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono font-bold whitespace-nowrap">
                    <span
                      className={
                        tx.type === 'income' ? 'text-emerald-600' : 'text-slate-900'
                      }
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatCurrency(tx.amount, report.currency)}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between text-xs text-slate-600 font-medium">
          <div>
            Showing {(currentPage - 1) * itemsPerPage + 1} -{' '}
            {Math.min(currentPage * itemsPerPage, filteredTransactions.length)} of{' '}
            <span className="font-bold text-slate-900">{filteredTransactions.length}</span>{' '}
            transactions
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 py-1 font-bold text-slate-800">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
