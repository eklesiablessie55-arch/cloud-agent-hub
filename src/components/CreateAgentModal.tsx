import React, { useState } from 'react';
import { Agent } from '../types';
import { X, HelpCircle, Key, Shield, Info } from 'lucide-react';

interface CreateAgentModalProps {
  onClose: () => void;
  onSave: (agentData: Partial<Agent>) => void;
}

export const CreateAgentModal: React.FC<CreateAgentModalProps> = ({ onClose, onSave }) => {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [model, setModel] = useState('gemini-3.5-flash');
  const [systemInstruction, setSystemInstruction] = useState('');
  const [temperature, setTemperature] = useState(0.5);
  const [searchGrounding, setSearchGrounding] = useState(false);
  const [cpuLimit, setCpuLimit] = useState('1.0');
  const [memoryLimit, setMemoryLimit] = useState('512Mi');
  const [minInstances, setMinInstances] = useState(0);
  const [maxInstances, setMaxInstances] = useState(5);
  const [port, setPort] = useState(8080);
  const [customSecrets, setCustomSecrets] = useState('GEMINI_API_KEY');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !role || !systemInstruction) return;

    onSave({
      name,
      role,
      model,
      systemInstruction,
      temperature,
      searchGrounding,
      cpuLimit,
      memoryLimit,
      minInstances,
      maxInstances,
      port,
      secrets: customSecrets.split(',').map(s => s.trim()).filter(Boolean),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in" id="modal-container">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-zinc-800 bg-zinc-950/40">
          <div>
            <h2 className="text-lg font-semibold text-zinc-100">Deploy New GCP AI Agent</h2>
            <p className="text-xs text-zinc-400">Specify system personas, cognitive settings, and Cloud Run scaling thresholds.</p>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Section 1: Persona Definition */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-indigo-400 uppercase tracking-wider font-mono">1. Persona & Core Cognition</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5 font-mono">Agent Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Legal Compliance Bot"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-zinc-700 focus:outline-none rounded-lg px-3 py-2 text-sm text-zinc-200"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5 font-mono">Role/Scope Tag</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Contract Risk & Liability Audits"
                  value={role}
                  onChange={e => setRole(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-zinc-700 focus:outline-none rounded-lg px-3 py-2 text-sm text-zinc-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5 font-mono">Foundation Model</label>
                <select
                  value={model}
                  onChange={e => setModel(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-zinc-700 focus:outline-none rounded-lg px-3 py-2 text-sm text-zinc-200"
                >
                  <option value="gemini-3.5-flash">Gemini 3.5 Flash (Recommended - Fastest)</option>
                  <option value="gemini-3.5-pro">Gemini 3.5 Pro (High Reasoning)</option>
                  <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5 font-mono">Temperature: {temperature}</label>
                <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.1"
                  value={temperature}
                  onChange={e => setTemperature(parseFloat(e.target.value))}
                  className="w-full accent-indigo-500 bg-zinc-850 h-1.5 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-zinc-500 font-mono mt-1">
                  <span>Deterministic (0.0)</span>
                  <span>Creative (1.0)</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5 font-mono">System Prompt / Instructions</label>
              <textarea
                required
                rows={4}
                placeholder="Instruct the agent on its core parameters, restrictions, writing style, and expected outcomes..."
                value={systemInstruction}
                onChange={e => setSystemInstruction(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-zinc-700 focus:outline-none rounded-lg px-3 py-2 text-sm text-zinc-200 font-sans"
              />
            </div>

            <div className="flex items-center gap-2 bg-zinc-950 p-3 rounded-lg border border-zinc-850">
              <input
                type="checkbox"
                id="searchGrounding"
                checked={searchGrounding}
                onChange={e => setSearchGrounding(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-zinc-900 border-zinc-800"
              />
              <div className="ml-1">
                <label htmlFor="searchGrounding" className="block text-xs font-semibold text-zinc-200 cursor-pointer flex items-center gap-1">
                  Google Search Grounding (RAG)
                </label>
                <span className="block text-[10px] text-zinc-400">Enables live search integration to fetch up-to-date facts during model execution.</span>
              </div>
            </div>
          </div>

          {/* Section 2: Infrastructure Configuration */}
          <div className="space-y-4 pt-4 border-t border-zinc-800">
            <h3 className="text-xs font-semibold text-teal-400 uppercase tracking-wider font-mono">2. GCP Infrastructure & Resource Limits</h3>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5 font-mono">CPU Allocation</label>
                <select
                  value={cpuLimit}
                  onChange={e => setCpuLimit(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-zinc-700 focus:outline-none rounded-lg px-3 py-1.5 text-xs text-zinc-200"
                >
                  <option value="1.0">1.0 vCPU</option>
                  <option value="2.0">2.0 vCPUs</option>
                  <option value="4.0">4.0 vCPUs</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5 font-mono">RAM Limit</label>
                <select
                  value={memoryLimit}
                  onChange={e => setMemoryLimit(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-zinc-700 focus:outline-none rounded-lg px-3 py-1.5 text-xs text-zinc-200"
                >
                  <option value="256Mi">256 MiB</option>
                  <option value="512Mi">512 MiB</option>
                  <option value="1Gi">1 GiB</option>
                  <option value="2Gi">2 GiB</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5 font-mono">Min Pods</label>
                <input
                  type="number"
                  min="0"
                  max="5"
                  value={minInstances}
                  onChange={e => setMinInstances(parseInt(e.target.value) || 0)}
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-zinc-700 focus:outline-none rounded-lg px-3 py-1.5 text-xs text-zinc-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5 font-mono">Max Pods</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={maxInstances}
                  onChange={e => setMaxInstances(parseInt(e.target.value) || 1)}
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-zinc-700 focus:outline-none rounded-lg px-3 py-1.5 text-xs text-zinc-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5 font-mono">Container Port</label>
                <input
                  type="number"
                  required
                  value={port}
                  onChange={e => setPort(parseInt(e.target.value) || 8080)}
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-zinc-700 focus:outline-none rounded-lg px-3 py-2 text-sm text-zinc-200 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5 font-mono">Required Secret Keys (Comma Separated)</label>
                <input
                  type="text"
                  placeholder="GEMINI_API_KEY, DATABASE_URL"
                  value={customSecrets}
                  onChange={e => setCustomSecrets(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-zinc-700 focus:outline-none rounded-lg px-3 py-2 text-sm text-zinc-200 font-mono"
                />
              </div>
            </div>

            <div className="flex gap-2 p-3 rounded-lg bg-zinc-950 text-xs text-zinc-400 border border-zinc-850">
              <Info className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              <p>
                By default, this configuration prepares a ready-to-run container file mapping. During simulation or real deployment, Google Cloud Build compiles the OCI package and triggers standard HTTPS deployment to Cloud Run.
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-zinc-300 hover:text-zinc-100 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-zinc-950 bg-indigo-400 hover:bg-indigo-300 rounded-lg shadow-lg shadow-indigo-500/10 transition-colors cursor-pointer"
            >
              Assemble Configurations
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
