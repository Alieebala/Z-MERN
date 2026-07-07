import { useState, useMemo } from 'react';
import { 
  MapPin, 
  Truck, 
  Hospital, 
  Activity, 
  Compass, 
  Navigation, 
  ShieldAlert,
  Layers,
  Info
} from 'lucide-react';
import { LGAS } from '../constants';
import { Emergency, Facility, Ambulance, MidwifeTrack, ChwTrack } from '../types';

interface MapGISProps {
  emergencies: Emergency[];
  facilities: Facility[];
  ambulances: Ambulance[];
  midwives?: MidwifeTrack[];
  chws?: ChwTrack[];
  onSelectEmergency?: (emergency: Emergency) => void;
  onSelectFacility?: (facility: Facility) => void;
}

// Major road routes connecting LGAs in Zamfara State for visual routing
const HIGHWAY_ROUTES = [
  { from: "Gusau", to: "Tsafe" },
  { from: "Gusau", to: "Bungudu" },
  { from: "Bungudu", to: "Maru" },
  { from: "Bungudu", to: "Maradun" },
  { from: "Maru", to: "Anka" },
  { from: "Anka", to: "Bukkuyum" },
  { from: "Bukkuyum", to: "Gummi" },
  { from: "Talata Mafara", to: "Bakura" },
  { from: "Talata Mafara", to: "Maradun" },
  { from: "Talata Mafara", to: "Anka" },
  { from: "Kaura Namoda", to: "Zurmi" },
  { from: "Kaura Namoda", to: "Shinkafi" },
  { from: "Birnin Magaji", to: "Zurmi" },
  { from: "Gusau", to: "Kaura Namoda" }
];

