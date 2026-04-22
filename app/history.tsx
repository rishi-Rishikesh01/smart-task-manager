import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  SafeAreaView, Platform, ScrollView, Animated
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTaskHistory, HistoryEntry } from '../context/TaskHistoryContext';

const getTheme = (isDark: boolean) => ({
  bg: isDark ? '#000000' : '#f5f5f5',
  card: isDark ? '#111111' : '#ffffff',
  text: isDark ? '#ffffff' : '#111111',
  subText: isDark ? '#888888' : '#888888',
  border: isDark ? '#222222' : '#e0e0e0',
  primary: '#2F80ED',
  danger: '#ff4d4f',
  success: '#52c41a',
  warning: '#faad14',
  inputBg: isDark ? '#1a1a1a' : '#f0f0f0',
  shadow: isDark ? '#000' : '#999',
  badgeBg: isDark ? '#222222' : '#f5f5f5',
});

const actionIcons: Record<string, { icon: string; color: string; label: string }> = {
  completed: { icon: 'checkmark-circle', color: '#52c41a', label: 'Completed' },
  deleted: { icon: 'trash', color: '#ff4d4f', label: 'Deleted' },
  created: { icon: 'add-circle', color: '#2F80ED', label: 'Created' },
  uncompleted: { icon: 'arrow-undo', color: '#faad14', label: 'Reopened' },
};

interface HistoryScreenProps {
  isDark: boolean;
}

