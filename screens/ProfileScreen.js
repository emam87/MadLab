import React, { useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppContext } from '../context/AppContext';

const ProfileScreen = ({ navigation }) => {
  const [stats, setStats] = useState({ assigned: 0, completed: 0 });
  const { currentUser } = useContext(AppContext);
  const owner = currentUser || "Explorer";

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const jsonValue = await AsyncStorage.getItem('@tasks');
        const tasks = jsonValue != null ? JSON.parse(jsonValue) : [];
        
        let assigned = 0;
        let completed = 0;
        
        tasks.forEach(task => {
          if (task.owner === owner || (task.members && task.members.includes(owner))) {
            assigned++;
            if (task.status === 'Completed') {
              completed++;
            }
          }
        });
        
        setStats({ assigned, completed });
      } catch (e) {
        console.error('Error fetching stats', e);
      }
    };
    
    fetchStats();
  }, [owner]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>
      <View style={styles.content}>
        <View style={styles.avatarLarge}>
          <Text style={styles.avatarText}>{owner.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.name}>{owner}</Text>
        
        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{stats.assigned}</Text>
            <Text style={styles.statLabel}>Assigned Tasks</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{stats.completed}</Text>
            <Text style={styles.statLabel}>Completed Tasks</Text>
          </View>
        </View>
      </View>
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  backButtonText: {
    color: '#F8FAFC',
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerTitle: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '800',
  },
  content: {
    alignItems: 'center',
    padding: 24,
  },
  avatarLarge: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#6366F1', 
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  avatarText: {
    fontSize: 36,
    color: '#FFF',
    fontWeight: 'bold',
  },
  name: {
    fontSize: 24,
    color: '#F8FAFC',
    fontWeight: '800',
    marginBottom: 32,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  statBox: {
    backgroundColor: '#1E293B',
    padding: 20,
    borderRadius: 16,
    flex: 1,
    marginHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  statValue: {
    fontSize: 28,
    color: '#F8FAFC',
    fontWeight: '800',
    marginBottom: 4,
  },
  statLabel: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
});

export default ProfileScreen;
