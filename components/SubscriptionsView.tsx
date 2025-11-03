import React, { useMemo } from 'react';
import { Transaction, TransactionType } from '../types';

interface SubscriptionsViewProps {
  transactions: Transaction[];
}

const SubscriptionsView: React.FC<SubscriptionsViewProps> = ({ transactions }) => {
  // Logic to detect recurring or explicitly marked recurring transactions
  const subscriptions = useMemo(() => {
    // 1. Get marked ones
    const marked = transactions.filter(t => t.isRecurring);
    
    // 2. Simple detection logic (Same amount & merchant > 2 times)
    const candidates = transactions.filter(t => t.type === TransactionType.EXPENSE && !t.isRecurring);
    const map = new Map<string, Transaction[]>();
    candidates.forEach(t => {
       const key = `${t.merchant}-${t.amount}`;
       if(!map.has(key)) map.set(key, []);
       map.get(key)?.push(t);
    });

    const detected: any[] = [];
    map.forEach((txs, key) => {
        if(txs.length >= 2) {
             // Basic detection success
             detected.push({ ...txs[0], isRecurring: true, description: 'Auto-Detected Recurring' });
        }
    });

    return [...marked, ...detected];
  }, [transactions]);

  const totalMonthly = subscriptions.reduce((sum, s) => sum + s.amount, 0);

  return (
    <div className="space-y-8">
       <div>
            <h2 className="text-2xl font-bold text-white">Subscriptions</h2>
            <p className="text-slate-400 text-sm">Recurring expenses detected by AI or marked by you.</p>
       </div>

       <div className="glass p-8 rounded-2xl flex items-center justify-between border-l-4 border-rose-500">
           <div>
               <p className="text-slate-400 font-medium">Estimated Monthly Cost</p>
               <h3 className="text-4xl font-bold text-white mt-1">${totalMonthly.toFixed(2)}</h3>
           </div>
           <div className="w-16 h-16 bg-rose-500/20 rounded-full flex items-center justify-center text-rose-500">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
           </div>
       </div>

       <div className="grid grid-cols-1 gap-4">
           {subscriptions.map((sub, idx) => (
               <div key={idx} className="glass p-4 rounded-xl flex items-center justify-between hover:bg-slate-800/50 transition-colors">
                   <div className="flex items-center gap-4">
                       <div className="w-12 h-12 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xl">
                           {sub.merchant.charAt(0)}
                       </div>
                       <div>
                           <h4 className="font-bold text-white text-lg">{sub.merchant}</h4>
                           <p className="text-sm text-slate-400">{sub.category} • {sub.description}</p>
                       </div>
                   </div>
                   <div className="text-right">
                       <p className="text-xl font-bold text-rose-400">-${sub.amount.toFixed(2)}</p>
                       <p className="text-xs text-slate-500">/ month</p>
                   </div>
               </div>
           ))}
           {subscriptions.length === 0 && (
               <div className="p-10 text-center text-slate-500 border-2 border-dashed border-slate-700 rounded-2xl">
                   No subscriptions detected yet. Keep adding transactions!
               </div>
           )}
       </div>
    </div>
  );
};

export default SubscriptionsView;
