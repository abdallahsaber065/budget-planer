
import React, { useState } from 'react';
import { Transaction, TransactionType, Account } from '../types';

interface TransactionsViewProps {
  transactions: Transaction[];
  accounts: Account[];
  onDelete: (id: string) => void;
  onUpdate: (transaction: Transaction) => void;
}

const TransactionsView: React.FC<TransactionsViewProps> = ({ transactions, accounts, onDelete, onUpdate }) => {
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Transaction | null>(null);

  const getAccountName = (id: string) => accounts.find(a => a.id === id)?.name || 'Unknown';

  const filtered = transactions.filter(t => {
    const matchesFilter = filter === 'all' || 
      (filter === 'income' && t.type === TransactionType.INCOME) || 
      (filter === 'expense' && t.type === TransactionType.EXPENSE);
    
    const matchesSearch = t.merchant.toLowerCase().includes(searchTerm.toLowerCase()) || 
      t.category.toLowerCase().includes(searchTerm.toLowerCase()) || 
      t.description.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesFilter && matchesSearch;
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const startEdit = (t: Transaction) => {
    setEditingId(t.id);
    setEditForm({ ...t });
  };

  const saveEdit = () => {
    if (editForm) {
      onUpdate(editForm);
      setEditingId(null);
      setEditForm(null);
    }
  };

  return (
    <div className="space-y-6">
       <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white tracking-tight">Transactions</h2>
            <p className="text-slate-400 text-sm">Manage and review your financial history</p>
          </div>
          <div className="flex gap-3 w-full md:w-auto bg-slate-900/50 p-1 rounded-xl border border-white/5">
             <div className="relative group">
                 <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-indigo-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                 <input 
                    type="text" 
                    placeholder="Search merchant, category..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="bg-transparent border-none outline-none text-sm text-white pl-9 pr-4 py-2 w-full md:w-64 placeholder-slate-600"
                 />
             </div>
             <div className="w-px bg-slate-800 my-1"></div>
             <select 
                value={filter} 
                onChange={(e) => setFilter(e.target.value as any)}
                className="bg-transparent border-none outline-none text-sm text-slate-300 font-medium px-2 py-2 hover:text-white cursor-pointer"
             >
                <option value="all" className="bg-slate-900 text-white">All Types</option>
                <option value="expense" className="bg-slate-900 text-white">Expenses</option>
                <option value="income" className="bg-slate-900 text-white">Income</option>
             </select>
          </div>
       </div>

       <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
                <thead>
                    <tr className="bg-slate-900/50 border-b border-white/5">
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Merchant</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Account</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Category</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Amount</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                    {filtered.map((t) => (
                        <tr key={t.id} className="hover:bg-indigo-500/5 transition-colors group">
                            {editingId === t.id && editForm ? (
                                <>
                                  <td className="px-6 py-4"><input type="date" value={editForm.date.split('T')[0]} onChange={e => setEditForm({...editForm, date: e.target.value})} className="bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white focus:border-indigo-500 outline-none" /></td>
                                  <td className="px-6 py-4"><input type="text" value={editForm.merchant} onChange={e => setEditForm({...editForm, merchant: e.target.value})} className="bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white focus:border-indigo-500 outline-none w-full" /></td>
                                  <td className="px-6 py-4">
                                      <select value={editForm.accountId} onChange={e => setEditForm({...editForm, accountId: e.target.value})} className="bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white focus:border-indigo-500 outline-none">
                                          {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                                      </select>
                                  </td>
                                  <td className="px-6 py-4"><input type="text" value={editForm.category} onChange={e => setEditForm({...editForm, category: e.target.value})} className="bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white focus:border-indigo-500 outline-none w-full" /></td>
                                  <td className="px-6 py-4 text-right"><input type="number" value={editForm.amount} onChange={e => setEditForm({...editForm, amount: parseFloat(e.target.value)})} className="bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white focus:border-indigo-500 outline-none w-24 text-right" /></td>
                                  <td className="px-6 py-4 text-center flex gap-2 justify-center">
                                      <button onClick={saveEdit} className="p-1.5 bg-emerald-500/10 text-emerald-400 rounded-lg hover:bg-emerald-500 hover:text-white transition-colors"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg></button>
                                      <button onClick={() => setEditingId(null)} className="p-1.5 bg-slate-700/50 text-slate-400 rounded-lg hover:bg-slate-600 hover:text-white transition-colors"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg></button>
                                  </td>
                                </>
                            ) : (
                                <>
                                  <td className="px-6 py-4 text-sm font-medium text-slate-400 whitespace-nowrap font-mono">{new Date(t.date).toLocaleDateString()}</td>
                                  <td className="px-6 py-4">
                                      <div className="flex flex-col">
                                          <span className="text-sm font-semibold text-white">{t.merchant}</span>
                                          <span className="text-[10px] text-slate-500">{t.description}</span>
                                      </div>
                                  </td>
                                  <td className="px-6 py-4">
                                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-indigo-300 border border-white/5">
                                          {getAccountName(t.accountId)}
                                      </span>
                                  </td>
                                  <td className="px-6 py-4">
                                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-medium bg-slate-800/50 text-slate-300">
                                          <div className="w-1.5 h-1.5 rounded-full bg-slate-500"></div>
                                          {t.category}
                                      </span>
                                  </td>
                                  <td className={`px-6 py-4 text-sm font-bold text-right font-mono ${t.type === TransactionType.INCOME ? 'text-emerald-400' : 'text-slate-200'}`}>
                                      {t.type === TransactionType.INCOME ? '+' : '-'}${t.amount.toFixed(2)}
                                  </td>
                                  <td className="px-6 py-4 text-center">
                                      <div className="flex gap-2 justify-center opacity-0 group-hover:opacity-100 transition-opacity transform translate-x-2 group-hover:translate-x-0">
                                          <button onClick={() => startEdit(t)} className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors">
                                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                                          </button>
                                          <button onClick={() => onDelete(t.id)} className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors">
                                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                          </button>
                                      </div>
                                  </td>
                                </>
                            )}
                        </tr>
                    ))}
                    {filtered.length === 0 && (
                        <tr>
                            <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                                No transactions found matching your filters.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
          </div>
       </div>
    </div>
  );
};

export default TransactionsView;
