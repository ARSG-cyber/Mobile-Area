import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import type { RealTimePriceEvent } from '../types';

interface SocketContextValue {
  socket: Socket | null;
  isConnected: boolean;
  latestEvent: RealTimePriceEvent | null;
  recentEvents: RealTimePriceEvent[];
  updateVersion: number;
  dismissLatest: () => void;
}

const SocketContext = createContext<SocketContextValue | undefined>(undefined);

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [latestEvent, setLatestEvent] = useState<RealTimePriceEvent | null>(null);
  const [recentEvents, setRecentEvents] = useState<RealTimePriceEvent[]>([]);
  const [updateVersion, setUpdateVersion] = useState(0);

  useEffect(() => {
    const s = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });

    s.on('connect', () => setIsConnected(true));
    s.on('disconnect', () => setIsConnected(false));

    s.on('price:updated', (payload: RealTimePriceEvent) => {
      setLatestEvent(payload);
      setRecentEvents((prev) => [payload, ...prev].slice(0, 12));
      setUpdateVersion((v) => v + 1);
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, []);

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        latestEvent,
        recentEvents,
        updateVersion,
        dismissLatest: () => setLatestEvent(null),
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used within SocketProvider');
  return ctx;
}
