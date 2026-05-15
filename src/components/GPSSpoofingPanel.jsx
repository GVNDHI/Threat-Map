/**
 * GPSSpoofingPanel.jsx — Slide-in panel showing GPS spoofing incidents.
 */
import React from 'react';
import { X } from 'lucide-react';

const DEVICE_ICONS = { aircraft: '✈️', ship: '🚢', drone: '🛸', phone: '📱', car: '🚗' };

function SignalBar({ delta }) {
  // delta is negative (signal degradation). -30 = very bad, -4 = mild.
  const severity = Math.min(100, Math.abs(delta) * 3);
  const color = severity > 70 ? '#ff3333' : severity > 40 ? '#ff8800' : '#ffff00';
  return (
    <div className="signal-bar-wrapper" title={`${delta} dBm delta`}>
      <div className="signal-bar-track">
        <div
          className="signal-bar-fill"
          style={{ width: `${severity}%`, background: color, boxShadow: `0 0 6px ${color}` }}
        />
      </div>
      <span className="signal-bar-label">{delta} dBm</span>
    </div>
  );
}

function formatCoord(lat, lng) {
  if (lat == null || lng == null) return 'N/A';
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return iso;
  }
}

export default function GPSSpoofingPanel({ events = [], onClose }) {
  return (
    <div className="gps-panel" role="dialog" aria-label="GPS Spoofing Incidents">
      <div className="gps-panel-header">
        <div className="gps-panel-title">
          <span>📡</span>
          <span>GPS SPOOFING INCIDENTS</span>
          <span className="gps-panel-count">{events.length}</span>
        </div>
        <button className="gps-panel-close" onClick={onClose} aria-label="Close GPS panel">
          <X size={16} />
        </button>
      </div>

      <div className="gps-panel-body">
        {events.length === 0 ? (
          <div className="gps-empty">
            <div className="gps-empty-icon">📡</div>
            <p>No spoofing events yet</p>
            <p style={{ fontSize: '11px', color: '#555' }}>Events generate every 15 seconds</p>
          </div>
        ) : (
          <div className="gps-table-wrapper">
            <table className="gps-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Device</th>
                  <th>Origin</th>
                  <th>Spoofed Coords</th>
                  <th>Real Coords</th>
                  <th>Signal Δ</th>
                  <th>Affected</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => (
                  <tr key={ev.id} className="gps-table-row">
                    <td className="gps-cell-time">{formatTime(ev.timestamp)}</td>
                    <td className="gps-cell-device">
                      {DEVICE_ICONS[ev.device_type] || '📡'}
                      <span>{ev.device_type}</span>
                    </td>
                    <td className="gps-cell-origin">{ev.country}</td>
                    <td className="gps-cell-coord gps-spoofed">
                      {formatCoord(ev.spoofed_lat, ev.spoofed_lng)}
                    </td>
                    <td className="gps-cell-coord gps-real">
                      {formatCoord(ev.real_lat, ev.real_lng)}
                    </td>
                    <td>
                      <SignalBar delta={ev.signal_strength_delta} />
                    </td>
                    <td className="gps-cell-affected">{ev.affected_count?.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
