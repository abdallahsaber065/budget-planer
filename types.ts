export enum TransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE',
  TRANSFER = 'TRANSFER',
}

export interface Account {
  id: string;
  name: string;
  type: 'CASH' | 'BANK' | 'CREDIT' | 'WALLET' | 'SAVINGS';
  initialBalance: number;
  color: string;
}

export interface Transaction {
  id: string;
  date: string; // ISO date string
  amount: number;
  type: TransactionType;
  category: string;
  merchant: string;
  description: string;
  accountId: string; // The bucket this money came from/to
  isRecurring?: boolean;
}

export interface Budget {
  id: string;
  category: string;
  limit: number;
  spent: number; 
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
  emoji?: string;
  color: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export type View = 'dashboard' | 'transactions' | 'accounts' | 'budgets' | 'goals' | 'subscriptions' | 'settings';
