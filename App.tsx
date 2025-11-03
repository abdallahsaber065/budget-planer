
import React, { useState, useEffect } from 'react';
import { Transaction, Budget, Goal, Account, View } from './types';
import { loadData, saveData } from './services/storage';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import SmartEntry from './components/SmartEntry';
import Chat from './components/Chat';
import TransactionsView from './components/TransactionsView';
import BudgetsView from './components/BudgetsView';
import GoalsView from './components/GoalsView';
import AccountsView from './components/AccountsView';
import SubscriptionsView from './components/SubscriptionsView';
import SettingsView from './components/SettingsView';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  
  // Data State
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);

  // Load data
  useEffect(() => {
    const data = loadData();
    setTransactions(data.transactions);
    setBudgets(data.budgets);
    setGoals(data.goals);
    setAccounts(data.accounts);
  }, []);

  // Save data effect
  useEffect(() => {
    saveData({ transactions, budgets, goals, accounts });
  }, [transactions, budgets, goals, accounts]);

  // --- Handlers ---

  const addTransaction = (t: Omit<Transaction, 'id'>) => {
    const newTransaction: Transaction = { ...t, id: crypto.randomUUID() };
    setTransactions(prev => [...prev, newTransaction]);
  };

  const updateTransaction = (updated: Transaction) => {
    setTransactions(prev => prev.map(t => t.id === updated.id ? updated : t));
  };

  const deleteTransaction = (id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
  };

  const saveBudget = (budget: Budget) => setBudgets(prev => [...prev, budget]);
  const deleteBudget = (id: string) => setBudgets(prev => prev.filter(b => b.id !== id));

  const saveGoal = (goal: Goal) => setGoals(prev => [...prev, goal]);
  const updateGoal = (id: string, amount: number) => setGoals(prev => prev.map(g => g.id === id ? { ...g, currentAmount: amount } : g));
  const deleteGoal = (id: string) => setGoals(prev => prev.filter(g => g.id !== id));

  const addAccount = (acc: Account) => setAccounts(prev => [...prev, acc]);
  const deleteAccount = (id: string) => setAccounts(prev => prev.filter(a => a.id !== id));

  const updateGoalByName = (name: string, amountToAdd: number) => {
    const goal = goals.find(g => g.name.toLowerCase().includes(name.toLowerCase()));
    if (goal) updateGoal(goal.id, goal.currentAmount + amountToAdd);
  };

  const handleImport = (jsonString: string) => {
      try {
          localStorage.setItem('finance_ai_data_v3', jsonString);
          window.location.reload();
      } catch (e) {
          alert("Invalid backup file.");
      }
  };

  const handleReset = () => {
    if(confirm("Are you sure? This will wipe all data.")) {
        localStorage.clear();
        window.location.reload();
    }
  };

  // --- Render Views ---

  const renderContent = () => {
    switch (currentView) {
      case 'dashboard':
        return (
          <div className="animate-fade-in space-y-8">
             <section>
                <SmartEntry 
                  onAddTransaction={addTransaction} 
                  onEditTransaction={updateTransaction}
                  onUpdateGoal={updateGoalByName}
                  goals={goals}
                  accounts={accounts}
                  transactions={transactions}
                />
             </section>
             <Dashboard transactions={transactions} budgets={budgets} />
          </div>
        );
      case 'transactions':
        return <div className="animate-slide-up"><TransactionsView transactions={transactions} accounts={accounts} onDelete={deleteTransaction} onUpdate={updateTransaction} /></div>;
      case 'accounts':
        return <div className="animate-slide-up"><AccountsView accounts={accounts} transactions={transactions} onAddAccount={addAccount} onDeleteAccount={deleteAccount} /></div>;
      case 'budgets':
        return <div className="animate-slide-up"><BudgetsView budgets={budgets} transactions={transactions} onSaveBudget={saveBudget} onDeleteBudget={deleteBudget} /></div>;
      case 'goals':
        return <div className="animate-slide-up"><GoalsView goals={goals} onSaveGoal={saveGoal} onUpdateGoal={updateGoal} onDeleteGoal={deleteGoal} /></div>;
      case 'subscriptions':
        return <div className="animate-slide-up"><SubscriptionsView transactions={transactions} /></div>;
      case 'settings':
        return <div className="animate-slide-up"><SettingsView onImport={handleImport} onReset={handleReset} /></div>;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen text-slate-200 font-sans selection:bg-indigo-500/30 selection:text-white relative overflow-hidden">
      {/* Background Ambience */}
      <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-900/10 rounded-full blur-[120px] animate-blob"></div>
          <div className="absolute top-[20%] right-[-10%] w-[35%] h-[35%] bg-purple-900/10 rounded-full blur-[100px] animate-blob animation-delay-2000"></div>
          <div className="absolute bottom-[-10%] left-[20%] w-[40%] h-[40%] bg-emerald-900/10 rounded-full blur-[120px] animate-blob animation-delay-4000"></div>
      </div>

      <Sidebar currentView={currentView} onChangeView={setCurrentView} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="lg:pl-72 flex flex-col min-h-screen transition-all duration-300 relative z-10">
        <header className="lg:hidden flex items-center justify-between p-4 border-b border-white/5 bg-background/80 backdrop-blur-xl sticky top-0 z-30">
             <div className="flex items-center gap-3">
                 <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                    <span className="font-bold text-white text-sm">F</span>
                 </div>
                 <span className="font-bold text-white tracking-tight">FinanceAI</span>
             </div>
             <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-slate-400 hover:text-white transition-colors">
                 <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
             </button>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl mx-auto w-full">
            {renderContent()}
        </main>
      </div>

      {/* Floating Chat Button */}
      <button 
        onClick={() => setIsChatOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl shadow-xl shadow-indigo-500/30 flex items-center justify-center text-white hover:scale-105 hover:shadow-indigo-500/50 transition-all duration-300 z-40 group border border-white/10"
      >
        <svg className="w-7 h-7 group-hover:rotate-12 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>
      </button>

      <Chat 
        transactions={transactions} 
        accounts={accounts}
        goals={goals}
        onAddTransaction={addTransaction}
        onEditTransaction={updateTransaction}
        onUpdateGoal={updateGoalByName}
        isOpen={isChatOpen} 
        onClose={() => setIsChatOpen(false)} 
      />
    </div>
  );
};

export default App;
