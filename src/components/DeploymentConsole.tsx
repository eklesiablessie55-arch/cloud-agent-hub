import React, { useState, useEffect, useRef } from 'react';
import { Agent, SimulationLog } from '../types';
import { generateDockerfile, generateCloudRunYaml, generateCloudBuildYaml, generateSecretCommands } from '../utils';
import { Code, Server, GitBranch, Key, Play, Terminal, CheckCircle2, AlertTriangle, Copy, Check } from 'lucide-react';

interface DeploymentConsoleProps {
  agent: Agent;
  onDeployTriggered: (id: string) => void;
}

export const DeploymentConsole: React.FC<DeploymentConsoleProps> = ({ agent, onDeployTriggered }) => {
  const [activeTab, setActiveTab] = useState<'dockerfile' | 'cloudrun' | 'cloudbuild' | 'secrets'>('dockerfile');
  const [copied, setCopied] = useState(false);
  const [logs, setLogs] = useState<SimulationLog[]>([]);
  const [isDeploying, setIsDeploying] = useState(false);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  const dockerfile = generateDockerfile(agent);
  const cloudrunYaml = generateCloudRunYaml(agent);
  const cloudbuildYaml = generateCloudBuildYaml(agent);
  const secretCommands = generateSecretCommands(agent);

  const getContent = () => {
    switch (activeTab) {
      case 'dockerfile': return dockerfile;
      case 'cloudrun': return cloudrunYaml;
      case 'cloudbuild': return cloudbuildYaml;
      case 'secrets': return secretCommands;
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(getContent());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Poll for logs when agent is building
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (agent.status === 'building' || isDeploying) {
      const fetchLogs = async () => {
        try {
          const res = await fetch(`/api/agents/${agent.id}/logs`);
          const data = await res.json();
          setLogs(data);
          
          const hasSuccess = data.some((l: SimulationLog) => l.message.includes('Deployment Successful'));
          if (hasSuccess) {
            setIsDeploying(false);
          }
        } catch (err) {
          console.error('Error fetching logs:', err);
        }
      };

      fetchLogs();
      interval = setInterval(fetchLogs, 1000);
    } else {
      setLogs([]);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [agent.status, agent.id, isDeploying]);

  // Scroll to bottom of terminal
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const handleStartDeploy = () => {
    setIsDeploying(true);
    onDeployTriggered(agent.id);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Config File Code Panel */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden flex flex-col h-[600px]">
        {/* Tabs */}
        <div className="flex border-b border-zinc-800 bg-zinc-950/80 p-2 gap-1 overflow-x-auto">
          <button
            onClick={() => setActiveTab('dockerfile')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium font-mono transition-colors cursor-pointer ${
              activeTab === 'dockerfile' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
            }`}
          >
            <Code className="w-3.5 h-3.5" />
            Dockerfile
          </button>
          <button
            onClick={() => setActiveTab('cloudrun')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium font-mono transition-colors cursor-pointer ${
              activeTab === 'cloudrun' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            cloud-run.yaml
          </button>
          <button
            onClick={() => setActiveTab('cloudbuild')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium font-mono transition-colors cursor-pointer ${
              activeTab === 'cloudbuild' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            cloud-build.yaml
          </button>
          <button
            onClick={() => setActiveTab('secrets')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium font-mono transition-colors cursor-pointer ${
              activeTab === 'secrets' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            Secret Manager
          </button>
        </div>

        {/* Toolbar & Viewer */}
        <div className="flex-grow flex flex-col min-h-0 bg-zinc-950">
          <div className="flex justify-between items-center px-4 py-2 bg-zinc-900/30 border-b border-zinc-800 text-xs font-mono text-zinc-400">
            <span>
              {activeTab === 'dockerfile' && 'OCI-compliant Docker Image descriptor'}
              {activeTab === 'cloudrun' && 'Google Cloud Run Service specification'}
              {activeTab === 'cloudbuild' && 'CI/CD Cloud Build orchestration config'}
              {activeTab === 'secrets' && 'Google Secret Manager bootstrapping script'}
            </span>
            <button
              onClick={copyToClipboard}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-zinc-850 hover:bg-zinc-800 text-zinc-200 transition-colors border border-zinc-700/40 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="flex-grow overflow-y-auto p-4 font-mono text-xs text-zinc-300 leading-relaxed scrollbar-thin">
            <pre className="whitespace-pre">{getContent()}</pre>
          </div>
        </div>
      </div>

      {/* Deploy Simulation Log Console */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden flex flex-col h-[600px] justify-between">
        {/* Terminal Header */}
        <div className="flex justify-between items-center px-5 py-4 border-b border-zinc-800 bg-zinc-950/60">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
            </div>
            <span className="text-xs font-mono text-zinc-400 ml-2">Cloud Build Pipeline Console</span>
          </div>

          {agent.status !== 'deployed' && (
            <button
              onClick={handleStartDeploy}
              disabled={agent.status === 'building' || isDeploying}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-medium font-sans transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-amber-500/10 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-zinc-950" />
              Build & Deploy Agent
            </button>
          )}
        </div>

        {/* Terminal Body */}
        <div className="flex-grow bg-black p-5 font-mono text-xs leading-relaxed overflow-y-auto space-y-3 selection:bg-zinc-800 scrollbar-thin">
          {logs.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-zinc-500 space-y-2">
              <Terminal className="w-8 h-8 text-zinc-700" />
              <p>Terminal inactive. Click "Build & Deploy Agent" to initiate containerization, build, and Cloud Run deployment.</p>
              {agent.status === 'deployed' && (
                <p className="text-[11px] text-emerald-500/80">Agent is already active and running at its live URL.</p>
              )}
            </div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="flex items-start gap-2 animate-fade-in">
                <span className="text-zinc-600 select-none text-[10px] pt-0.5">
                  [{new Date(log.timestamp).toLocaleTimeString()}]
                </span>
                <span className={`
                  ${log.level === 'success' && 'text-emerald-400'}
                  ${log.level === 'warn' && 'text-amber-400'}
                  ${log.level === 'error' && 'text-rose-400'}
                  ${log.level === 'info' && 'text-zinc-300'}
                `}>
                  {log.level === 'success' && <CheckCircle2 className="inline w-3.5 h-3.5 mr-1.5 text-emerald-400" />}
                  {log.level === 'warn' && <AlertTriangle className="inline w-3.5 h-3.5 mr-1.5 text-amber-400" />}
                  {log.level === 'error' && <AlertTriangle className="inline w-3.5 h-3.5 mr-1.5 text-rose-400" />}
                  {log.message}
                </span>
              </div>
            ))
          )}
          <div ref={terminalEndRef} />
        </div>

        {/* Console Footing progress indicator */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-950/40 text-xs text-zinc-400 font-mono flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${agent.status === 'deployed' ? 'bg-emerald-400' : agent.status === 'building' ? 'bg-amber-400 animate-pulse' : 'bg-zinc-600'}`} />
            <span>Deployment Status: <strong className="text-zinc-200">{agent.status.toUpperCase()}</strong></span>
          </div>
          {agent.status === 'building' && (
            <span className="animate-pulse text-amber-400">Pipeline Executing: (Step {Math.min(4, Math.floor(logs.length / 3) + 1)}/4)</span>
          )}
        </div>
      </div>
    </div>
  );
};
