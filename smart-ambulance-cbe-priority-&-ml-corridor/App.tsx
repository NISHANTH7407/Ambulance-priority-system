
import React, { useState, useEffect, useRef } from 'react';
import Dashboard from './components/Dashboard';
import MapComponent from './components/MapComponent';
import { TrafficSignal, AmbulanceLocation, Hospital, RouteAnalysis, PathNode } from './types';
import { GoogleGenAI, Type } from "@google/genai";

const HOSPITALS: Hospital[] = [
  { id: 'h1', name: 'KG Hospital (Race Course)', lat: 11.0016, lng: 76.9632, capacity: 85, specialty: 'Trauma/Cardiac' },
  { id: 'h2', name: 'KMCH (Avinashi Rd)', lat: 11.0475, lng: 77.0371, capacity: 92, specialty: 'Multi-specialty' },
  { id: 'h3', name: 'PSG Hospitals (Peelamedu)', lat: 11.0264, lng: 77.0041, capacity: 70, specialty: 'Emergency/Burns' },
  { id: 'h4', name: 'GKNM Hospital (Pappanaickenpalayam)', lat: 11.0189, lng: 76.9749, capacity: 88, specialty: 'Neuro/Cardiac' },
];

const SIGNALS_CBE: TrafficSignal[] = [
  { id: 101, latitude: 11.0183, longitude: 76.9691, status: 'RED' }, // Lakshmi Mills
  { id: 102, latitude: 11.0250, longitude: 76.9800, status: 'RED' }, // Nava India
  { id: 103, latitude: 11.0350, longitude: 77.0100, status: 'RED' }, // Hope College
  { id: 104, latitude: 11.0050, longitude: 76.9700, status: 'RED' }, // Collectorate
  { id: 105, latitude: 11.0150, longitude: 76.9600, status: 'RED' }, // Polytechnic
  { id: 106, latitude: 11.0220, longitude: 76.9950, status: 'RED' }, // Peelamedu
  { id: 107, latitude: 11.0400, longitude: 77.0250, status: 'RED' }, // SITRA Junction
  { id: 108, latitude: 11.0110, longitude: 76.9520, status: 'RED' }, // Railway Station Jct
];

