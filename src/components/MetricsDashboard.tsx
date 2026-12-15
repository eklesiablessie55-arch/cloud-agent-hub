import React, { useState, useEffect } from 'react';
import { Agent, MetricPoint } from '../types';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Activity, Zap, ShieldCheck, Flame, Cpu, Database, AlertCircle, TrendingUp } from 'lucide-react';

interface MetricsDashboardProps {
  agent: Agent;
}

export const MetricsDashboard: React.FC<MetricsDashboardProps> = ({ agent }) => {
  const [loadMode, setLoadMode] = useState<'idle' | 'normal' | 'spike' | 'stress'>('normal');
  const [metrics, setMetrics] = useState<MetricPoint[]>([]);
  const [currentCpu, setCurrentCpu] = useState(25);
  const [currentMemory, setCurrentMemory] = useState(128);
  const [currentInstances, setCurrentInstances] = useState(agent.minInstances || 1);
  const [currentLatency, setCurrentLatency] = useState(85);
  const [currentRequests, setCurrentRequests] = useState(24);

  // Generate initial historical metrics
  useEffect(() => {
    const points: MetricPoint[] = [];
    const baseInstances = agent.minInstances || 1;
    for (let i = 15; i >= 0; i--) {
      const time = new Date(Date.now() - i * 4000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      points.push({
        time,
        requests: 10 + Math.floor(Math.random() * 15),
        cpu: 15 + Math.floor(Math.random() * 20),
        memory: 110 + Math.floor(Math.random() * 30),
        instances: baseInstances,
        latency: 70 + Math.floor(Math.random() * 30),
      });
    }
    setMetrics(points);
    setCurrentInstances(baseInstances);
  }, [agent]);

  // Handle dynamic metrics simulation loop
  useEffect(() => {
    const interval = setInterval(() => {
      let targetRequests = 15;
      let targetCpu = 20;
      let targetMemory = 120;
      let targetLatency = 75;

      switch (loadMode) {
        case 'idle':
          targetRequests = 1 + Math.floor(Math.random() * 4);
          targetCpu = 3 + Math.floor(Math.random() * 5);
          targetMemory = 85 + Math.floor(Math.random() * 10);
          targetLatency = 45 + Math.floor(Math.random() * 15);
          break;
        case 'normal':
          targetRequests = 18 + Math.floor(Math.random() * 12);
          targetCpu = 22 + Math.floor(Math.random() * 15);
          targetMemory = 130 + Math.floor(Math.random() * 25);
          targetLatency = 78 + Math.floor(Math.random() * 22);
          break;
        case 'spike':
          // Extreme requests (e.g. 240 reqs/sec)
          targetRequests = 180 + Math.floor(Math.random() * 80);
          targetCpu = 82 + Math.floor(Math.random() * 15);
          targetMemory = 320 + Math.floor(Math.random() * 80);
          targetLatency = 190 + Math.floor(Math.random() * 90);
          break;
        case 'stress':
          targetRequests = 45 + Math.floor(Math.random() * 20);
          targetCpu = 45 + Math.floor(Math.random() * 15);
          // Exploding RAM allocation (to trigger Out of Memory / memory leak warning)
          targetMemory = 420 + Math.floor(Math.random() * 50);
          targetLatency = 130 + Math.floor(Math.random() * 50);
          break;
      }

      // Smooth step updates
      setCurrentRequests(prev => Math.floor(prev + (targetRequests - prev) * 0.4));
      setCurrentCpu(prev => Math.floor(prev + (targetCpu - prev) * 0.4));
      setCurrentMemory(prev => Math.floor(prev + (targetMemory - prev) * 0.3));
      setCurrentLatency(prev => Math.floor(prev + (targetLatency - prev) * 0.4));

      // Horizontal Autoscaling logic trigger simulation
      setCurrentInstances(prev => {
        const threshold = 100; // max capacity per pod is 50 requests/sec in our simulation rules
        const needed = Math.ceil(currentRequests / 45);
        const next = Math.max(agent.minInstances, Math.min(agent.maxInstances, needed));
        
        if (next > prev) {
          // Log or handle pod scaling trigger action
          return prev + 1;
        } else if (next < prev) {
          return prev - 1;
        }
        return prev;
      });

      // Update metrics array (FIFO 16 points limit)
      setMetrics(prev => {
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const updated = [...prev, {
          time,
          requests: currentRequests,
          cpu: currentCpu,
          memory: currentMemory,
          instances: currentInstances,
          latency: currentLatency,
        }];
        if (updated.length > 16) updated.shift();
        return updated;
      });

    }, 2000);

    return () => clearInterval(interval);
  }, [loadMode, currentRequests, currentCpu, currentMemory, currentInstances, currentLatency, agent]);

  const maxMemoryLimitNum = agent.memoryLimit.includes('Gi') 
    ? parseFloat(agent.memoryLimit) * 1024 
    : parseFloat(agent.memoryLimit);

  const ramPercentage = Math.min(100, Math.round((currentMemory / maxMemoryLimitNum) * 100));

  return (
    <div className="space-y-6">
      {/* Simulation Controllers */}
      <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-400" />
            Live Traffic Load Simulator
          </h3>
          <p className="text-xs text-zinc-400">Trigger high workloads, stress tests, or standard patterns to validate the auto-scaler.</p>
        </div>

        {/* Load Control Buttons */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setLoadMode('idle')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
              loadMode === 'idle'
                ? 'bg-zinc-800 text-zinc-200 border-zinc-700'
                : 'bg-zinc-950/40 text-zinc-400 border-zinc-850 hover:bg-zinc-900'
            }`}
          >
            Idle (Scale Down)
          </button>
          <button
            onClick={() => setLoadMode('normal')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
              loadMode === 'normal'
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                : 'bg-zinc-950/40 text-zinc-400 border-zinc-850 hover:bg-zinc-900'
            }`}
          >
            Normal Production Load
          </button>
          <button
            onClick={() => setLoadMode('spike')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer flex items-center gap-1.5 ${
              loadMode === 'spike'
                ? 'bg-rose-500/10 text-rose-400 border-rose-500/20 animate-pulse'
                : 'bg-zinc-950/40 text-zinc-400 border-zinc-850 hover:bg-zinc-900'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            DDoS Traffic Spike
          </button>
          <button
            onClick={() => setLoadMode('stress')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer flex items-center gap-1.5 ${
              loadMode === 'stress'
                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                : 'bg-zinc-950/40 text-zinc-400 border-zinc-850 hover:bg-zinc-900'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            RAM Stress Test
          </button>
        </div>
      </div>

      {/* Grid Status Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Requests Tracker */}
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-xl">
          <span className="text-xs text-zinc-400 font-mono">REQUESTS / SEC</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-bold text-zinc-100 font-mono">{currentRequests} <span className="text-xs text-zinc-500">reqs/s</span></span>
            <span className={`text-xs px-2 py-0.5 rounded font-mono ${
              loadMode === 'spike' ? 'bg-rose-500/10 text-rose-400' : 'bg-zinc-800 text-zinc-400'
            }`}>
              {loadMode.toUpperCase()}
            </span>
          </div>
          <div className="w-full bg-zinc-950 h-1.5 rounded-full mt-3 overflow-hidden">
            <div 
              className={`h-full transition-all duration-1000 ${loadMode === 'spike' ? 'bg-rose-500' : 'bg-indigo-500'}`}
              style={{ width: `${Math.min(100, (currentRequests / 300) * 100)}%` }}
            />
          </div>
        </div>

        {/* Replica Pod Autoscaler */}
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-xl">
          <span className="text-xs text-zinc-400 font-mono">AUTOSCALING REPLICAS</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-bold text-zinc-100 font-mono">
              {currentInstances} <span className="text-xs text-zinc-500">Pods Running</span>
            </span>
            <span className="text-xs text-zinc-400 font-mono">
              Limit: {agent.maxInstances}
            </span>
          </div>
          <div className="flex gap-1 mt-3.5">
            {Array.from({ length: agent.maxInstances }).map((_, idx) => (
              <span 
                key={idx}
                className={`flex-grow h-1.5 rounded-sm transition-colors duration-500 ${
                  idx < currentInstances
                    ? 'bg-teal-400'
                    : 'bg-zinc-800'
                }`}
              />
            ))}
          </div>
        </div>

        {/* CPU Util */}
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-xl">
          <span className="text-xs text-zinc-400 font-mono">CONTAINER CPU LOAD</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-bold text-zinc-100 font-mono">{currentCpu}%</span>
            <Cpu className="w-4 h-4 text-zinc-500" />
          </div>
          <div className="w-full bg-zinc-950 h-1.5 rounded-full mt-3 overflow-hidden">
            <div 
              className={`h-full transition-all duration-500 ${currentCpu > 80 ? 'bg-rose-500' : currentCpu > 50 ? 'bg-amber-500' : 'bg-emerald-400'}`}
              style={{ width: `${currentCpu}%` }}
            />
          </div>
        </div>

        {/* RAM footprint */}
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-xl">
          <span className="text-xs text-zinc-400 font-mono">MEMORY CONSUMPTION</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-bold text-zinc-100 font-mono">
              {currentMemory} <span className="text-xs text-zinc-500">MiB</span>
            </span>
            <span className="text-xs text-zinc-500 font-mono">({ramPercentage}%)</span>
          </div>
          <div className="w-full bg-zinc-950 h-1.5 rounded-full mt-3 overflow-hidden">
            <div 
              className={`h-full transition-all duration-500 ${ramPercentage > 85 ? 'bg-rose-500 animate-pulse' : ramPercentage > 60 ? 'bg-amber-500' : 'bg-emerald-400'}`}
              style={{ width: `${ramPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* SRE DevOps Alerting panel under memory leaks or spikes */}
      {(loadMode === 'spike' || loadMode === 'stress') && (
        <div className={`p-4 rounded-xl border flex items-start gap-3 animate-fade-in ${
          loadMode === 'spike' 
            ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' 
            : 'bg-amber-500/10 border-amber-500/20 text-amber-300'
        }`}>
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-sm">
              {loadMode === 'spike' ? '🚨 Google Cloud Run Auto-scaling Triggered' : '⚠️ Memory Threshold Alert'}
            </h4>
            <p className="text-xs mt-1 leading-relaxed text-zinc-300">
              {loadMode === 'spike' 
                ? `System detected sudden traffic spike (${currentRequests} req/s). Horizontal Pod Autoscaler scaling microservice "${agent.name}" replicas from ${agent.minInstances} to ${currentInstances} to preserve low latency.`
                : `Memory usage of agent reached ${ramPercentage}% of the ${agent.memoryLimit} container limit. SRE Alert fired: roles/monitoring.alertManager triggered.`
              }
            </p>
          </div>
        </div>
      )}

      {/* Recharts Area Chart for Telemetry */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h4 className="text-sm font-semibold text-zinc-100">Performance Telemetry Stream</h4>
            <p className="text-xs text-zinc-400">Real-time metrics charting requests load vs container scale replicas.</p>
          </div>
          <div className="flex gap-4 text-xs font-mono">
            <span className="flex items-center gap-1.5 text-indigo-400">
              <span className="w-2 h-2 rounded-full bg-indigo-500" /> Requests / Sec
            </span>
            <span className="flex items-center gap-1.5 text-teal-400">
              <span className="w-2 h-2 rounded-full bg-teal-400" /> Latency (ms)
            </span>
          </div>
        </div>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={metrics} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRequests" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorLatency" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.5} />
              <XAxis dataKey="time" stroke="#4b5563" fontSize={10} tickLine={false} />
              <YAxis stroke="#4b5563" fontSize={10} tickLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px' }}
                labelStyle={{ color: '#a1a1aa', fontSize: '11px', fontFamily: 'monospace' }}
                itemStyle={{ fontSize: '12px', fontFamily: 'monospace' }}
              />
              <Area type="monotone" dataKey="requests" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorRequests)" name="Requests/sec" />
              <Area type="monotone" dataKey="latency" stroke="#2dd4bf" strokeWidth={2} fillOpacity={1} fill="url(#colorLatency)" name="Latency (ms)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
