
import React from 'react';
import { TrafficSignal, Hospital, RouteAnalysis, AmbulanceLocation, PathNode } from '../types';

interface DashboardProps {
  signals: TrafficSignal[];
  isActive: boolean;
  currentHospital: Hospital;
  routeAnalysis: RouteAnalysis | null;
  ambulancePos: AmbulanceLocation | null;
  currentPathNode?: PathNode;
  nextPathNode?: PathNode;
}

const Dashboard: React.FC<DashboardProps> = ({ signals, isActive, currentHospital, routeAnalysis, ambulancePos, currentPathNode, nextPathNode }) => {
  const activeSignals = signals.filter(s => s.status === 'GREEN').length;

  return (
    <div className="flex flex-col space-y-6 h-full pb-16">
      {!isActive ? (
        <div className="bg-slate-900 border border-white/5 rounded-[4.5rem] p-16 flex flex-col items-center text-center gap-14 shadow-3xl mt-4 ring-1 ring-white/5 relative overflow-hidden h-full justify-center">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-transparent"></div>
          
          <div className="w-52 h-52 bg-indigo-500/5 rounded-full flex items-center justify-center relative">
             <div className="absolute inset-0 border-[8px] border-dashed border-indigo-500/10 rounded-full animate-[spin_40s_linear_infinite]"></div>
             <div className="absolute inset-8 border-[4px] border-indigo-500/20 rounded-full animate-[spin_20s_linear_infinite_reverse]"></div>
             <div className="text-9xl relative z-10 drop-shadow-[0_20px_50px_rgba(79,70,229,0.3)]">🚑</div>
          </div>
          
          <div className="relative z-10">
            <h3 className="text-5xl font-black text-white tracking-tight mb-6 uppercase italic leading-none">Dispatcher Online</h3>
            <p className="text-sm text-slate-500 font-bold leading-relaxed max-w-[360px] mx-auto uppercase tracking-[0.3em]">
              Centralized Traffic Control. Waiting for Medical Priority Request.
            </p>
          </div>
          
          <div className="grid grid-cols-2 gap-6 w-full relative z-10 max-w-sm">
            <div className="bg-slate-950/80 p-8 rounded-[3rem] border border-white/5 shadow-2xl backdrop-blur-3xl group transition-all hover:border-indigo-500/30">
               <p className="text-[11px] text-slate-600 font-black uppercase mb-3 tracking-widest">Network</p>
               <p className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
                 SECURE
                 <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
               </p>
            </div>
            <div className="bg-slate-950/80 p-8 rounded-[3rem] border border-white/5 shadow-2xl backdrop-blur-3xl group transition-all hover:border-indigo-500/30">
               <p className="text-[11px] text-slate-600 font-black uppercase mb-3 tracking-widest">Grid Status</p>
               <p className="text-2xl font-black text-indigo-500 tracking-tight">SYNCED</p>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Mission Telemetry HUD */}
          <div className="bg-slate-900 border border-white/10 rounded-[4rem] p-12 shadow-[0_40px_100px_rgba(0,0,0,0.5)] relative overflow-hidden ring-1 ring-white/10">
            <div className="absolute -top-40 -right-40 w-[400px] h-[400px] bg-indigo-600/10 rounded-full blur-[120px]"></div>
            
            <div className="relative z-10">
               <div className="flex items-center justify-between mb-12">
                  <div className="flex items-center gap-5 bg-emerald-500/10 px-8 py-3 rounded-full border border-emerald-500/20 shadow-lg">
                     <div className="w-3.5 h-3.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_20px_rgba(16,185,129,1)]"></div>
                     <span className="text-sm font-black text-emerald-400 uppercase tracking-[0.4em]">MISSION LIVE</span>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Dispatch ID</p>
                    <p className="text-base font-black text-white tracking-widest">CBE-ALPHA-01</p>
                  </div>
               </div>
               
               <div className="flex items-end justify-between mb-10">
                  <div className="flex flex-col">
                    <span className="text-[11px] font-black text-indigo-400 uppercase tracking-[0.5em] mb-4">Velocity Data</span>
                    <div className="flex items-baseline gap-4">
                      <span className="text-8xl font-black text-white leading-none tracking-tighter tabular-nums drop-shadow-2xl">
                        {ambulancePos?.speed.toFixed(0) || '0'}
                      </span>
                      <span className="text-2xl font-black text-indigo-400 uppercase tracking-widest">KM/H</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <div className="text-5xl mb-4 drop-shadow-2xl">🏥</div>
                    <p className="text-[11px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Target Hub</p>
                    <p className="text-base font-black text-white max-w-[200px] truncate text-right tracking-tight">{currentHospital.name}</p>
                  </div>
               </div>

               {/* Dynamic Mission Progress */}
               <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden mb-3 p-0.5">
                  <div className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full animate-[pulse_2s_infinite]" style={{ width: '72%' }}></div>
               </div>
               <div className="flex justify-between text-[10px] font-black text-slate-600 uppercase tracking-widest">
                  <span>DISPATCH</span>
                  <span className="text-indigo-400">CORRIDOR CLEARING ACTIVE</span>
                  <span>TARGET</span>
               </div>
            </div>
          </div>

          {/* AI Mission Intel Card */}
          <div className="bg-slate-900/40 border border-white/5 rounded-[2.5rem] p-10 shadow-3xl backdrop-blur-3xl">
             <div className="flex items-center justify-between mb-7">
                <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.4em]">Grid Strategy Optimization</h3>
                <span className="text-[11px] font-black bg-indigo-500/10 text-indigo-400 px-5 py-1.5 rounded-full border border-indigo-500/20 shadow-inner">ENGINE: V3</span>
             </div>
             <div className="p-8 bg-slate-950/80 rounded-[2.5rem] border border-white/5 relative overflow-hidden group hover:border-indigo-500/30 transition-all">
               <div className="absolute left-0 top-0 bottom-0 w-2 bg-indigo-600 shadow-[0_0_25px_rgba(79,70,229,0.8)]"></div>
               <p className="text-base text-slate-200 font-bold italic leading-relaxed tracking-wide">
                 "{routeAnalysis?.reason}"
               </p>
             </div>
          </div>

          {/* Real-time Sector Grid (Junction Matrix) */}
          <div className="flex-1 bg-slate-900 border border-white/5 rounded-[4rem] p-12 shadow-3xl overflow-hidden flex flex-col ring-1 ring-white/5 relative">
             <div className="absolute inset-0 bg-gradient-to-b from-transparent to-indigo-900/10 pointer-events-none"></div>
             
             <div className="flex items-center justify-between mb-12 shrink-0 relative z-10">
               <div>
                 <h3 className="text-sm font-black text-white uppercase tracking-[0.4em]">Sector Grid Matrix</h3>
                 <p className="text-[10px] text-slate-500 font-bold mt-2.5 uppercase tracking-widest">Real-time Junction Preemption</p>
               </div>
               <div className="flex flex-col items-end">
                 <span className="text-3xl font-black text-emerald-400 tabular-nums leading-none drop-shadow-lg">{activeSignals}</span>
                 <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest mt-2">Sectors Clear</span>
               </div>
             </div>
             
             <div className="flex-1 overflow-y-auto space-y-5 pr-4 custom-scrollbar relative z-10">
                {signals.map(s => (
                  <div key={s.id} className={`p-8 rounded-[2.5rem] border transition-all duration-1000 flex items-center justify-between group cursor-default hover:bg-slate-800/40 ${
                    s.status === 'GREEN' 
                    ? 'bg-emerald-500/5 border-emerald-500/30 scale-[1.03] shadow-[0_15px_40px_rgba(16,185,129,0.1)]' 
                    : 'bg-slate-950/50 border-white/5 opacity-40 grayscale-[0.4]'
                  }`}>
                    <div className="flex items-center gap-8">
                       <div className="relative">
                          <div className={`w-6 h-6 rounded-full transition-all duration-1000 ${
                            s.status === 'GREEN' ? 'bg-emerald-500 shadow-[0_0_30px_rgba(16,185,129,1)]' : 'bg-red-700'
                          }`}></div>
                          {s.status === 'GREEN' && (
                            <div className="absolute inset-0 bg-emerald-500 rounded-full animate-ping opacity-60 scale-150"></div>
                          )}
                       </div>
                       <div>
                          <p className="text-base font-black text-white uppercase tracking-tight italic">SEC-CBE-{s.id}</p>
                          <p className="text-[10px] text-slate-600 font-black uppercase tracking-widest mt-1.5">Priority Override Lvl 01</p>
                       </div>
                    </div>
                    
                    <div className={`text-[11px] font-black px-7 py-3 rounded-2xl transition-all shadow-xl ${
                      s.status === 'GREEN' 
                      ? 'text-emerald-400 bg-emerald-400/10 border border-emerald-400/20' 
                      : 'text-slate-700 bg-slate-900 border border-slate-800'
                    }`}>
                      {s.status === 'GREEN' ? 'CLEARED' : 'PENDING'}
                    </div>
                  </div>
                ))}
             </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
