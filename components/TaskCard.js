import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getTaskColor } from '../utils/colorLogic';
import { getRemainingTime } from '../utils/timeUtils';
import PriorityBadge from './PriorityBadge';
import StatusBadge from './StatusBadge';
import MemberAvatar from './MemberAvatar';

const TaskCard = ({ task }) => {
  const [, setTick] = useState(0);

  useEffect(() => {
    // Don't start a timer for completed tasks
    if (task.status === 'Completed') return;

    // Force re-render every second to dynamically update time and color
    const interval = setInterval(() => {
      setTick(t => t + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [task.status]);

  const taskColor = getTaskColor(task.startDate, task.requiredTime, task.status, task.deadline);

  return (
    <View style={[styles.card, { backgroundColor: taskColor }]}>
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={1}>{task.name}</Text>
        <PriorityBadge priority={task.priority} />
      </View>
      
      {task.description ? (
        <Text style={styles.description} numberOfLines={2}>{task.description}</Text>
      ) : null}

      <View style={styles.details}>
        <View style={styles.dateContainer}>
          <Text style={styles.detailLabel}>Due Date</Text>
          <Text style={styles.detailText}>{task.deadline ? new Date(task.deadline).toLocaleDateString() : 'No deadline'}</Text>
        </View>
        <View style={styles.timeContainer}>
          <Text style={styles.detailLabel}>Time Left</Text>
          {task.status === 'Completed' ? (
            <Text style={[styles.detailText, { color: '#34D399', fontWeight: '700' }]}>Done ✓</Text>
          ) : (
            <Text style={styles.detailText}>{getRemainingTime(task.deadline)}</Text>
          )}
        </View>
      </View>

      <View style={styles.footer}>
        <StatusBadge status={task.status} />
        <MemberAvatar members={task.members} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: '#334155',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
    marginRight: 10,
    lineHeight: 20,
  },
  description: {
    color: '#94A3B8',
    fontSize: 12,
    marginBottom: 12,
    lineHeight: 16,
  },
  details: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  dateContainer: {
    flex: 1,
  },
  timeContainer: {
    flex: 1,
    alignItems: 'flex-end',
  },
  detailLabel: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  detailText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});

export default TaskCard;
