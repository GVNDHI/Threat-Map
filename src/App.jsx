/**
 * App.jsx — Root component for the Kaspersky-style Threat Map.
 * Composes: TopBar | LeftPanel | Globe | RightPanel | BottomTicker | GPSSpoofingPanel
 */
import React, { useState, useMemo } from 'react';
import GlobeComponent from './components/Globe';
import TopBar from './components/TopBar';
import LeftPanel from './components/LeftPanel';
import RightPanel from './components/RightPanel';
import BottomTicker from './components/BottomTicker';
import GPSSpoofingPanel from './components/GPSSpoofingPanel';
import { useSocket } from './hooks/useSocket';
import { useLiveThreats } from './hooks/useLiveThreats';
import './index.css';

export default function App() {
  const [activeFilter, setActiveFilter] = useState('All');
  const [gpsOpen, setGpsOpen] = useState(false);

  // WebSocket: real-time attacks + GPS events
  const { attacks: socketAttacks, gpsSpoofEvents: socketGpsEvents, isConnected } = useSocket();

  // REST: stats, cached threats, GPS history, headlines
  // Pass socketAttacks so stats can be derived locally when backend is offline
  const { stats, gpsSpoofing, headlines, lastUpdated } = useLiveThreats(socketAttacks);

  // Merge GPS events from both socket and REST polling (dedupe by id)
  const allGpsEvents = useMemo(() => {
    const map = new Map();
    [...(gpsSpoofing.events || []), ...socketGpsEvents].forEach((e) => map.set(e.id, e));
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
    );
  }, [gpsSpoofing.events, socketGpsEvents]);

  return (
    <div className="app-root">
      {/* Top navigation bar */}
      <TopBar
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        isConnected={isConnected}
        lastUpdated={lastUpdated}
        onGpsToggle={() => setGpsOpen((o) => !o)}
        gpsOpen={gpsOpen}
      />

      {/* Main content: Left panel + Globe + Right panel */}
      <main className="app-main">
        <LeftPanel attacks={socketAttacks} />

        <div className="globe-wrapper">
          <GlobeComponent
            attacks={socketAttacks}
            activeFilter={activeFilter}
          />
        </div>

        <RightPanel stats={stats} gpsSpoofing={{ ...gpsSpoofing, events: allGpsEvents }} />
      </main>

      {/* GPS Spoofing slide-in panel */}
      {gpsOpen && (
        <GPSSpoofingPanel
          events={allGpsEvents}
          onClose={() => setGpsOpen(false)}
        />
      )}

      {/* Bottom scrolling ticker */}
      <BottomTicker headlines={headlines} />
    </div>
  );
}
