import React, { useState } from 'react';
import { Goal } from '../types';

interface GoalsViewProps {
  goals: Goal[];
  onSaveGoal: (goal: Goal) => void;
  onUpdateGoal: (id: string, amount: number) => void;
  onDeleteGoal: (id: string) => void;
}

const GoalsView: React.FC<GoalsViewProps> = ({ goals, onSaveGoal, onUpdateGoal, onDeleteGoal }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newGoal, setNewGoal] = useState<{ name: string; target: number; current: number }>({ name: '', target: 0, current: 0 });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoal.name || newGoal.target <= 0) return;
    onSaveGoal({
        id: crypto.randomUUID(),
        name: newGoal.name,
        targetAmount: newGoal.target,
        currentAmount: newGoal.current,
        color: 'indigo'
    });
    setNewGoal({ name: '', target: 0, current: 0 });
    setIsAdding(false);
  };

  return (
    <div className="space-y-8">
         <div className="flex justify-between items-center">
             <div>
                <h2 className="text-2xl font-bold text-white">Savings Goals</h2>
                <p className="text-slate-400 text-sm">Visualize your dreams</p>
             </div>
             <button 
                onClick={() => setIsAdding(!isAdding)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-indigo-600/20"
             >
                + Add Goal
             </button>
        </div>

         {isAdding && (
            <div className="glass p-6 rounded-2xl animate-fade-in border border-slate-700/50">
                <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                    <div className="md:col-span-2">
                        <label className="block text-xs font-medium text-slate-400 mb-1">Goal Name</label>
                        <input 
                            type="text" 
                            value={newGoal.name}
                            onChange={e => setNewGoal({...newGoal, name: e.target.value})}
                            placeholder="e.g. New Car, Vacation"
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-indigo-500"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1">Target Amount</label>
                        <input 
                            type="number" 
                            value={newGoal.target || ''}
                            onChange={e => setNewGoal({...newGoal, target: parseFloat(e.target.value)})}
                            placeholder="10000"
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-indigo-500"
                            required
                        />
                    </div>
                     <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1">Current Saved</label>
                        <input 
                            type="number" 
                            value={newGoal.current || ''}
                            onChange={e => setNewGoal({...newGoal, current: parseFloat(e.target.value)})}
                            placeholder="0"
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-indigo-500"
                        />
                    </div>
                    <button type="submit" className="bg-emerald-500 hover:bg-emerald-400 text-white px-6 py-2 rounded-lg font-medium transition-colors md:col-span-4">
                        Start Saving
                    </button>
                </form>
            </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {goals.map(goal => {
                const percentage = Math.min(100, (goal.currentAmount / goal.targetAmount) * 100);
                return (
                    <div key={goal.id} className="glass p-6 rounded-2xl border border-slate-700/50 flex flex-col justify-between h-full relative group">
                        <div>
                            <div className="flex justify-between items-start mb-2">
                                <h3 className="text-xl font-bold text-white">{goal.name}</h3>
                                <div className="bg-indigo-500/20 text-indigo-300 text-xs px-2 py-1 rounded-full font-mono">
                                    {percentage.toFixed(1)}%
                                </div>
                            </div>
                            <p className="text-slate-400 text-sm mb-6">
                                <span className="text-white font-medium">${goal.currentAmount.toLocaleString()}</span> of ${goal.targetAmount.toLocaleString()}
                            </p>
                        
                            <div className="w-full h-4 bg-slate-800 rounded-full overflow-hidden mb-6 relative">
                                <div 
                                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.4)]"
                                    style={{ width: `${percentage}%` }}
                                ></div>
                            </div>
                        </div>

                        <div className="flex gap-2 mt-auto">
                            <button 
                                onClick={() => {
                                    const amount = prompt("Add amount to savings:");
                                    if(amount) onUpdateGoal(goal.id, goal.currentAmount + parseFloat(amount));
                                }}
                                className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-2 rounded-lg text-sm transition-colors"
                            >
                                + Add Funds
                            </button>
                             <button 
                                onClick={() => onDeleteGoal(goal.id)}
                                className="px-3 py-2 text-slate-500 hover:text-rose-500 hover:bg-slate-800 rounded-lg transition-colors"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                            </button>
                        </div>
                    </div>
                );
            })}
             {goals.length === 0 && !isAdding && (
                <div className="col-span-full py-16 text-center text-slate-500 border-2 border-dashed border-slate-800 rounded-2xl">
                    No active goals.
                </div>
            )}
        </div>
    </div>
  );
};

export default GoalsView;
