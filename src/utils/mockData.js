/**
 * mockData.js — Local mock data generator for frontend-only mode.
 * Used as fallback when Flask backend is offline.
 */
const uuidv4 = () =>
  ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c =>
    (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)
  );

const SOURCES = [
  { country: 'China',       lat: 35.86,  lng: 104.19 },
  { country: 'Russia',      lat: 61.52,  lng: 105.31 },
  { country: 'Iran',        lat: 32.42,  lng: 53.68  },
  { country: 'North Korea', lat: 40.33,  lng: 127.51 },
  { country: 'Brazil',      lat: -14.23, lng: -51.92 },
  { country: 'Vietnam',     lat: 14.05,  lng: 108.27 },
  { country: 'Nigeria',     lat: 9.08,   lng: 8.67   },
  { country: 'Ukraine',     lat: 48.37,  lng: 31.16  },
  { country: 'Romania',     lat: 45.94,  lng: 24.96  },
  { country: 'India',       lat: 20.59,  lng: 78.96  },
  { country: 'Pakistan',    lat: 30.37,  lng: 69.34  },
  { country: 'Indonesia',   lat: -0.78,  lng: 113.92 },
];

const TARGETS = [
  { country: 'United States',  lat: 37.09,  lng: -95.71 },
  { country: 'Germany',        lat: 51.16,  lng: 10.45  },
  { country: 'United Kingdom', lat: 55.37,  lng: -3.43  },
  { country: 'France',         lat: 46.22,  lng: 2.21   },
  { country: 'Japan',          lat: 36.20,  lng: 138.25 },
  { country: 'Australia',      lat: -25.27, lng: 133.77 },
  { country: 'Canada',         lat: 56.13,  lng: -106.34},
  { country: 'South Korea',    lat: 35.90,  lng: 127.76 },
  { country: 'Netherlands',    lat: 52.13,  lng: 5.29   },
  { country: 'Singapore',      lat: 1.35,   lng: 103.81 },
];

const TYPES = ['Malware', 'Phishing', 'DDoS', 'Ransomware', 'Botnet', 'GPS Spoofing'];

export function generateMockAttack() {
  const src = SOURCES[Math.floor(Math.random() * SOURCES.length)];
  let tgt = TARGETS[Math.floor(Math.random() * TARGETS.length)];
  while (tgt.country === src.country) tgt = TARGETS[Math.floor(Math.random() * TARGETS.length)];

  return {
    id: uuidv4(),
    source_country: src.country,
    source_lat:     src.lat + (Math.random() - 0.5) * 3,
    source_lng:     src.lng + (Math.random() - 0.5) * 3,
    target_country: tgt.country,
    target_lat:     tgt.lat + (Math.random() - 0.5) * 3,
    target_lng:     tgt.lng + (Math.random() - 0.5) * 3,
    threat_type:    TYPES[Math.floor(Math.random() * TYPES.length)],
    severity:       Math.floor(Math.random() * 8) + 2,
    timestamp:      new Date().toISOString(),
  };
}

export function generateMockStats(attacks = []) {
  // Build from actual attacks array if available, else fabricate
  if (attacks.length > 0) {
    const srcCount = {}, tgtCount = {}, typeCount = {};
    attacks.forEach(a => {
      srcCount[a.source_country] = (srcCount[a.source_country] || 0) + 1;
      tgtCount[a.target_country] = (tgtCount[a.target_country] || 0) + 1;
      typeCount[a.threat_type]   = (typeCount[a.threat_type]   || 0) + 1;
    });
    const topSrc = Object.entries(srcCount).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([c,n])=>({country:c,count:n}));
    const topTgt = Object.entries(tgtCount).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([c,n])=>({country:c,count:n}));
    return {
      total_attacks:       attacks.length * 120,
      attacks_per_minute:  Math.max(1, Math.floor(attacks.length / 2)),
      top_sources:         topSrc,
      top_targets:         topTgt,
      threat_types:        typeCount,
    };
  }

  // Pure fallback (before any attacks arrive)
  return {
    total_attacks:      62847 + Math.floor(Math.random() * 200),
    attacks_per_minute: 47 + Math.floor(Math.random() * 30),
    top_sources: [
      { country: 'China',       count: 2841 },
      { country: 'Russia',      count: 1932 },
      { country: 'Iran',        count:  847 },
      { country: 'North Korea', count:  521 },
      { country: 'Brazil',      count:  318 },
    ],
    top_targets: [
      { country: 'United States',  count: 4120 },
      { country: 'Germany',        count: 1840 },
      { country: 'United Kingdom', count: 1432 },
      { country: 'Japan',          count:  988 },
      { country: 'France',         count:  712 },
    ],
    threat_types: {
      Malware:       1842,
      DDoS:          1234,
      Phishing:       987,
      Ransomware:     643,
      Botnet:         412,
      'GPS Spoofing': 89,
    },
  };
}

const GPS_SCENARIOS = [
  { country: 'Russia',      spoof_origin_lat: 45.35, spoof_origin_lng: 33.30, victim_lat: 44.95, victim_lng: 33.39, device_type: 'ship',     affected_count_range: [5,30],    delta_range: [-22,-10] },
  { country: 'China',       spoof_origin_lat: 9.55,  spoof_origin_lng: 114.20, victim_lat: 9.68, victim_lng: 114.35, device_type: 'ship',    affected_count_range: [10,50],   delta_range: [-25,-12] },
  { country: 'Iran',        spoof_origin_lat: 35.68, spoof_origin_lng: 51.38, victim_lat: 35.68, victim_lng: 51.31, device_type: 'aircraft', affected_count_range: [3,12],    delta_range: [-18,-8]  },
  { country: 'North Korea', spoof_origin_lat: 38.27, spoof_origin_lng: 127.24, victim_lat: 37.98, victim_lng: 126.98, device_type: 'drone', affected_count_range: [1,8],     delta_range: [-30,-15] },
  { country: 'Unknown',     spoof_origin_lat: 55.75, spoof_origin_lng: 37.61, victim_lat: 55.75, victim_lng: 37.61, device_type: 'phone',    affected_count_range: [100,2000],delta_range: [-12,-4]  },
];

function rnd(a, b) { return a + Math.random() * (b - a); }

export function generateMockGpsEvent() {
  const s = GPS_SCENARIOS[Math.floor(Math.random() * GPS_SCENARIOS.length)];
  const spoofed_lat = s.victim_lat + rnd(0.01, 0.4);
  const spoofed_lng = s.victim_lng + rnd(0.01, 0.4);
  return {
    id:                  uuidv4(),
    country:             s.country,
    spoof_origin_lat:    s.spoof_origin_lat + rnd(-0.02, 0.02),
    spoof_origin_lng:    s.spoof_origin_lng + rnd(-0.02, 0.02),
    victim_lat:          s.victim_lat + rnd(-0.01, 0.01),
    victim_lng:          s.victim_lng + rnd(-0.01, 0.01),
    real_lat:            s.victim_lat + rnd(-0.005, 0.005),
    real_lng:            s.victim_lng + rnd(-0.005, 0.005),
    spoofed_lat,
    spoofed_lng,
    device_type:         s.device_type,
    signal_strength_delta: Math.round(rnd(s.delta_range[0], s.delta_range[1])),
    affected_count:      Math.round(rnd(s.affected_count_range[0], s.affected_count_range[1])),
    timestamp:           new Date().toISOString(),
  };
}
