import React, { useState, useEffect, useRef } from 'react';
import { Agent, ChatMessage } from '../types';
import { Send, Loader2, Globe, Shield, RefreshCw, AlertCircle, Sparkles, AlertTriangle } from 'lucide-react';

interface ChatClientProps {
  agent: Agent;
}

export const ChatClient: React.FC<ChatClientProps> = ({ agent }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Initialize messages with an agent greeting
  useEffect(() => {
    setMessages([
      {
        id: 'greet',
        sender: 'system',
        text: `Secure HTTPS Session established with Agent Microservice [${agent.name}]. Deployed to us-central1 (GCP Cloud Run). Ready to process instructions.`,
        timestamp: new Date().toISOString()
      },
      {
        id: 'welcome',
        sender: 'agent',
        text: `Hello, Operator! I am running live on Google Cloud. As a ${agent.role}, I am configured with:
        
- **Model:** ${agent.model}
- **Temperature:** ${agent.temperature}
- **Autoscaling:** ${agent.minInstances}-${agent.maxInstances} instances
- **Google Search Grounding:** ${agent.searchGrounding ? 'Enabled' : 'Disabled'}

How can I help you complete tasks or evaluate diagnostics today?`,
        timestamp: new Date().toISOString()
      }
    ]);
    setError(null);
  }, [agent]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: input,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/agents/${agent.id}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg.text,
          history: messages.filter(m => m.sender !== 'system')
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to exchange payload with agent endpoint.');
      }

      const reply: ChatMessage = await res.json();
      setMessages(prev => [...prev, reply]);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'The secure agent microservice did not respond.');
      setMessages(prev => [...prev, {
        id: `err-${Date.now()}`,
        sender: 'system',
        text: `⚠️ Payload transmission failed: ${err.message || 'Endpoint unreachable.'}`,
        timestamp: new Date().toISOString()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        id: 'greet',
        sender: 'system',
        text: `Chat buffer flushed. Secure HTTPS connection active.`,
        timestamp: new Date().toISOString()
      }
    ]);
    setError(null);
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden flex flex-col h-[600px] shadow-lg">
      {/* Active Agent Info Header */}
      <div className="px-5 py-4 border-b border-zinc-800 bg-zinc-950/80 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-9 h-9 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center font-mono font-bold text-indigo-400">
              {agent.name.substring(0, 2).toUpperCase()}
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-zinc-900 rounded-full" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-semibold text-zinc-100">{agent.name}</h3>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 flex items-center gap-0.5">
                <Shield className="w-2.5 h-2.5" /> Deployed
              </span>
            </div>
            <p className="text-xs text-zinc-400 font-mono truncate max-w-[320px] md:max-w-md">{agent.role}</p>
          </div>
        </div>

        <button 
          onClick={clearChat}
          className="text-xs text-zinc-400 hover:text-zinc-200 bg-zinc-850 px-2.5 py-1.5 rounded-lg border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer"
        >
          Clear Logs
        </button>
      </div>

      {/* Messages List Area */}
      <div className="flex-grow overflow-y-auto p-5 bg-zinc-950/40 space-y-4 scrollbar-thin">
        {messages.map((msg) => (
          <div 
            key={msg.id}
            className={`flex ${
              msg.sender === 'user' 
                ? 'justify-end' 
                : msg.sender === 'system' 
                ? 'justify-center' 
                : 'justify-start'
            }`}
          >
            {/* System Notification */}
            {msg.sender === 'system' ? (
              <div className="bg-zinc-900/60 border border-zinc-800 text-zinc-400 text-[11px] font-mono px-4 py-2 rounded-lg max-w-xl text-center shadow-inner">
                {msg.text}
              </div>
            ) : (
              /* User / Agent Chat Bubble */
              <div className={`flex flex-col max-w-xl ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                <div className={`px-4 py-3 rounded-xl text-sm leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-indigo-600 text-white rounded-br-none shadow-md shadow-indigo-950/30'
                    : 'bg-zinc-800 text-zinc-200 rounded-bl-none border border-zinc-700/50'
                }`}>
                  <div className="whitespace-pre-line font-sans prose prose-invert max-w-none text-zinc-200">
                    {msg.text}
                  </div>
                </div>

                {/* Grounding Citations */}
                {msg.groundingSources && msg.groundingSources.length > 0 && (
                  <div className="mt-2 bg-zinc-900/90 border border-zinc-800 rounded-lg p-2 max-w-lg space-y-1">
                    <div className="flex items-center gap-1 text-[10px] text-zinc-400 font-semibold font-mono">
                      <Globe className="w-3 h-3 text-teal-400" />
                      GOOGLE SEARCH GROUNDING CITATIONS:
                    </div>
                    <div className="space-y-1">
                      {msg.groundingSources.map((source, idx) => (
                        <a 
                          key={idx}
                          href={source.uri} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="block text-[10px] text-teal-300 hover:text-teal-200 hover:underline truncate font-mono"
                        >
                          [{idx + 1}] {source.title}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Timestamp */}
                <span className="text-[10px] text-zinc-500 font-mono mt-1 px-1">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2.5 bg-zinc-800 text-zinc-300 border border-zinc-700/50 px-4 py-3 rounded-xl rounded-bl-none text-sm">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
              <span className="font-mono text-xs">Evaluating cognition pipeline...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3.5 bg-rose-500/10 border border-rose-500/20 rounded-lg flex items-start gap-2 max-w-xl text-xs text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-semibold">Microservice Response Failure</strong>
              {error}
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Input Form Footer */}
      <form onSubmit={handleSendMessage} className="p-4 bg-zinc-950/80 border-t border-zinc-800 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={`Instruct ${agent.name}...`}
          disabled={isLoading}
          className="flex-grow bg-zinc-900 border border-zinc-800 focus:border-zinc-700 focus:outline-none rounded-lg px-4 py-2.5 text-sm text-zinc-200 placeholder-zinc-500"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          Transmit
        </button>
      </form>
    </div>
  );
};
