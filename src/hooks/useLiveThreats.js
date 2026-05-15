/**
 * useLiveThreats.js — REST API polling + mock stats fallback.
 * When the backend is offline, derives stats from the local mock attacks array.
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { generateMockStats, generateMockGpsEvent } from '../utils/mockData';

const FALLBACK_HEADLINES = [
  '🔴 [MALWARE] C2 server detected in CN — targeting DE financial systems',
  '🟠 [PHISHING] New credential harvesting campaign from RU actors',
  '🟣 [DDOS] 120 Gbps attack against US infrastructure — ongoing',
  '🟡 [RANSOMWARE] LockBit variant detected in healthcare sector — GB',
  '🟢 [BOTNET] 14,000-node botnet disrupted — origin: BR/VN',
  '🔵 [GPS SPOOF] Maritime spoofing incident in Black Sea — 23 vessels affected',
  '🔴 [APT] State-sponsored group targeting energy sector — confirmed IR origin',
  '🟠 [PHISHING] Spear phishing campaign against EU government entities',
];

export function useLiveThreats(attacks = []) {
  const [stats,       setStats]       = useState(() => generateMockStats());
  const [gpsSpoofing, setGpsSpoofing] = useState({ events: [], active_count: 0 });
  const [headlines,   setHeadlines]   = useState(FALLBACK_HEADLINES);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const backendOnline = useRef(false);

  // Derive stats from current mock/real attacks whenever the array changes
  useEffect(() => {
    if (!backendOnline.current && attacks.length > 0) {
      setStats(generateMockStats(attacks));
      setLastUpdated(new Date());
    }
  }, [attacks]);

  // REST polling — gracefully skips when backend is offline
  const fetchStats = useCallback(async () => {
    try {
      const res = await axios.get('/api/stats', { timeout: 3000 });
      setStats(res.data);
      backendOnline.current = true;
      setLastUpdated(new Date());
    } catch {
      backendOnline.current = false;
      // stats already maintained via useEffect above
    }
  }, []);

  const fetchThreats = useCallback(async () => {
    try {
      const res = await axios.get('/api/threats', { timeout: 3000 });
      if (res.data?.headlines?.length) setHeadlines(res.data.headlines);
      setLastUpdated(new Date());
    } catch {
      // keep fallback headlines
    }
  }, []);

  const fetchGps = useCallback(async () => {
    try {
      const res = await axios.get('/api/gps-spoofing', { timeout: 3000 });
      setGpsSpoofing(res.data);
    } catch {
      // GPS events come from useSocket mock — nothing to do here
    }
  }, []);

  useEffect(() => {
    fetchStats();
    fetchThreats();
    fetchGps();

    const t1 = setInterval(fetchThreats, 30_000);
    const t2 = setInterval(fetchStats,   10_000);
    const t3 = setInterval(fetchGps,     10_000);

    return () => { clearInterval(t1); clearInterval(t2); clearInterval(t3); };
  }, [fetchThreats, fetchStats, fetchGps]);

  return { stats, gpsSpoofing, headlines, lastUpdated };
}
