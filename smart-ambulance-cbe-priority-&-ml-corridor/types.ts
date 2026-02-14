
export interface TrafficSignal {
  id: number;
  latitude: number;
  longitude: number;
  status: 'RED' | 'GREEN';
  lastActivatedTime?: string;
}

export interface Hospital {
  id: string;
  name: string;
  lat: number;
  lng: number;
  capacity: number;
  specialty: string;
}

export interface AmbulanceLocation {
  lat: number;
  lng: number;
  speed: number;
}

export interface PathNode {
  lat: number;
  lng: number;
  traffic: 'Low' | 'Moderate' | 'Heavy';
  streetName: string;
}

export interface RouteAnalysis {
  recommendedHospitalId: string;
  reason: string;
  trafficLevel: 'Low' | 'Moderate' | 'Heavy' | 'Critical';
  estimatedArrival: number;
  nextInstruction?: string;
}

export interface SignalResponse {
  nearestSignalId: number | null;
  signalStatus: 'RED' | 'GREEN';
  distance: number;
  estimatedTimeSaved: number;
}
