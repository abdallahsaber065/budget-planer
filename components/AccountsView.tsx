
import React, { useState } from 'react';
import { Account, Transaction, TransactionType } from '../types';

interface AccountsViewProps {
  accounts: Account[];
  transactions: Transaction[];
  onAddAccount: (acc: Account) => void;
  onDeleteAccount: (id: string) => void;
}

const AccountsView: React.FC<AccountsViewProps> = ({ accounts, transactions, onAddAccount, onDeleteAccount }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newAccount, setNewAccount] = useState<{ name: string; type: string; initialBalance: number }>({ 
    name: '', type: 'BANK', initialBalance: 0 
  });

  const getBalance = (acc: Account) => {
    const balance = transactions
      .filter(t => t.accountId === acc.id)
      .reduce((sum, t) => {
        return t.type === TransactionType.INCOME ? sum + t.amount : sum - t.amount;
      }, acc.initialBalance);
    return balance;
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    onAddAccount({
      id: crypto.randomUUID(),
      name: newAccount.name,
      type: newAccount.type as any,
      initialBalance: newAccount.initialBalance,
      color: 'indigo'
    });
    setIsAdding(false);
    setNewAccount({ name: '', type: 'BANK', initialBalance: 0 });
  };

  const getGradient = (type: string) => {
      switch(type) {
          case 'CASH': return 'from-emerald-600 to-teal-700';
          case 'CREDIT': return 'from-rose-600 to-purple-700';
          case 'SAVINGS': return 'from-blue-600 to-indigo-700';
          default: return 'from-slate-700 to-slate-900';
      }
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
           <h2 className="text-2xl font-bold text-white tracking-tight">Accounts</h2>
           <p className="text-slate-400 text-sm">Your buckets and balances</p>
        </div>
        <button 
            onClick={() => setIsAdding(!isAdding)} 
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl text-sm font-medium shadow-lg shadow-indigo-600/20 transition-all hover:scale-105"
        >
          + Add Account
        </button>
      </div>

      {isAdding && (
         <div className="glass-panel p-6 rounded-3xl animate-slide-up border border-indigo-500/30 ring-1 ring-indigo-500/20">
            <h3 className="text-lg font-bold text-white mb-4">New Account Details</h3>
            <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
               <div className="md:col-span-1">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Name</label>
                  <input type="text" value={newAccount.name} onChange={e => setNewAccount({...newAccount, name: e.target.value})} className="w-full bg-[#020617] border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all" placeholder="e.g. Travel Fund" required />
               </div>
               <div className="md:col-span-1">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Type</label>
                  <select value={newAccount.type} onChange={e => setNewAccount({...newAccount, type: e.target.value})} className="w-full bg-[#020617] border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all appearance-none">
                      <option value="BANK">Bank Account</option>
                      <option value="CASH">Cash / Wallet</option>
                      <option value="CREDIT">Credit Card</option>
                      <option value="SAVINGS">Savings</option>
                  </select>
               </div>
               <div className="md:col-span-1">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Initial Balance</label>
                  <input type="number" value={newAccount.initialBalance} onChange={e => setNewAccount({...newAccount, initialBalance: parseFloat(e.target.value)})} className="w-full bg-[#020617] border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all" placeholder="0.00" />
               </div>
               <button type="submit" className="bg-emerald-500 hover:bg-emerald-400 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-emerald-500/20 transition-all transform active:scale-95">Create Wallet</button>
            </form>
         </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {accounts.map(acc => {
          const balance = getBalance(acc);
          return (
            <div key={acc.id} className={`relative p-6 rounded-3xl overflow-hidden group shadow-2xl transition-all hover:scale-[1.02] duration-300`}>
               {/* Card Background */}
               <div className={`absolute inset-0 bg-gradient-to-br ${getGradient(acc.type)} opacity-90`}></div>
               <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay"></div>
               <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-3xl -mr-10 -mt-10"></div>
               
               {/* Content */}
               <div className="relative z-10 flex flex-col h-48 justify-between">
                  <div className="flex justify-between items-start">
                      <div className="flex flex-col">
                          <span className="text-xs font-bold text-white/60 uppercase tracking-widest mb-1">{acc.type}</span>
                          <h3 className="text-xl font-bold text-white tracking-wide">{acc.name}</h3>
                      </div>
                      <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center">
                          {acc.type === 'CASH' && <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>}
                          {acc.type === 'BANK' && <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" /></svg>}
                          {acc.type === 'CREDIT' && <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>}
                          {acc.type === 'SAVINGS' && <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                      </div>
                  </div>

                  <div>
                      <p className="text-white/60 text-xs mb-1 font-mono tracking-widest">**** **** **** {acc.id.slice(-4)}</p>
                      <p className={`text-3xl font-bold font-mono text-white tracking-tight`}>
                        ${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </p>
                  </div>
               </div>

               {accounts.length > 1 && (
                 <button onClick={() => onDeleteAccount(acc.id)} className="absolute bottom-6 right-6 p-2 rounded-full bg-black/20 text-white/50 hover:bg-red-500 hover:text-white backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                 </button>
               )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AccountsView;
