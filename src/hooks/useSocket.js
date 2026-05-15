/**
 * useSocket.js — WebSocket connection to Flask-SocketIO.
 * Falls back to local mock generation when the backend is offline.
 */
import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { generateMockAttack, generateMockGpsEvent } from '../utils/mockData';

const MAX_ATTACKS    = 200;
const MAX_GPS_EVENTS = 50;

// How often to emit mock events (ms) when offline
const MOCK_ATTACK_INTERVAL = 2200;
const MOCK_GPS_INTERVAL    = 15000;

export function useSocket() {
  const [attacks,        setAttacks]        = useState([]);
  const [gpsSpoofEvents, setGpsSpoofEvents] = useState([]);
  const [isConnected,    setIsConnected]    = useState(false);

  const socketRef      = useRef(null);
  const mockAtkTimer   = useRef(null);
  const mockGpsTimer   = useRef(null);
  const connectedRef   = useRef(false);

  // ── helpers ──────────────────────────────────────────────
  const addAttack = (event) =>
    setAttacks((prev) => [event, ...prev].slice(0, MAX_ATTACKS));

  const addGps = (event) =>
    setGpsSpoofEvents((prev) => [event, ...prev].slice(0, MAX_GPS_EVENTS));

  // ── mock timers (run only when offline) ──────────────────
  const startMock = () => {
    if (mockAtkTimer.current) return; // already running

    // Pre-seed 8 initial attacks so panels aren't empty
    setAttacks(Array.from({ length: 8 }, generateMockAttack));
    setGpsSpoofEvents(Array.from({ length: 3 }, generateMockGpsEvent));

    mockAtkTimer.current = setInterval(() => {
      if (!connectedRef.current) addAttack(generateMockAttack());
    }, MOCK_ATTACK_INTERVAL);

    mockGpsTimer.current = setInterval(() => {
      if (!connectedRef.current) addGps(generateMockGpsEvent());
    }, MOCK_GPS_INTERVAL);
  };

  const stopMock = () => {
    clearInterval(mockAtkTimer.current);
    clearInterval(mockGpsTimer.current);
    mockAtkTimer.current = null;
    mockGpsTimer.current = null;
  };

  // ── socket lifecycle ──────────────────────────────────────
  useEffect(() => {
    const socket = io('http://localhost:5000/threats', {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 8,
      reconnectionDelay: 3000,
      timeout: 4000,
    });
    socketRef.current = socket;

    // Start mock immediately; we'll stop it if we connect
    startMock();

    socket.on('connect', () => {
      console.log('[Socket] Connected to /threats');
      connectedRef.current = true;
      setIsConnected(true);
      stopMock();
      // Clear mock data so real data takes over cleanly
      setAttacks([]);
      setGpsSpoofEvents([]);
    });

    socket.on('disconnect', () => {
      console.log('[Socket] Disconnected — switching to mock mode');
      connectedRef.current = false;
      setIsConnected(false);
      startMock();
    });

    socket.on('connect_error', () => {
      connectedRef.current = false;
      setIsConnected(false);
      // startMock() is idempotent — safe to call repeatedly
      startMock();
    });

    socket.on('new_attack',      (e) => { if (connectedRef.current) addAttack(e); });
    socket.on('gps_spoof_event', (e) => { if (connectedRef.current) addGps(e);    });

    return () => {
      stopMock();
      socket.disconnect();
    };
  }, []);

  return { attacks, gpsSpoofEvents, isConnected };
}
