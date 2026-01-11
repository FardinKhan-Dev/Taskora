import { useEffect, useRef, useCallback, useState } from 'react';
import { io } from 'socket.io-client';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../features/auth/authSlice';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const useSocketEvents = () => {
  const user = useSelector(selectCurrentUser);
  const socketRef = useRef(null);

  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    let active = true;

    if (!user) {
      if (socketRef.current && socketRef.current.connected) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setIsConnected(false);
      }
      return;
    }

    const socket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });

    if (active) {
      socketRef.current = socket;
      // Force re-render if it connects synchronously or just to expose the ref
      setIsConnected(socket.connected);
    }

    socket.on('connect', () => {
      console.log('Socket.IO: Connected');
      if (active) setIsConnected(true);
    });

    socket.on('disconnect', (reason) => {
      console.warn('Socket.IO: Disconnected:', reason);
      if (active) setIsConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.error('Socket.IO: Error:', err.message);
      if (active) setIsConnected(false);
    });

    return () => {
      active = false;
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setIsConnected(false);
      }
    };
  }, [user]);


const on = useCallback((eventName, callback) => {
  if (!socketRef.current) {
    console.warn(`Tried to register ${eventName} before socket ready.`);
    return () => { };
  }
  console.log(`✅ Registering listener for: ${eventName}`); // DEBUG
  socketRef.current.on(eventName, callback);
  return () => socketRef.current?.off(eventName, callback);
}, []);

const emit = useCallback((eventName, data) => {
  if (socketRef.current?.connected) {
    socketRef.current.emit(eventName, data);
  } else {
    console.warn(`Cannot emit "${eventName}" — socket not connected.`);
  }
}, []);

// Function to get socket reference (for checking readiness)
const getSocket = useCallback(() => socketRef.current, []);

return { socket: socketRef, on, emit, isConnected, getSocket };
};
export default useSocketEvents;