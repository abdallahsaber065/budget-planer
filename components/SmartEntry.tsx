
import React, { useState, useRef, useEffect } from 'react';
import { Transaction, TransactionType, Goal, Account } from '../types';
import { processInput, ExtractedAction } from '../services/gemini';

interface SmartEntryProps {
  onAddTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  onEditTransaction: (transaction: Transaction) => void;
  onUpdateGoal?: (goalName: string, amountToAdd: number) => void;
  goals: Goal[];
  accounts: Account[];
  transactions: Transaction[];
}

const SmartEntry: React.FC<SmartEntryProps> = ({ onAddTransaction, onEditTransaction, onUpdateGoal, goals, accounts, transactions }) => {
  const [activeTab, setActiveTab] = useState<'text' | 'media'>('text');
  const [inputText, setInputText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [status, setStatus] = useState<{ type: 'idle' | 'loading' | 'success' | 'error', message: string }>({ type: 'idle', message: '' });
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputText(prev => (prev ? prev + ' ' + transcript : transcript));
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setStatus({ type: 'loading', message: "Listening..." });
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  const processExtractedActions = (actions: ExtractedAction[]) => {
    if (actions.length === 0) {
      setStatus({ type: 'error', message: "No actionable info found." });
      return;
    }

    let txCount = 0;
    let goalCount = 0;
    let editCount = 0;

    actions.forEach(action => {
      if (action.actionType === 'EDIT_TRANSACTION' && action.transactionId) {
          const existing = transactions.find(t => t.id === action.transactionId);
          if (existing) {
              const updatedTx: Transaction = {
                  ...existing,
                  amount: action.amount !== undefined ? action.amount : existing.amount,
                  merchant: action.merchant || existing.merchant,
                  category: action.category || existing.category,
                  description: action.description || existing.description,
                  accountId: action.accountId || existing.accountId,
                  date: action.date || existing.date
              };
              onEditTransaction(updatedTx);
              editCount++;
          }
      } else if (action.actionType === 'TRANSACTION' && action.amount !== undefined) {
        const newTx: Omit<Transaction, 'id'> = {
          date: action.date || new Date().toISOString(),
          amount: action.amount,
          type: (action.type as TransactionType) || TransactionType.EXPENSE,
          category: action.category || 'Uncategorized',
          merchant: action.merchant || 'Unknown',
          description: action.description || 'Quick Add',
          accountId: action.accountId || accounts[0].id,
          isRecurring: action.isRecurring
        };
        onAddTransaction(newTx);
        txCount++;
      } else if (action.actionType === 'TRANSFER' && action.accountId && action.toAccountId && action.amount !== undefined) {
         const withdrawal: Omit<Transaction, 'id'> = {
             date: action.date || new Date().toISOString(),
             amount: action.amount,
             type: TransactionType.EXPENSE,
             category: 'Transfer',
             merchant: 'Transfer Out',
             description: `Transfer to ${accounts.find(a => a.id === action.toAccountId)?.name}`,
             accountId: action.accountId
         };
         const deposit: Omit<Transaction, 'id'> = {
             date: action.date || new Date().toISOString(),
             amount: action.amount,
             type: TransactionType.INCOME,
             category: 'Transfer',
             merchant: 'Transfer In',
             description: `Transfer from ${accounts.find(a => a.id === action.accountId)?.name}`,
             accountId: action.toAccountId
         };
         onAddTransaction(withdrawal);
         onAddTransaction(deposit);
         txCount += 2;
      } else if (action.actionType === 'GOAL_CONTRIBUTION' && action.goalName && onUpdateGoal && action.amount !== undefined) {
        onUpdateGoal(action.goalName, action.amount);
        if (action.accountId) {
             const withdrawal: Omit<Transaction, 'id'> = {
                date: action.date || new Date().toISOString(),
                amount: action.amount,
                type: TransactionType.EXPENSE,
                category: 'Savings',
                merchant: 'Goal Contribution',
                description: `Added to goal: ${action.goalName}`,
                accountId: action.accountId
            };
            onAddTransaction(withdrawal);
        }
        goalCount++;
      }
    });

    const parts = [];
    if(txCount > 0) parts.push(`${txCount} added`);
    if(editCount > 0) parts.push(`${editCount} edited`);
    if(goalCount > 0) parts.push(`${goalCount} goals`);
    
    setStatus({ type: 'success', message: `Executed: ${parts.join(', ')}` });
    setTimeout(() => setStatus({ type: 'idle', message: '' }), 4000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((activeTab === 'text' && !inputText.trim()) || (activeTab === 'media' && !selectedFile)) return;

    setIsProcessing(true);
    setStatus({ type: 'loading', message: 'AI Agent Thinking...' });

    try {
      const recentTxString = transactions
          .slice(-15)
          .map(t => `ID: ${t.id} | Date: ${t.date.split('T')[0]} | Merchant: ${t.merchant} | Amount: ${t.amount}`)
          .join('\n');

      const context = {
        currentDate: new Date().toISOString().split('T')[0],
        existingGoals: goals.map(g => g.name),
        accounts: accounts,
        recentTransactions: recentTxString
      };

      const actions = await processInput(inputText, activeTab === 'media' ? selectedFile : null, context);
      processExtractedActions(actions);

      setInputText('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';

    } catch (err) {
      console.error(err);
      setStatus({ type: 'error', message: 'Failed to process request' });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="relative group">
       {/* Glow Effect */}
      <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-3xl opacity-20 group-hover:opacity-40 blur transition duration-500"></div>
      
      <div className="relative glass-panel rounded-3xl p-1 overflow-hidden">
        {/* Header / Tabs */}
        <div className="flex items-center gap-2 p-3 pb-0">
             <button 
                onClick={() => setActiveTab('text')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${activeTab === 'text' ? 'bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/50' : 'text-slate-400 hover:text-white'}`}
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                Text Command
            </button>
            <button 
                onClick={() => setActiveTab('media')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${activeTab === 'media' ? 'bg-purple-500/20 text-purple-300 ring-1 ring-purple-500/50' : 'text-slate-400 hover:text-white'}`}
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                Media Upload
            </button>
        </div>

        <form onSubmit={handleSubmit} className="p-3">
             <div className="relative">
                 {activeTab === 'text' ? (
                     <div className="relative group/input">
                         <input
                            type="text"
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            placeholder="Ask AI: 'Logged $15 for lunch' or 'Edit the last payment'"
                            className="w-full bg-[#020617] border border-slate-700/50 rounded-2xl pl-6 pr-32 py-5 text-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all shadow-inner"
                            disabled={isProcessing}
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                             <button
                                type="button"
                                onClick={toggleListening}
                                className={`p-3 rounded-xl transition-all duration-300 ${isListening ? 'bg-rose-500 text-white animate-pulse shadow-lg shadow-rose-500/30' : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'}`}
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
                            </button>
                            <button 
                                type="submit"
                                disabled={!inputText || isProcessing}
                                className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white p-3 rounded-xl transition-all shadow-lg shadow-indigo-600/20"
                            >
                                {isProcessing ? (
                                    <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                ) : (
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                                )}
                            </button>
                        </div>
                     </div>
                 ) : (
                    <div 
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-slate-700/50 rounded-2xl p-8 transition-all cursor-pointer hover:bg-indigo-500/5 hover:border-indigo-500/30 group/upload text-center"
                    >
                        <input 
                            type="file" 
                            ref={fileInputRef} 
                            onChange={(e) => {
                                if (e.target.files && e.target.files[0]) setSelectedFile(e.target.files[0]);
                            }}
                            accept="image/*,video/*,audio/*"
                            className="hidden" 
                        />
                        {selectedFile ? (
                             <div className="flex items-center justify-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                                     <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                                </div>
                                <div className="text-left">
                                    <p className="text-white font-medium">{selectedFile.name}</p>
                                    <p className="text-xs text-indigo-400">Ready to analyze</p>
                                </div>
                                <button type="submit" className="ml-4 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-lg">Process</button>
                             </div>
                        ) : (
                            <div className="space-y-2">
                                <div className="w-12 h-12 mx-auto rounded-full bg-slate-800 flex items-center justify-center text-slate-400 group-hover/upload:text-indigo-400 group-hover/upload:scale-110 transition-all">
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path></svg>
                                </div>
                                <p className="text-slate-300 font-medium">Drop receipt or invoice here</p>
                                <p className="text-xs text-slate-500">Supports Images, PDF, Audio</p>
                            </div>
                        )}
                    </div>
                 )}
             </div>
        </form>

        {/* Status Bar */}
        {status.type !== 'idle' && (
            <div className={`px-6 py-3 border-t border-white/5 flex items-center gap-3 text-sm font-medium animate-slide-up ${
                status.type === 'loading' ? 'text-indigo-400 bg-indigo-500/5' :
                status.type === 'success' ? 'text-emerald-400 bg-emerald-500/5' :
                'text-rose-400 bg-rose-500/5'
            }`}>
                <div className={`w-2 h-2 rounded-full ${
                    status.type === 'loading' ? 'bg-indigo-400 animate-ping' :
                    status.type === 'success' ? 'bg-emerald-400' :
                    'bg-rose-400'
                }`}></div>
                {status.message}
            </div>
        )}
      </div>
    </div>
  );
};

export default SmartEntry;
