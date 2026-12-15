import { useState, useEffect } from 'react';
import { Agent } from './types';
import { AgentCard } from './components/AgentCard';
import { DeploymentConsole } from './components/DeploymentConsole';
import { ChatClient } from './components/ChatClient';
import { MetricsDashboard } from './components/MetricsDashboard';
import { CreateAgentModal } from './components/CreateAgentModal';
import { 
  Plus, 
  Terminal, 
  MessageSquare, 
  Activity, 
  BookOpen, 
  Cloud, 
  Cpu, 
  ShieldCheck, 
  RotateCcw,
  Sparkles,
  ExternalLink,
  ChevronRight,
  HelpCircle,
  CpuIcon
} from 'lucide-react';

export default function App() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [activeTab, setActiveTab] = useState<'configs' | 'chat' | 'telemetry' | 'docs'>('configs');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [globalError, setGlobalError] = useState<string | null>(null);

  // Load all agents from backend on mount
  const fetchAgents = async () => {
    try {
      const res = await fetch('/api/agents');
      if (!res.ok) throw new Error('Failed to retrieve agents from central database.');
      const data = await res.json();
      setAgents(data);
      
      // Select the first deployed agent by default
      if (data.length > 0) {
        const deployed = data.find((a: Agent) => a.status === 'deployed') || data[0];
        setSelectedAgent(deployed);
      }
    } catch (err: any) {
      console.error(err);
      setGlobalError('Could not connect to full-stack container services. Retrying...');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, []);

  const handleCreateAgent = async (agentData: Partial<Agent>) => {
    try {
      const res = await fetch('/api/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(agentData)
      });
      if (!res.ok) throw new Error('Failed to assemble configurations.');
      const newAgent = await res.json();
      setAgents(prev => [...prev, newAgent]);
      setSelectedAgent(newAgent);
      setIsCreateModalOpen(false);
      setActiveTab('configs');
    } catch (err: any) {
      alert(err.message || 'Error creating agent configurations');
    }
  };

  const handleTriggerDeploy = async (id: string) => {
    try {
      // Update local state temporarily to 'building'
      setAgents(prev => prev.map(a => a.id === id ? { ...a, status: 'building' } : a));
      if (selectedAgent?.id === id) {
        setSelectedAgent(prev => prev ? { ...prev, status: 'building' } : null);
      }

      const res = await fetch(`/api/agents/${id}/deploy`, { method: 'POST' });
      if (!res.ok) throw new Error('Deployment trigger failed.');
      
      // Poll periodically to catch 'deployed' update
      const poll = setInterval(async () => {
        const r = await fetch('/api/agents');
        const list: Agent[] = await r.json();
        const updated = list.find(a => a.id === id);
        if (updated) {
          setAgents(list);
          if (selectedAgent?.id === id) {
            setSelectedAgent(updated);
          }
          if (updated.status === 'deployed') {
            clearInterval(poll);
          }
        }
      }, 2000);

    } catch (err: any) {
      alert(err.message || 'Error deploying agent.');
    }
  };

  const handleDeleteAgent = async (id: string) => {
    try {
      const res = await fetch(`/api/agents/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Could not delete agent.');
      
      setAgents(prev => prev.filter(a => a.id !== id));
      if (selectedAgent?.id === id) {
        setSelectedAgent(null);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleResetDeployments = async () => {
    try {
      const res = await fetch('/api/agents/reset', { method: 'POST' });
      if (!res.ok) throw new Error('Could not restore default environment.');
      const data = await res.json();
      setAgents(data.agents);
      const agri = data.agents.find((a: Agent) => a.id === 'agri-advisor') || data.agents[0];
      setSelectedAgent(agri);
      alert('Default Agent microservices successfully redeployed!');
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-black text-zinc-100 flex flex-col font-sans selection:bg-indigo-600/30 selection:text-white" id="main-app">
      {/* Top Header Banner */}
      <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur sticky top-0 z-40 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
            <Cloud className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-md font-bold text-zinc-100 tracking-tight">Cloud Agent Hub</h1>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                ACTIVE
              </span>
            </div>
            <p className="text-xs text-zinc-400">Deploy, orchestrate, and evaluate secure AI agent microservices on Google Cloud.</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Quick Stats */}
          <div className="hidden md:flex items-center gap-4 text-xs font-mono text-zinc-400 bg-zinc-900 px-4 py-2 rounded-xl border border-zinc-800">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>Deployed: <strong>{agents.filter(a => a.status === 'deployed').length}</strong></span>
            </div>
            <div className="w-px h-3 bg-zinc-800" />
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>Idle Configs: <strong>{agents.filter(a => a.status === 'idle').length}</strong></span>
            </div>
          </div>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-950/40 transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Agent
          </button>
        </div>
      </header>

      {/* Main Content Dashboard */}
      <main className="flex-grow max-w-7xl w-full mx-auto p-6 space-y-8">
        
        {/* API Key Banner Prompt */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex gap-3 items-start">
            <div className="p-2 bg-indigo-500/10 rounded-lg border border-indigo-500/20 text-indigo-400 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-100">Unlock Live Server-Side Gemini Intelligence</h3>
              <p className="text-xs text-zinc-300 leading-relaxed mt-1">
                To run the agents with real live Gemini reasoning and Google Search Grounding, enter your <code className="font-mono bg-zinc-950 px-1.5 py-0.5 rounded text-indigo-300">GEMINI_API_KEY</code> in the <strong>Secrets Settings</strong> panel of the AI Studio UI. If not set, the client automatically defaults to high-fidelity simulated companion mode.
              </p>
            </div>
          </div>
          <button 
            onClick={handleResetDeployments}
            className="px-3.5 py-2 shrink-0 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium font-sans rounded-xl border border-zinc-700/60 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>
        </div>

        {/* Console Working Area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Column: AI Agent Grid */}
          <div className="lg:col-span-1 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-wider font-mono">Select Microservice Agent</h2>
              <span className="text-[10px] font-mono text-zinc-500">Count: {agents.length}</span>
            </div>

            {loading ? (
              <div className="space-y-4">
                {[1, 2].map(n => (
                  <div key={n} className="bg-zinc-900/60 border border-zinc-800/50 rounded-xl h-52 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-4 max-h-[750px] overflow-y-auto scrollbar-none pr-1">
                {agents.map((agent) => (
                  <div 
                    key={agent.id}
                    onClick={() => setSelectedAgent(agent)}
                    className={`transition-all duration-200 text-left rounded-xl overflow-hidden cursor-pointer ${
                      selectedAgent?.id === agent.id 
                        ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-black scale-[0.99]' 
                        : 'opacity-90 hover:opacity-100'
                    }`}
                  >
                    <AgentCard
                      agent={agent}
                      onDeploy={handleTriggerDeploy}
                      onChat={(a) => {
                        setSelectedAgent(a);
                        setActiveTab('chat');
                      }}
                      onViewConfig={(a) => {
                        setSelectedAgent(a);
                        setActiveTab('configs');
                      }}
                      onLoadTest={(a) => {
                        setSelectedAgent(a);
                        setActiveTab('telemetry');
                      }}
                      onDelete={handleDeleteAgent}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Execution Panels */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* selected agent details */}
            {selectedAgent ? (
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                    {selectedAgent.name}
                    <span className="text-xs font-mono font-normal text-zinc-400">({selectedAgent.model})</span>
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">{selectedAgent.role}</p>
                </div>

                {/* Tab Navigation buttons */}
                <div className="flex bg-zinc-950 p-1.5 rounded-xl border border-zinc-850 self-start md:self-auto overflow-x-auto">
                  <button
                    onClick={() => setActiveTab('configs')}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      activeTab === 'configs' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    Configs
                  </button>
                  <button
                    onClick={() => setActiveTab('chat')}
                    disabled={selectedAgent.status !== 'deployed'}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      selectedAgent.status !== 'deployed' ? 'opacity-40 cursor-not-allowed' : ''
                    } ${
                      activeTab === 'chat' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Chat Console
                  </button>
                  <button
                    onClick={() => setActiveTab('telemetry')}
                    disabled={selectedAgent.status !== 'deployed'}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      selectedAgent.status !== 'deployed' ? 'opacity-40 cursor-not-allowed' : ''
                    } ${
                      activeTab === 'telemetry' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Activity className="w-3.5 h-3.5" />
                    Telemetry HPA
                  </button>
                  <button
                    onClick={() => setActiveTab('docs')}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      activeTab === 'docs' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Docs
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-10 text-center text-zinc-400 flex flex-col items-center justify-center">
                <Cloud className="w-10 h-10 text-zinc-600 mb-2" />
                <p>No agent microservice configurations found. Please create one to initiate orchestration.</p>
              </div>
            )}

            {/* Selected Tab content display */}
            {selectedAgent && (
              <div className="animate-fade-in">
                {activeTab === 'configs' && (
                  <DeploymentConsole agent={selectedAgent} onDeployTriggered={handleTriggerDeploy} />
                )}
                
                {activeTab === 'chat' && (
                  <ChatClient agent={selectedAgent} />
                )}

                {activeTab === 'telemetry' && (
                  <MetricsDashboard agent={selectedAgent} />
                )}

                {activeTab === 'docs' && (
                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-6 text-zinc-300">
                    <div className="border-b border-zinc-800 pb-4">
                      <h3 className="text-lg font-bold text-zinc-100 flex items-center gap-2">
                        <BookOpen className="w-5 h-5 text-indigo-400" />
                        Developer & DevOps Guide: Deploying AI Agents on GCP
                      </h3>
                      <p className="text-xs text-zinc-400">Reference architecture, security guidelines, and container management instructions.</p>
                    </div>

                    {/* Section 1 */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider font-mono">1. Architecture Overview</h4>
                      <p className="text-sm leading-relaxed">
                        Each AI agent is packaged as a serverless container microservice utilizing **Google Cloud Run**. The container is configured with a custom Node.js/TypeScript backend that securely connects to the Gemini API using the modern `@google/genai` SDK.
                      </p>
                    </div>

                    {/* Section 2 */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider font-mono">2. CI/CD Orchestration with Google Cloud Build</h4>
                      <p className="text-sm leading-relaxed">
                        When you trigger a deployment, Google Cloud Build automates the container build. You can copy the generated <code className="text-zinc-200 bg-zinc-950 font-mono px-1.5 py-0.5 rounded text-xs">cloud-build.yaml</code> directly into your repository. The pipeline:
                      </p>
                      <ul className="list-disc pl-5 text-xs space-y-1.5 text-zinc-300 font-mono">
                        <li>Validates codebase integrity and runs security/dependency scans.</li>
                        <li>Builds OCI-compliant container image from the local Dockerfile.</li>
                        <li>Pushes the artifact safely to **Google Artifact Registry** (us-central1).</li>
                        <li>Deploys to **Cloud Run** mapping service accounts and Secret Manager API keys.</li>
                      </ul>
                    </div>

                    {/* Section 3 */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider font-mono">3. Security, Secret Management & IAM Permissions</h4>
                      <p className="text-sm leading-relaxed">
                        To maintain strict corporate compliance, **do not hardcode API Keys**. Utilize **Google Secret Manager** instead.
                      </p>
                      <p className="text-xs leading-relaxed text-zinc-400">
                        The Cloud Run instance must be bound to a restricted Service Account with the following IAM roles:
                      </p>
                      <ul className="list-disc pl-5 text-xs space-y-1.5 text-zinc-400 font-mono">
                        <li><strong className="text-zinc-200">roles/secretmanager.secretAccessor</strong> (To read API keys from Secret Manager at container runtime)</li>
                        <li><strong className="text-zinc-200">roles/run.serviceAgent</strong> (Cloud Run runtime agent role)</li>
                      </ul>
                    </div>

                    {/* Section 4 */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider font-mono">4. Horizontal Pod Auto-scaling (HPA)</h4>
                      <p className="text-sm leading-relaxed">
                        Configure <code className="text-zinc-200 bg-zinc-950 font-mono px-1.5 py-0.5 rounded text-xs">minScale</code> and <code className="text-zinc-200 bg-zinc-950 font-mono px-1.5 py-0.5 rounded text-xs">maxScale</code> annotation boundaries. Under high traffic load spikes, Google Cloud Run automatically scales up instance pods horizontally to manage requests with sub-100ms response latencies, and scales down to zero when idle to minimize GCP hosting expenses.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

        </div>
      </main>

      {/* Footer Branding and info */}
      <footer className="mt-12 border-t border-zinc-800 bg-zinc-950/40 p-6 text-center text-xs text-zinc-500 font-mono flex flex-col md:flex-row items-center justify-between gap-4 max-w-7xl w-full mx-auto">
        <div className="flex items-center gap-1.5 text-zinc-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Secured with HTTPS SSL and IAM Role bindings. Hosted on Google Cloud.</span>
        </div>
        <div>
          <span>© 2026 Cloud Agent Hub • Console v1.2.0</span>
        </div>
      </footer>

      {/* Modals */}
      {isCreateModalOpen && (
        <CreateAgentModal
          onClose={() => setIsCreateModalOpen(false)}
          onSave={handleCreateAgent}
        />
      )}
    </div>
  );
}
