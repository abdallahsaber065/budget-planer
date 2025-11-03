import React, { useState } from 'react';
import { Budget, Transaction, TransactionType } from '../types';

interface BudgetsViewProps {
  budgets: Budget[];
  transactions: Transaction[];
  onSaveBudget: (budget: Budget) => void;
  onDeleteBudget: (id: string) => void;
}

const BudgetsView: React.FC<BudgetsViewProps> = ({ budgets, transactions, onSaveBudget, onDeleteBudget }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newBudget, setNewBudget] = useState<{ category: string; limit: number }>({ category: '', limit: 0 });

  // Calculate spent amount for each budget based on transactions
  const enrichedBudgets = budgets.map(b => {
      const spent = transactions
        .filter(t => t.type === TransactionType.EXPENSE && t.category.toLowerCase() === b.category.toLowerCase())
        .reduce((sum, t) => sum + t.amount, 0);
      return { ...b, spent };
  });

  const handleAdd = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newBudget.category || newBudget.limit <= 0) return;
      onSaveBudget({
          id: crypto.randomUUID(),
          category: newBudget.category,
          limit: newBudget.limit,
          spent: 0
      });
      setNewBudget({ category: '', limit: 0 });
      setIsAdding(false);
  };

  return (
    <div className="space-y-8">
        <div className="flex justify-between items-center">
             <div>
                <h2 className="text-2xl font-bold text-white">Monthly Budgets</h2>
                <p className="text-slate-400 text-sm">Track spending limits per category</p>
             </div>
             <button 
                onClick={() => setIsAdding(!isAdding)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-indigo-600/20"
             >
                + Add Budget
             </button>
        </div>

        {isAdding && (
            <div className="glass p-6 rounded-2xl animate-fade-in border border-slate-700/50">
                <form onSubmit={handleAdd} className="flex flex-col md:flex-row gap-4 items-end">
                    <div className="flex-1 w-full">
                        <label className="block text-xs font-medium text-slate-400 mb-1">Category Name</label>
                        <input 
                            type="text" 
                            value={newBudget.category}
                            onChange={e => setNewBudget({...newBudget, category: e.target.value})}
                            placeholder="e.g. Food, Transport"
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-indigo-500"
                            required
                        />
                    </div>
                    <div className="flex-1 w-full">
                        <label className="block text-xs font-medium text-slate-400 mb-1">Monthly Limit ($)</label>
                        <input 
                            type="number" 
                            value={newBudget.limit || ''}
                            onChange={e => setNewBudget({...newBudget, limit: parseFloat(e.target.value)})}
                            placeholder="500"
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-indigo-500"
                            required
                        />
                    </div>
                    <button type="submit" className="bg-emerald-500 hover:bg-emerald-400 text-white px-6 py-2 rounded-lg font-medium transition-colors">
                        Save
                    </button>
                </form>
            </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {enrichedBudgets.map(budget => {
                const percentage = Math.min(100, (budget.spent / budget.limit) * 100);
                const isOver = budget.spent > budget.limit;
                
                return (
                    <div key={budget.id} className="glass p-6 rounded-2xl border border-slate-700/50 relative overflow-hidden group">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h3 className="text-lg font-semibold text-white">{budget.category}</h3>
                                <p className="text-sm text-slate-400">${budget.spent.toFixed(0)} / ${budget.limit.toFixed(0)}</p>
                            </div>
                            <div className={`text-xs font-bold px-2 py-1 rounded-full ${isOver ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                                {percentage.toFixed(0)}%
                            </div>
                        </div>
                        
                        <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden mb-2">
                            <div 
                                className={`h-full rounded-full transition-all duration-500 ${isOver ? 'bg-rose-500' : 'bg-gradient-to-r from-indigo-500 to-cyan-400'}`}
                                style={{ width: `${percentage}%` }}
                            ></div>
                        </div>
                        
                        <button 
                            onClick={() => onDeleteBudget(budget.id)}
                            className="absolute top-4 right-4 text-slate-600 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                        </button>
                    </div>
                );
            })}
            
            {enrichedBudgets.length === 0 && !isAdding && (
                <div className="col-span-full py-10 text-center text-slate-500 border-2 border-dashed border-slate-800 rounded-2xl">
                    No budgets set. Create one to start tracking!
                </div>
            )}
        </div>
    </div>
  );
};

export default BudgetsView;
