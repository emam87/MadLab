import { useState, useCallback } from 'react';
import { getTasks, saveTask, updateTaskStatus, deleteTask, getLists } from '../storage/storageService';
import { logActivity } from '../utils/activityLog';
import { scheduleTaskDeadlines } from '../notifications/notificationService';

export const useTasks = (boardId) => {
  const [tasks, setTasks] = useState([]);
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchBoardData = useCallback(async () => {
    setLoading(true);
    const boardLists = await getLists(boardId);
    const boardTasks = await getTasks(boardId);

    // Sort lists by order
    boardLists.sort((a, b) => a.order - b.order);

    setLists(boardLists);
    setTasks(boardTasks);
    setLoading(false);
  }, [boardId]);

  const addTask = async (taskData, owner) => {
    const newTask = {
      id: `task-${Date.now()}`,
      boardId,
      ...taskData,
    };
    await saveTask(newTask);
    await logActivity(newTask.id, owner, 'added', newTask.name);
    await fetchBoardData();
    return newTask;
  };

  const moveTask = async (taskId, newListId, newStatus, taskName, owner, columnName) => {
    const updatedTask = await updateTaskStatus(taskId, newListId, newStatus);
    await logActivity(taskId, owner, 'moved', taskName, columnName);
    if (updatedTask) {
      await scheduleTaskDeadlines(updatedTask);
    }
    await fetchBoardData();
  };

  const removeTask = async (taskId, taskName, owner) => {
    console.log('removeTask called with:', taskId, taskName, owner);
    try {
      console.log('Calling deleteTask...');
      await deleteTask(taskId);
      console.log('deleteTask completed');

      console.log('Logging activity...');
      await logActivity(taskId, owner, 'deleted', taskName);
      console.log('Activity logged');

      console.log('Fetching board data...');
      await fetchBoardData();
      console.log('Board data fetched - removeTask complete');
    } catch (error) {
      console.error('Error in removeTask:', error);
      throw error;
    }
  };

  const editTask = async (task, owner) => {
    await saveTask(task);
    if (task.status === 'Completed') {
      await logActivity(task.id, owner, 'completed', task.name);
    } else {
      await logActivity(task.id, owner, 'updated', task.name);
    }
    await scheduleTaskDeadlines(task);
    await fetchBoardData();
  }

  return {
    tasks,
    lists,
    loading,
    fetchBoardData,
    addTask,
    moveTask,
    removeTask,
    editTask
  };
};
