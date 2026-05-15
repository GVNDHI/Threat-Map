/**
 * BottomTicker.jsx — Horizontal scrolling threat headline ticker.
 */
import React, { useMemo } from 'react';

const FALLBACK_HEADLINES = [
  '🔴 [MALWARE] C2 server detected in CN — targeting DE financial systems',
  '🟠 [PHISHING] New credential harvesting campaign from RU actors',
  '🟣 [DDOS] 120 Gbps attack against US infrastructure — ongoing',
  '🟡 [RANSOMWARE] LockBit variant detected in healthcare sector — GB',
  '🟢 [BOTNET] 14,000-node botnet disrupted — origin: BR/VN',
  '🔵 [GPS SPOOF] Maritime spoofing incident in Black Sea — 23 vessels affected',
  '🔴 [APT] State-sponsored group targeting energy sector — confirmed IR origin',
  '🟠 [PHISHING] Spear phishing campaign against EU government entities',
  '🟣 [DDOS] Reflection amplification attack (DNS) — 80+ Gbps peak',
  '🔴 [MALWARE] New Cobalt Strike variant distributed via weaponized docs',
];

export default function BottomTicker({ headlines = [] }) {
  const items = useMemo(
    () => (headlines.length > 0 ? headlines : FALLBACK_HEADLINES),
    [headlines]
  );

  // Duplicate for seamless loop
  const doubled = [...items, ...items];

  return (
    <div className="ticker-bar" aria-label="Threat headlines ticker">
      <div className="ticker-label">● LIVE FEED</div>
      <div className="ticker-track-wrapper">
        <div
          className="ticker-track"
          style={{ '--item-count': doubled.length }}
        >
          {doubled.map((headline, i) => (
            <span key={i} className="ticker-item">
              {headline}
              <span className="ticker-sep">◆</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
