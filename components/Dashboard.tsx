
import React, { useMemo } from 'react';
import { Transaction, TransactionType, Budget } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend, AreaChart, Area, XAxis, YAxis, CartesianGrid } from 'recharts';

interface DashboardProps {
  transactions: Transaction[];
  budgets: Budget[];
}

const COLORS = ['#6366f1', '#10b981', '#f43f5e', '#f59e0b', '#8b5cf6', '#06b6d4'];

const Dashboard: React.FC<DashboardProps> = ({ transactions, budgets }) => {
  
  const summary = useMemo(() => {
    const income = transactions
      .filter(t => t.type === TransactionType.INCOME)
      .reduce((acc, t) => acc + t.amount, 0);
    const expense = transactions
      .filter(t => t.type === TransactionType.EXPENSE)
      .reduce((acc, t) => acc + t.amount, 0);
    return { income, expense, balance: income - expense };
  }, [transactions]);

  const categoryData = useMemo(() => {
    const expenses = transactions.filter(t => t.type === TransactionType.EXPENSE);
    const groups: Record<string, number> = {};
    expenses.forEach(t => {
      groups[t.category] = (groups[t.category] || 0) + t.amount;
    });
    return Object.entries(groups).map(([name, value]) => ({ name, value }));
  }, [transactions]);

  const chartData = useMemo(() => {
    const groups: Record<string, number> = {};
    const sorted = [...transactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    if (sorted.length === 0) return [];
    sorted.forEach(t => {
        const date = new Date(t.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        const val = t.type === TransactionType.EXPENSE ? -t.amount : t.amount;
        groups[date] = (groups[date] || 0) + val;
    });
    return Object.entries(groups).map(([date, amount]) => ({ date, amount }));
  }, [transactions]);

  const activeBudgets = useMemo(() => {
      return budgets.map(b => {
        const spent = transactions
            .filter(t => t.type === TransactionType.EXPENSE && t.category.toLowerCase() === b.category.toLowerCase())
            .reduce((sum, t) => sum + t.amount, 0);
        return { ...b, spent };
      }).filter(b => b.spent > 0 || b.limit > 0).slice(0, 3);
  }, [budgets, transactions]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#0f172a] border border-slate-700/50 p-3 rounded-xl shadow-xl">
          <p className="text-slate-300 text-xs mb-1">{label}</p>
          <p className="text-indigo-400 font-bold text-lg">
            ${payload[0].value.toFixed(2)}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8 pb-20">
      
      {/* Bento Grid Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-6 rounded-3xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl -mr-16 -mt-16 transition-all group-hover:bg-indigo-500/20"></div>
          <div className="flex items-start justify-between mb-4">
             <div className="p-3 bg-indigo-500/20 rounded-2xl text-indigo-400">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
             </div>
             <span className="text-xs font-bold text-indigo-300/50 uppercase tracking-wider">Net Worth</span>
          </div>
          <h3 className="text-4xl font-bold text-white tracking-tight mb-1">${summary.balance.toFixed(2)}</h3>
          <p className="text-slate-400 text-sm">Total available funds</p>
        </div>

        <div className="glass-card p-6 rounded-3xl relative overflow-hidden group">
           <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl -mr-16 -mt-16 transition-all group-hover:bg-emerald-500/20"></div>
           <div className="flex items-start justify-between mb-4">
             <div className="p-3 bg-emerald-500/20 rounded-2xl text-emerald-400">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 11l5-5m0 0l5 5m-5-5v12"></path></svg>
             </div>
             <span className="text-xs font-bold text-emerald-300/50 uppercase tracking-wider">Income</span>
          </div>
          <h3 className="text-4xl font-bold text-emerald-400 tracking-tight mb-1">+${summary.income.toFixed(2)}</h3>
          <p className="text-slate-400 text-sm">Total earnings</p>
        </div>

        <div className="glass-card p-6 rounded-3xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 rounded-full blur-3xl -mr-16 -mt-16 transition-all group-hover:bg-rose-500/20"></div>
          <div className="flex items-start justify-between mb-4">
             <div className="p-3 bg-rose-500/20 rounded-2xl text-rose-400">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 13l-5 5m0 0l-5-5m5 5V6"></path></svg>
             </div>
             <span className="text-xs font-bold text-rose-300/50 uppercase tracking-wider">Expenses</span>
          </div>
          <h3 className="text-4xl font-bold text-rose-400 tracking-tight mb-1">-${summary.expense.toFixed(2)}</h3>
          <p className="text-slate-400 text-sm">Total spending</p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Chart Section */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-3xl">
          <div className="flex items-center justify-between mb-6">
             <h3 className="text-lg font-bold text-white">Cash Flow Analytics</h3>
             <select className="bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-400 px-2 py-1 outline-none">
                <option>Last 30 Days</option>
                <option>This Year</option>
             </select>
          </div>
          
          <div className="h-[350px] w-full">
             {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorAmt" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis 
                    dataKey="date" 
                    stroke="#475569" 
                    fontSize={11} 
                    tickLine={false} 
                    axisLine={false} 
                    tickMargin={10}
                />
                <YAxis 
                    stroke="#475569" 
                    fontSize={11} 
                    tickLine={false} 
                    axisLine={false} 
                    tickFormatter={(value) => `$${value}`} 
                />
                <RechartsTooltip content={<CustomTooltip />} cursor={{ stroke: '#6366f1', strokeWidth: 1, strokeDasharray: '5 5' }} />
                <Area 
                    type="monotone" 
                    dataKey="amount" 
                    stroke="#6366f1" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#colorAmt)" 
                    activeDot={{ r: 6, strokeWidth: 0, fill: '#fff' }}
                />
              </AreaChart>
            </ResponsiveContainer>
             ) : (
                 <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-2">
                    <svg className="w-10 h-10 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 012 2h2a2 2 0 012-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path></svg>
                    <p className="text-sm font-medium">No transaction data yet</p>
                 </div>
             )}
          </div>
        </div>

        {/* Right Column: Spending & Activity */}
        <div className="space-y-6">
            <div className="glass-panel p-6 rounded-3xl h-[400px] flex flex-col">
              <h3 className="text-lg font-bold text-white mb-4">Spending by Category</h3>
              <div className="flex-1 relative">
                {categoryData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                        stroke="none"
                      >
                        {categoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <RechartsTooltip 
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#f8fafc', padding: '8px 12px' }}
                        itemStyle={{ fontSize: '12px' }}
                      />
                      <Legend 
                        verticalAlign="bottom" 
                        height={36} 
                        iconType="circle" 
                        iconSize={8}
                        wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                    <div className="flex items-center justify-center h-full text-slate-500">No data</div>
                )}
                 {categoryData.length > 0 && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none pb-8">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Breakdown</span>
                    </div>
                )}
              </div>
            </div>
        </div>
      </div>

      {/* Bottom Section: Budgets & Recent */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-panel p-6 rounded-3xl">
             <div className="flex justify-between items-center mb-6">
                 <h3 className="text-lg font-bold text-white">Active Budgets</h3>
                 <span className="text-xs text-indigo-400 font-medium cursor-pointer hover:text-indigo-300">View All</span>
             </div>
             
             <div className="space-y-5">
                 {activeBudgets.length > 0 ? activeBudgets.map(budget => {
                     const pct = Math.min(100, (budget.spent / budget.limit) * 100);
                     return (
                         <div key={budget.id}>
                             <div className="flex justify-between text-sm mb-2 font-medium">
                                 <span className="text-slate-200">{budget.category}</span>
                                 <span className={pct > 100 ? 'text-rose-400' : 'text-slate-400'}>
                                     ${budget.spent} <span className="text-slate-600">/</span> ${budget.limit}
                                 </span>
                             </div>
                             <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                                 <div 
                                    className={`h-full rounded-full transition-all duration-1000 ease-out ${pct > 100 ? 'bg-rose-500' : 'bg-gradient-to-r from-indigo-500 to-cyan-400'}`}
                                    style={{ width: `${pct}%` }}
                                 ></div>
                             </div>
                         </div>
                     );
                 }) : (
                     <div className="p-4 border border-dashed border-slate-700 rounded-xl text-center">
                         <p className="text-slate-500 text-sm">No active budgets. Create one to track spending!</p>
                     </div>
                 )}
             </div>
          </div>

          <div className="glass-panel p-6 rounded-3xl">
             <h3 className="text-lg font-bold text-white mb-6">Recent Activity</h3>
             <div className="space-y-4">
                 {transactions.slice().reverse().slice(0, 4).map(t => (
                     <div key={t.id} className="flex items-center justify-between p-3 -mx-2 hover:bg-white/5 rounded-xl transition-colors cursor-pointer group">
                         <div className="flex items-center gap-4">
                             <div className={`w-10 h-10 rounded-full flex items-center justify-center shadow-lg ${
                                 t.type === TransactionType.INCOME ? 'bg-emerald-500/10 text-emerald-400 shadow-emerald-500/10' : 'bg-rose-500/10 text-rose-400 shadow-rose-500/10'
                             }`}>
                                 {t.type === TransactionType.INCOME ? 
                                     <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 11l5-5m0 0l5 5m-5-5v12"></path></svg> :
                                     <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 13l-5 5m0 0l-5-5m5 5V6"></path></svg>
                                 }
                             </div>
                             <div>
                                 <p className="text-sm font-semibold text-white group-hover:text-indigo-300 transition-colors">{t.merchant}</p>
                                 <p className="text-xs text-slate-500">{new Date(t.date).toLocaleDateString()} • {t.category}</p>
                             </div>
                         </div>
                         <span className={`font-bold font-mono ${t.type === TransactionType.INCOME ? 'text-emerald-400' : 'text-slate-200'}`}>
                             {t.type === TransactionType.INCOME ? '+' : ''}${t.amount.toFixed(2)}
                         </span>
                     </div>
                 ))}
                 {transactions.length === 0 && <p className="text-slate-500 text-sm text-center py-4">No recent transactions.</p>}
             </div>
          </div>
      </div>
    </div>
  );
};

export default Dashboard;
