import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const setupNotifications = async () => {
  let token;
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('Failed to get push token for push notification!');
    return;
  }

  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }
};

export const scheduleTaskDeadlines = async (task) => {
  // Cancel any existing notifications for this task
  await cancelTaskNotifications(task.id);

  if (task.status === 'Completed') {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Task Completed 🏆',
        body: `Great job! You finished "${task.name}".`,
        data: { taskId: task.id },
      },
      trigger: { seconds: 1 },
      identifier: `${task.id}-completed`
    });
    return;
  }

  if (!task.deadline) return;

  const deadlineTime = new Date(task.deadline).getTime();
  const now = new Date().getTime();

  const trigger1Day = new Date(deadlineTime - 24 * 60 * 60 * 1000);
  const trigger1Hour = new Date(deadlineTime - 60 * 60 * 1000);
  const trigger10Min = new Date(deadlineTime - 10 * 60 * 1000);
  const triggerDeadline = new Date(deadlineTime);
  const triggerAfterFinish = new Date(deadlineTime + 10 * 60 * 1000);

  const schedulePush = async (triggerDate, title, body, identifier) => {
    const seconds = Math.floor((triggerDate.getTime() - now) / 1000);
    if (seconds > 0) {
      await Notifications.scheduleNotificationAsync({
        content: { title, body, data: { taskId: task.id } },
        trigger: { seconds },
        identifier
      });
    } else if (seconds > -5) { // 5 second buffer for immediate execution
      await Notifications.scheduleNotificationAsync({
        content: { title, body, data: { taskId: task.id } },
        trigger: null,
        identifier
      });
    }
  };

  await schedulePush(trigger1Day, 'Task Deadline Approaching', `${task.name} is due in less than 1 day.`, `${task.id}-1day`);
  await schedulePush(trigger1Hour, 'Task Deadline Imminent', `${task.name} is due in less than 1 hour!`, `${task.id}-1hour`);
  await schedulePush(trigger10Min, 'Task Deadline Very Soon', `${task.name} is due in less than 10 minutes!`, `${task.id}-10min`);
  await schedulePush(triggerDeadline, 'Task Deadline Reached', `${task.name} has reached its finish time.`, `${task.id}-deadline`);
  await schedulePush(triggerAfterFinish, 'Task Overdue', `${task.name} is 10 minutes past its finish time.`, `${task.id}-after`);
};

export const cancelTaskNotifications = async (taskId) => {
  try { await Notifications.cancelScheduledNotificationAsync(`${taskId}-1day`); } catch (e) { }
  try { await Notifications.cancelScheduledNotificationAsync(`${taskId}-1hour`); } catch (e) { }
  try { await Notifications.cancelScheduledNotificationAsync(`${taskId}-10min`); } catch (e) { }
  try { await Notifications.cancelScheduledNotificationAsync(`${taskId}-deadline`); } catch (e) { }
  try { await Notifications.cancelScheduledNotificationAsync(`${taskId}-after`); } catch (e) { }
  try { await Notifications.cancelScheduledNotificationAsync(`${taskId}-completed`); } catch (e) { }
};
