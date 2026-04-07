import React, { useRef, useEffect, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Alert, Platform } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  category: 'Work' | 'Personal' | 'Study' | 'Other';
  priority: 'High' | 'Medium' | 'Low';
  dueDate: string;
  createdAt: any;
  userId: string;
}

interface TaskItemProps {
  item: Task;
  theme: any;
  onToggle: (id: string, status: boolean) => void;
  onDelete: (id: string) => void;
  onEdit: (task: Task) => void;
}

const priorityColors = {
  High: '#ff4d4f',   // Red
  Medium: '#faad14', // Orange
  Low: '#52c41a'     // Green
};

export const TaskItem = React.memo(({ item, theme, onToggle, onDelete, onEdit }: TaskItemProps) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, { 
      toValue: 1, 
      duration: 400, 
      useNativeDriver: true 
    }).start();
  }, []);

  const isOverdue = useMemo(() => {
    if (!item.dueDate || item.completed) return false;
    const taskDate = new Date(item.dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return taskDate < today;
  }, [item.dueDate, item.completed]);

  const confirmDelete = () => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm(`Are you sure you want to delete "${item.title}"?`);
      if (confirmed) {
        onDelete(item.id);
      }
    } else {
      Alert.alert(
        "Delete Task",
        `Are you sure you want to delete "${item.title}"?`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Delete", onPress: () => onDelete(item.id), style: "destructive" }
        ]
      );
    }
  };

  const renderLeftActions = () => (
    <TouchableOpacity 
      style={[styles.swipeAction, { backgroundColor: theme.danger }]}
      onPress={confirmDelete}
      activeOpacity={0.8}
    >
      <Ionicons name="trash" size={26} color="#fff" />
      <Text style={styles.swipeText}>Delete</Text>
    </TouchableOpacity>
  );

  const renderRightActions = () => (
    <TouchableOpacity 
      style={[styles.swipeAction, { backgroundColor: theme.success }]}
      onPress={() => onToggle(item.id, item.completed)}
      activeOpacity={0.8}
    >
      <Ionicons name="checkmark-done" size={26} color="#fff" />
      <Text style={styles.swipeText}>Done</Text>
    </TouchableOpacity>
  );

  return (
    <Animated.View style={[
      styles.taskCard, 
      { 
        backgroundColor: theme.card, 
        borderColor: theme.border, 
        opacity: fadeAnim,
        shadowColor: theme.shadow
      }
    ]}>
      {/* Priority Indicator Stripe */}
      <View style={[styles.priorityStripe, { backgroundColor: priorityColors[item.priority] }]} />

      {/* Checkbox */}
      <TouchableOpacity 
        onPress={() => {
          console.log("Toggle triggered for:", item.id);
          onToggle(item.id, item.completed);
        }} 
        style={styles.checkboxWrapper}
        activeOpacity={0.6}
      >
        <Ionicons 
          name={item.completed ? "checkmark-circle" : "ellipse-outline"} 
          size={28} 
          color={item.completed ? theme.success : theme.subText} 
        />
      </TouchableOpacity>
      
      {/* Content */}
      <View style={styles.contentWrapper}>
        <Text style={[
          styles.title, 
          { color: theme.text }, 
          item.completed && { textDecorationLine: 'line-through', color: theme.subText }
        ]}>
          {item.title}
        </Text>
        
        <View style={styles.metaRow}>
          <View style={[styles.badge, { backgroundColor: theme.badgeBg }]}>
            <Text style={[styles.badgeText, { color: theme.subText }]}>{item.category}</Text>
          </View>
          
          {item.dueDate ? (
            <View style={[
              styles.badge, 
              { backgroundColor: isOverdue ? 'rgba(255, 77, 79, 0.1)' : theme.badgeBg }
            ]}>
              <Ionicons name="calendar-outline" size={12} color={isOverdue ? theme.danger : theme.subText} style={{marginRight: 4}} />
              <Text style={[styles.badgeText, { color: isOverdue ? theme.danger : theme.subText }]}>
                {item.dueDate}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Actions Row */}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => {
          console.log("Edit triggered for:", item.id);
          onEdit(item);
        }}>
          <Ionicons name="pencil" size={20} color={theme.subText} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => {
          console.log("Delete triggered for:", item.id);
          confirmDelete();
        }}>
          <Ionicons name="trash-outline" size={20} color={theme.danger} />
        </TouchableOpacity>
      </View>

    </Animated.View>
  );
});

const styles = StyleSheet.create({
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    overflow: 'hidden',
    elevation: 3,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  priorityStripe: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 6,
  },
  checkboxWrapper: {
    marginLeft: 10,
    marginRight: 14,
  },
  contentWrapper: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
    lineHeight: 22,
    letterSpacing: 0.2,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  actionBtn: {
    padding: 8,
    marginLeft: 2,
  },
  swipeAction: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 85,
    marginBottom: 12,
    borderRadius: 16,
    marginHorizontal: 4,
  },
  swipeText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
    marginTop: 4,
  }
});
