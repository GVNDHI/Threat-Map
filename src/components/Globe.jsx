/**
 * Globe.jsx — Dark interactive globe with animated threat arcs.
 * Uses react-globe.gl and Three.js.
 */
import React, { useRef, useEffect, useState, useMemo } from 'react';
import Globe from 'react-globe.gl';
import * as THREE from 'three';
import { getThreatColor, getFlag } from '../utils/threatColors';

const MAX_ARCS = 50;
const GLOBE_BG = '#0a0a1a';

// Country popup data cache (static mock per country)
const countryCache = {};
function getCountryData(feature) {
  const iso = feature?.properties?.ISO_A3;
  const name = feature?.properties?.ADMIN || feature?.properties?.NAME || iso;
  if (!iso || iso === '-99') return null;
  if (!countryCache[iso]) {
    let seed = 0;
    for (let i = 0; i < iso.length; i++) seed += iso.charCodeAt(i);
    const r = (mn, mx) => Math.floor(Math.abs(Math.sin(seed++) * (mx - mn)) + mn);
    countryCache[iso] = {
      name,
      iso,
      threats: r(10, 500),
      topVector: ['Malware', 'DDoS', 'Phishing', 'Ransomware', 'Botnet'][r(0, 5)],
      score: (r(3000, 9500) / 100).toFixed(1),
    };
  }
  return countryCache[iso];
}

