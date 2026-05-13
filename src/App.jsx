import React, { useState, useEffect, useRef } from 'react';
import Globe from 'react-globe.gl';
import * as THREE from 'three';
import { AlertTriangle, Shield, ExternalLink, Activity, X, Moon, Sun, Globe as GlobeIcon, Target } from 'lucide-react';
import './App.css';

const GLOBAL_DATA_CACHE = {};

const generateMockData = (iso, name) => {
  const vectors = ["Phishing", "DDoS", "Malware", "Ransomware", "APT", "SQL Injection", "Zero-day"];
  let seed = 0;
  for(let i=0; i<iso.length; i++) seed += iso.charCodeAt(i);
  const random = (min, max) => Math.floor(Math.abs(Math.sin(seed++) * (max - min)) + min);

  const isHighThreat = random(0, 100) > 65;

  return {
    isHighThreat: isHighThreat,
    flag: "🌍", // Generic fallback
    name: name,
    score: (random(4000, 9500) / 100).toFixed(2),
    rank: random(50, 190),
    threats: random(50, 800),
    topVector: vectors[random(0, vectors.length)],
    helpline: `+${random(10, 99)} ${random(100, 999)} ${random(1000, 9999)}`,
    portal: `cyber.${iso.toLowerCase()}.gov`,
    agency: `National Cyber Directorate`,
    legislation: "International Cybersecurity Framework",
    readiness: { 
      incidentResponse: random(40, 90), 
      cybercrime: random(40, 90), 
      education: random(30, 80), 
      military: random(50, 90) 
    }
  };
};

