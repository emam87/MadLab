import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, StatusBar } from 'react-native';
import { DraxProvider, DraxView, DraxList } from 'react-native-drax';
import { Ionicons } from '@expo/vector-icons';
import { useTasks } from '../hooks/useTasks';
import TaskCard from '../components/TaskCard';
import { AppContext } from '../context/AppContext';

const BoardScreen = ({ route, navigation }) => {
  const { boardId, boardName } = route.params;
  const { tasks, lists, fetchBoardData, moveTask } = useTasks(boardId);
  const { currentUser } = React.useContext(AppContext);
  const [isListView, setIsListView] = useState(false);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchBoardData();
    });
    return unsubscribe;
  }, [navigation]);

  const renderTask = ({ item }) => {
    return (
      <DraxView
        style={styles.draggableCard}
        draggingStyle={styles.dragging}
        dragReleasedStyle={styles.dragging}
        hoverDraggingStyle={styles.hoverDragging}
        dragPayload={item}
        longPressDelay={150}
      >
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => navigation.navigate('TaskDetail', { task: item, boardId })}
        >
          <TaskCard task={item} />
        </TouchableOpacity>
      </DraxView>
    );
  };

  const onReceiveDragDrop = (event, targetList) => {
    const draggedTask = event.dragged.payload;
    if (draggedTask.listId !== targetList.id) {
      moveTask(draggedTask.id, targetList.id, targetList.name, draggedTask.name, currentUser || 'User', targetList.name);
    }
  };

  const sortedTasks = [...tasks].sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

  return (
    <View style={styles.container}>
      <DraxProvider>
        <SafeAreaView style={styles.safeArea}>
          <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
              <Ionicons name="chevron-back" size={24} color="#F8FAFC" />
            </TouchableOpacity>
            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle}>{boardName}</Text>
              <Text style={styles.headerSubtitle}>{tasks.length} Tasks</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <TouchableOpacity 
                style={styles.viewToggleBtn}
                onPress={() => setIsListView(!isListView)}
              >
                <Ionicons name={isListView ? "albums-outline" : "list-outline"} size={16} color="#F8FAFC" style={{ marginRight: 4 }} />
                <Text style={styles.viewToggleText}>{isListView ? 'Board' : 'List'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => navigation.push('TaskDetail', { boardId, isNew: true })}
              >
                <Ionicons name="add" size={24} color="#FFF" />
              </TouchableOpacity>
            </View>
          </View>

          {isListView ? (
            <ScrollView style={styles.listViewContainer} showsVerticalScrollIndicator={false}>
              {sortedTasks.map((task) => (
                <View key={task.id} style={{ marginBottom: 12 }}>
                  <TouchableOpacity 
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('TaskDetail', { task, boardId })}
                  >
                    <TaskCard task={task} />
                  </TouchableOpacity>
                </View>
              ))}
              <View style={{ height: 40 }} />
            </ScrollView>
          ) : (
            <ScrollView horizontal pagingEnabled={false} style={styles.boardScroll} showsHorizontalScrollIndicator={false}>
              {lists.map(list => {
                const priorityWeight = { High: 3, Medium: 2, Low: 1 };
                const listTasks = tasks.filter(t => t.listId === list.id).sort((a, b) => {
                  const pA = priorityWeight[a.priority] || 0;
                  const pB = priorityWeight[b.priority] || 0;
                  if (pA !== pB) return pB - pA;
                  return new Date(a.deadline) - new Date(b.deadline);
                });
                
                return (
                  <DraxView
                    key={list.id}
                    style={styles.listContainer}
                    receivingStyle={styles.receivingZone}
                    onReceiveDragDrop={(event) => onReceiveDragDrop(event, list)}
                  >
                    <View style={styles.listHeader}>
                      <Text style={styles.listTitle}>{list.name}</Text>
                      <View style={styles.taskCountBadge}>
                        <Text style={styles.taskCountText}>{listTasks.length}</Text>
                      </View>
                    </View>
                    <DraxList
                      data={listTasks}
                      renderItem={renderTask}
                      keyExtractor={(item) => item.id}
                      contentContainerStyle={styles.listContent}
                      showsVerticalScrollIndicator={false}
                    />
                  </DraxView>
                );
              })}
              <View style={{ width: 24 }} />
            </ScrollView>
          )}
        </SafeAreaView>
      </DraxProvider>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  backButtonText: {
    color: '#F8FAFC',
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerTitleContainer: {
    alignItems: 'center',
    flex: 1,
  },
  headerTitle: {
    color: '#F8FAFC',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  viewToggleBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#334155',
    marginRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewToggleText: {
    color: '#F8FAFC',
    fontWeight: 'bold',
    fontSize: 12,
  },
  addButton: {
    backgroundColor: '#6366F1',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  addText: {
    color: '#FFF',
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: -2,
  },
  listViewContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  boardScroll: {
    flex: 1,
    paddingLeft: 20,
  },
  listContainer: {
    width: 300,
    backgroundColor: '#1E293B',
    borderRadius: 20,
    marginRight: 16,
    paddingTop: 16,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 20,
  },
  receivingZone: {
    borderColor: '#6366F1',
    borderWidth: 2,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  listTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  taskCountBadge: {
    backgroundColor: '#334155',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  taskCountText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: 'bold',
  },
  listContent: {
    paddingBottom: 24,
  },
  draggableCard: {
    marginBottom: 12,
  },
  dragging: {
    opacity: 0.5,
  },
  hoverDragging: {
    opacity: 1,
    transform: [{ scale: 1.02 }, { rotate: '2deg' }],
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
  }
});

export default BoardScreen;
