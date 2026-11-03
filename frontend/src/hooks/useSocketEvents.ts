import { useEffect, useRef, useCallback, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAppSelector } from '@/hooks/useAppStore';
import { selectCurrentUser } from '@/features/auth/authSlice';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

type EventCallback = (...args: unknown[]) => void;
type Unsubscribe = () => void;

interface UseSocketEventsReturn {
  socket: React.RefObject<Socket | null>;
  on: (eventName: string, callback: EventCallback) => Unsubscribe;
  emit: (eventName: string, data?: unknown) => void;
  isConnected: boolean;
  getSocket: () => Socket | null;
}

const useSocketEvents = (): UseSocketEventsReturn => {
  const user = useAppSelector(selectCurrentUser);
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    let active = true;

    if (!user) {
      if (socketRef.current?.connected) {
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

  const on = useCallback((eventName: string, callback: EventCallback): Unsubscribe => {
    if (!socketRef.current) {
      console.warn(`Tried to register ${eventName} before socket ready.`);
      return () => {};
    }
    console.log(`✅ Registering listener for: ${eventName}`);
    socketRef.current.on(eventName, callback);
    return () => socketRef.current?.off(eventName, callback);
  }, []);

  const emit = useCallback((eventName: string, data?: unknown): void => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(eventName, data);
    } else {
      console.warn(`Cannot emit "${eventName}" — socket not connected.`);
    }
  }, []);

  const getSocket = useCallback((): Socket | null => socketRef.current, []);

  return { socket: socketRef, on, emit, isConnected, getSocket };
};

export default useSocketEvents;