function App() {
  const globeEl = useRef();
  
  const [allCountries, setAllCountries] = useState([]);
  const [renderedCountries, setRenderedCountries] = useState([]);
  const [hoverD, setHoverD] = useState();
  const [selectedD, setSelectedD] = useState(null);
  const [isWireframe, setIsWireframe] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(Date.now());
  
  const [windowSize, setWindowSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight
  });

  // Dark/Light Theme state
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    const handleResize = () => setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    // Sync theme to document body
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const [customGlobeMaterial] = useState(() => new THREE.MeshLambertMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.5,
      wireframe: true
  }));

  const triggerFormation = (countries) => {
    setIsWireframe(true);
    setRenderedCountries([]);
    
    // Step 1: Start forming countries early (0.8s) WHILE it is still a wireframe grid
    setTimeout(() => {
      const chunkSize = 25;
      const interval = setInterval(() => {
        setRenderedCountries(prev => {
          const nextLength = prev.length + chunkSize;
          if (nextLength >= countries.length) {
            clearInterval(interval);
            return countries;
          }
          return countries.slice(0, nextLength);
        });
      }, 50);
    }, 800); 
    
    // Step 2: Turn the grid into solid water LATER (1.8s) once countries are already visible
    setTimeout(() => {
      setIsWireframe(false);
    }, 1800);
  };

  const replayAnimation = () => {
    if (allCountries.length > 0) triggerFormation(allCountries);
  };

  useEffect(() => {
    // 1. Initial Map Load
    fetch('https://raw.githubusercontent.com/vasturiano/react-globe.gl/master/example/datasets/ne_110m_admin_0_countries.geojson')
        .then(res => res.json())
        .then(data => {
            setAllCountries(data.features);
            triggerFormation(data.features);
        });
  }, []);

  // 2. Live Data Polling from Backend
  useEffect(() => {
      const fetchLiveThreats = () => {
          fetch('http://localhost:8000/api/cyber-data')
              .then(res => res.json())
              .then(backendData => {
                  // Update cache with new simulated live threat numbers
                  Object.keys(backendData).forEach(iso => {
                      GLOBAL_DATA_CACHE[iso] = backendData[iso];
                  });
                  // Trigger UI re-render to show updated numbers
                  setLastUpdate(Date.now());
              })
              .catch(err => console.error("Error fetching live data:", err));
      };
      
      // Fetch immediately, then poll every 3 seconds
      fetchLiveThreats();
      const interval = setInterval(fetchLiveThreats, 3000);
      
      return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isWireframe) {
        customGlobeMaterial.color.set(theme === 'dark' ? '#1e293b' : '#93c5fd');
        customGlobeMaterial.wireframe = true;
        customGlobeMaterial.opacity = 0.5;
    } else {
        // Darker blue in light mode for better appeal
        customGlobeMaterial.color.set(theme === 'dark' ? '#0f172a' : '#3b82f6');
        customGlobeMaterial.wireframe = false;
        
        // Smoothly fade in the solid water to prevent a harsh "plain circle" snap
        let op = 0.1;
        const fadeInterval = setInterval(() => {
           op += 0.05;
           if (op >= 0.95) {
               customGlobeMaterial.opacity = 0.95;
               clearInterval(fadeInterval);
           } else {
               customGlobeMaterial.opacity = op;
           }
           customGlobeMaterial.needsUpdate = true;
        }, 40);
    }
    customGlobeMaterial.needsUpdate = true;
  }, [isWireframe, customGlobeMaterial, theme]);

  useEffect(() => {
    if (globeEl.current) {
        const controls = globeEl.current.controls();
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.8;
        globeEl.current.pointOfView({ lat: 25, lng: 100, altitude: 2.2 });

        const scene = globeEl.current.scene();
        const ambientLight = scene.children.find(obj => obj.type === 'AmbientLight');
        if(ambientLight) ambientLight.color = new THREE.Color(theme === 'dark' ? '#ffffff' : '#f8fafc');
    }
  }, [globeEl.current, theme]);

  const getCountryCyberData = (feature) => {
    if (!feature || !feature.properties) return null;
    const iso = feature.properties.ISO_A3;
    if (!iso || iso === "-99") return null;
    
    const name = feature.properties.ADMIN || feature.properties.NAME || iso;
    if (!GLOBAL_DATA_CACHE[iso]) {
        GLOBAL_DATA_CACHE[iso] = generateMockData(iso, name);
    }
    return GLOBAL_DATA_CACHE[iso];
  };

  const getPolygonColor = (d) => {
    // Hover / Selection Glow
    if (d === hoverD) return theme === 'dark' ? 'rgba(74, 222, 128, 0.9)' : 'rgba(52, 211, 153, 1)'; 
    if (d === selectedD) return theme === 'dark' ? 'rgba(34, 197, 94, 0.9)' : 'rgba(16, 185, 129, 1)'; 
    
    // Default land: Vibrant Emerald Green in light mode
    return theme === 'dark' ? 'rgba(74, 222, 128, 0.3)' : 'rgba(16, 185, 129, 0.9)'; 
  };

  const getPolygonStroke = (d) => {
    if (d === hoverD || d === selectedD) return theme === 'dark' ? '#4ade80' : '#047857'; 
    // Soft white border for a very clean aesthetic
    return theme === 'dark' ? 'rgba(74, 222, 128, 0.2)' : 'rgba(255, 255, 255, 0.5)'; 
  };

  const onPolygonClick = (polygon) => {
    const data = getCountryCyberData(polygon);
    if (data) {
        setSelectedD(polygon);
        if (globeEl.current) {
            globeEl.current.controls().autoRotate = false;
        }
    } else {
        setSelectedD(null);
    }
  };

  const hoverData = getCountryCyberData(hoverD);
  const clickData = getCountryCyberData(selectedD);

  return (
    <div className="relative w-screen h-screen overflow-hidden font-sans">
      <div className="animated-grid-bg"></div>
      
      <button onClick={toggleTheme} className="theme-toggle">
        {theme === 'light' ? <Moon size={24} className="text-slate-800" /> : <Sun size={24} className="text-amber-400" />}
      </button>

      {/* 2-Column Responsive Layout */}
      <div className="flex flex-col lg:flex-row w-full h-full">
        
        {/* Left Side: Interactive Globe (60%) */}
        <div className="w-full lg:w-[60%] h-[50vh] lg:h-full flex items-center justify-center relative">
            <div className="absolute top-8 left-8 flex items-center gap-3 z-10">
                <GlobeIcon size={36} style={{color: 'var(--accent-blue)'}} />
                <h1 className="text-4xl font-black tracking-tight drop-shadow-md">
                    THREAT MAP
                </h1>
            </div>
            
            <div className="absolute inset-0 cursor-grab active:cursor-grabbing flex items-center justify-center" onDoubleClick={replayAnimation}>
                <Globe
                    ref={globeEl}
                    width={windowSize.width > 1024 ? windowSize.width * 0.6 : windowSize.width}
                    height={windowSize.width > 1024 ? windowSize.height : windowSize.height * 0.5}
                    backgroundColor="rgba(0,0,0,0)"
                    showAtmosphere={true}
                    atmosphereColor={theme === 'dark' ? '#60a5fa' : '#93c5fd'}
                    atmosphereAltitude={0.15}
                    globeMaterial={customGlobeMaterial}
                    backgroundImageUrl={null}
                    lineHoverPrecision={0}
                    polygonsData={renderedCountries}
                    polygonAltitude={d => (d === hoverD ? 0.06 : 0.015)}
                    polygonCapColor={getPolygonColor}
                    polygonSideColor={() => theme === 'dark' ? 'rgba(30, 41, 59, 0.8)' : 'rgba(255, 255, 255, 0.8)'}
                    polygonStrokeColor={getPolygonStroke}
                    polygonsTransitionDuration={800}
                    onPolygonHover={setHoverD}
                    onPolygonClick={onPolygonClick}
                />
            </div>
            
            {/* Real-time Hover HUD */}
            {hoverData && !selectedD && (
                <div className="absolute bottom-12 left-12 p-6 rounded-xl shadow-lg transform transition-all duration-300 pointer-events-none" 
                     style={{ background: 'var(--card-bg)', backdropFilter: 'blur(12px)', border: '1px solid var(--border-color)'}}>
                    <h2 className="text-xl font-bold mb-3 flex items-center gap-2">
                        {hoverData.flag} {hoverData.name} 
                        <span className="text-sm font-normal" style={{color: 'var(--text-muted)'}}>({hoverData.score}/100)</span>
                    </h2>
                    <div className="flex flex-col gap-2 text-sm">
                        <div className="flex justify-between w-56">
                            <span style={{color: 'var(--text-muted)'}}>Global Rank:</span>
                            <span className="font-semibold">#{hoverData.rank}</span>
                        </div>
                        <div className="flex justify-between w-56">
                            <span style={{color: 'var(--text-muted)'}}>Active Threats:</span>
                            <span className="font-bold animate-pulse" style={{color: 'var(--accent-red)'}}>{hoverData.threats}</span>
                        </div>
                        <div className="flex justify-between w-56">
                            <span style={{color: 'var(--text-muted)'}}>Top Vector:</span>
                            <span className="font-bold" style={{color: 'var(--accent-blue)'}}>{hoverData.topVector}</span>
                        </div>
                    </div>
                </div>
            )}
        </div>

        {/* Right Side: Information Panel (40%) */}
        <div className="w-full lg:w-[40%] h-[50vh] lg:h-full p-8 lg:p-12 overflow-y-auto border-t lg:border-t-0 lg:border-l z-10 shadow-2xl" 
             style={{ borderColor: 'var(--border-color)', background: 'var(--card-bg)', backdropFilter: 'blur(16px)'}}>
            
            {clickData ? (
                <div className="space-y-8 animate-fade-in">
                    
                    {/* Header */}
                    <div className="flex items-start justify-between">
                        <h2 className="text-4xl font-black tracking-tight" style={{ borderBottom: '3px solid var(--accent-green)', paddingBottom: '8px' }}>
                            {clickData.flag} {clickData.name} <span className="block text-xl font-medium mt-1" style={{color: 'var(--text-muted)'}}>Cyber Overview</span>
                        </h2>
                        <button onClick={() => {
                            setSelectedD(null);
                            if(globeEl.current) globeEl.current.controls().autoRotate = true;
                        }} className="p-2 rounded-full hover:scale-110 transition-transform" style={{ background: 'var(--border-color)' }}>
                            <X size={24} />
                        </button>
                    </div>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-2 gap-6">
                        <div className="p-6 rounded-2xl shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300" style={{ background: 'var(--bg-color)', border: '1px solid var(--border-color)'}}>
                            <div className="flex items-center gap-3 mb-3">
                                <Activity size={26} style={{color: 'var(--accent-blue)'}} />
                                <span className="font-semibold" style={{color: 'var(--text-muted)'}}>NCSI Score</span>
                            </div>
                            <div className="text-5xl font-black">{clickData.score}</div>
                        </div>
                        
                        <div className="p-6 rounded-2xl shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300" style={{ background: 'var(--bg-color)', border: '1px solid var(--border-color)'}}>
                            <div className="flex items-center gap-3 mb-3">
                                <AlertTriangle size={26} style={{color: 'var(--accent-red)'}} />
                                <span className="font-semibold" style={{color: 'var(--text-muted)'}}>Live Threats</span>
                            </div>
                            <div className="text-5xl font-black" style={{color: 'var(--accent-red)'}}>{clickData.threats}</div>
                        </div>

                        <div className="col-span-2 p-6 rounded-2xl shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300" style={{ background: 'var(--bg-color)', border: '1px solid var(--border-color)'}}>
                            <div className="flex items-center gap-3 mb-3">
                                <Target size={26} style={{color: 'var(--accent-green)'}} />
                                <span className="font-semibold" style={{color: 'var(--text-muted)'}}>Most Frequent Attack Vector</span>
                            </div>
                            <div className="text-4xl font-black truncate" style={{color: 'var(--accent-green)'}}>{clickData.topVector}</div>
                        </div>
                    </div>

                    {/* Helpline Alert Section */}
                    <div className="p-6 rounded-2xl shadow-md hover:shadow-lg transition-shadow flex flex-col xl:flex-row items-center justify-between gap-4" 
                         style={{ background: theme === 'dark' ? 'rgba(248, 113, 113, 0.1)' : 'rgba(254, 226, 226, 0.5)', border: `1px solid var(--accent-red)` }}>
                        <div>
                            <h3 className="font-bold text-lg flex items-center gap-2 mb-1" style={{color: 'var(--accent-red)'}}>
                                <AlertTriangle size={22} fill="currentColor" /> Emergency Support
                            </h3>
                            <a href={`tel:${clickData.helpline}`} className="text-4xl font-black hover:underline cursor-pointer" style={{color: 'var(--accent-red)', display: 'block'}}>
                                {clickData.helpline}
                            </a>
                        </div>
                        {(!clickData.portal || clickData.portal === 'None' || clickData.portal.trim() === '') ? (
                            <button 
                                onClick={() => alert("No official reporting portal is available for this region.")}
                                className="px-6 py-3 rounded-xl font-bold shadow-md hover:scale-105 transition-transform flex items-center gap-2 text-white w-full xl:w-auto justify-center opacity-80" 
                                style={{ background: 'var(--accent-red)' }}>
                                Report Cybercrime <ExternalLink size={18} />
                            </button>
                        ) : (
                            <a 
                                href={clickData.portal.startsWith('http') ? clickData.portal : `https://${clickData.portal}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-6 py-3 rounded-xl font-bold shadow-md hover:scale-105 transition-transform flex items-center gap-2 text-white w-full xl:w-auto justify-center" 
                                style={{ background: 'var(--accent-red)' }}>
                                Report Cybercrime <ExternalLink size={18} />
                            </a>
                        )}
                    </div>

                    {/* Defense Framework */}
                    <div className="p-6 rounded-2xl shadow-sm space-y-5" style={{ background: 'var(--bg-color)', border: '1px solid var(--border-color)'}}>
                        <h3 className="text-2xl font-bold flex items-center gap-2">
                            <Shield style={{color: 'var(--accent-green)'}} /> Defense Framework
                        </h3>
                        <div className="flex flex-col gap-5">
                            <div className="flex items-center gap-4">
                                <div className="p-4 rounded-xl shadow-sm" style={{ background: 'var(--card-bg)' }}>
                                    <Shield size={28} style={{color: 'var(--accent-blue)'}} />
                                </div>
                                <div>
                                    <div className="text-xs font-bold uppercase tracking-wider mb-1" style={{color: 'var(--text-muted)'}}>Authority</div>
                                    <div className="text-xl font-bold">{clickData.agency}</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="p-4 rounded-xl shadow-sm" style={{ background: 'var(--card-bg)' }}>
                                    <ExternalLink size={28} style={{color: 'var(--accent-green)'}} />
                                </div>
                                <div>
                                    <div className="text-xs font-bold uppercase tracking-wider mb-1" style={{color: 'var(--text-muted)'}}>Cyber Laws</div>
                                    <div className="text-xl font-bold">{clickData.legislation}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Readiness Progress Bars */}
                    <div className="p-6 rounded-2xl shadow-sm space-y-6" style={{ background: 'var(--bg-color)', border: '1px solid var(--border-color)'}}>
                        <h3 className="text-2xl font-bold">Readiness Metrics</h3>
                        
                        {[
                            { label: "Incident Response", val: clickData.readiness.incidentResponse },
                            { label: "Cybercrime Defense", val: clickData.readiness.cybercrime },
                            { label: "Education & Training", val: clickData.readiness.education },
                            { label: "Military Cyber Ops", val: clickData.readiness.military }
                        ].map((metric, i) => (
                            <div key={i} className="space-y-2">
                                <div className="flex justify-between font-bold">
                                    <span>{metric.label}</span>
                                    <span>{metric.val}%</span>
                                </div>
                                <div className="w-full h-4 rounded-full overflow-hidden shadow-inner" style={{ background: 'var(--border-color)' }}>
                                    <div 
                                        className="h-full rounded-full transition-all duration-1000 ease-out"
                                        style={{ 
                                            width: `${metric.val}%`, 
                                            background: `linear-gradient(90deg, var(--accent-blue), var(--accent-green))` 
                                        }}
                                    ></div>
                                </div>
                            </div>
                        ))}
                    </div>

                </div>
            ) : (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-70 p-8">
                    <GlobeIcon size={80} className="mb-6 animate-pulse" style={{color: 'var(--accent-blue)'}} />
                    <h2 className="text-3xl font-bold mb-4">Select a Region</h2>
                    <p className="max-w-md text-lg leading-relaxed" style={{color: 'var(--text-muted)'}}>
                        Click on any highlighted country on the interactive globe to view live cyber intelligence, national security scores, and emergency helplines.
                    </p>
                </div>
            )}
        </div>
      </div>
    </div>
  );
}

export default App;
