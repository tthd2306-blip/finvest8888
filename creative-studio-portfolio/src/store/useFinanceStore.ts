import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import { getDateRange, TimePeriod } from '../lib/dateUtils';
import { generateMockTransactions } from '../lib/mockData';

export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  paymentMethod: string;
}

interface FinanceState {
  transactions: Transaction[];
  selectedPeriod: TimePeriod;
  selectedDate: Date; // base date for month/quarter/year
  startDate: Date;
  endDate: Date;
  
  // Actions
  setPeriod: (period: TimePeriod) => void;
  setDate: (date: Date) => void;
  setCustomRange: (start: Date, end: Date) => void;
  resetCustomRange: () => void;
  addTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  updateTransaction: (id: string, transaction: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  incomeGoal: number;
  setIncomeGoal: (goal: number) => void;
  expenseLimit: number;
  setExpenseLimit: (limit: number) => void;
}

const mockTransactions: Transaction[] = generateMockTransactions();

export const useFinanceStore = create<FinanceState>()(
  persist(
    (set, get) => ({
      transactions: mockTransactions,
      selectedPeriod: 'month',
      selectedDate: new Date(2026, 4, 1),
      startDate: getDateRange('month', new Date(2026, 4, 1)).start,
      endDate: getDateRange('month', new Date(2026, 4, 1)).end,
      
      setPeriod: (period) => {
        const { selectedDate, startDate, endDate } = get();
        const newRange = getDateRange(period, selectedDate, startDate, endDate);
        set({ selectedPeriod: period, startDate: newRange.start, endDate: newRange.end });
      },
      
      setDate: (date) => {
        const { selectedPeriod } = get();
        const newRange = getDateRange(selectedPeriod, date);
        set({ selectedDate: date, startDate: newRange.start, endDate: newRange.end });
      },
      
      setCustomRange: (start, end) => {
        set({ startDate: start, endDate: end, selectedPeriod: 'custom' });
      },

      resetCustomRange: () => {
        const today = new Date();
        const start = new Date(today.getFullYear(), 0, 1);
        set({ startDate: start, endDate: today, selectedPeriod: 'custom' });
      },
      
      addTransaction: (transaction) => set((state) => ({ 
        transactions: [{ ...transaction, id: uuidv4() }, ...state.transactions] 
      })),
      
      updateTransaction: (id, updatedTx) => set((state) => ({
        transactions: state.transactions.map(tx => tx.id === id ? { ...tx, ...updatedTx } : tx)
      })),
      
      deleteTransaction: (id) => set((state) => ({
        transactions: state.transactions.filter(tx => tx.id !== id)
      })),
      incomeGoal: 32000000,
      setIncomeGoal: (goal) => set({ incomeGoal: goal }),
      expenseLimit: 22000000,
      setExpenseLimit: (limit) => set({ expenseLimit: limit }),
    }),
    {
      name: 'finvest-storage-v5',
      // Serialize/Deserialize dates
      storage: {
        getItem: (name) => {
          const str = localStorage.getItem(name);
          if (!str) return null;
          const data = JSON.parse(str);
          if (data.state) {
            data.state.selectedDate = new Date(data.state.selectedDate);
            data.state.startDate = new Date(data.state.startDate);
            data.state.endDate = new Date(data.state.endDate);
          }
          return data;
        },
        setItem: (name, value) => localStorage.setItem(name, JSON.stringify(value)),
        removeItem: (name) => localStorage.removeItem(name),
      },
    }
  )
);

