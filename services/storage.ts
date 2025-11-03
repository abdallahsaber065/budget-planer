import { Transaction, Budget, Goal, Account } from '../types';

const STORAGE_KEY = 'finance_ai_data_v3';

interface AppData {
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  accounts: Account[];
}

const DEFAULT_ACCOUNTS: Account[] = [
  { id: 'acc_1', name: 'Main Bank', type: 'BANK', initialBalance: 0, color: 'indigo' },
  { id: 'acc_2', name: 'Cash Wallet', type: 'CASH', initialBalance: 0, color: 'emerald' },
];

const DEFAULT_DATA: AppData = {
  transactions: [],
  budgets: [],
  goals: [],
  accounts: DEFAULT_ACCOUNTS,
};

// Simple obfuscation/encryption
const encrypt = (data: string): string => {
  try {
    return btoa(encodeURIComponent(data).replace(/%([0-9A-F]{2})/g,
        function toSolidBytes(match, p1) {
            return String.fromCharCode(parseInt(p1, 16));
        }));
  } catch (e) {
    console.error("Encryption failed", e);
    return "";
  }
};

const decrypt = (data: string): string => {
  try {
    return decodeURIComponent(atob(data).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
  } catch (e) {
    console.error("Decryption failed", e);
    return "";
  }
};

export const saveData = (data: AppData) => {
  const json = JSON.stringify(data);
  const encrypted = encrypt(json);
  localStorage.setItem(STORAGE_KEY, encrypted);
};

export const loadData = (): AppData => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    // Check for V2 data migration
    const v2Data = localStorage.getItem('finance_ai_data_v2');
    if (v2Data) {
       try {
         const json = decrypt(v2Data);
         const parsed = JSON.parse(json);
         // Migrate V2 to V3 (add default account ID to old transactions)
         const migratedTransactions = (parsed.transactions || []).map((t: any) => ({
             ...t,
             accountId: DEFAULT_ACCOUNTS[0].id
         }));
         return { ...DEFAULT_DATA, ...parsed, transactions: migratedTransactions };
       } catch (e) {
         return DEFAULT_DATA;
       }
    }
    return DEFAULT_DATA;
  }

  try {
    const json = decrypt(stored);
    const parsed = JSON.parse(json);
    return { ...DEFAULT_DATA, ...parsed };
  } catch (e) {
    console.error("Failed to parse stored data", e);
    return DEFAULT_DATA;
  }
};
