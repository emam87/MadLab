import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const StatusBadge = ({ status }) => {
  if (!status) return null;

  const getStatusColor = () => {
    switch (status) {
      case 'Pending':
        return '#475569';
      case 'In Progress':
        return '#2563EB';
      case 'Review':
        return '#D97706';
      case 'Completed':
        return '#059669';
      default:
        return '#475569';
    }
  };

  return (
    <View style={[styles.badge, { backgroundColor: getStatusColor() }]}>
      <Text style={styles.text}>{status}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  text: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default StatusBadge;
