/**
 * RightPanel.jsx — Statistics panel with counters, charts, and GPS summary.
 */
import React, { useState, useEffect, useRef } from 'react';
import { getThreatColor, getFlag } from '../utils/threatColors';
import { TrendingUp, Target, AlertTriangle, Cpu } from 'lucide-react';

// Animated counter hook
function useCountUp(target, duration = 1500) {
  const [value, setValue] = useState(0);
  const prevRef = useRef(0);

  useEffect(() => {
    const start = prevRef.current;
    const delta = target - start;
    if (delta === 0) return;
    const startTime = performance.now();
    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // cubic ease-out
      setValue(Math.round(start + delta * eased));
      if (progress < 1) requestAnimationFrame(tick);
      else prevRef.current = target;
    };
    requestAnimationFrame(tick);
  }, [target, duration]);

  return value;
}

function BarChart({ data, maxVal, colorKey }) {
  if (!data || data.length === 0) return <div className="chart-empty">No data</div>;
  return (
    <div className="bar-chart">
      {data.map((item, i) => {
        const pct = maxVal > 0 ? (item.count / maxVal) * 100 : 0;
        const flag = getFlag(item.country);
        return (
          <div key={i} className="bar-row">
            <span className="bar-label">
              {flag} {item.country?.substring(0, 12)}
            </span>
            <div className="bar-track">
              <div
                className="bar-fill"
                style={{
                  width: `${pct}%`,
                  background: colorKey,
                  boxShadow: `0 0 8px ${colorKey}88`,
                }}
              />
            </div>
            <span className="bar-count">{item.count.toLocaleString()}</span>
          </div>
        );
      })}
    </div>
  );
}

function DonutChart({ data }) {
  const entries = Object.entries(data || {});
  const total = entries.reduce((s, [, v]) => s + v, 0);
  if (total === 0) return <div className="chart-empty">No data</div>;

  // Build conic-gradient segments
  let cumulative = 0;
  const segments = entries.map(([type, count]) => {
    const { color } = getThreatColor(type);
    const pct = (count / total) * 100;
    const seg = { type, count, color, start: cumulative, end: cumulative + pct };
    cumulative += pct;
    return seg;
  });

  const gradient = segments
    .map((s) => `${s.color} ${s.start.toFixed(1)}% ${s.end.toFixed(1)}%`)
    .join(', ');

  return (
    <div className="donut-wrapper">
      <div
        className="donut"
        style={{ background: `conic-gradient(${gradient})` }}
      >
        <div className="donut-hole">
          <span className="donut-total">{total.toLocaleString()}</span>
          <span className="donut-label">events</span>
        </div>
      </div>
      <div className="donut-legend">
        {segments.map((s) => (
          <div key={s.type} className="legend-item">
            <span className="legend-dot" style={{ background: s.color, boxShadow: `0 0 6px ${s.color}` }} />
            <span className="legend-type">{s.type}</span>
            <span className="legend-pct">{((s.count / total) * 100).toFixed(0)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function RightPanel({ stats, gpsSpoofing }) {
  const totalDisplayed = useCountUp(stats.total_attacks || 0);

  const maxSrc = stats.top_sources?.[0]?.count || 1;
  const maxTgt = stats.top_targets?.[0]?.count || 1;

  const latestGps = gpsSpoofing?.events?.[0];
  const deviceIcons = { aircraft: '✈️', ship: '🚢', drone: '🛸', phone: '📱', car: '🚗' };

  return (
    <aside className="right-panel" aria-label="Threat statistics">
      {/* Total attacks counter */}
      <div className="stat-card stat-card-hero">
        <div className="stat-card-header">
          <Cpu size={14} />
          <span>TOTAL ATTACKS DETECTED</span>
        </div>
        <div className="stat-counter">{totalDisplayed.toLocaleString()}</div>
        <div className="stat-sub">
          <span className="stat-apm">{stats.attacks_per_minute || 0} attacks/min</span>
        </div>
      </div>

      {/* Top attacking countries */}
      <div className="stat-card">
        <div className="stat-card-header">
          <TrendingUp size={14} />
          <span>TOP ATTACK ORIGINS</span>
        </div>
        <BarChart data={stats.top_sources} maxVal={maxSrc} colorKey="#ff3333" />
      </div>

      {/* Top targeted countries */}
      <div className="stat-card">
        <div className="stat-card-header">
          <Target size={14} />
          <span>TOP TARGETS</span>
        </div>
        <BarChart data={stats.top_targets} maxVal={maxTgt} colorKey="#00aaff" />
      </div>

      {/* Threat type breakdown */}
      <div className="stat-card">
        <div className="stat-card-header">
          <AlertTriangle size={14} />
          <span>THREAT BREAKDOWN</span>
        </div>
        <DonutChart data={stats.threat_types} />
      </div>

      {/* GPS Spoofing Summary */}
      <div className="stat-card stat-card-gps">
        <div className="stat-card-header">
          <span>📡</span>
          <span>GPS SPOOFING ACTIVE</span>
        </div>
        <div className="gps-summary">
          <div className="gps-count">{gpsSpoofing?.active_count || 0}</div>
          <div className="gps-count-label">incidents tracked</div>
          {latestGps && (
            <div className="gps-latest">
              <div className="gps-latest-device">
                {deviceIcons[latestGps.device_type] || '📡'} {latestGps.device_type}
              </div>
              <div className="gps-latest-country">📍 {latestGps.country}</div>
              <div className="gps-latest-coords">
                Spoofed: {latestGps.spoofed_lat?.toFixed(3)}, {latestGps.spoofed_lng?.toFixed(3)}
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
