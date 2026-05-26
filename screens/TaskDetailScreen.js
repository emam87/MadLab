import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TextInput, TouchableOpacity, Alert, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useTasks } from '../hooks/useTasks';
import { getLists, getActivityLogs, getComments, saveComment } from '../storage/storageService';
import { scheduleTaskDeadlines } from '../notifications/notificationService';
import { AppContext } from '../context/AppContext';

const TaskDetailScreen = ({ route, navigation }) => {
  const { task, boardId, isNew } = route.params || {};
  const { addTask, editTask, removeTask } = useTasks(boardId);
  const { currentUser } = React.useContext(AppContext);
  const owner = currentUser || "User";

  console.log('TaskDetailScreen - isNew:', isNew, 'task:', task?.name);
  console.log('Should show delete button?', !isNew);

  const [name, setName] = useState(task ? task.name : '');
  const [description, setDescription] = useState(task ? task.description : '');
  const [requiredTime, setRequiredTime] = useState(task ? task.requiredTime?.toString() : '1');
  const [deadline, setDeadline] = useState(task ? task.deadline : new Date(Date.now() + 86400000).toISOString());
  const [priority, setPriority] = useState(task ? task.priority : 'Medium');
  const [status, setStatus] = useState(task ? task.status : 'Pending');
  const [listId, setListId] = useState(task ? task.listId : null);
  const [membersStr, setMembersStr] = useState(task && task.members ? task.members.join(', ') : owner);
  const [startDate, setStartDate] = useState(task ? task.startDate : new Date().toISOString());

  const [showTimer, setShowTimer] = useState(false);
  const [timerHours, setTimerHours] = useState('0');
  const [timerMinutes, setTimerMinutes] = useState('0');
  const [timerSeconds, setTimerSeconds] = useState('0');

  const [lists, setLists] = useState([]);
  const [logs, setLogs] = useState([]);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Helper to format duration from minutes to H:M:S
  const formatDuration = (totalMinutes) => {
    const total = Math.floor(totalMinutes);
    const hours = Math.floor(total / 60);
    const minutes = total % 60;
    const seconds = Math.round((totalMinutes - total) * 60);
    const parts = [];
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    if (seconds > 0) parts.push(`${seconds}s`);
    return parts.join(' ') || '0m';
  };

  useEffect(() => {
    const fetchMetadata = async () => {
      const boardLists = await getLists(boardId);
      setLists(boardLists);
      if (isNew && boardLists.length > 0) {
        setListId(boardLists[0].id);
        setStatus(boardLists[0].name);
      }

      if (!isNew && task) {
          const fetchedLogs = await getActivityLogs(task.id);
          const fetchedComments = await getComments(task.id);
          setLogs(fetchedLogs.reverse());
          setComments(fetchedComments);
      }
    };
    fetchMetadata();
  }, [boardId, isNew, task]);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Task name is required');
      return;
    }

    if (!listId) {
      Alert.alert('Error', 'Please select a status/column');
      return;
    }

    setIsSaving(true);
    try {
      const membersArray = membersStr.split(',').map(m => m.trim()).filter(m => m.length > 0);
      if (membersArray.length === 0) membersArray.push(owner);

      // requiredTime is stored in minutes (may be fractional for seconds)
      const reqMinutes = parseFloat(requiredTime) || 0;
      // Auto-set deadline = now + requiredTime duration
      const autoDeadline = new Date(Date.now() + reqMinutes * 60 * 1000).toISOString();

      const taskData = {
        name,
        description,
        requiredTime: reqMinutes,
        deadline: isNew ? autoDeadline : deadline,
        priority,
        status,
        listId,
        owner,
        members: membersArray,
        startDate: isNew ? new Date().toISOString() : startDate,
      };

      if (isNew) {
        const createdTask = await addTask(taskData, owner);
        scheduleTaskDeadlines(createdTask).catch(e => console.warn('Notification error:', e));
      } else {
        const updatedTask = { ...task, ...taskData };
        await editTask(updatedTask, owner);
      }

      setIsSaving(false);
      navigation.goBack();
    } catch (error) {
      setIsSaving(false);
      Alert.alert('Error', 'Failed to save task. Please try again.');
      console.error('Save error:', error);
    }
  };

  const handleDelete = () => {
    console.log('Delete button pressed');
    console.log('Task:', task);
    console.log('Task ID:', task?.id);
    
    if (!task || !task.id) {
      console.log('ERROR: Task not found');
      Alert.alert('Error', 'Task not found');
      return;
    }
    
    console.log('Showing delete confirmation');
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    console.log('Delete confirmed for task:', task.id);
    setShowDeleteConfirm(false);
    setIsDeleting(true);
    try {
      console.log('Calling removeTask...');
      await removeTask(task.id, task.name, owner);
      console.log('Task deleted successfully');
      setIsDeleting(false);
      navigation.goBack();
    } catch (error) {
      console.error('Delete error:', error);
      setIsDeleting(false);
      Alert.alert('Error', 'Failed to delete task. Please try again.');
    }
  };

  const cancelDelete = () => {
    console.log('Delete cancelled');
    setShowDeleteConfirm(false);
  };

  const handleAddComment = async () => {
      if(!newComment.trim() || isNew) return;
      const comment = {
          id: `comment-${Date.now()}`,
          taskId: task.id,
          owner,
          text: newComment,
          timestamp: new Date().toISOString()
      };
      await saveComment(comment);
      setComments([...comments, comment]);
      setNewComment('');
  };

  const priorities = ['Low', 'Medium', 'High'];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
         <TouchableOpacity onPress={() => navigation.goBack()} disabled={isSaving || isDeleting} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="close" size={18} color="#94A3B8" style={[styles.backText, (isSaving || isDeleting) && styles.disabledText, { marginRight: 4, marginTop: 2 }]} />
            <Text style={[styles.backText, (isSaving || isDeleting) && styles.disabledText]}>Cancel</Text>
         </TouchableOpacity>
         <Text style={styles.headerTitle}>{isNew ? 'New Task' : 'Edit Task'}</Text>
         <TouchableOpacity onPress={handleSave} disabled={isSaving || isDeleting} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="checkmark" size={18} color="#6366F1" style={[styles.saveText, (isSaving || isDeleting) && styles.disabledText, { marginRight: 4, marginTop: 2 }]} />
            <Text style={[styles.saveText, (isSaving || isDeleting) && styles.disabledText]}>{isSaving ? 'Saving...' : 'Save'}</Text>
         </TouchableOpacity>
      </View>

      <ScrollView style={styles.form}>
        <Text style={styles.label}>Task Name</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholderTextColor="#888" placeholder="e.g. Design UI" />

        <Text style={styles.label}>Description</Text>
        <TextInput style={[styles.input, { height: 80 }]} value={description} onChangeText={setDescription} placeholderTextColor="#888" placeholder="Task details..." multiline />

        <Text style={styles.label}>Members (comma separated)</Text>
        <TextInput style={styles.input} value={membersStr} onChangeText={setMembersStr} placeholderTextColor="#888" placeholder="Alice, Bob, Charlie" />

        <Text style={styles.label}>Required Time</Text>
        <TouchableOpacity onPress={() => setShowTimer(true)} style={styles.clockBtn}>
          <Ionicons name="time-outline" size={16} color="#F8FAFC" style={{ marginRight: 6 }} />
          <Text style={styles.clockBtnText}>Set Duration ({formatDuration(parseFloat(requiredTime))})</Text>
        </TouchableOpacity>
        {showTimer && (
          <Modal transparent={true} animationType="slide" visible={showTimer} onRequestClose={() => setShowTimer(false)}>
            <View style={styles.modalOverlay}>
              <View style={styles.timerModal}>
                <Text style={styles.timerTitle}>Set Duration</Text>
                <View style={styles.timerRow}>
                  <View style={styles.timerFieldBox}>
                    <TextInput
                      style={styles.timerInput}
                      value={timerHours}
                      onChangeText={setTimerHours}
                      placeholder="0"
                      keyboardType="numeric"
                    />
                    <Text style={styles.timerFieldLabel}>Hours</Text>
                  </View>
                  <Text style={styles.timerColon}>:</Text>
                  <View style={styles.timerFieldBox}>
                    <TextInput
                      style={styles.timerInput}
                      value={timerMinutes}
                      onChangeText={setTimerMinutes}
                      placeholder="0"
                      keyboardType="numeric"
                    />
                    <Text style={styles.timerFieldLabel}>Min</Text>
                  </View>
                  <Text style={styles.timerColon}>:</Text>
                  <View style={styles.timerFieldBox}>
                    <TextInput
                      style={styles.timerInput}
                      value={timerSeconds}
                      onChangeText={setTimerSeconds}
                      placeholder="0"
                      keyboardType="numeric"
                    />
                    <Text style={styles.timerFieldLabel}>Sec</Text>
                  </View>
                </View>
                <View style={styles.timerActions}>
                  <TouchableOpacity style={styles.timerOkBtn} onPress={() => {
                    const totalMinutes = (parseInt(timerHours) || 0) * 60 + (parseInt(timerMinutes) || 0) + (parseInt(timerSeconds) || 0) / 60;
                    setRequiredTime(totalMinutes.toString());
                    setStartDate(new Date().toISOString());
                    // Auto-set deadline to now + chosen duration
                    const totalMs = totalMinutes * 60 * 1000;
                    setDeadline(new Date(Date.now() + totalMs).toISOString());
                    setShowTimer(false);
                  }}>
                    <Text style={styles.timerOkText}>OK</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.timerCancelBtn} onPress={() => setShowTimer(false)}>
                    <Text style={styles.timerCancelText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
        )}

        <Text style={styles.label}>Deadline</Text>
        <View style={styles.deadlineBox}>
          <Text style={styles.deadlineText}>
            {new Date(deadline).toLocaleDateString()} at {new Date(deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
          <Text style={styles.deadlineSubtext}>Automatically calculated based on required time</Text>
        </View>

        <Text style={styles.label}>Priority</Text>
        <View style={styles.buttonGroup}>
          {priorities.map(p => (
            <TouchableOpacity
               key={p}
               style={[styles.groupButton, priority === p && styles.groupButtonActive]}
               onPress={() => setPriority(p)}
            >
              <Text style={styles.groupButtonText}>{p}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Status (Column)</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.buttonGroupScroll}>
          {lists.map(list => (
            <TouchableOpacity
               key={list.id}
               style={[styles.groupButton, listId === list.id && styles.groupButtonActive]}
               onPress={() => {
                   setListId(list.id);
                   setStatus(list.name);
               }}
            >
              <Text style={styles.groupButtonText}>{list.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {!isNew && (
            <>
                <Text style={styles.sectionTitle}>Comments</Text>
                {comments.map(c => (
                    <View key={c.id} style={styles.commentBox}>
                        <Text style={styles.commentOwner}>{c.owner} <Text style={styles.commentTime}>{new Date(c.timestamp).toLocaleDateString()}</Text></Text>
                        <Text style={styles.commentText}>{c.text}</Text>
                    </View>
                ))}
                <View style={styles.addCommentBox}>
                    <TextInput style={styles.commentInput} value={newComment} onChangeText={setNewComment} placeholder="Add a comment..." placeholderTextColor="#888" />
                    <TouchableOpacity style={styles.commentBtn} onPress={handleAddComment}>
                        <Ionicons name="send" size={16} color="#FFF" style={{ marginRight: 4 }} />
                        <Text style={styles.commentBtnText}>Post</Text>
                    </TouchableOpacity>
                </View>

                <Text style={styles.sectionTitle}>Activity History</Text>
                {logs.map(log => (
                    <Text key={log.id} style={styles.logText}>{log.message}</Text>
                ))}

                {showDeleteConfirm && (
                  <Modal transparent={true} animationType="fade" visible={showDeleteConfirm}>
                    <View style={styles.deleteModalOverlay}>
                      <View style={styles.deleteModalBox}>
                        <Text style={styles.deleteModalTitle}>Delete Task?</Text>
                        <Text style={styles.deleteModalMessage}>Are you sure you want to delete this task? This action cannot be undone.</Text>
                        <View style={styles.deleteModalActions}>
                          <TouchableOpacity style={styles.deleteModalCancelBtn} onPress={cancelDelete}>
                            <Text style={styles.deleteModalCancelText}>Cancel</Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={styles.deleteModalConfirmBtn} onPress={confirmDelete} disabled={isDeleting}>
                            <Text style={styles.deleteModalConfirmText}>{isDeleting ? 'Deleting...' : 'Delete'}</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </Modal>
                )}

                <TouchableOpacity 
                  style={[styles.deleteButton, (isDeleting || isSaving) && styles.disabledButton]} 
                  onPress={() => {
                    console.log('Delete button pressed - calling handleDelete');
                    handleDelete();
                  }}
                  disabled={false}
                  activeOpacity={isDeleting || isSaving ? 0.5 : 0.7}
                >
                   <Ionicons name="trash-outline" size={20} color="#FCA5A5" style={{ marginRight: 8 }} />
                   <Text style={[styles.deleteText, (isDeleting || isSaving) && styles.disabledText]}>
                     {isDeleting ? 'Deleting...' : 'Delete Task'}
                   </Text>
                </TouchableOpacity>
            </>
        )}
        <View style={{height: 50}} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  header: { padding: 20, paddingTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backText: { color: '#94A3B8', fontSize: 16, fontWeight: '600' },
  headerTitle: { color: '#F8FAFC', fontSize: 18, fontWeight: '800' },
  saveText: { color: '#6366F1', fontSize: 16, fontWeight: 'bold' },
  form: { paddingHorizontal: 20 },
  label: { color: '#94A3B8', marginBottom: 6, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { backgroundColor: '#1E293B', color: '#F8FAFC', paddingHorizontal: 14, paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: '#334155', marginBottom: 16, fontSize: 15 },
  buttonGroup: { flexDirection: 'row', marginBottom: 20 },
  buttonGroupScroll: { flexDirection: 'row', marginBottom: 20 },
  groupButton: { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#1E293B', borderRadius: 10, marginRight: 10, borderWidth: 1, borderColor: '#334155' },
  groupButtonActive: { backgroundColor: '#6366F1', borderColor: '#6366F1' },
  groupButtonText: { color: '#E2E8F0', fontWeight: 'bold', fontSize: 13 },
  sectionTitle: { color: '#F8FAFC', fontSize: 18, fontWeight: '800', marginTop: 8, marginBottom: 12 },
  commentBox: { backgroundColor: '#1E293B', padding: 14, borderRadius: 10, marginBottom: 10, borderWidth: 1, borderColor: '#334155' },
  commentOwner: { color: '#6366F1', fontWeight: 'bold', marginBottom: 4, fontSize: 13 },
  commentTime: { color: '#94A3B8', fontWeight: 'normal', fontSize: 11 },
  commentText: { color: '#E2E8F0', fontSize: 13, lineHeight: 18 },
  addCommentBox: { flexDirection: 'row', alignItems: 'center', marginTop: 8, marginBottom: 20 },
  commentInput: { flex: 1, backgroundColor: '#1E293B', color: '#F8FAFC', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#334155', fontSize: 14 },
  commentBtn: { backgroundColor: '#6366F1', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, marginLeft: 10, flexDirection: 'row', alignItems: 'center' },
  commentBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },
  logText: { color: '#94A3B8', fontSize: 12, marginBottom: 6, paddingLeft: 10, borderLeftWidth: 2, borderLeftColor: '#334155' },
  deleteButton: { backgroundColor: '#7F1D1D', padding: 16, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 32, marginBottom: 32, borderWidth: 2, borderColor: '#991B1B', minHeight: 50, flexDirection: 'row' },
  deleteText: { color: '#FCA5A5', fontWeight: 'bold', fontSize: 16 },
  deadlineBox: { backgroundColor: '#1E293B', padding: 14, borderRadius: 10, borderWidth: 1, borderColor: '#334155', marginBottom: 20 },
  deadlineText: { color: '#F8FAFC', fontSize: 15, fontWeight: '700' },
  deadlineSubtext: { color: '#94A3B8', fontSize: 12, marginTop: 4 },
  clockBtn: { backgroundColor: '#1E293B', paddingHorizontal: 12, paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: '#334155', marginBottom: 16, flexDirection: 'row', alignItems: 'center' },
  clockBtnText: { color: '#F8FAFC', fontWeight: 'bold', fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' },
  timerModal: { width: '85%', backgroundColor: '#1E293B', borderRadius: 16, padding: 24, alignItems: 'center' },
  timerTitle: { fontSize: 18, fontWeight: '800', marginBottom: 16, color: '#F8FAFC' },
  timerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  timerFieldBox: { alignItems: 'center' },
  timerFieldLabel: { color: '#94A3B8', fontSize: 10, fontWeight: '600', marginTop: 4, textTransform: 'uppercase' },
  timerInput: { width: 60, borderWidth: 1, borderColor: '#334155', color: '#F8FAFC', borderRadius: 8, padding: 10, textAlign: 'center', fontSize: 20, fontWeight: '700', backgroundColor: '#0F172A' },
  timerColon: { marginHorizontal: 8, fontSize: 24, fontWeight: 'bold', color: '#94A3B8' },
  timerActions: { flexDirection: 'row', marginTop: 16 },
  timerOkBtn: { backgroundColor: '#6366F1', paddingVertical: 10, paddingHorizontal: 24, borderRadius: 8, marginRight: 10 },
  timerOkText: { color: '#FFF', fontWeight: 'bold', fontSize: 15 },
  timerCancelBtn: { backgroundColor: '#7F1D1D', paddingVertical: 10, paddingHorizontal: 24, borderRadius: 8 },
  timerCancelText: { color: '#FCA5A5', fontWeight: 'bold', fontSize: 15 },
  disabledText: { opacity: 0.5, color: '#64748B' },
  disabledButton: { opacity: 0.6 },
  deleteModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' },
  deleteModalBox: { width: '80%', backgroundColor: '#1E293B', borderRadius: 16, padding: 24, alignItems: 'center' },
  deleteModalTitle: { fontSize: 20, fontWeight: '800', color: '#F8FAFC', marginBottom: 12 },
  deleteModalMessage: { fontSize: 14, color: '#94A3B8', textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  deleteModalActions: { flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
  deleteModalCancelBtn: { flex: 1, backgroundColor: '#1E293B', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 8, marginRight: 10, borderWidth: 1, borderColor: '#334155', alignItems: 'center' },
  deleteModalCancelText: { color: '#94A3B8', fontWeight: 'bold', fontSize: 14 },
  deleteModalConfirmBtn: { flex: 1, backgroundColor: '#EF4444', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 8, alignItems: 'center' },
  deleteModalConfirmText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },
});

export default TaskDetailScreen;
