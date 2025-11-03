import { GoogleGenAI, Type, FunctionDeclaration } from "@google/genai";
import { TransactionType } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_TEXT = 'gemini-2.5-flash'; 
const MODEL_MEDIA = 'gemini-3-pro-preview'; 

export interface ExtractedAction {
  actionType: 'TRANSACTION' | 'GOAL_CONTRIBUTION' | 'TRANSFER' | 'EDIT_TRANSACTION';
  // Transaction fields
  date?: string;
  amount?: number;
  type?: TransactionType;
  category?: string;
  merchant?: string;
  description?: string;
  accountId?: string; 
  isRecurring?: boolean;
  // Goal fields
  goalName?: string;
  // Transfer fields
  toAccountId?: string;
  // Edit fields
  transactionId?: string;
}

// --- Tool Definitions ---

const addTransactionTool: FunctionDeclaration = {
  name: 'addTransaction',
  description: 'Record a new income or expense transaction.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      amount: { type: Type.NUMBER, description: 'The amount of the transaction.' },
      type: { type: Type.STRING, enum: ['INCOME', 'EXPENSE'], description: 'Type of transaction.' },
      merchant: { type: Type.STRING, description: 'The merchant or entity associated with the transaction (e.g. Starbucks, Salary).' },
      category: { type: Type.STRING, description: 'Category of the transaction (e.g., Food, Transport, Salary).' },
      description: { type: Type.STRING, description: 'Brief description.' },
      accountId: { type: Type.STRING, description: 'The ID of the account to use.' },
      isRecurring: { type: Type.BOOLEAN, description: 'True if this is a recurring monthly bill.' },
      date: { type: Type.STRING, description: 'Date of transaction in ISO format YYYY-MM-DD.' },
    },
    required: ['amount', 'type'],
  },
};

const editTransactionTool: FunctionDeclaration = {
  name: 'editTransaction',
  description: 'Edit details of an existing transaction found in the history context.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      transactionId: { type: Type.STRING, description: 'The ID of the transaction to edit.' },
      amount: { type: Type.NUMBER, description: 'New amount.' },
      merchant: { type: Type.STRING, description: 'New merchant name.' },
      category: { type: Type.STRING, description: 'New category.' },
      date: { type: Type.STRING, description: 'New date YYYY-MM-DD.' },
      accountId: { type: Type.STRING, description: 'New account ID.' },
      description: { type: Type.STRING, description: 'New description.' },
    },
    required: ['transactionId'],
  },
};

const transferFundsTool: FunctionDeclaration = {
  name: 'transferFunds',
  description: 'Transfer money between two internal accounts.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      amount: { type: Type.NUMBER, description: 'Amount to transfer.' },
      fromAccountId: { type: Type.STRING, description: 'Source account ID.' },
      toAccountId: { type: Type.STRING, description: 'Destination account ID.' },
      date: { type: Type.STRING, description: 'Date of transfer YYYY-MM-DD.' },
    },
    required: ['amount', 'fromAccountId', 'toAccountId'],
  },
};

const updateGoalTool: FunctionDeclaration = {
  name: 'updateGoal',
  description: 'Add contribution to a specific savings goal.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      goalName: { type: Type.STRING, description: 'The name of the goal (fuzzy match).' },
      amount: { type: Type.NUMBER, description: 'Amount to contribute.' },
      fromAccountId: { type: Type.STRING, description: 'Account ID to deduct funds from (optional).' },
      date: { type: Type.STRING, description: 'Date of contribution YYYY-MM-DD.' },
    },
    required: ['goalName', 'amount'],
  },
};

const toolsDef = [{
    functionDeclarations: [
        addTransactionTool, 
        editTransactionTool, 
        transferFundsTool, 
        updateGoalTool
    ]
}];

// --- Helper Functions ---

