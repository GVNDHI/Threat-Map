/**
 * TopBar.jsx — Main header with title, live indicator, filters, and controls.
 */
import React from 'react';
import { FILTER_OPTIONS } from '../utils/threatColors';
import { Satellite, Activity, Wifi, WifiOff } from 'lucide-react';

export default function TopBar({ activeFilter, onFilterChange, isConnected, lastUpdated, onGpsToggle, gpsOpen }) {
  const secondsAgo = lastUpdated
    ? Math.floor((Date.now() - lastUpdated.getTime()) / 1000)
    : null;

  return (
    <header className="topbar">
      {/* Left: Title */}
      <div className="topbar-title-group">
        <Satellite className="topbar-icon" size={22} />
        <h1 className="topbar-title">
          THREAT INTELLIGENCE MAP
        </h1>
      </div>

      {/* Center: Filter Pills */}
      <nav className="topbar-filters" aria-label="Threat type filter">
        {FILTER_OPTIONS.map((f) => (
          <button
            key={f}
            id={`filter-${f.replace(/\s+/g, '-').toLowerCase()}`}
            className={`filter-pill ${activeFilter === f ? 'active' : ''}`}
            onClick={() => onFilterChange(f)}
          >
            {f}
          </button>
        ))}
      </nav>

      {/* Right: Status + Controls */}
      <div className="topbar-right">
        {/* Live indicator */}
        <div className="live-indicator">
          {isConnected ? (
            <>
              <span className="live-dot" />
              <span className="live-label">LIVE</span>
              <Wifi size={13} />
            </>
          ) : (
            <>
              <WifiOff size={13} style={{ color: '#888' }} />
              <span style={{ color: '#888', fontSize: '11px', fontWeight: 700 }}>OFFLINE</span>
            </>
          )}
        </div>

        {/* Last updated */}
        {secondsAgo !== null && (
          <span className="last-updated">
            <Activity size={11} />
            {secondsAgo < 60 ? `${secondsAgo}s ago` : `${Math.floor(secondsAgo / 60)}m ago`}
          </span>
        )}

        {/* GPS Spoofing Toggle */}
        <button
          id="gps-panel-toggle"
          className={`gps-toggle-btn ${gpsOpen ? 'active' : ''}`}
          onClick={onGpsToggle}
          title="Toggle GPS Spoofing Panel"
        >
          📡 GPS Spoof
        </button>
      </div>
    </header>
  );
}
