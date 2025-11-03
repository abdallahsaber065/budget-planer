import React, { useState, useRef, useEffect } from 'react';
import { Transaction, ChatMessage, Account, Goal, TransactionType } from '../types';
import { chatWithFinanceData, ExtractedAction } from '../services/gemini';
import ReactMarkdown from 'react-markdown';

interface ChatProps {
  transactions: Transaction[];
  accounts: Account[];
  goals: Goal[];
  onAddTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  onEditTransaction: (transaction: Transaction) => void;
  onUpdateGoal: (goalName: string, amountToAdd: number) => void;
  isOpen: boolean;
  onClose: () => void;
}

const Chat: React.FC<ChatProps> = ({ 
    transactions, 
    accounts, 
    goals, 
    onAddTransaction, 
    onEditTransaction, 
    onUpdateGoal, 
    isOpen, 
    onClose 
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'init', role: 'model', text: 'Hello! I am your AI Finance Advisor. You can ask me to analyze spending or perform actions like "Add $10 for Coffee".', timestamp: Date.now() }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) scrollToBottom();
  }, [messages, isOpen]);

  const executeActions = (actions: ExtractedAction[]) => {
      let summary: string[] = [];
      actions.forEach(action => {
        if (action.actionType === 'TRANSACTION' && action.amount !== undefined) {
            onAddTransaction({
                date: action.date || new Date().toISOString(),
                amount: action.amount,
                type: (action.type as TransactionType) || TransactionType.EXPENSE,
                category: action.category || 'Uncategorized',
                merchant: action.merchant || 'Unknown',
                description: action.description || 'Chat Added',
                accountId: action.accountId || accounts[0]?.id,
                isRecurring: action.isRecurring
            });
            summary.push(`Added ${action.type === 'INCOME' ? 'Income' : 'Expense'}: ${action.merchant} $${action.amount}`);
        } else if (action.actionType === 'EDIT_TRANSACTION' && action.transactionId) {
             const existing = transactions.find(t => t.id === action.transactionId);
             if (existing) {
                 onEditTransaction({
                     ...existing,
                     amount: action.amount !== undefined ? action.amount : existing.amount,
                     merchant: action.merchant || existing.merchant,
                     category: action.category || existing.category,
                     description: action.description || existing.description,
                     accountId: action.accountId || existing.accountId,
                     date: action.date || existing.date
                 });
                 summary.push(`Updated Transaction: ${existing.merchant}`);
             }
        } else if (action.actionType === 'TRANSFER' && action.accountId && action.toAccountId && action.amount !== undefined) {
             onAddTransaction({
                 date: action.date || new Date().toISOString(),
                 amount: action.amount,
                 type: TransactionType.EXPENSE,
                 category: 'Transfer',
                 merchant: 'Transfer Out',
                 description: `Transfer to ${accounts.find(a => a.id === action.toAccountId)?.name}`,
                 accountId: action.accountId
             });
             onAddTransaction({
                 date: action.date || new Date().toISOString(),
                 amount: action.amount,
                 type: TransactionType.INCOME,
                 category: 'Transfer',
                 merchant: 'Transfer In',
                 description: `Transfer from ${accounts.find(a => a.id === action.accountId)?.name}`,
                 accountId: action.toAccountId
             });
             summary.push(`Transferred $${action.amount}`);
        } else if (action.actionType === 'GOAL_CONTRIBUTION' && action.goalName) {
            onUpdateGoal(action.goalName, action.amount || 0);
            if(action.amount && action.accountId) {
                onAddTransaction({
                    date: action.date || new Date().toISOString(),
                    amount: action.amount,
                    type: TransactionType.EXPENSE,
                    category: 'Savings',
                    merchant: 'Goal Contribution',
                    description: `Added to goal: ${action.goalName}`,
                    accountId: action.accountId
                });
            }
            summary.push(`Updated Goal: ${action.goalName}`);
        }
      });
      return summary;
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    const history = messages.map(m => ({ role: m.role, text: m.text }));
    const response = await chatWithFinanceData(history, userMsg.text, { transactions, accounts, goals });

    let actionSummary: string[] = [];
    if (response.actions && response.actions.length > 0) {
        actionSummary = executeActions(response.actions);
    }

    let finalText = response.text;
    if (actionSummary.length > 0) {
        const summaryText = `\n\n**Actions Performed:**\n${actionSummary.map(s => `- ${s}`).join('\n')}`;
        finalText = finalText ? finalText + summaryText : summaryText.trim();
    } else if (!finalText) {
        finalText = "I processed your request but didn't perform any specific actions. Can you clarify?";
    }

    const modelMsg: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'model',
      text: finalText,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, modelMsg]);
    setIsLoading(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg h-[80vh] glass rounded-3xl flex flex-col overflow-hidden shadow-2xl border border-slate-700/50">
        
        {/* Header */}
        <div className="p-4 border-b border-white/5 flex justify-between items-center bg-slate-900/60 backdrop-blur-md">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path></svg>
             </div>
             <div>
                <h3 className="font-bold text-white text-lg">Finance AI</h3>
                <p className="text-xs text-indigo-300 font-medium">Assistant & Commander</p>
             </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl text-slate-400 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-slate-950/50 scroll-smooth">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div 
                className={`max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed shadow-sm ${
                  msg.role === 'user' 
                    ? 'bg-indigo-600 text-white rounded-br-none shadow-indigo-900/20' 
                    : 'glass border border-white/5 text-slate-200 rounded-bl-none'
                }`}
              >
                {msg.role === 'model' ? (
                   <ReactMarkdown 
                    components={{
                        strong: ({node, ...props}) => <span className="font-bold text-indigo-300" {...props} />,
                        ul: ({node, ...props}) => <ul className="list-disc ml-4 space-y-1 my-2" {...props} />,
                        li: ({node, ...props}) => <li className="text-slate-300" {...props} />
                    }}
                   >
                       {msg.text}
                   </ReactMarkdown>
                ) : (
                    msg.text
                )}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
               <div className="glass rounded-2xl rounded-bl-none p-4 border border-white/5 flex items-center gap-1.5">
                  <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce delay-100"></div>
                  <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce delay-200"></div>
               </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSend} className="p-4 border-t border-white/5 bg-slate-900/80 backdrop-blur-lg">
          <div className="flex gap-2 relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask questions or command actions..."
              className="flex-1 bg-slate-950/50 border border-slate-700/50 rounded-xl pl-4 pr-12 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
            />
            <button 
                type="submit" 
                disabled={!input.trim() || isLoading}
                className="absolute right-2 top-2 bottom-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:hover:bg-indigo-600 text-white p-2 rounded-lg transition-all shadow-lg shadow-indigo-600/20"
            >
               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Chat;