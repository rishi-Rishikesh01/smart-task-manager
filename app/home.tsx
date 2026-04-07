import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View, Text, TextInput, FlatList, StyleSheet, ActivityIndicator,
  TouchableOpacity, SafeAreaView, Platform, ScrollView, Alert
} from 'react-native';
import { collection, addDoc, query, where, onSnapshot, doc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/firebaseConfig';
import { useAuth } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Extracted Components
import { Task, TaskItem } from '../components/TaskItem';
import { AddTaskModal } from '../components/AddTaskModal';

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
  
  const { user, signOut } = useAuth();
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
      if (editingTask) {
        const taskRef = doc(db, 'tasks', editingTask.id);
        await updateDoc(taskRef, taskData);
        Alert.alert("Success", "Task updated successfully! ✅");
      } else {
        await addDoc(collection(db, 'tasks'), {
          ...taskData,
          completed: false,
          userId: user?.uid,
          createdAt: serverTimestamp()
        });
        Alert.alert("Success", "Task created successfully! 🎉");
      }
    } catch (err) {
      console.error("Error saving task:", err);
      Alert.alert("Error", "Failed to save the task.");
    }
  };

  const toggleTask = useCallback(async (id: string, currentStatus: boolean) => {
    try {
      await updateDoc(doc(db, 'tasks', id), { completed: !currentStatus });
    } catch (err) { }
  }, []);

  const deleteTask = useCallback(async (id: string) => {
    try {
      console.log("Deleting ID:", id);
      // Optimistic UI update
      setTasks(prev => prev.filter(task => task.id !== id));
      
      await deleteDoc(doc(db, 'tasks', id));
      Alert.alert("Deleted", "Task has been removed. 🗑️");
    } catch (err) { 
      console.log("Delete Error:", err);
    }
  }, []);

  // Filtered Data
  const visibleTasks = useMemo(() => {
    return tasks.filter(t => {
      const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesFilter = filterCategory === 'All' || t.category === filterCategory;
      return matchesSearch && matchesFilter;
    });
  }, [tasks, searchQuery, filterCategory]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.bg }]}>
      <View style={styles.container}>
        
        {/* Header */}
        <View style={[styles.header, { backgroundColor: theme.bg, borderBottomColor: theme.border }]}>
          <View>
            <Text style={[styles.headerTitle, { color: theme.text }]}>Today</Text>
            <Text style={[styles.headerSubtitle, { color: theme.subText }]}>{visibleTasks.length} tasks ready</Text>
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

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, paddingTop: Platform.OS === 'android' ? 30 : 0 },
  container: { flex: 1 },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingHorizontal: 24,
    paddingVertical: 16, 
    borderBottomWidth: 1 
  },
  headerTitle: { fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 15, marginTop: 4, fontWeight: '500' },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { padding: 8, marginLeft: 12 },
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