export const fileToGenerativePart = async (file: File): Promise<{ inlineData: { data: string; mimeType: string } }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      const base64Content = base64String.split(',')[1];
      resolve({
        inlineData: {
          data: base64Content,
          mimeType: file.type,
        },
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

const mapFunctionCallsToActions = (functionCalls: any[]): ExtractedAction[] => {
    const extractedActions: ExtractedAction[] = [];
    for (const call of functionCalls) {
        const args = call.args as any;
        
        if (call.name === 'addTransaction') {
            extractedActions.push({
                actionType: 'TRANSACTION',
                amount: args.amount,
                type: args.type as TransactionType,
                merchant: args.merchant || 'Unknown',
                category: args.category || 'Uncategorized',
                description: args.description || 'Quick Add',
                accountId: args.accountId,
                isRecurring: args.isRecurring,
                date: args.date
            });
        } else if (call.name === 'editTransaction') {
            extractedActions.push({
                actionType: 'EDIT_TRANSACTION',
                transactionId: args.transactionId,
                amount: args.amount,
                merchant: args.merchant,
                category: args.category,
                date: args.date,
                accountId: args.accountId,
                description: args.description
            });
        } else if (call.name === 'transferFunds') {
            extractedActions.push({
                actionType: 'TRANSFER',
                amount: args.amount,
                accountId: args.fromAccountId, 
                toAccountId: args.toAccountId,
                date: args.date
            });
        } else if (call.name === 'updateGoal') {
            extractedActions.push({
                actionType: 'GOAL_CONTRIBUTION',
                goalName: args.goalName,
                amount: args.amount,
                accountId: args.fromAccountId,
                date: args.date
            });
        }
    }
    return extractedActions;
};

// --- Services ---

export const processInput = async (
  text: string,
  file: File | null,
  context: { 
    currentDate: string;
    existingGoals: string[];
    accounts: { id: string; name: string; type: string }[];
    recentTransactions: string;
  }
): Promise<ExtractedAction[]> => {
  try {
    const isMedia = !!file;
    const model = isMedia ? MODEL_MEDIA : MODEL_TEXT;
    
    const parts: any[] = [];
    if (file) {
      parts.push(await fileToGenerativePart(file));
    }

    const accountsList = context.accounts.map(a => `${a.name} (ID: ${a.id}, Type: ${a.type})`).join('\n');

    const prompt = `
    You are an intelligent, autonomous finance agent. 
    Analyze the input and call the appropriate tools to perform financial actions.
    
    Context:
    - Today's Date: ${context.currentDate}
    - Available Accounts/Buckets:
    ${accountsList}
    - Existing Goals: ${context.existingGoals.join(', ')}
    - Recent Transactions (ID | Date | Merchant | Amount):
    ${context.recentTransactions}

    Instructions:
    1. ACCOUNT SELECTION: 
       - If user specifies an account, use the correct Account ID.
       - If implied (e.g. "coffee" -> Cash), infer the best account ID from the list.
    2. EDITING:
       - Use 'editTransaction' if the user wants to modify a past transaction. Use the ID from the Recent Transactions list.
    3. NEW TRANSACTIONS:
       - Use 'addTransaction'. Deduct Expenses (type EXPENSE), Add Income (type INCOME).
    4. TRANSFERS:
       - Use 'transferFunds' for moving money between accounts.
    5. GOALS:
       - Use 'updateGoal' for adding to savings goals.
    
    User Input: "${text}"
    `;

    if (text || !file) {
        parts.push({ text: prompt });
    }

    const response = await ai.models.generateContent({
      model: model,
      contents: { parts },
      config: { tools: toolsDef },
    });

    return response.functionCalls ? mapFunctionCallsToActions(response.functionCalls) : [];

  } catch (error) {
    console.error("AI Processing Error:", error);
    throw new Error("Failed to process input.");
  }
};

// Chat Helper
export const chatWithFinanceData = async (
  history: { role: 'user' | 'model'; text: string }[],
  currentMessage: string,
  context: {
    transactions: any[],
    accounts: any[],
    goals: any[]
  }
): Promise<{ text: string, actions: ExtractedAction[] }> => {
  try {
    const accountsList = context.accounts.map((a: any) => `${a.name} (ID: ${a.id}, Type: ${a.type})`).join('\n');
    const recentTx = context.transactions.slice(-15).map((t: any) => `ID: ${t.id} | Date: ${t.date.split('T')[0]} | ${t.merchant} | $${t.amount}`).join('\n');
    const goalsList = context.goals.map((g: any) => g.name).join(', ');

    const systemInstruction = `You are a Finance AI Assistant. 
    Context:
    - Accounts: ${accountsList}
    - Recent Transactions: ${recentTx}
    - Goals: ${goalsList}
    - Today: ${new Date().toISOString().split('T')[0]}

    Instructions:
    - If the user asks for information, answer concisely.
    - If the user asks to perform an action (add transaction, transfer, update goal), call the appropriate tool.
    - BE PRECISE with Account IDs.
    `;

    const chat = ai.chats.create({
      model: MODEL_TEXT,
      config: { 
          systemInstruction,
          tools: toolsDef 
      },
      history: history.map(h => ({ role: h.role, parts: [{ text: h.text }] })),
    });

    const result = await chat.sendMessage({ message: currentMessage });
    
    const actions = result.functionCalls ? mapFunctionCallsToActions(result.functionCalls) : [];
    
    return {
        text: result.text || "", 
        actions
    };
  } catch (error) {
    console.error("Chat Error:", error);
    return { text: "I'm having trouble connecting to the financial core right now.", actions: [] };
  }
};
