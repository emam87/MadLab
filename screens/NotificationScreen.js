import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const NotificationScreen = ({ navigation }) => {
  const [alerts, setAlerts] = useState([]);
  const dismissedRef = useRef([]);

  const computeAlerts = async () => {
    try {
      const dismissedJson = await AsyncStorage.getItem('@dismissed_alerts');
      const dismissed = dismissedJson != null ? JSON.parse(dismissedJson) : [];
      dismissedRef.current = dismissed;

      const jsonValue = await AsyncStorage.getItem('@tasks');
      const tasks = jsonValue != null ? JSON.parse(jsonValue) : [];
      const now = new Date().getTime();

      console.log(`[ALERTS] Found ${tasks.length} tasks, ${dismissed.length} dismissed IDs`);

      const result = [];

      tasks.forEach(task => {
        if (task.status === 'Completed') {
          const alertId = task.id + '-completed';
          const isDismissed = dismissed.includes(alertId);
          console.log(`[ALERTS] Task "${task.name}" COMPLETED - alertId: ${alertId}, dismissed: ${isDismissed}`);
          if (!isDismissed) {
            result.push({ id: alertId, type: 'Completed ✓', message: `You finished "${task.name}".`, color: '#10B981' });
          }
          return;
        }

        if (!task.deadline) {
          console.log(`[ALERTS] Task "${task.name}" has no deadline, skipping`);
          return;
        }
        const deadlineTime = new Date(task.deadline).getTime();
        const diffMs = deadlineTime - now;
        const diffHours = diffMs / (1000 * 60 * 60);
        const diffMins = Math.ceil(diffMs / (1000 * 60));

        console.log(`[ALERTS] Task "${task.name}": diffMins=${diffMins.toFixed(1)}, diffHours=${diffHours.toFixed(2)}`);

        let alertId, type, message, color;

        if (diffMs < 0) {
          alertId = task.id + '-overdue';
          type = 'Overdue'; message = `${task.name} is overdue!`; color = '#EF4444';
        } else if (diffMins <= 1) {
          alertId = task.id + '-1min';
          type = 'Critical'; message = `${task.name} is due in less than 1 minute!`; color = '#DC2626';
        } else if (diffMins <= 10) {
          alertId = task.id + '-10min';
          type = 'Warning'; message = `${task.name} is due in less than 10 minutes!`; color = '#F97316';
        } else if (diffHours <= 1) {
          alertId = task.id + '-1hr';
          type = 'Urgent'; message = `${task.name} is due in less than 1 hour!`; color = '#F59E0B';
        } else if (diffHours <= 24) {
          alertId = task.id + '-1day';
          type = 'Upcoming'; message = `${task.name} is due in less than 1 day.`; color = '#3B82F6';
        }

        if (alertId) {
          const isDismissed = dismissed.includes(alertId);
          console.log(`[ALERTS] → ${type} alert "${alertId}", dismissed: ${isDismissed}`);
          if (!isDismissed) {
            result.push({ id: alertId, type, message, color });
          }
        } else {
          console.log(`[ALERTS] → Task outside all alert windows (>24hr)`);
        }
      });

      console.log(`[ALERTS] Showing ${result.length} alerts`);
      setAlerts(result);
    } catch (e) {
      console.error('[ALERTS] Error:', e);
    }
  };

  useEffect(() => {
    computeAlerts();

    const unsubscribe = navigation.addListener('focus', computeAlerts);

    // Refresh every 10 seconds
    const interval = setInterval(computeAlerts, 10000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [navigation]);

  const dismissAlert = async (id) => {
    const updatedDismissed = [...dismissedRef.current, id];
    dismissedRef.current = updatedDismissed;
    await AsyncStorage.setItem('@dismissed_alerts', JSON.stringify(updatedDismissed));
    setAlerts(prev => prev.filter(a => a.id !== id));
  };

  const clearAllAlerts = async () => {
    const allIds = [...dismissedRef.current, ...alerts.map(a => a.id)];
    dismissedRef.current = allIds;
    await AsyncStorage.setItem('@dismissed_alerts', JSON.stringify(allIds));
    setAlerts([]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notifications</Text>
        {alerts.length > 0 && (
          <TouchableOpacity onPress={clearAllAlerts} style={styles.clearAllBtn}>
            <Text style={styles.clearAllText}>Clear All</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={alerts}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <View style={[styles.alertCard, { borderLeftColor: item.color }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.alertType, { color: item.color }]}>{item.type}</Text>
              <Text style={styles.alertMessage}>{item.message}</Text>
            </View>
            <TouchableOpacity onPress={() => dismissAlert(item.id)} style={styles.dismissBtn}>
              <Ionicons name="close" size={20} color="#94A3B8" />
            </TouchableOpacity>
          </View>
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={<Text style={styles.emptyText}>No active alerts.</Text>}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
    backgroundColor: '#1E293B',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#F8FAFC',
    fontSize: 24,
    fontWeight: '800',
  },
  clearAllBtn: {
    backgroundColor: '#7F1D1D',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#991B1B',
  },
  clearAllText: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: 'bold',
  },
  listContent: {
    padding: 24,
  },
  alertCard: {
    backgroundColor: '#1E293B',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#6366F1',
    borderWidth: 1,
    borderColor: '#334155',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  alertType: {
    fontWeight: '800',
    marginBottom: 6,
    fontSize: 12,
    textTransform: 'uppercase',
  },
  alertMessage: {
    color: '#E2E8F0',
    fontSize: 15,
    lineHeight: 22,
  },
  dismissBtn: {
    padding: 8,
    marginLeft: 10,
  },
  dismissText: {
    color: '#94A3B8',
    fontSize: 18,
    fontWeight: 'bold',
  },
  emptyText: {
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 24,
    fontSize: 15,
  }
});

export default NotificationScreen;