const App: React.FC = () => {
  const [ambulancePos, setAmbulancePos] = useState<AmbulanceLocation | null>(null);
  const [signals, setSignals] = useState<TrafficSignal[]>(SIGNALS_CBE);
  const [isEmergencyActive, setIsEmergencyActive] = useState(false);
  const [currentHospital, setCurrentHospital] = useState<Hospital>(HOSPITALS[0]);
  const [routeAnalysis, setRouteAnalysis] = useState<RouteAnalysis | null>(null);
  const [path, setPath] = useState<PathNode[]>([]);
  const [fullInterpolatedPath, setFullInterpolatedPath] = useState<{lat: number, lng: number}[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [accidentZone, setAccidentZone] = useState<{lat: number, lng: number, name: string} | null>(null);

  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371e3;
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  };

  const interpolatePath = (nodes: PathNode[]) => {
    const points: {lat: number, lng: number}[] = [];
    const stepsPerSegment = 100; // Even higher density for fluid street-level movement
    for (let i = 0; i < nodes.length - 1; i++) {
      const start = nodes[i];
      const end = nodes[i + 1];
      for (let s = 0; s <= stepsPerSegment; s++) {
        const t = s / stepsPerSegment;
        // Basic linear interpolation; for real curves we'd use Bezier but this is high-density enough
        points.push({
          lat: start.lat + (end.lat - start.lat) * t,
          lng: start.lng + (end.lng - start.lng) * t
        });
      }
    }
    return points;
  };

  const generateRealisticPath = async (start: {lat: number, lng: number}, end: Hospital) => {
    setIsAnalysing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `GPS ROUTING SIMULATOR: COIMBATORE, INDIA.
      TASK: Generate a high-resolution 20-node street path for an emergency vehicle.
      CONSTRAINTS: 
      1. Strictly follow major road geometry (Avinashi Rd, Trichy Rd, DB Rd).
      2. Include turns at major junctions (Lakshmi Mills, Nava India, Hope College, SITRA).
      3. Account for one-way systems in Gandhipuram if applicable.
      4. Origin: (${start.lat}, ${start.lng}), Destination: (${end.lat}, ${end.lng}).
      FORMAT: JSON { "nodes": [{ "lat": number, "lng": number, "traffic": "Low"|"Moderate"|"Heavy", "streetName": string }] }`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { 
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              nodes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    lat: { type: Type.NUMBER },
                    lng: { type: Type.NUMBER },
                    traffic: { type: Type.STRING },
                    streetName: { type: Type.STRING }
                  },
                  required: ["lat", "lng", "traffic", "streetName"]
                }
              }
            },
            required: ["nodes"]
          }
        }
      });

      const data = JSON.parse(response.text);
      const validatedNodes: PathNode[] = data.nodes.map((n: any) => ({
        ...n,
        traffic: (['Low', 'Moderate', 'Heavy'].includes(n.traffic) ? n.traffic : 'Moderate') as 'Low' | 'Moderate' | 'Heavy'
      }));

      const finalNodes: PathNode[] = [...validatedNodes, { lat: end.lat, lng: end.lng, traffic: 'Low' as const, streetName: 'Emergency Ward Entrance' }];
      setPath(finalNodes);
      
      const smoothPath = interpolatePath(finalNodes);
      setFullInterpolatedPath(smoothPath);
      setCurrentStepIndex(0);

      setRouteAnalysis({
        recommendedHospitalId: end.id,
        reason: `AI optimized path via ${finalNodes[1]?.streetName}. Green corridor synchronization active across 8 sectors.`,
        trafficLevel: finalNodes.some(n => n.traffic === 'Heavy') ? 'Heavy' : 'Moderate',
        estimatedArrival: Math.ceil(smoothPath.length / 30),
        nextInstruction: `Proceeding on ${finalNodes[0]?.streetName || 'the arterial route'}`
      });
    } catch (err) {
      console.error("AI Routing Fail:", err);
      const fallback: PathNode[] = [
        { lat: start.lat, lng: start.lng, traffic: 'Low', streetName: 'Source Sector' }, 
        { lat: end.lat, lng: end.lng, traffic: 'Low', streetName: 'Target Facility' }
      ];
      setPath(fallback);
      setFullInterpolatedPath(interpolatePath(fallback));
    } finally {
      setIsAnalysing(false);
    }
  };

  const autoDetectAndStart = () => {
    setIsEmergencyActive(true);
    // Real Coimbatore coordinate bounds
    const lat = 10.995 + Math.random() * 0.04;
    const lng = 76.945 + Math.random() * 0.06;
    
    setAccidentZone({ lat, lng, name: "Critical Medical Dispatch" });
    setAmbulancePos({ lat, lng, speed: 0 });

    const nearest = HOSPITALS.reduce((prev, curr) => {
      const d1 = getDistance(lat, lng, prev.lat, prev.lng);
      const d2 = getDistance(lat, lng, curr.lat, curr.lng);
      return d2 < d1 ? curr : prev;
    });
    setCurrentHospital(nearest);
    generateRealisticPath({ lat, lng }, nearest);
  };

  useEffect(() => {
    if (isEmergencyActive && fullInterpolatedPath.length > 0 && currentStepIndex < fullInterpolatedPath.length) {
      const timer = setInterval(() => {
        setCurrentStepIndex(prev => {
          const next = prev + 1;
          if (next >= fullInterpolatedPath.length) {
            clearInterval(timer);
            return prev;
          }

          const currentPos = fullInterpolatedPath[next];
          
          // Update Next Instruction based on proximity to next PathNode
          const currentPathNodeIndex = Math.floor(next / 100);
          if (path[currentPathNodeIndex + 1]) {
            setRouteAnalysis(curr => curr ? {
              ...curr,
              nextInstruction: `Merging onto ${path[currentPathNodeIndex + 1].streetName}`
            } : null);
          }

          setAmbulancePos({
            lat: currentPos.lat,
            lng: currentPos.lng,
            speed: 68 + Math.random() * 15
          });

          // PREDICTIVE CORRIDOR CLEARING
          setSignals(prevSignals => prevSignals.map(sig => {
            const dist = getDistance(currentPos.lat, currentPos.lng, sig.latitude, sig.longitude);
            // Clear all signals within 800m of current position if they are part of the path logic
            if (dist < 800) {
              return { ...sig, status: 'GREEN' as const };
            }
            // Reset to Red once ambulance is 150m past
            return { ...sig, status: 'RED' as const };
          }));

          return next;
        });
      }, 50); // High refresh for buttery smooth movement

      return () => clearInterval(timer);
    }
  }, [isEmergencyActive, fullInterpolatedPath, path]);

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#020617] text-slate-100 font-sans">
      {/* Immersive HUD Header */}
      <header className="bg-slate-900/80 backdrop-blur-3xl p-6 shadow-2xl flex justify-between items-center shrink-0 border-b border-white/5 relative z-50">
        <div className="flex items-center space-x-7">
          <div className="bg-gradient-to-br from-red-600 to-red-900 p-4 rounded-3xl text-white shadow-[0_0_60px_rgba(220,38,38,0.5)] animate-pulse border border-red-500/30">
            <svg className="w-9 h-9" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tighter uppercase italic leading-none text-white drop-shadow-2xl">CBE Corridor</h1>
            <p className="text-[11px] text-indigo-400 font-black mt-2.5 uppercase tracking-[0.5em]">Emergency Response Management v3.1</p>
          </div>
        </div>
        
        {!isEmergencyActive ? (
          <button 
            onClick={autoDetectAndStart}
            className="group relative bg-white text-slate-950 px-12 py-4 rounded-[1.5rem] font-black text-sm uppercase tracking-[0.2em] transition-all hover:scale-105 active:scale-95 shadow-[0_15px_60px_rgba(255,255,255,0.2)] overflow-hidden"
          >
            <span className="relative z-10 flex items-center gap-4">
              Dispatch Unit
              <div className="w-3 h-3 rounded-full bg-red-600 animate-ping"></div>
            </span>
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-100 to-white opacity-0 group-hover:opacity-100 transition-opacity"></div>
          </button>
        ) : (
          <div className="flex items-center gap-8">
            <div className="text-right">
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Corridor Sync</p>
              <div className="flex items-center justify-end gap-3 text-emerald-400 font-bold">
                 <span className="text-xs">LOCKED ON TARGET</span>
                 <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_15px_#10b981] animate-pulse"></div>
              </div>
            </div>
            <button 
              onClick={() => window.location.reload()} 
              className="bg-slate-800/50 hover:bg-red-950/30 hover:text-red-400 border border-white/5 px-7 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all"
            >
              Abort Mission
            </button>
          </div>
        )}
      </header>

      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden p-6 gap-6">
        {/* Map Container with Hero Styling */}
        <div className="flex-1 bg-slate-900 rounded-[4rem] shadow-3xl overflow-hidden relative border border-white/5 ring-1 ring-white/10 group">
          <MapComponent 
            ambulancePos={ambulancePos} 
            signals={signals} 
            hospitals={HOSPITALS} 
            currentHospital={currentHospital}
            accidentZone={accidentZone}
            path={path}
          />
          
          {isAnalysing && (
            <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-3xl z-[2000] flex flex-col items-center justify-center">
              <div className="relative mb-14">
                <div className="w-36 h-36 border-[6px] border-indigo-500/10 rounded-full"></div>
                <div className="absolute inset-0 w-36 h-36 border-[6px] border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center text-6xl animate-bounce">📡</div>
              </div>
              <p className="text-3xl font-black uppercase tracking-[0.8em] text-white italic">Mapping CBE Grid</p>
              <p className="text-[11px] text-indigo-400 mt-8 font-black uppercase tracking-[0.5em] bg-indigo-500/10 px-10 py-3.5 rounded-full border border-indigo-500/20">AI-Traffic Analysis v3.14</p>
            </div>
          )}

          {/* Navigation Overlay (Navigation HUD) */}
          {ambulancePos && routeAnalysis && (
            <div className="absolute top-12 left-12 right-12 z-[1000] pointer-events-none transition-all duration-500">
              <div className="bg-slate-900/80 backdrop-blur-3xl p-10 rounded-[3.5rem] border border-white/10 shadow-[0_60px_100px_rgba(0,0,0,0.8)] flex items-center justify-between ring-1 ring-white/20">
                <div className="flex items-center gap-10">
                  <div className="bg-indigo-600 w-20 h-20 rounded-[2rem] flex flex-col items-center justify-center shadow-3xl">
                    <span className="text-5xl text-white font-black leading-none mt-1">↑</span>
                    <span className="text-[9px] font-black text-white/50 mb-1">GO</span>
                  </div>
                  <div>
                    <p className="text-[11px] font-black text-indigo-400 uppercase tracking-[0.5em] mb-4">Navigating Corridor</p>
                    <h3 className="text-5xl font-black text-white leading-none uppercase tracking-tighter drop-shadow-2xl">
                      {routeAnalysis.nextInstruction || 'Proceed Straight'}
                    </h3>
                  </div>
                </div>
                <div className="hidden xl:block h-24 w-px bg-white/10 mx-6"></div>
                <div className="text-right">
                  <p className="text-[11px] font-black text-slate-500 uppercase tracking-widest mb-4 italic">Time to Trauma Center</p>
                  <div className="flex items-baseline justify-end gap-4">
                    <p className="text-6xl font-black text-emerald-400 leading-none tabular-nums drop-shadow-[0_0_20px_rgba(16,185,129,0.5)]">
                      {routeAnalysis.estimatedArrival}
                    </p>
                    <p className="text-sm font-black text-emerald-400/50 uppercase tracking-[0.4em]">MIN</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* Right Dashboard Sidebar */}
        <aside className="w-full lg:w-[540px] flex flex-col gap-6 overflow-y-auto custom-scrollbar">
          <Dashboard 
            signals={signals} 
            isActive={isEmergencyActive}
            currentHospital={currentHospital}
            routeAnalysis={routeAnalysis}
            ambulancePos={ambulancePos}
            currentPathNode={path[Math.floor(currentStepIndex / 100)]}
            nextPathNode={path[Math.floor(currentStepIndex / 100) + 1]}
          />
        </aside>
      </main>

      <footer className="bg-slate-950 p-8 px-20 text-[11px] font-black text-slate-500 uppercase tracking-[0.6em] flex justify-between items-center border-t border-white/5">
        <div className="flex gap-20">
          <span className="flex items-center gap-5 hover:text-slate-300 transition-all"><span className="w-4 h-4 rounded-full bg-red-600 shadow-[0_0_20px_rgba(220,38,38,1)]"></span> Dispatch Area</span>
          <span className="flex items-center gap-5 hover:text-slate-300 transition-all"><span className="w-4 h-4 rounded-full bg-indigo-600 shadow-[0_0_20px_rgba(79,70,229,1)]"></span> Hospital Node</span>
          <span className="flex items-center gap-5 hover:text-slate-300 transition-all"><span className="w-4 h-4 rounded-full bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,1)] animate-pulse"></span> Priority Wave</span>
        </div>
        <div className="hidden sm:flex items-center gap-14">
          <span className="opacity-30">CBE_GRID_SERVER: 10.99.01</span>
          <div className="h-6 w-px bg-slate-800"></div>
          <span className="text-indigo-500 flex items-center gap-4">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-ping"></span>
            AI OPTIMIZER SYNCHRONIZED
          </span>
        </div>
      </footer>
    </div>
  );
};

export default App;
