import React from 'react';
import { Agent } from '../types';
import { Cpu, Database, Settings, Terminal, MessageSquare, Play, RefreshCw, Trash2, Globe, Shield } from 'lucide-react';

interface AgentCardProps {
  agent: Agent;
  onDeploy: (id: string) => void;
  onChat: (agent: Agent) => void;
  onViewConfig: (agent: Agent) => void;
  onLoadTest: (agent: Agent) => void;
  onDelete: (id: string) => void;
}

export const AgentCard: React.FC<AgentCardProps> = ({
  agent,
  onDeploy,
  onChat,
  onViewConfig,
  onLoadTest,
  onDelete,
}) => {
  const isAgri = agent.id === 'agri-advisor';
  const isInfra = agent.id === 'infra-monitor';

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden hover:border-zinc-700 transition-all duration-200 flex flex-col justify-between h-full">
      {/* Card Header */}
      <div className="p-5 border-b border-zinc-800/60">
        <div className="flex items-start justify-between">
          <div>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium mb-3 ${
              agent.status === 'deployed' 
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                : agent.status === 'building'
                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse'
                : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${
                agent.status === 'deployed' ? 'bg-emerald-400' : agent.status === 'building' ? 'bg-amber-400' : 'bg-zinc-500'
              }`} />
              {agent.status.toUpperCase()}
            </span>
            <h3 className="text-lg font-semibold text-zinc-100 tracking-tight">{agent.name}</h3>
            <p className="text-xs text-zinc-400 font-mono mt-0.5">{agent.role}</p>
          </div>
          
          <button 
            onClick={() => onDelete(agent.id)}
            disabled={isAgri || isInfra}
            className={`p-2 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-zinc-800 transition-colors ${
              (isAgri || isInfra) ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'
            }`}
            title={isAgri || isInfra ? "System Agent templates cannot be deleted" : "Delete Agent"}
          >
            <Trash2 className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>

      {/* Card Body Specs */}
      <div className="p-5 space-y-4 flex-grow">
        <p className="text-sm text-zinc-300 line-clamp-2 italic font-sans">
          "{agent.systemInstruction}"
        </p>

        {/* Cloud Config Grid */}
        <div className="grid grid-cols-2 gap-3 text-xs font-mono bg-zinc-950 p-3 rounded-lg border border-zinc-800/40">
          <div className="flex items-center gap-1.5 text-zinc-400">
            <Cpu className="w-3.5 h-3.5 text-zinc-500" />
            <span>CPU Limit: <strong className="text-zinc-200">{agent.cpuLimit}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-zinc-400">
            <Database className="w-3.5 h-3.5 text-zinc-500" />
            <span>RAM: <strong className="text-zinc-200">{agent.memoryLimit}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-zinc-400">
            <Settings className="w-3.5 h-3.5 text-zinc-500" />
            <span>Pods: <strong className="text-zinc-200">{agent.minInstances}-{agent.maxInstances}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-zinc-400">
            <Terminal className="w-3.5 h-3.5 text-zinc-500" />
            <span>Port: <strong className="text-zinc-200">{agent.port}</strong></span>
          </div>
        </div>

        {/* Capabilities Tag Bar */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
            MODEL: {agent.model.toUpperCase()}
          </span>
          {agent.searchGrounding && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-teal-500/10 text-teal-300 border border-teal-500/20">
              <Globe className="w-2.5 h-2.5" /> SEARCH GROUNDING
            </span>
          )}
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-800 text-zinc-300 border border-zinc-700">
            <Shield className="w-2.5 h-2.5" /> HTTPS (SSL)
          </span>
        </div>
      </div>

      {/* Card Footer Actions */}
      <div className="p-5 border-t border-zinc-800/60 bg-zinc-950/40 grid grid-cols-2 gap-2">
        <button
          onClick={() => onViewConfig(agent)}
          className="px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium transition-colors flex items-center justify-center gap-1.5 border border-zinc-700/50 cursor-pointer"
        >
          <Terminal className="w-3.5 h-3.5" />
          Configs
        </button>

        {agent.status === 'deployed' ? (
          <button
            onClick={() => onLoadTest(agent)}
            className="px-3 py-2 rounded-lg bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20 text-xs font-medium transition-all flex items-center justify-center gap-1.5 border border-indigo-500/30 cursor-pointer"
          >
            <Cpu className="w-3.5 h-3.5" />
            Load Test
          </button>
        ) : (
          <button
            onClick={() => onDeploy(agent.id)}
            disabled={agent.status === 'building'}
            className="px-3 py-2 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 text-xs font-medium transition-all flex items-center justify-center gap-1.5 border border-amber-500/30 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {agent.status === 'building' ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Building...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                GCP Deploy
              </>
            )}
          </button>
        )}

        <button
          onClick={() => onChat(agent)}
          disabled={agent.status !== 'deployed'}
          className={`col-span-2 px-4 py-2.5 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-2 border ${
            agent.status === 'deployed'
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-900/20 cursor-pointer'
              : 'bg-zinc-900 text-zinc-600 border-zinc-800 cursor-not-allowed'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          {agent.status === 'deployed' ? 'Open Interactive Chat Client' : 'Deploy to Enable Interactive Chat'}
        </button>
      </div>
    </div>
  );
};
