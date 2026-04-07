import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Modal, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Task } from './TaskItem';

interface AddTaskModalProps {
  visible: boolean;
  theme: any;
  task: Task | null;
  onClose: () => void;
  onSave: (taskData: Partial<Task>) => void;
}

const CATEGORIES = ['Work', 'Personal', 'Study', 'Other'] as const;
const PRIORITIES = ['High', 'Medium', 'Low'] as const;

const priorityColors = { High: '#ff4d4f', Medium: '#faad14', Low: '#52c41a' };

export const AddTaskModal = ({ visible, theme, task, onClose, onSave }: AddTaskModalProps) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Task['category']>('Personal');
  const [priority, setPriority] = useState<Task['priority']>('Medium');
  const [dueDate, setDueDate] = useState('');

  useEffect(() => {
    if (visible) {
      if (task) {
        setTitle(task.title);
        setCategory(task.category);
        setPriority(task.priority);
        setDueDate(task.dueDate || '');
      } else {
        setTitle('');
        setCategory('Personal');
        setPriority('Medium');
        setDueDate('');
      }
    }
  }, [visible, task]);

  const handleSave = () => {
    if (!title.trim()) return;
    onSave({ title: title.trim(), category, priority, dueDate: dueDate.trim() });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
        <View style={[styles.modalContainer, { backgroundColor: theme.card, borderColor: theme.border }]}>
          
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.text }]}>{task ? 'Edit Task' : 'New Task'}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close-circle" size={28} color={theme.subText} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.text }]}>What are you working on?</Text>
              <TextInput
                style={[styles.textInput, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.border }]}
                placeholder="e.g., Finish Q3 Report..."
                placeholderTextColor={theme.subText}
                value={title}
                onChangeText={setTitle}
                autoFocus={!task}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.text }]}>Category</Text>
              <View style={styles.chipsRow}>
                {CATEGORIES.map(cat => (
                  <TouchableOpacity 
                    key={cat} 
                    onPress={() => setCategory(cat)}
                    activeOpacity={0.7}
                    style={[
                      styles.chip, 
                      { backgroundColor: category === cat ? theme.primary : theme.inputBg }
                    ]}
                  >
                    <Text style={{ color: category === cat ? '#fff' : theme.text, fontWeight: '600' }}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.text }]}>Priority</Text>
              <View style={styles.chipsRow}>
                {PRIORITIES.map(pri => (
                  <TouchableOpacity 
                    key={pri} 
                    onPress={() => setPriority(pri)}
                    activeOpacity={0.7}
                    style={[
                      styles.chip, 
                      { backgroundColor: priority === pri ? priorityColors[pri] : theme.inputBg }
                    ]}
                  >
                    <Text style={{ color: priority === pri ? '#fff' : theme.text, fontWeight: priority === pri ? 'bold' : '500' }}>{pri}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.text }]}>Due Date</Text>
              <TextInput
                style={[styles.textInput, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.border }]}
                placeholder="YYYY-MM-DD (Optional)"
                placeholderTextColor={theme.subText}
                value={dueDate}
                onChangeText={setDueDate}
              />
            </View>

          </ScrollView>

          <View style={[styles.footer, { borderTopColor: theme.border }]}>
            <TouchableOpacity 
              style={[styles.submitBtn, { backgroundColor: title.trim() ? theme.primary : theme.border }]} 
              onPress={handleSave}
              disabled={!title.trim()}
              activeOpacity={0.8}
            >
              <Text style={styles.submitText}>{task ? 'Update Task' : 'Create Task'}</Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" style={{ marginLeft: 8 }} />
            </TouchableOpacity>
          </View>

        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)'
  },
  modalContainer: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    paddingBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '800'
  },
  closeBtn: {
    padding: 4,
  },
  scrollContent: {
    padding: 24,
    paddingTop: 8,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  footer: {
    padding: 24,
    borderTopWidth: 1,
  },
  submitBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
    borderRadius: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  submitText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700'
  }
});
