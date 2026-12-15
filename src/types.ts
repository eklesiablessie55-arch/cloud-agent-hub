export interface Agent {
  id: string;
  name: string;
  role: string;
  model: string;
  systemInstruction: string;
  temperature: number;
  searchGrounding: boolean;
  status: 'idle' | 'building' | 'deployed' | 'failed';
  deployedUrl: string;
  cpuLimit: string;
  memoryLimit: string;
  minInstances: number;
  maxInstances: number;
  secrets: string[];
  port: number;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'agent' | 'system';
  text: string;
  timestamp: string;
  groundingSources?: { title: string; uri: string }[];
}

export interface SimulationLog {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
}

export interface DeploymentConfig {
  dockerfile: string;
  cloudrunYaml: string;
  cloudbuildYaml: string;
  secretCommands: string;
}

export interface MetricPoint {
  time: string;
  requests: number;
  cpu: number;
  memory: number;
  instances: number;
  latency: number;
}
