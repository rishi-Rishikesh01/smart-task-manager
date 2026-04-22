import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View, Text, TextInput, FlatList, StyleSheet, ActivityIndicator,
  TouchableOpacity, SafeAreaView, Platform, ScrollView, Alert
} from 'react-native';
import { collection, addDoc, query, where, onSnapshot, doc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/firebaseConfig';
import { useAuth } from '../context/AuthContext';
import { useTaskHistory } from '../context/TaskHistoryContext';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Extracted Components
import { Task, TaskItem } from '../components/TaskItem';
import { AddTaskModal } from '../components/AddTaskModal';
import { BottomTabBar } from '../components/BottomTabBar';

// Tab Screens
import HistoryScreen from './history';
import StatsScreen from './stats';

// ==== Themes ====
// Modeled after Notion/Todoist minimal clean design
const getTheme = (isDark: boolean) => ({
  bg: isDark ? '#000000' : '#f5f5f5',
  card: isDark ? '#111111' : '#ffffff',
  text: isDark ? '#ffffff' : '#111111',
  subText: isDark ? '#888888' : '#888888',
  border: isDark ? '#222222' : '#e0e0e0',
  primary: '#2F80ED', // Clean modern blue
  danger: '#ff4d4f',
  success: '#52c41a',
  inputBg: isDark ? '#1a1a1a' : '#f0f0f0',
  shadow: isDark ? '#000' : '#999',
  badgeBg: isDark ? '#222222' : '#f5f5f5',
});

// ==== Main Screen ====
export default function HomeScreen() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDark, setIsDark] = useState(true);
  
  // Filtering & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('All');
  
  // Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  
  // Tab Navigation
  const [activeTab, setActiveTab] = useState('home');
  
  const { user, signOut } = useAuth();
  const { addHistoryEntry, todayCompleted, dailyGoal } = useTaskHistory();
  const theme = getTheme(isDark);

  // Load Theme and Cache on mount
  useEffect(() => {
    const loadCache = async () => {
      try {
        const cachedTheme = await AsyncStorage.getItem('@theme');
        if (cachedTheme) setIsDark(cachedTheme === 'dark');
        
        const cachedTasks = await AsyncStorage.getItem('@tasks');
        if (cachedTasks && tasks.length === 0) {
          setTasks(JSON.parse(cachedTasks));
        }
      } catch (e) {
        console.log('Error loading cache', e);
      }
    };
    loadCache();
  }, []);

  // Fetch from Firestore
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'tasks'), where('userId', '==', user.uid));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const tasksData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Task[];
      tasksData.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      
      setTasks(tasksData);
      AsyncStorage.setItem('@tasks', JSON.stringify(tasksData)); // Offline Cache
      setLoading(false);
    }, () => {
      setLoading(false); 
    });

    return unsubscribe;
  }, [user]);

  const toggleTheme = async () => {
    const newTheme = !isDark;
    setIsDark(newTheme);
    await AsyncStorage.setItem('@theme', newTheme ? 'dark' : 'light');
  };

  const openModal = (task?: Task) => {
    setEditingTask(task || null);
    setModalVisible(true);
  };

  const handleSaveTask = async (taskData: Partial<Task>) => {
    setModalVisible(false);

    try {
      console.log("Attempting to save task:", taskData);
      if (editingTask) {
        const taskRef = doc(db, 'tasks', editingTask.id);
        await updateDoc(taskRef, taskData);
        console.log("Task updated successfully in Firestore");
        Alert.alert("Success", "Task updated successfully! ✅");
      } else {
        const docRef = await addDoc(collection(db, 'tasks'), {
          ...taskData,
          completed: false,
          userId: user?.uid,
          createdAt: serverTimestamp()
        });
        console.log("Task created successfully with ID:", docRef.id);
        
        // Log to history
        await addHistoryEntry({
          taskTitle: taskData.title || '',
          taskCategory: taskData.category || '',
          taskPriority: taskData.priority || '',
          action: 'created',
        });
        
        Alert.alert("Success", "Task created successfully! 🎉");
      }
    } catch (err) {
      console.error("CRITICAL FIRESTORE ERROR (Save Task):", err);
      // More descriptive error for debugging on web
      if (err instanceof Error) {
        console.log("Error details:", err.message);
      }
      Alert.alert("Error", "Failed to save the task. Check console for details.");
    }
  };


  const toggleTask = useCallback(async (id: string, currentStatus: boolean) => {
    try {
      await updateDoc(doc(db, 'tasks', id), { completed: !currentStatus });
      
      // Find the task for history
      const task = tasks.find(t => t.id === id);
      if (task) {
        await addHistoryEntry({
          taskTitle: task.title,
          taskCategory: task.category,
          taskPriority: task.priority,
          action: currentStatus ? 'uncompleted' : 'completed',
        });
      }
    } catch (err) { }
  }, [tasks, addHistoryEntry]);

  const deleteTask = useCallback(async (id: string) => {
    try {
      console.log("Deleting ID:", id);
      
      // Find the task for history before deleting
      const task = tasks.find(t => t.id === id);
      
      // Optimistic UI update
      setTasks(prev => prev.filter(task => task.id !== id));
      
      await deleteDoc(doc(db, 'tasks', id));
      
      // Log to history
      if (task) {
        await addHistoryEntry({
          taskTitle: task.title,
          taskCategory: task.category,
          taskPriority: task.priority,
          action: 'deleted',
        });
      }
      
      Alert.alert("Deleted", "Task has been removed. 🗑️");
    } catch (err) { 
      console.log("Delete Error:", err);
    }
  }, [tasks, addHistoryEntry]);

  // Filtered Data
  const visibleTasks = useMemo(() => {
    return tasks.filter(t => {
      const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesFilter = filterCategory === 'All' || t.category === filterCategory;
      return matchesSearch && matchesFilter;
    });
  }, [tasks, searchQuery, filterCategory]);

  // Count stats for header
  const completedCount = tasks.filter(t => t.completed).length;
  const pendingCount = tasks.filter(t => !t.completed).length;

  const renderHomeContent = () => (
    <>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.bg, borderBottomColor: theme.border }]}>
        <View>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Today</Text>
          <Text style={[styles.headerSubtitle, { color: theme.subText }]}>
            {pendingCount} pending • {completedCount} done
          </Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={toggleTheme} style={styles.iconBtn}>
            <Ionicons name={isDark ? "sunny" : "moon"} size={24} color={theme.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={signOut} style={styles.iconBtn}>
            <Ionicons name="log-out-outline" size={24} color={theme.subText} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Daily Goal Banner */}
      {dailyGoal && (
        <TouchableOpacity 
          style={[styles.dailyBanner, { 
            backgroundColor: todayCompleted >= dailyGoal.targetTasks 
              ? 'rgba(82,196,26,0.12)' 
              : 'rgba(47,128,237,0.08)',
            borderColor: todayCompleted >= dailyGoal.targetTasks 
              ? 'rgba(82,196,26,0.3)' 
              : 'rgba(47,128,237,0.2)',
          }]}
          onPress={() => setActiveTab('stats')}
          activeOpacity={0.7}
        >
          <View style={styles.dailyBannerLeft}>
            <Ionicons 
              name={todayCompleted >= dailyGoal.targetTasks ? "trophy" : "flame"} 
              size={22} 
              color={todayCompleted >= dailyGoal.targetTasks ? '#52c41a' : '#ff6b35'} 
            />
            <View style={styles.dailyBannerText}>
              <Text style={[styles.dailyBannerTitle, { 
                color: todayCompleted >= dailyGoal.targetTasks ? '#52c41a' : theme.text 
              }]}>
                {todayCompleted >= dailyGoal.targetTasks 
                  ? '🎉 Daily goal achieved!' 
                  : `${todayCompleted}/${dailyGoal.targetTasks} tasks today`
                }
              </Text>
              <Text style={[styles.dailyBannerSub, { color: theme.subText }]}>
                {todayCompleted >= dailyGoal.targetTasks 
                  ? 'You\'re on fire! Keep going!' 
                  : `${dailyGoal.targetTasks - todayCompleted} more to reach your goal`
                }
              </Text>
            </View>
          </View>
          
          {/* Mini progress bar */}
          <View style={[styles.miniProgressBg, { backgroundColor: theme.border }]}>
            <View style={[styles.miniProgressFill, { 
              width: `${Math.min(100, (todayCompleted / dailyGoal.targetTasks) * 100)}%`,
              backgroundColor: todayCompleted >= dailyGoal.targetTasks ? '#52c41a' : '#2F80ED',
            }]} />
          </View>
        </TouchableOpacity>
      )}

      {/* Search & Filter */}
      <View style={styles.controlsSection}>
        <View style={[styles.searchBox, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
          <Ionicons name="search" size={20} color={theme.subText} style={{ marginRight: 8 }} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Filter by keyword..."
            placeholderTextColor={theme.subText}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
          {['All', 'Work', 'Personal', 'Study', 'Other'].map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.filterChip, { 
                backgroundColor: filterCategory === cat ? theme.text : theme.inputBg,
                borderColor: filterCategory === cat ? theme.text : theme.border 
              }]}
              onPress={() => setFilterCategory(cat)}
            >
              <Text style={{ 
                color: filterCategory === cat ? theme.bg : theme.text, 
                fontWeight: '600' 
              }}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* List */}
      {loading && tasks.length === 0 ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : (
        <FlatList
          data={visibleTasks}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TaskItem 
              item={item} 
              theme={theme} 
              onToggle={toggleTask} 
              onDelete={deleteTask} 
              onEdit={openModal} 
            />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={10}
          windowSize={5}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="layers-outline" size={80} color={theme.border} style={{ marginBottom: 16 }} />
              <Text style={[styles.emptyTitle, { color: theme.text }]}>No tasks yet</Text>
              <Text style={[styles.emptySubtitle, { color: theme.subText }]}>What do you need to get done today?</Text>
            </View>
          }
        />
      )}

      {/* Floating Add Button (FAB) */}
      <TouchableOpacity 
        style={[styles.fab, { backgroundColor: theme.primary, shadowColor: theme.primary }]} 
        onPress={() => openModal()}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={32} color="#fff" />
      </TouchableOpacity>

      {/* Create/Edit Modal Component */}
      <AddTaskModal 
        visible={modalVisible}
        theme={theme}
        task={editingTask}
        onClose={() => setModalVisible(false)}
        onSave={handleSaveTask}
      />
    </>
  );

  return (
    <View style={[styles.rootContainer, { backgroundColor: theme.bg }]}>
      <View style={styles.screenContainer}>
        {activeTab === 'home' && renderHomeContent()}
        {activeTab === 'history' && <HistoryScreen isDark={isDark} />}
        {activeTab === 'stats' && <StatsScreen isDark={isDark} />}
      </View>

      <BottomTabBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isDark={isDark}
        todayCompleted={todayCompleted}
        targetTasks={dailyGoal?.targetTasks || 3}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  rootContainer: { flex: 1 },
  screenContainer: { flex: 1 },
  safeArea: { flex: 1, paddingTop: Platform.OS === 'android' ? 30 : 0 },
  container: { flex: 1 },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingHorizontal: 24,
    paddingVertical: 16, 
    paddingTop: Platform.OS === 'android' ? 46 : 56,
    borderBottomWidth: 1 
  },
  headerTitle: { fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 15, marginTop: 4, fontWeight: '500' },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { padding: 8, marginLeft: 12 },
  
  // Daily Goal Banner
  dailyBanner: {
    flexDirection: 'column',
    marginHorizontal: 24,
    marginTop: 16,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  dailyBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  dailyBannerText: { marginLeft: 10, flex: 1 },
  dailyBannerTitle: { fontSize: 14, fontWeight: '700' },
  dailyBannerSub: { fontSize: 12, marginTop: 2 },
  miniProgressBg: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  miniProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  
  controlsSection: { padding: 24, paddingBottom: 12 },
  searchBox: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    borderWidth: 1, 
    borderRadius: 12, 
    paddingHorizontal: 14, 
    height: 48, 
    marginBottom: 16 
  },
  searchInput: { flex: 1, fontSize: 16 },
  filterScroll: { flexDirection: 'row', marginBottom: 4 },
  filterChip: { 
    paddingHorizontal: 18, 
    paddingVertical: 10, 
    borderRadius: 24, 
    marginRight: 12,
    borderWidth: 1
  },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { paddingHorizontal: 24, paddingBottom: 100, paddingTop: 8 },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 80 },
  emptyTitle: { fontSize: 22, fontWeight: '700', marginBottom: 8 },
  emptySubtitle: { fontSize: 16 },
  fab: { 
    position: 'absolute', 
    bottom: 32, 
    right: 24, 
    width: 64, 
    height: 64, 
    borderRadius: 32, 
    justifyContent: 'center', 
    alignItems: 'center', 
    elevation: 8,
    shadowOffset: { width: 0, height: 6 }, 
    shadowOpacity: 0.3, 
    shadowRadius: 8, 
  },
});
