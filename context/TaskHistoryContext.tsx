import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { collection, addDoc, query, where, onSnapshot, doc, updateDoc, deleteDoc, serverTimestamp, orderBy, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '../firebase/firebaseConfig';
import { useAuth } from './AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ===== Types =====
export interface HistoryEntry {
  id: string;
  taskTitle: string;
  taskCategory: string;
  taskPriority: string;
  action: 'completed' | 'deleted' | 'created' | 'uncompleted';
  timestamp: any; // Firestore Timestamp
  userId: string;
  date: string; // YYYY-MM-DD format for daily grouping
}

export interface DailyGoal {
  id?: string;
  userId: string;
  targetTasks: number;
  date: string; // YYYY-MM-DD
  completedTasks: number;
  streak: number;
}

export interface DailyStats {
  date: string;
  completed: number;
  created: number;
  deleted: number;
}

interface TaskHistoryContextType {
  history: HistoryEntry[];
  dailyGoal: DailyGoal | null;
  weeklyStats: DailyStats[];
  currentStreak: number;
  totalCompleted: number;
  todayCompleted: number;
  isLoading: boolean;
  addHistoryEntry: (entry: Omit<HistoryEntry, 'id' | 'timestamp' | 'userId' | 'date'>) => Promise<void>;
  setDailyTarget: (target: number) => Promise<void>;
  getCompletionRate: () => number;
}

const TaskHistoryContext = createContext<TaskHistoryContextType | undefined>(undefined);

function getToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getDateString(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function getLast7Days(): string[] {
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(getDateString(d));
  }
  return days;
}

export function TaskHistoryProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [dailyGoal, setDailyGoal] = useState<DailyGoal | null>(null);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const today = getToday();

  // Load history from Firestore
  useEffect(() => {
    if (!user) {
      setHistory([]);
      setIsLoading(false);
      return;
    }

    const q = query(
      collection(db, 'taskHistory'),
      where('userId', '==', user.uid),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const entries = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as HistoryEntry[];
      setHistory(entries);
      setIsLoading(false);
    }, (err) => {
      console.log('History snapshot error:', err);
      setIsLoading(false);
    });

    return unsubscribe;
  }, [user]);

  // Load daily goal
  useEffect(() => {
    if (!user) return;

    const loadDailyGoal = async () => {
      try {
        const cached = await AsyncStorage.getItem(`@dailyGoal_${user.uid}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          setDailyGoal(parsed);
        } else {
          // Default daily goal
          setDailyGoal({
            userId: user.uid,
            targetTasks: 3,
            date: today,
            completedTasks: 0,
            streak: 0,
          });
        }
      } catch (e) {
        console.log('Error loading daily goal:', e);
      }
    };

    loadDailyGoal();
  }, [user]);

  // Calculate streak
  useEffect(() => {
    if (history.length === 0) {
      setCurrentStreak(0);
      return;
    }

    let streak = 0;
    const completedByDate = new Map<string, number>();
    
    history.forEach(entry => {
      if (entry.action === 'completed' && entry.date) {
        completedByDate.set(entry.date, (completedByDate.get(entry.date) || 0) + 1);
      }
    });

    // Count consecutive days from today backwards
    for (let i = 0; i < 365; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = getDateString(d);
      
      if (completedByDate.has(dateStr) && (completedByDate.get(dateStr) || 0) > 0) {
        streak++;
      } else if (i > 0) {
        // If it's not today and no tasks completed, break streak
        break;
      }
    }

    setCurrentStreak(streak);
  }, [history]);

  // Update daily goal completed count
  useEffect(() => {
    if (!dailyGoal || !user) return;

    const todayCompleted = history.filter(
      h => h.action === 'completed' && h.date === today
    ).length;

    if (dailyGoal.completedTasks !== todayCompleted || dailyGoal.date !== today) {
      const updated = {
        ...dailyGoal,
        date: today,
        completedTasks: todayCompleted,
        streak: currentStreak,
      };
      setDailyGoal(updated);
      AsyncStorage.setItem(`@dailyGoal_${user.uid}`, JSON.stringify(updated));
    }
  }, [history, today, currentStreak]);

  const todayCompleted = history.filter(
    h => h.action === 'completed' && h.date === today
  ).length;

  const totalCompleted = history.filter(h => h.action === 'completed').length;

  // Weekly stats
  const weeklyStats: DailyStats[] = getLast7Days().map(date => {
    const dayHistory = history.filter(h => h.date === date);
    return {
      date,
      completed: dayHistory.filter(h => h.action === 'completed').length,
      created: dayHistory.filter(h => h.action === 'created').length,
      deleted: dayHistory.filter(h => h.action === 'deleted').length,
    };
  });

  const addHistoryEntry = useCallback(async (entry: Omit<HistoryEntry, 'id' | 'timestamp' | 'userId' | 'date'>) => {
    if (!user) return;

    try {
      console.log("Adding history entry:", entry);
      const docRef = await addDoc(collection(db, 'taskHistory'), {
        ...entry,
        userId: user.uid,
        timestamp: serverTimestamp(),
        date: getToday(),
      });
      console.log("History entry added with ID:", docRef.id);
    } catch (err) {
      console.error('CRITICAL FIRESTORE ERROR (History):', err);
    }

  }, [user]);

  const setDailyTarget = useCallback(async (target: number) => {
    if (!user) return;

    const updated: DailyGoal = {
      ...(dailyGoal || {
        userId: user.uid,
        date: today,
        completedTasks: todayCompleted,
        streak: currentStreak,
      }),
      userId: user.uid,
      targetTasks: target,
    };

    setDailyGoal(updated);
    await AsyncStorage.setItem(`@dailyGoal_${user.uid}`, JSON.stringify(updated));
  }, [user, dailyGoal, today, todayCompleted, currentStreak]);

  const getCompletionRate = useCallback(() => {
    if (!dailyGoal || dailyGoal.targetTasks === 0) return 0;
    return Math.min(1, todayCompleted / dailyGoal.targetTasks);
  }, [dailyGoal, todayCompleted]);

  return (
    <TaskHistoryContext.Provider value={{
      history,
      dailyGoal,
      weeklyStats,
      currentStreak,
      totalCompleted,
      todayCompleted,
      isLoading,
      addHistoryEntry,
      setDailyTarget,
      getCompletionRate,
    }}>
      {children}
    </TaskHistoryContext.Provider>
  );
}

export const useTaskHistory = () => {
  const context = useContext(TaskHistoryContext);
  if (context === undefined) {
    throw new Error('useTaskHistory must be used within a TaskHistoryProvider');
  }
  return context;
};
