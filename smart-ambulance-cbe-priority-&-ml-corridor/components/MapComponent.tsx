
import React, { useEffect, useRef } from 'react';
import { TrafficSignal, AmbulanceLocation, Hospital } from '../types';

interface MapComponentProps {
  ambulancePos: AmbulanceLocation | null;
  signals: TrafficSignal[];
  hospitals: Hospital[];
  currentHospital: Hospital;
  accidentZone: { lat: number, lng: number, name: string } | null;
  path: any[];
}

const MapComponent: React.FC<MapComponentProps> = ({ ambulancePos, signals, hospitals, currentHospital, accidentZone, path }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const ambulanceMarker = useRef<any>(null);
  const signalMarkers = useRef<Map<number, any>>(new Map());
  const hospitalMarkers = useRef<Map<string, any>>(new Map());
  const trafficLines = useRef<any[]>([]);
  const prevPos = useRef<{lat: number, lng: number} | null>(null);

  const L = (window as any).L;

  const getTrafficColor = (level: string) => {
    switch (level) {
      case 'Heavy': return '#EF4444'; // Bright Red
      case 'Moderate': return '#F59E0B'; // Amber
      default: return '#10B981'; // Emerald
    }
  };

  useEffect(() => {
    if (mapContainerRef.current && !mapInstance.current && L) {
      mapInstance.current = L.map(mapContainerRef.current, {
        zoomControl: false,
        attributionControl: false,
        dragging: true,
        scrollWheelZoom: true
      }).setView([11.0168, 76.9558], 15);

      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png').addTo(mapInstance.current);

      hospitals.forEach(h => {
        const marker = L.marker([h.lat, h.lng], { 
          icon: L.divIcon({
            className: 'hospital-icon',
            html: `
              <div class="relative flex items-center justify-center">
                <div class="absolute inset-0 bg-indigo-500/20 rounded-full blur-xl animate-pulse"></div>
                <div style="background:#4F46E5;width:40px;height:40px;border:3px solid white;border-radius:14px;display:flex;align-items:center;justify-content:center;color:white;font-weight:900;font-size:18px;box-shadow:0 0 30px rgba(79,70,229,1); position:relative; z-index:10;">H</div>
              </div>
            `,
            iconSize: [40, 40],
            iconAnchor: [20, 20]
          })
        }).addTo(mapInstance.current);
        hospitalMarkers.current.set(h.id, marker);
      });
    }
  }, []);

  // Optimized Path Rendering with High Intensity Glow
  useEffect(() => {
    if (mapInstance.current && path.length > 0 && L) {
      trafficLines.current.forEach(l => l.remove());
      trafficLines.current = [];

      for (let i = 0; i < path.length - 1; i++) {
        const start = path[i];
        const end = path[i + 1];
        const color = getTrafficColor(start.traffic);
        
        // Corridor Aura (Outer)
        const glowLine = L.polyline([[start.lat, start.lng], [end.lat, end.lng]], {
          color: color,
          weight: 16,
          opacity: 0.15,
        }).addTo(mapInstance.current);

        // Movement Core (Inner)
        const line = L.polyline([[start.lat, start.lng], [end.lat, end.lng]], {
          color: color,
          weight: 8,
          opacity: 0.85,
          lineCap: 'round',
          lineJoin: 'round'
        }).addTo(mapInstance.current);
        
        trafficLines.current.push(glowLine, line);
      }

      if (accidentZone) {
        mapInstance.current.flyTo([accidentZone.lat, accidentZone.lng], 16, { 
          duration: 2.5,
          easeLinearity: 0.25
        });
      }
    }
  }, [path]);

  // Ambulance Movement with Precise Heading Logic
  useEffect(() => {
    if (mapInstance.current && ambulancePos && L) {
      let rotation = 0;
      if (prevPos.current) {
        const dy = ambulancePos.lat - prevPos.current.lat;
        const dx = ambulancePos.lng - prevPos.current.lng;
        // Calculation for vehicle heading
        rotation = Math.atan2(dy, dx) * (180 / Math.PI);
      }
      prevPos.current = { lat: ambulancePos.lat, lng: ambulancePos.lng };

      const iconHtml = `
        <div style="transform:rotate(${90-rotation}deg); transition: transform 0.15s cubic-bezier(0.4, 0, 0.2, 1); filter: drop-shadow(0 0 20px rgba(239,68,68,0.9));">
          <div style="font-size:52px; position:relative;">
            🚑
            <div style="position:absolute; top:20%; left:50%; transform:translateX(-50%); width:4px; height:4px; background:white; border-radius:50%; animation:ping 0.8s infinite; box-shadow:0 0 10px white;"></div>
          </div>
        </div>
      `;

      if (!ambulanceMarker.current) {
        ambulanceMarker.current = L.marker([ambulancePos.lat, ambulancePos.lng], {
          icon: L.divIcon({
            className: 'amb-icon',
            html: iconHtml,
            iconSize: [52, 52],
            iconAnchor: [26, 26]
          })
        }).addTo(mapInstance.current);
      } else {
        ambulanceMarker.current.setLatLng([ambulancePos.lat, ambulancePos.lng]);
        ambulanceMarker.current.setIcon(L.divIcon({
          className: 'amb-icon',
          html: iconHtml,
          iconSize: [52, 52],
          iconAnchor: [26, 26]
        }));
      }
      
      // Auto-centering with smooth easing
      mapInstance.current.panTo([ambulancePos.lat, ambulancePos.lng], { animate: true, duration: 0.08 });
    }
  }, [ambulancePos]);

  // High-Vibrancy Signal Markers
  useEffect(() => {
    if (mapInstance.current && L) {
      signals.forEach(sig => {
        let m = signalMarkers.current.get(sig.id);
        const color = sig.status === 'GREEN' ? '#10B981' : '#EF4444';
        const html = `
          <div class="flex items-center justify-center">
            <div style="width:20px;height:20px;background:${color};border-radius:50%;border:3px solid white;box-shadow:0 0 25px ${color};position:relative; z-index:100;">
              ${sig.status === 'GREEN' ? '<div style="position:absolute;inset:-8px;border:2px solid #10B981;border-radius:50%;animation:ping 1s infinite;opacity:0.6;"></div>' : ''}
            </div>
          </div>
        `;
        if (!m) {
          m = L.marker([sig.latitude, sig.longitude], { 
            icon: L.divIcon({ html, iconSize:[20,20], iconAnchor:[10,10] }) 
          }).addTo(mapInstance.current);
          signalMarkers.current.set(sig.id, m);
        } else {
          m.setIcon(L.divIcon({ html, iconSize:[20,20], iconAnchor:[10,10] }));
        }
      });
    }
  }, [signals]);

  return <div ref={mapContainerRef} className="w-full h-full cursor-crosshair" />;
};

export default MapComponent;
