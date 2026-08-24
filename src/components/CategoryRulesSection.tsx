import React, { useState, useMemo } from 'react';
import {
  CategoryRule,
  RuleMatchField,
  RuleMatchType,
  StatementReport,
  TransactionType,
} from '../types';
import {
  matchesCategoryRule,
  calculateRuleMatchCounts,
  checkPatternMatch,
} from '../lib/categoryRules';
import {
  Wand2,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Edit2,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Download,
  Upload,
  Play,
  Sparkles,
  Layers,
  Tag,
  Check,
  X,
  Sliders,
  ChevronRight,
  Zap,
} from 'lucide-react';

const PRESET_COLORS = [
  '#8b5cf6', // Violet
  '#3b82f6', // Blue
  '#06b6d4', // Cyan
  '#10b981', // Emerald
  '#22c55e', // Green
  '#f59e0b', // Amber
  '#f97316', // Orange
  '#e11d48', // Rose
  '#ec4899', // Pink
  '#6366f1', // Indigo
  '#64748b', // Slate
  '#0f172a', // Dark Slate
];

interface CategoryRulesSectionProps {
  report: StatementReport;
  rules: CategoryRule[];
  onSaveRule: (rule: CategoryRule) => void;
  onDeleteRule: (id: string) => void;
  onToggleRule: (id: string, enabled: boolean) => void;
  onReorderRules: (rules: CategoryRule[]) => void;
  onResetRules: () => void;
  onImportRules: (rules: CategoryRule[]) => void;
  onApplyRulesToReport: () => void;
}

