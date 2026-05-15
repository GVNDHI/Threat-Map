/**
 * threatColors.js — Color and style definitions for each threat type.
 * Used by Globe arcs, feed badges, and panel charts.
 */

export const THREAT_COLORS = {
  Malware:       { color: '#ff3333', glow: 'rgba(255,51,51,0.4)',    label: 'Malware',     emoji: '🔴' },
  Phishing:      { color: '#ff8800', glow: 'rgba(255,136,0,0.4)',   label: 'Phishing',    emoji: '🟠' },
  DDoS:          { color: '#aa00ff', glow: 'rgba(170,0,255,0.4)',   label: 'DDoS',        emoji: '🟣' },
  Ransomware:    { color: '#ffff00', glow: 'rgba(255,255,0,0.4)',   label: 'Ransomware',  emoji: '🟡' },
  Botnet:        { color: '#00ff88', glow: 'rgba(0,255,136,0.4)',   label: 'Botnet',      emoji: '🟢' },
  'GPS Spoofing':{ color: '#00ffff', glow: 'rgba(0,255,255,0.4)',   label: 'GPS Spoof',   emoji: '🔵' },
  APT:           { color: '#ff0066', glow: 'rgba(255,0,102,0.4)',   label: 'APT',         emoji: '🔴' },
  Default:       { color: '#ffffff', glow: 'rgba(255,255,255,0.3)', label: 'Unknown',     emoji: '⚪' },
};

export const FILTER_OPTIONS = [
  'All',
  'Malware',
  'DDoS',
  'Phishing',
  'Ransomware',
  'Botnet',
  'GPS Spoofing',
];

/**
 * Get the color config for a given threat type.
 * @param {string} type
 * @returns {{ color: string, glow: string, label: string, emoji: string }}
 */
export function getThreatColor(type) {
  return THREAT_COLORS[type] || THREAT_COLORS.Default;
}

/**
 * Get the flag emoji for a country name (basic mapping).
 * Falls back to 🌍 if not found.
 */
const FLAG_MAP = {
  'China': '🇨🇳', 'Russia': '🇷🇺', 'Iran': '🇮🇷', 'North Korea': '🇰🇵',
  'Brazil': '🇧🇷', 'Vietnam': '🇻🇳', 'Nigeria': '🇳🇬', 'Ukraine': '🇺🇦',
  'Romania': '🇷🇴', 'India': '🇮🇳', 'United States': '🇺🇸', 'Germany': '🇩🇪',
  'United Kingdom': '🇬🇧', 'France': '🇫🇷', 'Japan': '🇯🇵', 'Australia': '🇦🇺',
  'Canada': '🇨🇦', 'South Korea': '🇰🇷', 'Netherlands': '🇳🇱', 'Singapore': '🇸🇬',
  'Pakistan': '🇵🇰', 'Indonesia': '🇮🇩', 'Turkey': '🇹🇷', 'Mexico': '🇲🇽',
  'Italy': '🇮🇹', 'Spain': '🇪🇸', 'Poland': '🇵🇱', 'Sweden': '🇸🇪',
  'Unknown': '🌍', 'Multiple': '🌐',
};

export function getFlag(country) {
  return FLAG_MAP[country] || '🌍';
}
