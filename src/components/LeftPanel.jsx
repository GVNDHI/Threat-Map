/**
 * LeftPanel.jsx — Live scrolling attack feed.
 * Shows newest attacks at the top with country flags, badges, and timestamps.
 */
import React, { useRef, useEffect } from 'react';
import { getThreatColor, getFlag } from '../utils/threatColors';

function timeAgo(isoString) {
  const diff = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

function AttackRow({ attack, isNew }) {
  const { color, label, emoji } = getThreatColor(attack.threat_type);
  const srcFlag = getFlag(attack.source_country);
  const tgtFlag = getFlag(attack.target_country);

  return (
    <div className={`feed-row ${isNew ? 'feed-row-new' : ''}`}>
      <div className="feed-route">
        <span className="feed-flag">{srcFlag}</span>
        <span className="feed-country" title={attack.source_country}>
          {attack.source_country?.substring(0, 12)}
        </span>
        <span className="feed-arrow">→</span>
        <span className="feed-flag">{tgtFlag}</span>
        <span className="feed-country" title={attack.target_country}>
          {attack.target_country?.substring(0, 12)}
        </span>
      </div>
      <div className="feed-right">
        <span
          className="threat-badge"
          style={{ '--badge-color': color, color }}
        >
          {emoji} {label}
        </span>
        <span className="feed-time">{timeAgo(attack.timestamp)}</span>
      </div>
    </div>
  );
}

export default function LeftPanel({ attacks }) {
  const listRef = useRef(null);
  const prevLenRef = useRef(0);

  useEffect(() => {
    // Auto-scroll to top when new attack arrives
    if (listRef.current && attacks.length > prevLenRef.current) {
      listRef.current.scrollTop = 0;
    }
    prevLenRef.current = attacks.length;
  }, [attacks.length]);

  return (
    <aside className="left-panel" aria-label="Live attack feed">
      <div className="panel-header">
        <span className="panel-header-dot" />
        <h2 className="panel-title">LIVE FEED</h2>
        <span className="panel-count">{attacks.length}</span>
      </div>

      <div className="feed-list" ref={listRef}>
        {attacks.length === 0 ? (
          <div className="feed-empty">
            <div className="feed-empty-spinner" />
            <p>Initializing threat feed…</p>
          </div>
        ) : (
          attacks.map((a, i) => (
            <AttackRow key={a.id || i} attack={a} isNew={i === 0} />
          ))
        )}
      </div>
    </aside>
  );
}
