import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  SafeAreaView, Platform, ScrollView, TextInput, Alert, Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTaskHistory } from '../context/TaskHistoryContext';
import { ProgressRing } from '../components/ProgressRing';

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
  gradient1: isDark ? '#1a1a2e' : '#e8f0fe',
  gradient2: isDark ? '#16213e' : '#fef3f2',
});

interface StatsScreenProps {
  isDark: boolean;
}

export default function StatsScreen({ isDark }: StatsScreenProps) {
  const {
    dailyGoal,
    weeklyStats,
    currentStreak,
    totalCompleted,
    todayCompleted,
    getCompletionRate,
    setDailyTarget,
    history,
  } = useTaskHistory();

  const theme = getTheme(isDark);
  const [goalModalVisible, setGoalModalVisible] = useState(false);
  const [newTarget, setNewTarget] = useState(String(dailyGoal?.targetTasks || 3));

  const completionRate = getCompletionRate();
  const targetTasks = dailyGoal?.targetTasks || 3;

  // Calculate additional stats
  const thisWeekCompleted = useMemo(() => {
    return weeklyStats.reduce((sum, day) => sum + day.completed, 0);
  }, [weeklyStats]);

  const bestDay = useMemo(() => {
    if (weeklyStats.length === 0) return { day: '-', count: 0 };
    const best = weeklyStats.reduce((prev, curr) => curr.completed > prev.completed ? curr : prev);
    const date = new Date(best.date + 'T00:00:00');
    return {
      day: date.toLocaleDateString('en-US', { weekday: 'short' }),
      count: best.completed,
    };
  }, [weeklyStats]);

  const maxWeeklyValue = useMemo(() => {
    return Math.max(1, ...weeklyStats.map(d => d.completed));
  }, [weeklyStats]);

  const handleSaveGoal = async () => {
    const target = parseInt(newTarget);
    if (isNaN(target) || target < 1 || target > 50) {
      Alert.alert('Invalid', 'Daily goal must be between 1 and 50 tasks');
      return;
    }
    await setDailyTarget(target);
    setGoalModalVisible(false);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.bg }]}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <View>
            <Text style={[styles.headerTitle, { color: theme.text }]}>Dashboard</Text>
            <Text style={[styles.headerSubtitle, { color: theme.subText }]}>Your productivity insights</Text>
          </View>
          <View style={[styles.headerIcon, { backgroundColor: theme.inputBg }]}>
            <Ionicons name="stats-chart" size={28} color={theme.primary} />
          </View>
        </View>

        {/* Daily Goal Card */}
        <View style={[styles.goalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.goalHeader}>
            <View>
              <Text style={[styles.goalTitle, { color: theme.text }]}>Daily Goal</Text>
              <Text style={[styles.goalSubtitle, { color: theme.subText }]}>
                {todayCompleted} of {targetTasks} tasks done
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.editGoalBtn, { backgroundColor: theme.inputBg }]}
              onPress={() => {
                setNewTarget(String(targetTasks));
                setGoalModalVisible(true);
              }}
            >
              <Ionicons name="settings-outline" size={18} color={theme.subText} />
            </TouchableOpacity>
          </View>

          <View style={styles.goalProgress}>
            <ProgressRing
              progress={completionRate}
              size={130}
              bgColor={theme.inputBg}
              textColor={theme.text}
              label="Daily"
              sublabel={completionRate >= 1 ? '🎉 Done!' : 'In progress'}
            />

            <View style={styles.goalStats}>
              <View style={[styles.statPill, { backgroundColor: theme.inputBg }]}>
                <Ionicons name="flame" size={20} color="#ff6b35" />
                <View style={styles.statPillText}>
                  <Text style={[styles.statPillValue, { color: theme.text }]}>{currentStreak}</Text>
                  <Text style={[styles.statPillLabel, { color: theme.subText }]}>Day Streak</Text>
                </View>
              </View>

              <View style={[styles.statPill, { backgroundColor: theme.inputBg }]}>
                <Ionicons name="checkmark-done" size={20} color={theme.success} />
                <View style={styles.statPillText}>
                  <Text style={[styles.statPillValue, { color: theme.text }]}>{todayCompleted}</Text>
                  <Text style={[styles.statPillLabel, { color: theme.subText }]}>Today</Text>
                </View>
              </View>

              <View style={[styles.statPill, { backgroundColor: theme.inputBg }]}>
                <Ionicons name="trophy" size={20} color={theme.warning} />
                <View style={styles.statPillText}>
                  <Text style={[styles.statPillValue, { color: theme.text }]}>{totalCompleted}</Text>
                  <Text style={[styles.statPillLabel, { color: theme.subText }]}>All Time</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Motivational banner */}
          {completionRate >= 1 ? (
            <View style={[styles.motivationBanner, { backgroundColor: 'rgba(82,196,26,0.12)' }]}>
              <Text style={[styles.motivationText, { color: theme.success }]}>
                🏆 You crushed your daily goal! Keep the momentum going!
              </Text>
            </View>
          ) : completionRate >= 0.5 ? (
            <View style={[styles.motivationBanner, { backgroundColor: 'rgba(47,128,237,0.1)' }]}>
              <Text style={[styles.motivationText, { color: theme.primary }]}>
                💪 You're halfway there! Just {targetTasks - todayCompleted} more to go!
              </Text>
            </View>
          ) : (
            <View style={[styles.motivationBanner, { backgroundColor: 'rgba(250,173,20,0.1)' }]}>
              <Text style={[styles.motivationText, { color: theme.warning }]}>
                🚀 Start completing tasks to hit your daily goal of {targetTasks}!
              </Text>
            </View>
          )}
        </View>

        {/* Summary Stats Row */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Ionicons name="calendar-outline" size={24} color={theme.primary} />
            <Text style={[styles.statValue, { color: theme.text }]}>{thisWeekCompleted}</Text>
            <Text style={[styles.statLabel, { color: theme.subText }]}>This Week</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Ionicons name="star-outline" size={24} color={theme.warning} />
            <Text style={[styles.statValue, { color: theme.text }]}>{bestDay.count}</Text>
            <Text style={[styles.statLabel, { color: theme.subText }]}>Best Day ({bestDay.day})</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Ionicons name="pulse" size={24} color={theme.success} />
            <Text style={[styles.statValue, { color: theme.text }]}>
              {thisWeekCompleted > 0 ? Math.round(thisWeekCompleted / 7 * 10) / 10 : 0}
            </Text>
            <Text style={[styles.statLabel, { color: theme.subText }]}>Daily Avg</Text>
          </View>
        </View>

        {/* Weekly Bar Chart */}
        <View style={[styles.chartCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.chartTitle, { color: theme.text }]}>Weekly Activity</Text>
          <Text style={[styles.chartSubtitle, { color: theme.subText }]}>Tasks completed per day</Text>
          
          <View style={styles.barChart}>
            {weeklyStats.map((day, index) => {
              const barHeight = maxWeeklyValue > 0 ? (day.completed / maxWeeklyValue) * 120 : 0;
              const date = new Date(day.date + 'T00:00:00');
              const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
              const isToday = index === weeklyStats.length - 1;

              return (
                <View key={day.date} style={styles.barItem}>
                  <Text style={[styles.barValue, { color: isToday ? theme.primary : theme.subText }]}>
                    {day.completed}
                  </Text>
                  <View style={styles.barWrapper}>
                    <View
                      style={[styles.bar, {
                        height: Math.max(barHeight, 4),
                        backgroundColor: isToday ? theme.primary : `${theme.primary}60`,
                        borderRadius: 6,
                      }]}
                    />
                  </View>
                  <Text style={[styles.barLabel, {
                    color: isToday ? theme.primary : theme.subText,
                    fontWeight: isToday ? '700' : '500',
                  }]}>
                    {dayName}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Reminders Section */}
        <View style={[styles.reminderCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.reminderHeader}>
            <Ionicons name="alarm" size={24} color={theme.danger} />
            <Text style={[styles.reminderTitle, { color: theme.text }]}>Upcoming Reminders</Text>
          </View>
          <Text style={[styles.reminderInfo, { color: theme.subText }]}>
            Tasks with due dates will show reminders here. Set due dates when creating tasks to get notified!
          </Text>
          <View style={[styles.reminderTip, { backgroundColor: theme.inputBg }]}>
            <Ionicons name="information-circle" size={18} color={theme.primary} style={{ marginRight: 8 }} />
            <Text style={[styles.reminderTipText, { color: theme.subText }]}>
              💡 Tip: Add a due date to your tasks and you'll get reminded before the deadline.
            </Text>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Goal Setting Modal */}
      <Modal visible={goalModalVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Set Daily Goal</Text>
            <Text style={[styles.modalSubtitle, { color: theme.subText }]}>
              How many tasks do you want to complete daily?
            </Text>

            <View style={styles.goalSelector}>
              <TouchableOpacity
                style={[styles.goalAdjustBtn, { backgroundColor: theme.inputBg }]}
                onPress={() => {
                  const val = Math.max(1, parseInt(newTarget) - 1);
                  setNewTarget(String(val));
                }}
              >
                <Ionicons name="remove" size={24} color={theme.text} />
              </TouchableOpacity>

              <TextInput
                style={[styles.goalInput, { color: theme.text, borderColor: theme.border, backgroundColor: theme.inputBg }]}
                value={newTarget}
                onChangeText={setNewTarget}
                keyboardType="numeric"
                textAlign="center"
              />

              <TouchableOpacity
                style={[styles.goalAdjustBtn, { backgroundColor: theme.inputBg }]}
                onPress={() => {
                  const val = Math.min(50, parseInt(newTarget) + 1);
                  setNewTarget(String(val));
                }}
              >
                <Ionicons name="add" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.presetRow}>
              {[1, 3, 5, 10].map(n => (
                <TouchableOpacity
                  key={n}
                  style={[styles.presetChip, {
                    backgroundColor: newTarget === String(n) ? theme.primary : theme.inputBg,
                  }]}
                  onPress={() => setNewTarget(String(n))}
                >
                  <Text style={{
                    color: newTarget === String(n) ? '#fff' : theme.text,
                    fontWeight: '600',
                    fontSize: 14,
                  }}>{n}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: theme.inputBg }]}
                onPress={() => setGoalModalVisible(false)}
              >
                <Text style={[styles.modalBtnText, { color: theme.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: theme.primary }]}
                onPress={handleSaveGoal}
              >
                <Text style={[styles.modalBtnText, { color: '#fff' }]}>Save Goal</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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

  // Goal Card
  goalCard: {
    margin: 24,
    marginBottom: 16,
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  goalTitle: { fontSize: 20, fontWeight: '800' },
  goalSubtitle: { fontSize: 14, marginTop: 4 },
  editGoalBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  goalProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  goalStats: { flex: 1, marginLeft: 20, gap: 10 },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  statPillText: { marginLeft: 10 },
  statPillValue: { fontSize: 18, fontWeight: '800' },
  statPillLabel: { fontSize: 11, fontWeight: '500', marginTop: 1 },
  motivationBanner: {
    marginTop: 16,
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  motivationText: { fontSize: 13, fontWeight: '600', textAlign: 'center' },

  // Stats Row
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  statValue: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 11, fontWeight: '500', textAlign: 'center' },

  // Chart
  chartCard: {
    marginHorizontal: 24,
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 16,
  },
  chartTitle: { fontSize: 18, fontWeight: '700' },
  chartSubtitle: { fontSize: 13, marginTop: 4, marginBottom: 20 },
  barChart: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 160,
  },
  barItem: { alignItems: 'center', flex: 1, gap: 6 },
  barValue: { fontSize: 12, fontWeight: '700' },
  barWrapper: {
    width: '60%',
    justifyContent: 'flex-end',
    height: 120,
  },
  bar: { width: '100%' },
  barLabel: { fontSize: 11 },

  // Reminder
  reminderCard: {
    marginHorizontal: 24,
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 16,
  },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  reminderTitle: { fontSize: 18, fontWeight: '700' },
  reminderInfo: { fontSize: 14, lineHeight: 20, marginBottom: 12 },
  reminderTip: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
  },
  reminderTipText: { flex: 1, fontSize: 12, lineHeight: 18 },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    width: '100%',
    maxWidth: 360,
    padding: 28,
    borderRadius: 24,
    borderWidth: 1,
  },
  modalTitle: { fontSize: 22, fontWeight: '800', marginBottom: 6 },
  modalSubtitle: { fontSize: 14, marginBottom: 24 },
  goalSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 16,
  },
  goalAdjustBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  goalInput: {
    width: 80,
    height: 56,
    borderRadius: 16,
    borderWidth: 1,
    fontSize: 28,
    fontWeight: '800',
  },
  presetRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 24,
  },
  presetChip: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  modalBtnText: { fontWeight: '700', fontSize: 16 },
});