export default function MapGIS({ 
  emergencies, 
  facilities, 
  ambulances, 
  midwives = [],
  chws = [],
  onSelectEmergency, 
  onSelectFacility 
}: MapGISProps) {
  const [hoveredNode, setHoveredNode] = useState<{ name: string; type: string; details: string; x: number; y: number } | null>(null);
  const [mapLayer, setMapLayer] = useState<'all' | 'facilities' | 'ambulances' | 'emergencies' | 'midwives' | 'chws'>('all');

  // Map LGA names to their coordinate lookup for drawing routes
  const lgaCoordinates = useMemo(() => {
    const map: Record<string, { lat: number; lng: number }> = {};
    LGAS.forEach(l => {
      map[l.name] = { lat: l.lat, lng: l.lng };
    });
    return map;
  }, []);

  const activeEmergencies = emergencies.filter(e => e.status !== "Resolved");

  return (
    <div className="relative w-full h-[550px] bg-slate-950 rounded-xl overflow-hidden border border-slate-800 shadow-2xl font-sans" id="gis-command-map">
      {/* Map Header / Controls */}
      <div className="absolute top-4 left-4 z-10 bg-slate-900/90 backdrop-blur-md px-4 py-3 rounded-lg border border-slate-800 shadow-lg max-w-xs">
        <div className="flex items-center gap-2 mb-1.5">
          <Compass className="w-5 h-5 text-emerald-500 animate-spin-slow" />
          <h3 className="font-semibold text-slate-100 text-sm">Z-MERN Live GIS Command</h3>
        </div>
        <p className="text-slate-400 text-xs mb-3">
          Real-time dispatch & facility status map across Zamfara State LGAs.
        </p>
        
        {/* Layer Filters */}
        <div className="flex flex-col gap-1">
          <span className="text-[10px] text-slate-500 font-mono font-semibold uppercase tracking-wider mb-1">Layers</span>
          <div className="grid grid-cols-2 gap-1 text-xs">
            <button 
              onClick={() => setMapLayer('all')}
              className={`px-2 py-1 rounded text-left transition-colors flex items-center gap-1 ${mapLayer === 'all' ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 font-medium' : 'bg-slate-800/50 text-slate-300 border border-transparent hover:bg-slate-800'}`}
            >
              <Layers className="w-3.5 h-3.5" /> All
            </button>
            <button 
              onClick={() => setMapLayer('emergencies')}
              className={`px-2 py-1 rounded text-left transition-colors flex items-center gap-1 ${mapLayer === 'emergencies' ? 'bg-red-600/20 text-red-400 border border-red-500/30 font-medium' : 'bg-slate-800/50 text-slate-300 border border-transparent hover:bg-slate-800'}`}
            >
              <ShieldAlert className="w-3.5 h-3.5" /> Emergency
            </button>
            <button 
              onClick={() => setMapLayer('facilities')}
              className={`px-2 py-1 rounded text-left transition-colors flex items-center gap-1 ${mapLayer === 'facilities' ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30 font-medium' : 'bg-slate-800/50 text-slate-300 border border-transparent hover:bg-slate-800'}`}
            >
              <Hospital className="w-3.5 h-3.5" /> Clinics
            </button>
            <button 
              onClick={() => setMapLayer('ambulances')}
              className={`px-2 py-1 rounded text-left transition-colors flex items-center gap-1 ${mapLayer === 'ambulances' ? 'bg-amber-600/20 text-amber-400 border border-amber-500/30 font-medium' : 'bg-slate-800/50 text-slate-300 border border-transparent hover:bg-slate-800'}`}
            >
              <Truck className="w-3.5 h-3.5" /> Ambulance
            </button>
            <button 
              onClick={() => setMapLayer('midwives')}
              className={`px-2 py-1 rounded text-left transition-colors flex items-center gap-1 ${mapLayer === 'midwives' ? 'bg-pink-600/20 text-pink-400 border border-pink-500/30 font-medium' : 'bg-slate-800/50 text-slate-300 border border-transparent hover:bg-slate-800'}`}
            >
              <Activity className="w-3.5 h-3.5" /> Midwives
            </button>
            <button 
              onClick={() => setMapLayer('chws')}
              className={`px-2 py-1 rounded text-left transition-colors flex items-center gap-1 ${mapLayer === 'chws' ? 'bg-purple-600/20 text-purple-400 border border-purple-500/30 font-medium' : 'bg-slate-800/50 text-slate-300 border border-transparent hover:bg-slate-800'}`}
            >
              <MapPin className="w-3.5 h-3.5" /> CHWorkers
            </button>
          </div>
        </div>
      </div>

      {/* Map Legend */}
      <div className="absolute bottom-4 left-4 z-10 bg-slate-900/95 backdrop-blur-md px-4 py-3 rounded-lg border border-slate-800 shadow-lg text-xs flex flex-col gap-1.5 max-h-[220px] overflow-y-auto">
        <span className="text-[10px] text-slate-500 font-mono font-semibold uppercase tracking-wider">Legend</span>
        <div className="flex items-center gap-2 text-slate-300">
          <div className="w-3 h-3 rounded-full bg-red-500 ring-4 ring-red-500/20 animate-pulse" />
          <span>Active Emergency</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <div className="w-3 h-3 rounded-full bg-blue-500 ring-4 ring-blue-500/20 animate-ping" />
          <span>📡 GPS Live Patient</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <div className="w-3 h-3 rounded-sm bg-blue-500" />
          <span>General Hospital</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <div className="w-3 h-3 rounded-sm bg-emerald-500" />
          <span>Health Centre (PHC)</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <div className="w-3 h-3 flex items-center justify-center bg-amber-500 text-slate-950 rounded-full font-bold text-[8px]">A</div>
          <span>Tracked Ambulance</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <div className="w-3 h-3 flex items-center justify-center bg-pink-500 text-white rounded-full font-bold text-[8px]">M</div>
          <span>Roving Midwife</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <div className="w-3 h-3 flex items-center justify-center bg-purple-500 text-white rounded-full font-bold text-[8px]">W</div>
          <span>Community Health Worker</span>
        </div>
        <div className="border-t border-slate-800 my-1 pt-1 flex items-center gap-1 text-[9px] text-slate-400">
          <Navigation className="w-3 h-3 text-slate-400" /> Dash lines show active ambulance paths
        </div>
      </div>

      {/* Interactive Map Visual Stage */}
      <div className="w-full h-full relative overflow-hidden flex items-center justify-center select-none bg-radial from-slate-900 via-slate-950 to-slate-950">
        <svg 
          className="w-full h-full max-w-[650px] max-h-[500px]" 
          viewBox="0 0 100 100" 
          preserveAspectRatio="xMidYMid meet"
        >
          {/* 1. DRAW REGIONAL HIGHWAY TRANSIT CORRIDORS */}
          <g opacity="0.4">
            {HIGHWAY_ROUTES.map((route, idx) => {
              const start = lgaCoordinates[route.from];
              const end = lgaCoordinates[route.to];
              if (!start || !end) return null;
              return (
                <line
                  key={`route-${idx}`}
                  x1={start.lng}
                  y1={start.lat}
                  x2={end.lng}
                  y2={end.lat}
                  stroke="#334155"
                  strokeWidth="0.8"
                  strokeDasharray="1.5, 1"
                />
              );
            })}
          </g>

          {/* 2. DRAW ANIMATED TRANSIT TRAILS FOR ACTIVE DISPATCHED CASES */}
          {activeEmergencies.map((em) => {
            if (em.status === "Dispatched" && em.assignedAmbulanceId) {
              const amb = ambulances.find(a => a.id === em.assignedAmbulanceId);
              if (amb) {
                return (
                  <line
                    key={`dispatch-trail-${em.id}`}
                    x1={amb.lng}
                    y1={amb.lat}
                    x2={em.lng}
                    y2={em.lat}
                    stroke="#e11d48"
                    strokeWidth="1.2"
                    strokeDasharray="2, 1.5"
                    className="animate-pulse"
                  />
                );
              }
            }
            return null;
          })}

          {/* 3. DRAW LGA REGIONS & BOUNDARIES */}
          <g>
            {LGAS.map((lga) => {
              const isCapital = lga.type === "Capital";
              return (
                <g 
                  key={`lga-${lga.name}`}
                  onMouseEnter={(e) => {
                    const activeCount = emergencies.filter(em => em.lga === lga.name && em.status !== "Resolved").length;
                    setHoveredNode({
                      name: lga.name,
                      type: lga.type,
                      details: `Active Emergencies: ${activeCount} | Clinics: ${facilities.filter(f => f.lga === lga.name).length}`,
                      x: lga.lng,
                      y: lga.lat
                    });
                  }}
                  onMouseLeave={() => setHoveredNode(null)}
                >
                  {/* Outer glow aura */}
                  <circle
                    cx={lga.lng}
                    cy={lga.lat}
                    r={isCapital ? 4 : 3}
                    fill={isCapital ? "rgba(16, 185, 129, 0.03)" : "rgba(51, 65, 85, 0.05)"}
                    stroke={isCapital ? "rgba(16, 185, 129, 0.2)" : "rgba(71, 85, 105, 0.15)"}
                    strokeWidth="0.3"
                  />
                  {/* Subtle map dots for LGA centers */}
                  <circle
                    cx={lga.lng}
                    cy={lga.lat}
                    r="1.2"
                    className="transition-all duration-300 cursor-pointer hover:r-[2.5]"
                    fill={isCapital ? "#10b981" : "#475569"}
                  />
                  {/* Text labels for LGA Name */}
                  <text
                    x={lga.lng}
                    y={lga.lat - 2.5}
                    textAnchor="middle"
                    className="text-[2px] font-mono font-bold tracking-tight select-none pointer-events-none fill-slate-500"
                  >
                    {lga.name}
                  </text>
                </g>
              );
            })}
          </g>

          {/* 4. CLINICS & FACILITIES LAYER */}
          {(mapLayer === 'all' || mapLayer === 'facilities') && (
            <g>
              {facilities.map((fac) => {
                const color = fac.type === "Referral Hub" ? "#3b82f6" : fac.type === "General Hospital" ? "#60a5fa" : "#10b981";
                const isHub = fac.type === "Referral Hub";
                return (
                  <g 
                    key={fac.id}
                    className="cursor-pointer"
                    onClick={() => onSelectFacility?.(fac)}
                    onMouseEnter={() => setHoveredNode({
                      name: fac.name,
                      type: `${fac.type} (${fac.lga} LGA)`,
                      details: `Beds: ${fac.bedsAvailable}/${fac.bedsTotal} | On Duty: ${fac.midwivesOnDuty} Midwives | Contact: ${fac.contactNumber}`,
                      x: fac.lng,
                      y: fac.lat
                    })}
                    onMouseLeave={() => setHoveredNode(null)}
                  >
                    <rect
                      x={fac.lng - 1.2}
                      y={fac.lat - 1.2}
                      width="2.4"
                      height="2.4"
                      rx={isHub ? "0.4" : "0"}
                      fill={color}
                      stroke="#0f172a"
                      strokeWidth="0.3"
                    />
                    {/* Tiny visual white cross inside clinic */}
                    <line x1={fac.lng} y1={fac.lat - 0.7} x2={fac.lng} y2={fac.lat + 0.7} stroke="#ffffff" strokeWidth="0.3" />
                    <line x1={fac.lng - 0.7} y1={fac.lat} x2={fac.lng + 0.7} y2={fac.lat} stroke="#ffffff" strokeWidth="0.3" />
                  </g>
                );
              })}
            </g>
          )}

          {/* 5. ACTIVE AMBULANCES LAYER */}
          {(mapLayer === 'all' || mapLayer === 'ambulances') && (
            <g>
              {ambulances.map((amb) => {
                const isBusy = amb.status === "Busy";
                return (
                  <g
                    key={amb.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredNode({
                      name: `Ambulance: ${amb.plateNumber}`,
                      type: `Driver: ${amb.driverName}`,
                      details: `Status: ${amb.status} | LGA: ${amb.lga} | Contact: ${amb.driverPhone}`,
                      x: amb.lng,
                      y: amb.lat
                    })}
                    onMouseLeave={() => setHoveredNode(null)}
                  >
                    {/* Ambulance locator dot pulse if busy */}
                    {isBusy && (
                      <circle
                        cx={amb.lng}
                        cy={amb.lat}
                        r="3.5"
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="0.4"
                        className="animate-ping"
                      />
                    )}
                    <circle
                      cx={amb.lng}
                      cy={amb.lat}
                      r="1.6"
                      fill={isBusy ? "#f59e0b" : "#e2e8f0"}
                      stroke="#1e293b"
                      strokeWidth="0.4"
                    />
                    {/* Visual tiny 'A' text for Ambulance */}
                    <text
                      x={amb.lng}
                      y={amb.lat + 0.6}
                      textAnchor="middle"
                      fill="#0f172a"
                      className="text-[1.8px] font-bold select-none pointer-events-none"
                    >
                      A
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* 6. EMERGENCIES LAYER */}
          {(mapLayer === 'all' || mapLayer === 'emergencies') && (
            <g>
              {activeEmergencies.map((em) => {
                const isGps = em.isGpsTracked;
                const color = isGps ? "#3b82f6" : em.severity === "Critical" ? "#ef4444" : em.severity === "High" ? "#f97316" : "#eab308";
                return (
                  <g
                    key={em.id}
                    className="cursor-pointer"
                    onClick={() => onSelectEmergency?.(em)}
                    onMouseEnter={() => setHoveredNode({
                      name: isGps ? `🛰️ LIVE PATIENT: ${em.patientName}` : `EMERGENCY: ${em.patientName}`,
                      type: isGps ? `📡 GPS Active | Severity: ${em.severity}` : `Severity: ${em.severity} (${em.status})`,
                      details: `Symptoms: ${em.symptoms} | Location: ${em.locationDetail}`,
                      x: em.lng,
                      y: em.lat
                    })}
                    onMouseLeave={() => setHoveredNode(null)}
                  >
                    {/* Concentric waves */}
                    <circle
                      cx={em.lng}
                      cy={em.lat}
                      r={isGps ? "5.5" : "4.5"}
                      fill="none"
                      stroke={color}
                      strokeWidth="0.3"
                      className="animate-ping"
                    />
                    {isGps ? (
                      <circle
                        cx={em.lng}
                        cy={em.lat}
                        r="2.2"
                        fill="#2563eb"
                        stroke="#ffffff"
                        strokeWidth="0.5"
                      />
                    ) : (
                      <polygon
                        points={`${em.lng},${em.lat - 1.8} ${em.lng - 1.6},${em.lat + 1.2} ${em.lng + 1.6},${em.lat + 1.2}`}
                        fill={color}
                        stroke="#0f172a"
                        strokeWidth="0.4"
                      />
                    )}
                    {/* Visual marker text inside */}
                    <text
                      x={em.lng}
                      y={em.lat + (isGps ? 0.7 : 0.8)}
                      textAnchor="middle"
                      fill="#ffffff"
                      className="text-[1.8px] font-extrabold select-none pointer-events-none"
                    >
                      {isGps ? "G" : "!"}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* 6b. MIDWIVES LAYER */}
          {(mapLayer === 'all' || mapLayer === 'midwives') && (
            <g>
              {midwives.map((mw) => (
                <g
                  key={mw.id}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredNode({
                    name: `MIDWIFE: ${mw.name}`,
                    type: `Role: District Midwife | Status: ${mw.status}`,
                    details: `Current Base: ${mw.facilityName} | LGA: ${mw.lga} | Contact: ${mw.phoneNumber}`,
                    x: mw.lng,
                    y: mw.lat
                  })}
                  onMouseLeave={() => setHoveredNode(null)}
                >
                  <circle
                    cx={mw.lng}
                    cy={mw.lat}
                    r="1.6"
                    fill="#ec4899"
                    stroke="#ffffff"
                    strokeWidth="0.4"
                  />
                  <text
                    x={mw.lng}
                    y={mw.lat + 0.6}
                    textAnchor="middle"
                    fill="#ffffff"
                    className="text-[1.8px] font-extrabold select-none pointer-events-none"
                  >
                    M
                  </text>
                </g>
              ))}
            </g>
          )}

          {/* 6c. COMMUNITY HEALTH WORKERS LAYER */}
          {(mapLayer === 'all' || mapLayer === 'chws') && (
            <g>
              {chws.map((chw) => (
                <g
                  key={chw.id}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredNode({
                    name: `CHW: ${chw.name}`,
                    type: `Role: Community Health Worker | Status: ${chw.status}`,
                    details: `Assigned Village: ${chw.assignedVillage} | LGA: ${chw.lga} | Contact: ${chw.phoneNumber}`,
                    x: chw.lng,
                    y: chw.lat
                  })}
                  onMouseLeave={() => setHoveredNode(null)}
                >
                  <circle
                    cx={chw.lng}
                    cy={chw.lat}
                    r="1.6"
                    fill="#a855f7"
                    stroke="#ffffff"
                    strokeWidth="0.4"
                  />
                  <text
                    x={chw.lng}
                    y={chw.lat + 0.6}
                    textAnchor="middle"
                    fill="#ffffff"
                    className="text-[1.8px] font-extrabold select-none pointer-events-none"
                  >
                    W
                  </text>
                </g>
              ))}
            </g>
          )}
        </svg>

        {/* 7. DYNAMIC MAP TOOLTIP POPUP */}
        {hoveredNode && (
          <div 
            className="absolute z-20 bg-slate-900 border border-slate-700 rounded-lg p-3 shadow-2xl pointer-events-none max-w-xs text-xs"
            style={{
              left: `${Math.min(90, Math.max(5, hoveredNode.x))}%`,
              top: `${Math.min(80, Math.max(10, hoveredNode.y - 12))}%`,
              transform: 'translate(-50%, -100%)'
            }}
          >
            <div className="font-bold text-slate-100 flex items-center gap-1.5 mb-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
              {hoveredNode.name}
            </div>
            <div className="text-[10px] font-mono font-semibold uppercase tracking-wider text-emerald-400 mb-1.5 border-b border-slate-800 pb-0.5">
              {hoveredNode.type}
            </div>
            <p className="text-slate-300 leading-snug text-[11px]">
              {hoveredNode.details}
            </p>
          </div>
        )}
      </div>

      {/* Stats overlay */}
      <div className="absolute bottom-4 right-4 z-10 bg-slate-900/90 backdrop-blur-md px-3 py-2 rounded-lg border border-slate-800 text-xs flex gap-4 shadow-lg text-slate-300 font-mono">
        <div>
          <span className="text-red-500 font-bold">{activeEmergencies.length}</span> Active Emergency
        </div>
        <div className="border-l border-slate-800 pl-4">
          <span className="text-blue-500 font-bold">{facilities.length}</span> Total Clinics
        </div>
        <div className="border-l border-slate-800 pl-4">
          <span className="text-amber-500 font-bold">{ambulances.filter(a => a.status === 'Available').length}</span> Ambulances Free
        </div>
      </div>
    </div>
  );
}