export default function HistoryScreen({ isDark }: HistoryScreenProps) {
  const { history, isLoading } = useTaskHistory();
  const theme = getTheme(isDark);
  const [filterAction, setFilterAction] = useState<string>('All');

  const filteredHistory = useMemo(() => {
    if (filterAction === 'All') return history;
    return history.filter(h => h.action === filterAction.toLowerCase());
  }, [history, filterAction]);

  // Group by date
  const groupedHistory = useMemo(() => {
    const groups = new Map<string, HistoryEntry[]>();
    
    filteredHistory.forEach(entry => {
      const date = entry.date || 'Unknown';
      if (!groups.has(date)) {
        groups.set(date, []);
      }
      groups.get(date)!.push(entry);
    });

    return Array.from(groups.entries()).map(([date, entries]) => ({
      date,
      entries,
      displayDate: formatDate(date),
    }));
  }, [filteredHistory]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.bg }]}>
      <View style={styles.container}>
        
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <View>
            <Text style={[styles.headerTitle, { color: theme.text }]}>History</Text>
            <Text style={[styles.headerSubtitle, { color: theme.subText }]}>
              {history.length} activities recorded
            </Text>
          </View>
          <View style={[styles.headerIcon, { backgroundColor: theme.inputBg }]}>
            <Ionicons name="time" size={28} color={theme.primary} />
          </View>
        </View>

        {/* Filter Chips */}
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          style={styles.filterScroll}
          contentContainerStyle={styles.filterContent}
        >
          {['All', 'Completed', 'Created', 'Deleted', 'Uncompleted'].map((action) => (
            <TouchableOpacity
              key={action}
              style={[styles.filterChip, {
                backgroundColor: filterAction === action ? theme.text : theme.inputBg,
                borderColor: filterAction === action ? theme.text : theme.border,
              }]}
              onPress={() => setFilterAction(action)}
            >
              {action !== 'All' && (
                <Ionicons
                  name={actionIcons[action.toLowerCase()]?.icon as any || 'ellipse'}
                  size={14}
                  color={filterAction === action ? theme.bg : actionIcons[action.toLowerCase()]?.color}
                  style={{ marginRight: 6 }}
                />
              )}
              <Text style={{
                color: filterAction === action ? theme.bg : theme.text,
                fontWeight: '600',
                fontSize: 14,
              }}>{action}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* History List */}
        {isLoading ? (
          <View style={styles.centerContainer}>
            <Text style={{ color: theme.subText }}>Loading history...</Text>
          </View>
        ) : filteredHistory.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={80} color={theme.border} style={{ marginBottom: 16 }} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No history yet</Text>
            <Text style={[styles.emptySubtitle, { color: theme.subText }]}>
              Complete or manage tasks to see your activity here
            </Text>
          </View>
        ) : (
          <FlatList
            data={groupedHistory}
            keyExtractor={(item) => item.date}
            renderItem={({ item: group }) => (
              <View style={styles.dateGroup}>
                {/* Date Header */}
                <View style={styles.dateHeader}>
                  <View style={[styles.dateBadge, { backgroundColor: theme.inputBg }]}>
                    <Ionicons name="calendar" size={14} color={theme.primary} style={{ marginRight: 6 }} />
                    <Text style={[styles.dateText, { color: theme.text }]}>{group.displayDate}</Text>
                  </View>
                  <Text style={[styles.countText, { color: theme.subText }]}>
                    {group.entries.length} {group.entries.length === 1 ? 'action' : 'actions'}
                  </Text>
                </View>
                
                {/* Timeline entries */}
                {group.entries.map((entry, idx) => {
                  const actionInfo = actionIcons[entry.action] || actionIcons.created;
                  return (
                    <View key={entry.id} style={styles.timelineItem}>
                      {/* Timeline line */}
                      {idx < group.entries.length - 1 && (
                        <View style={[styles.timelineLine, { backgroundColor: theme.border }]} />
                      )}
                      
                      {/* Icon */}
                      <View style={[styles.timelineIcon, { backgroundColor: `${actionInfo.color}20` }]}>
                        <Ionicons name={actionInfo.icon as any} size={20} color={actionInfo.color} />
                      </View>
                      
                      {/* Content */}
                      <View style={[styles.timelineContent, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <View style={styles.timelineHeader}>
                          <Text style={[styles.actionLabel, { color: actionInfo.color }]}>
                            {actionInfo.label}
                          </Text>
                          <Text style={[styles.timeText, { color: theme.subText }]}>
                            {formatTime(entry.timestamp)}
                          </Text>
                        </View>
                        <Text style={[styles.taskTitle, { color: theme.text }]} numberOfLines={2}>
                          {entry.taskTitle}
                        </Text>
                        <View style={styles.metaRow}>
                          {entry.taskCategory && (
                            <View style={[styles.badge, { backgroundColor: theme.badgeBg }]}>
                              <Text style={[styles.badgeText, { color: theme.subText }]}>
                                {entry.taskCategory}
                              </Text>
                            </View>
                          )}
                          {entry.taskPriority && (
                            <View style={[styles.badge, {
                              backgroundColor: entry.taskPriority === 'High' ? 'rgba(255,77,79,0.1)' :
                                entry.taskPriority === 'Medium' ? 'rgba(250,173,20,0.1)' : 'rgba(82,196,26,0.1)'
                            }]}>
                              <Text style={[styles.badgeText, {
                                color: entry.taskPriority === 'High' ? '#ff4d4f' :
                                  entry.taskPriority === 'Medium' ? '#faad14' : '#52c41a'
                              }]}>
                                {entry.taskPriority}
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

function formatDate(dateStr: string): string {
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

  if (dateStr === todayStr) return '📅 Today';
  if (dateStr === yesterdayStr) return '📅 Yesterday';

  const date = new Date(dateStr + 'T00:00:00');
  const options: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' };
  return `📅 ${date.toLocaleDateString('en-US', options)}`;
}

function formatTime(timestamp: any): string {
  if (!timestamp) return '';
  try {
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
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
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 15, marginTop: 4, fontWeight: '500' },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterScroll: { maxHeight: 56 },
  filterContent: { paddingHorizontal: 24, paddingVertical: 12, gap: 10 },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 24,
    borderWidth: 1,
    marginRight: 4,
  },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 80 },
  emptyTitle: { fontSize: 22, fontWeight: '700', marginBottom: 8 },
  emptySubtitle: { fontSize: 16, textAlign: 'center', paddingHorizontal: 40 },
  listContent: { paddingHorizontal: 24, paddingBottom: 100, paddingTop: 8 },
  dateGroup: { marginBottom: 24 },
  dateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  dateText: { fontSize: 14, fontWeight: '700' },
  countText: { fontSize: 12, fontWeight: '500' },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    position: 'relative',
  },
  timelineLine: {
    position: 'absolute',
    left: 19,
    top: 40,
    bottom: -12,
    width: 2,
  },
  timelineIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  timelineContent: {
    flex: 1,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  timelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  actionLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  timeText: { fontSize: 11, fontWeight: '500' },
  taskTitle: { fontSize: 15, fontWeight: '600', lineHeight: 20, marginBottom: 8 },
  metaRow: { flexDirection: 'row', gap: 8 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: { fontSize: 11, fontWeight: '600' },
});