export const CategoryRulesSection: React.FC<CategoryRulesSectionProps> = ({
  report,
  rules,
  onSaveRule,
  onDeleteRule,
  onToggleRule,
  onReorderRules,
  onResetRules,
  onImportRules,
  onApplyRulesToReport,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');

  // Interactive Live Rule Tester states
  const [testText, setTestText] = useState('POS Purchase Kling AI Video Subscription #KL-9402');
  const [testType, setTestType] = useState<TransactionType>('expense');

  // Add / Edit Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<CategoryRule | null>(null);

  // Form states inside modal
  const [ruleName, setRuleName] = useState('');
  const [pattern, setPattern] = useState('');
  const [matchField, setMatchField] = useState<RuleMatchField>('any');
  const [matchType, setMatchType] = useState<RuleMatchType>('contains');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [targetCategory, setTargetCategory] = useState('');
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [ruleType, setRuleType] = useState<'all' | 'income' | 'expense'>('all');
  const [ruleColor, setRuleColor] = useState(PRESET_COLORS[0]);
  const [modalTestText, setModalTestText] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [appliedNotification, setAppliedNotification] = useState(false);

  // Derive unique categories from existing rules and report transactions
  const existingCategories = useMemo(() => {
    const set = new Set<string>();
    rules.forEach((r) => set.add(r.targetCategory));
    report.transactions.forEach((tx) => set.add(tx.category));
    return Array.from(set).filter(Boolean).sort();
  }, [rules, report.transactions]);

  // Compute live match count for each rule in active statement
  const matchCounts = useMemo(() => {
    return calculateRuleMatchCounts(rules, report.transactions);
  }, [rules, report.transactions]);

  // Total matched transactions count in current report
  const totalMatchedCount = useMemo(() => {
    return Object.values(matchCounts).reduce((acc: number, count: number) => acc + count, 0);
  }, [matchCounts]);

  const matchCoveragePercent = useMemo(() => {
    if (report.transactions.length === 0) return 0;
    const matchedTxCount = report.transactions.filter((tx) =>
      rules.some((r) => matchesCategoryRule(tx, r))
    ).length;
    return Math.round((matchedTxCount / report.transactions.length) * 100);
  }, [rules, report.transactions]);

  // Filtered rules for display
  const filteredRules = useMemo(() => {
    return rules.filter((rule) => {
      if (typeFilter !== 'all' && rule.type !== 'all' && rule.type !== typeFilter) {
        return false;
      }
      if (selectedCategoryFilter !== 'all' && rule.targetCategory !== selectedCategoryFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = rule.name.toLowerCase().includes(query);
        const matchesPattern = rule.pattern.toLowerCase().includes(query);
        const matchesCat = rule.targetCategory.toLowerCase().includes(query);
        if (!matchesName && !matchesPattern && !matchesCat) return false;
      }
      return true;
    });
  }, [rules, typeFilter, selectedCategoryFilter, searchQuery]);

  // Test current input against rules
  const liveTestResult = useMemo(() => {
    if (!testText.trim()) return null;
    const mockTx = {
      description: testText,
      particulars: testText,
      reference: testText,
      provider: testText,
      type: testType,
    };

    for (const rule of rules.filter((r) => r.enabled)) {
      if (matchesCategoryRule(mockTx, rule)) {
        return {
          matched: true,
          rule,
          category: rule.targetCategory,
          color: rule.color || '#3b82f6',
        };
      }
    }
    return {
      matched: false,
      category: 'No matching rule (falls back to default categorizer)',
    };
  }, [testText, testType, rules]);

  // Modal live test preview
  const modalLiveMatches = useMemo(() => {
    if (!pattern.trim() || !modalTestText.trim()) return false;
    return checkPatternMatch(modalTestText, pattern, matchType, caseSensitive);
  }, [pattern, modalTestText, matchType, caseSensitive]);

  // Open modal for new rule
  const handleOpenAddModal = () => {
    setEditingRule(null);
    setRuleName('');
    setPattern('');
    setMatchField('any');
    setMatchType('contains');
    setCaseSensitive(false);
    setTargetCategory(existingCategories[0] || 'POS Purchase Kling AI');
    setCustomCategoryInput('');
    setRuleType('all');
    setRuleColor(PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)]);
    setModalTestText('POS Payment Kling AI Video Generation');
    setFormError(null);
    setIsModalOpen(true);
  };

  // Open modal for editing existing rule
  const handleOpenEditModal = (rule: CategoryRule) => {
    setEditingRule(rule);
    setRuleName(rule.name);
    setPattern(rule.pattern);
    setMatchField(rule.matchField || 'any');
    setMatchType(rule.matchType || 'contains');
    setCaseSensitive(rule.caseSensitive ?? false);
    setTargetCategory(rule.targetCategory);
    setCustomCategoryInput('');
    setRuleType(rule.type || 'all');
    setRuleColor(rule.color || PRESET_COLORS[0]);
    setModalTestText(`Sample ${rule.pattern} Transaction #1029`);
    setFormError(null);
    setIsModalOpen(true);
  };

  // Save rule handler
  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim()) {
      setFormError('Please provide a rule name.');
      return;
    }
    if (!pattern.trim()) {
      setFormError('Please enter a match pattern or keyword.');
      return;
    }

    const finalCategory = customCategoryInput.trim() || targetCategory.trim();
    if (!finalCategory) {
      setFormError('Please specify or select a target category.');
      return;
    }

    const newRule: CategoryRule = {
      id: editingRule ? editingRule.id : `rule-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: ruleName.trim(),
      pattern: pattern.trim(),
      matchField,
      matchType,
      caseSensitive,
      targetCategory: finalCategory,
      type: ruleType,
      enabled: editingRule ? editingRule.enabled : true,
      color: ruleColor,
      priority: editingRule ? editingRule.priority : rules.length + 1,
      createdAt: editingRule ? editingRule.createdAt : new Date().toISOString(),
    };

    onSaveRule(newRule);
    setIsModalOpen(false);
  };

  // Move priority up / down
  const handleMovePriority = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= rules.length) return;

    const newRules = [...rules];
    const temp = newRules[index];
    newRules[index] = newRules[targetIndex];
    newRules[targetIndex] = temp;

    // Update priorities
    const updated = newRules.map((r, i) => ({ ...r, priority: i + 1 }));
    onReorderRules(updated);
  };

  // Export rules to JSON
  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(rules, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `category_rules_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Import rules from JSON
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed) && parsed.length > 0) {
          onImportRules(parsed);
          alert(`Successfully imported ${parsed.length} custom category rules!`);
        } else {
          alert('Invalid category rules JSON format.');
        }
      } catch (err) {
        alert('Failed to parse JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleApplyRulesClick = () => {
    onApplyRulesToReport();
    setAppliedNotification(true);
    setTimeout(() => setAppliedNotification(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Stats */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
              <Wand2 className="w-3.5 h-3.5 text-purple-600" />
              <span>Smart Rules & Custom Taxonomies</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Custom Category Rule Engine
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Define customized categories, merchant keyword triggers, and transfer routing rules.
              Rules evaluate chronologically with priority weighting across descriptions, particulars, and references.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleApplyRulesClick}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold transition-all shadow-xs hover:shadow-md active:scale-95"
            >
              <Zap className="w-4 h-4" />
              <span>Apply Rules to Statement</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold transition-all shadow-xs hover:shadow-md active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Add Custom Rule</span>
            </button>
          </div>
        </div>

        {/* Applied Notification */}
        {appliedNotification && (
          <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs font-semibold text-emerald-800 animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Custom category rules evaluated and applied to active statement transactions!</span>
            </div>
            <span className="text-[11px] text-emerald-600">Updated automatically</span>
          </div>
        )}

        {/* Metric Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100">
          <div className="bg-slate-50/80 rounded-xl p-3.5 border border-slate-200/60">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Active Rules</div>
            <div className="text-xl font-bold text-slate-900 mt-1 flex items-baseline gap-1.5">
              <span>{rules.filter((r) => r.enabled).length}</span>
              <span className="text-xs text-slate-400 font-normal">/ {rules.length} total</span>
            </div>
          </div>
          <div className="bg-slate-50/80 rounded-xl p-3.5 border border-slate-200/60">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Custom Categories</div>
            <div className="text-xl font-bold text-purple-600 mt-1">
              {existingCategories.length} Categories
            </div>
          </div>
          <div className="bg-slate-50/80 rounded-xl p-3.5 border border-slate-200/60">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Matched in Statement</div>
            <div className="text-xl font-bold text-blue-600 mt-1">
              {totalMatchedCount} items
            </div>
          </div>
          <div className="bg-slate-50/80 rounded-xl p-3.5 border border-slate-200/60">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Statement Coverage</div>
            <div className="text-xl font-bold text-emerald-600 mt-1 flex items-baseline gap-1">
              <span>{matchCoveragePercent}%</span>
              <span className="text-xs text-slate-400 font-normal">classified</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Live Rule Tester Box */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-5 text-white shadow-md border border-slate-700">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center">
              <Play className="w-4 h-4 fill-current" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Live Rule Sandbox Tester</h3>
              <p className="text-xs text-slate-400">
                Type any vendor, POS description, or particulars note to see real-time categorization.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Simulate Type:</span>
            <div className="inline-flex rounded-lg bg-slate-800/80 p-0.5 border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setTestType('expense')}
                className={`px-2.5 py-1 rounded font-medium transition-all ${
                  testType === 'expense' ? 'bg-rose-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Expense (Debit)
              </button>
              <button
                type="button"
                onClick={() => setTestType('income')}
                className={`px-2.5 py-1 rounded font-medium transition-all ${
                  testType === 'income' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Income (Credit)
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="md:col-span-2">
            <div className="relative">
              <input
                type="text"
                value={testText}
                onChange={(e) => setTestText(e.target.value)}
                placeholder="e.g. POS Purchase Kling AI Video Subscription #KL-9402"
                className="w-full pl-3.5 pr-4 py-2.5 bg-slate-800/90 border border-slate-700 rounded-xl text-white text-xs sm:text-sm font-mono placeholder:text-slate-500 focus:outline-hidden focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </div>
            {/* Quick Chips */}
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className="text-[11px] text-slate-400">Quick tests:</span>
              {[
                'POS Purchase Kling AI #9402',
                'POS Payment Bachat Mall Store',
                'POS Payment Shopify Order #882',
                'Transfer Mehak Ali Khan Wire #402',
                'Subscription JazzCash Auto-Pay',
                'Transfer In JSBL Corporate Inflow',
              ].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setTestText(sample)}
                  className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-slate-800/70 border border-slate-700/80 rounded-xl p-3.5">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              Evaluation Result
            </div>
            {liveTestResult?.matched ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Matched: {liveTestResult.rule?.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold"
                    style={{
                      backgroundColor: `${liveTestResult.color}30`,
                      color: '#ffffff',
                      borderColor: liveTestResult.color,
                      borderWidth: '1px',
                    }}
                  >
                    <Tag className="w-3 h-3" />
                    {liveTestResult.category}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 font-mono">
                  Pattern: "{liveTestResult.rule?.pattern}" ({liveTestResult.rule?.matchType})
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400 italic">
                {liveTestResult?.category}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Rules Table & Management Panel */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {/* Controls Toolbar */}
        <div className="p-5 border-b border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/40">
          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input */}
            <div className="relative min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search rules, keywords, categories..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-hidden focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {/* Type Filter */}
            <div className="inline-flex rounded-xl bg-slate-200/70 p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => setTypeFilter('all')}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  typeFilter === 'all' ? 'bg-white text-slate-900 font-bold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({rules.length})
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('income')}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  typeFilter === 'income' ? 'bg-white text-emerald-700 font-bold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Income
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('expense')}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  typeFilter === 'expense' ? 'bg-white text-rose-700 font-bold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Expense
              </button>
            </div>

            {/* Category Filter */}
            <select
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-hidden focus:border-blue-500"
            >
              <option value="all">All Categories ({existingCategories.length})</option>
              {existingCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Right Tools (Export/Import/Reset) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportJSON}
              title="Export rules as JSON backup"
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export</span>
            </button>
            <label
              title="Import rules from JSON file"
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Import</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImportJSON}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset all rules back to default templates?')) {
                  onResetRules();
                }
              }}
              title="Reset rules to factory defaults"
              className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Defaults</span>
            </button>
          </div>
        </div>

        {/* Rules Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4 w-12 text-center">Priority</th>
                <th className="py-3 px-4">Rule Name & Trigger</th>
                <th className="py-3 px-4">Target Category</th>
                <th className="py-3 px-4">Match Scope</th>
                <th className="py-3 px-4">Statement Hits</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredRules.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Wand2 className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    <p className="text-sm font-medium">No category rules found matching your filters.</p>
                    <button
                      type="button"
                      onClick={handleOpenAddModal}
                      className="mt-3 text-xs font-bold text-blue-600 hover:underline"
                    >
                      + Create a new rule now
                    </button>
                  </td>
                </tr>
              ) : (
                filteredRules.map((rule, idx) => {
                  const hits = matchCounts[rule.id] || 0;
                  const isTop = idx === 0;
                  const isBottom = idx === filteredRules.length - 1;

                  return (
                    <tr
                      key={rule.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        !rule.enabled ? 'opacity-50 bg-slate-50/40' : ''
                      }`}
                    >
                      {/* Priority Ordering Arrows */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex flex-col items-center justify-center gap-0.5">
                          <button
                            type="button"
                            disabled={isTop}
                            onClick={() => handleMovePriority(idx, 'up')}
                            className="p-0.5 rounded text-slate-400 hover:text-slate-900 disabled:opacity-20 hover:bg-slate-200/60"
                            title="Move priority up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <span className="font-mono text-[11px] font-bold text-slate-500">
                            #{rule.priority}
                          </span>
                          <button
                            type="button"
                            disabled={isBottom}
                            onClick={() => handleMovePriority(idx, 'down')}
                            className="p-0.5 rounded text-slate-400 hover:text-slate-900 disabled:opacity-20 hover:bg-slate-200/60"
                            title="Move priority down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      </td>

                      {/* Rule Name & Pattern */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: rule.color || '#3b82f6' }}
                          />
                          <span>{rule.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 font-mono text-xs text-slate-600">
                          <span className="text-[10px] uppercase font-bold text-slate-400">Match:</span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-800 font-semibold">
                            "{rule.pattern}"
                          </span>
                          <span className="text-[10px] text-slate-400">({rule.matchType})</span>
                        </div>
                      </td>

                      {/* Target Category Badge */}
                      <td className="py-3.5 px-4">
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap"
                          style={{
                            backgroundColor: `${rule.color || '#3b82f6'}15`,
                            color: rule.color || '#3b82f6',
                            border: `1px solid ${rule.color || '#3b82f6'}30`,
                          }}
                        >
                          <Tag className="w-3 h-3" />
                          {rule.targetCategory}
                        </span>
                        {rule.type !== 'all' && (
                          <div className="mt-1">
                            <span
                              className={`text-[10px] font-bold uppercase px-1.5 py-0.2 rounded border ${
                                rule.type === 'income'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {rule.type} only
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Match Scope */}
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        <div className="capitalize font-medium">
                          Field:{' '}
                          <span className="font-bold text-slate-800">
                            {rule.matchField === 'any' ? 'All Fields' : rule.matchField}
                          </span>
                        </div>
                        {rule.caseSensitive && (
                          <div className="text-[10px] text-amber-600 font-semibold">
                            Case-sensitive
                          </div>
                        )}
                      </td>

                      {/* Statement Hits */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${
                            hits > 0
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          {hits} {hits === 1 ? 'match' : 'matches'}
                        </span>
                      </td>

                      {/* Enable Toggle Switch */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => onToggleRule(rule.id, !rule.enabled)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                            rule.enabled ? 'bg-blue-600' : 'bg-slate-300'
                          }`}
                          title={rule.enabled ? 'Rule active' : 'Rule disabled'}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                              rule.enabled ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(rule)}
                            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                            title="Edit Rule"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Delete rule "${rule.name}"?`)) {
                                onDeleteRule(rule.id);
                              }
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Delete Rule"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Category Rule Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Wand2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    {editingRule ? 'Edit Category Rule' : 'Create Custom Category Rule'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Define matching parameters to automatically extract and assign categories.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleSaveForm} className="p-6 space-y-5">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Rule Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Rule Label / Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={ruleName}
                  onChange={(e) => setRuleName(e.target.value)}
                  placeholder="e.g. Kling AI Video POS, Shopify Merchant, Mehak Khan Wire"
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:outline-hidden focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Keyword / Pattern & Match Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Match Keyword / Phrase <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={pattern}
                    onChange={(e) => setPattern(e.target.value)}
                    placeholder="e.g. kling, bachat, shopify, mehak"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-mono focus:outline-hidden focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Substring or regular expression to detect in description
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Match Condition
                  </label>
                  <select
                    value={matchType}
                    onChange={(e) => setMatchType(e.target.value as RuleMatchType)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:outline-hidden focus:border-blue-500"
                  >
                    <option value="contains">Contains text (Case-insensitive default)</option>
                    <option value="exact">Exact full match</option>
                    <option value="starts_with">Starts with text</option>
                    <option value="ends_with">Ends with text</option>
                    <option value="regex">Regular Expression (Regex)</option>
                  </select>
                </div>
              </div>

              {/* Match Scope & Transaction Type */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Match Field
                  </label>
                  <select
                    value={matchField}
                    onChange={(e) => setMatchField(e.target.value as RuleMatchField)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-blue-500"
                  >
                    <option value="any">Any (Description + Particulars + Ref)</option>
                    <option value="description">Description Only</option>
                    <option value="particulars">Particulars Note Only</option>
                    <option value="reference">Reference Code Only</option>
                    <option value="provider">Provider / Terminal Only</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Transaction Type
                  </label>
                  <select
                    value={ruleType}
                    onChange={(e) => setRuleType(e.target.value as 'all' | 'income' | 'expense')}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-blue-500"
                  >
                    <option value="all">All (Income + Expense)</option>
                    <option value="expense">Expense / Debit Only</option>
                    <option value="income">Income / Credit Only</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <label className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200 w-full cursor-pointer">
                    <input
                      type="checkbox"
                      checked={caseSensitive}
                      onChange={(e) => setCaseSensitive(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-xs font-semibold text-slate-700">Case-sensitive</span>
                  </label>
                </div>
              </div>

              {/* Target Category Selection & Custom Category Input */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="block text-xs font-bold text-slate-700">
                  Target Category <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <select
                      value={targetCategory}
                      onChange={(e) => {
                        setTargetCategory(e.target.value);
                        setCustomCategoryInput('');
                      }}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-blue-500"
                    >
                      <option value="">-- Choose Existing Category --</option>
                      {existingCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <input
                      type="text"
                      value={customCategoryInput}
                      onChange={(e) => {
                        setCustomCategoryInput(e.target.value);
                        setTargetCategory(e.target.value);
                      }}
                      placeholder="Or type a new custom category..."
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Color Tag Picker */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Category Color Tag
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setRuleColor(c)}
                      className={`w-7 h-7 rounded-full transition-transform flex items-center justify-center ${
                        ruleColor === c ? 'scale-110 ring-2 ring-slate-900 ring-offset-2' : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: c }}
                    >
                      {ruleColor === c && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                    </button>
                  ))}
                  <input
                    type="color"
                    value={ruleColor}
                    onChange={(e) => setRuleColor(e.target.value)}
                    className="w-7 h-7 rounded-full cursor-pointer border-0 bg-transparent p-0"
                    title="Choose custom HEX color"
                  />
                </div>
              </div>

              {/* Live Preview / Rule Tester inside Modal */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  Modal Test Sandbox
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={modalTestText}
                    onChange={(e) => setModalTestText(e.target.value)}
                    placeholder="Enter sample transaction description to test..."
                    className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono"
                  />
                  <div className="shrink-0">
                    {modalLiveMatches ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Matches Rule
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-slate-200 text-slate-600">
                        No match
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Modal Footer Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs sm:text-sm font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold transition-all shadow-xs hover:shadow-md"
                >
                  {editingRule ? 'Save Changes' : 'Create Category Rule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