export default function GlobeComponent({ attacks, activeFilter, geoJsonUrl }) {
  const globeEl = useRef();
  const [countries, setCountries] = useState([]);
  const [hoverD, setHoverD] = useState(null);
  const [selectedD, setSelectedD] = useState(null);
  const [windowSize, setWindowSize] = useState({ w: window.innerWidth, h: window.innerHeight });

  // Custom dark globe material
  const globeMaterial = useMemo(() => {
    const mat = new THREE.MeshPhongMaterial({
      color: 0x0a0f2e,
      emissive: 0x050a1a,
      specular: 0x1a2a6c,
      shininess: 8,
      transparent: true,
      opacity: 0.95,
    });
    return mat;
  }, []);

  // Load country GeoJSON
  useEffect(() => {
    const url = geoJsonUrl ||
      'https://raw.githubusercontent.com/vasturiano/react-globe.gl/master/example/datasets/ne_110m_admin_0_countries.geojson';
    fetch(url)
      .then((r) => r.json())
      .then((data) => setCountries(data.features))
      .catch(console.error);
  }, [geoJsonUrl]);

  // Window resize
  useEffect(() => {
    const onResize = () => setWindowSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Auto-rotate + initial POV
  useEffect(() => {
    if (!globeEl.current) return;
    const controls = globeEl.current.controls();
    controls.autoRotate = !selectedD;
    controls.autoRotateSpeed = 0.5;
    controls.enableDamping = true;
    controls.dampingFactor = 0.1;
    if (!selectedD) {
      globeEl.current.pointOfView({ lat: 20, lng: 30, altitude: 1.9 }, 0);
    }
  }, [globeEl.current, selectedD]);

  // Zoom to selected country
  useEffect(() => {
    if (!globeEl.current || !selectedD) return;
    const props = selectedD.properties;
    // Approximate centroid from bbox
    if (props) {
      globeEl.current.pointOfView(
        { lat: props.LABEL_Y || 0, lng: props.LABEL_X || 0, altitude: 1.5 },
        800
      );
    }
  }, [selectedD]);

  // Arcs — filter & cap at MAX_ARCS
  const arcs = useMemo(() => {
    let filtered = attacks;
    if (activeFilter && activeFilter !== 'All') {
      filtered = attacks.filter((a) => a.threat_type === activeFilter);
    }
    return filtered.slice(0, MAX_ARCS).map((a) => {
      const { color } = getThreatColor(a.threat_type);
      return {
        ...a,
        arcColor: color,
        arcDashLength: 0.4,
        arcDashGap: 0.2,
        arcDashAnimateTime: 2000 + Math.random() * 1000,
        arcStroke: 0.4 + (a.severity || 5) * 0.05,
        arcAltitude: 0.25 + Math.random() * 0.25,
      };
    });
  }, [attacks, activeFilter]);

  // Pulsing rings at source & target
  const rings = useMemo(() => {
    const pts = [];
    arcs.slice(0, 30).forEach((a) => {
      const { color } = getThreatColor(a.threat_type);
      pts.push(
        { lat: a.source_lat, lng: a.source_lng, color, maxR: 2, propagationSpeed: 2, repeatPeriod: 800 },
        { lat: a.target_lat, lng: a.target_lng, color, maxR: 2.5, propagationSpeed: 3, repeatPeriod: 900 }
      );
    });
    return pts;
  }, [arcs]);

  // Country popup
  const selectedData = selectedD ? getCountryData(selectedD) : null;
  const hoverData = hoverD ? getCountryData(hoverD) : null;

  const handlePolygonClick = (d) => {
    if (d === selectedD) {
      setSelectedD(null);
      if (globeEl.current) globeEl.current.controls().autoRotate = true;
    } else {
      setSelectedD(d);
      if (globeEl.current) globeEl.current.controls().autoRotate = false;
    }
  };

  // Globe dimensions
  const globeW = windowSize.w;
  const globeH = windowSize.h;

  return (
    <div className="globe-container">
      <Globe
        ref={globeEl}
        width={globeW}
        height={globeH}
        backgroundColor={GLOBE_BG}
        backgroundImageUrl={null}
        showAtmosphere={true}
        atmosphereColor="#1a3a6c"
        atmosphereAltitude={0.18}
        globeMaterial={globeMaterial}

        // Country polygons
        polygonsData={countries}
        polygonAltitude={(d) => (d === hoverD ? 0.04 : d === selectedD ? 0.05 : 0.008)}
        polygonCapColor={(d) => {
          if (d === selectedD) return 'rgba(0,200,255,0.6)';
          if (d === hoverD) return 'rgba(0,200,255,0.35)';
          return 'rgba(20,60,120,0.55)';
        }}
        polygonSideColor={() => 'rgba(10,30,80,0.5)'}
        polygonStrokeColor={(d) => {
          if (d === selectedD || d === hoverD) return '#00ccff';
          return 'rgba(0,150,255,0.25)';
        }}
        polygonsTransitionDuration={300}
        onPolygonHover={setHoverD}
        onPolygonClick={handlePolygonClick}
        polygonLabel={() => ''}

        // Arcs
        arcsData={arcs}
        arcStartLat="source_lat"
        arcStartLng="source_lng"
        arcEndLat="target_lat"
        arcEndLng="target_lng"
        arcColor="arcColor"
        arcDashLength="arcDashLength"
        arcDashGap="arcDashGap"
        arcDashAnimateTime="arcDashAnimateTime"
        arcStroke="arcStroke"
        arcAltitude="arcAltitude"

        // Rings
        ringsData={rings}
        ringColor="color"
        ringMaxRadius="maxR"
        ringPropagationSpeed="propagationSpeed"
        ringRepeatPeriod="repeatPeriod"
        ringAltitude={0.002}
      />

      {/* Hover tooltip */}
      {hoverData && !selectedD && (
        <div className="globe-tooltip" style={{ pointerEvents: 'none' }}>
          <div className="globe-tooltip-name">{hoverData.name}</div>
          <div className="globe-tooltip-row">
            <span>Active Threats</span>
            <span className="globe-tooltip-val-red">{hoverData.threats}</span>
          </div>
          <div className="globe-tooltip-row">
            <span>Top Vector</span>
            <span className="globe-tooltip-val-blue">{hoverData.topVector}</span>
          </div>
        </div>
      )}

      {/* Click popup */}
      {selectedData && (
        <div className="globe-popup">
          <button
            className="globe-popup-close"
            onClick={() => {
              setSelectedD(null);
              if (globeEl.current) globeEl.current.controls().autoRotate = true;
            }}
          >
            ✕
          </button>
          <div className="globe-popup-title">{selectedData.name}</div>
          <div className="globe-popup-grid">
            <div className="globe-popup-stat">
              <div className="globe-popup-stat-label">Active Threats</div>
              <div className="globe-popup-stat-value" style={{ color: '#ff3333' }}>
                {selectedData.threats}
              </div>
            </div>
            <div className="globe-popup-stat">
              <div className="globe-popup-stat-label">NCSI Score</div>
              <div className="globe-popup-stat-value" style={{ color: '#00ccff' }}>
                {selectedData.score}
              </div>
            </div>
            <div className="globe-popup-stat" style={{ gridColumn: '1 / -1' }}>
              <div className="globe-popup-stat-label">Top Attack Vector</div>
              <div className="globe-popup-stat-value" style={{ color: '#00ff88' }}>
                {selectedData.topVector}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
