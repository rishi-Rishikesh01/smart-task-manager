import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configure how notifications appear when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Request notification permissions
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Notification permissions not granted');
      return false;
    }

    // For Android, we need a notification channel
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('task-reminders', {
        name: 'Task Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#2F80ED',
        sound: 'default',
      });

      await Notifications.setNotificationChannelAsync('daily-goal', {
        name: 'Daily Goal Reminders',
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 250],
        lightColor: '#52c41a',
      });
    }

    return true;
  } catch (error) {
    console.error('Error requesting notification permissions:', error);
    return false;
  }
}

/**
 * Schedule a task due date reminder
 */
export async function scheduleTaskReminder(
  taskId: string,
  taskTitle: string,
  dueDate: string,
  minutesBefore: number = 60
): Promise<string | null> {
  try {
    const dueDateObj = new Date(dueDate + 'T09:00:00'); // Default 9 AM
    const reminderTime = new Date(dueDateObj.getTime() - minutesBefore * 60 * 1000);

    // Don't schedule if the reminder time has already passed
    if (reminderTime <= new Date()) {
      console.log('Reminder time has already passed');
      return null;
    }

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: '⏰ Task Reminder',
        body: `"${taskTitle}" is due ${minutesBefore >= 60 ? `in ${minutesBefore / 60} hour(s)` : `in ${minutesBefore} minutes`}`,
        data: { taskId, type: 'task-reminder' },
        sound: 'default',
        ...(Platform.OS === 'android' && { channelId: 'task-reminders' }),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminderTime,
      },
    });

    console.log(`Scheduled reminder ${id} for task "${taskTitle}" at ${reminderTime.toISOString()}`);
    return id;
  } catch (error) {
    console.error('Error scheduling task reminder:', error);
    return null;
  }
}

/**
 * Schedule a daily goal reminder
 */
export async function scheduleDailyGoalReminder(
  hour: number = 20, // 8 PM default
  minute: number = 0,
  targetTasks: number = 3,
  completedTasks: number = 0
): Promise<string | null> {
  try {
    // Cancel existing daily goal reminders first
    await cancelDailyGoalReminder();

    if (completedTasks >= targetTasks) {
      // Goal already met, no need to remind
      return null;
    }

    const remaining = targetTasks - completedTasks;

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: '🎯 Daily Goal Check',
        body: `You have ${remaining} more task${remaining > 1 ? 's' : ''} to complete today to reach your daily goal of ${targetTasks}!`,
        data: { type: 'daily-goal' },
        sound: 'default',
        ...(Platform.OS === 'android' && { channelId: 'daily-goal' }),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });

    console.log(`Scheduled daily goal reminder at ${hour}:${minute}`);
    return id;
  } catch (error) {
    console.error('Error scheduling daily goal reminder:', error);
    return null;
  }
}

/**
 * Cancel all scheduled reminders for a specific task
 */
export async function cancelTaskReminder(notificationId: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.error('Error canceling task reminder:', error);
  }
}

/**
 * Cancel daily goal reminder
 */
export async function cancelDailyGoalReminder(): Promise<void> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const notification of scheduled) {
      if (notification.content.data?.type === 'daily-goal') {
        await Notifications.cancelScheduledNotificationAsync(notification.identifier);
      }
    }
  } catch (error) {
    console.error('Error canceling daily goal reminder:', error);
  }
}

/**
 * Cancel all scheduled notifications
 */
export async function cancelAllReminders(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Error canceling all reminders:', error);
  }
}

/**
 * Get all scheduled notifications
 */
export async function getScheduledReminders() {
  try {
    return await Notifications.getAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Error getting scheduled reminders:', error);
    return [];
  }
}
