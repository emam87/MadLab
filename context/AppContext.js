import React, { createContext, useState, useEffect } from 'react';
import { getBoards, saveBoard, deleteBoard, getCurrentUser, setCurrentUser as saveUser } from '../storage/storageService';

export const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    const data = await getBoards();
    setBoards(data);
    const user = await getCurrentUser();
    setCurrentUser(user);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const addBoard = async (boardData) => {
    const newBoard = {
      id: `board-${Date.now()}`,
      createdAt: new Date().toISOString(),
      ...boardData
    };
    await saveBoard(newBoard);
    await fetchData();
    return newBoard;
  };

  const removeBoard = async (boardId) => {
    await deleteBoard(boardId);
    await fetchData();
  };

  const updateCurrentUser = async (name) => {
    await saveUser(name);
    setCurrentUser(name);
  }

  return (
    <AppContext.Provider value={{ boards, loading, addBoard, removeBoard, fetchBoards: fetchData, currentUser, updateCurrentUser }}>
      {children}
    </AppContext.Provider>
  );
};
