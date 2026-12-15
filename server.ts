import express from 'express';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { Agent, ChatMessage, SimulationLog } from './src/types';

// Load environment variables
import dotenv from 'dotenv';
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini Client safely
let ai: GoogleGenAI | null = null;
const apiKey = process.env.GEMINI_API_KEY;

if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
  try {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log('Gemini API client initialized successfully.');
  } catch (err) {
    console.error('Failed to initialize Gemini API client:', err);
  }
} else {
  console.log('Gemini API key is not set. Chat will operate in high-fidelity simulated companion mode.');
}

// In-Memory Storage for Agents & Logs
let agents: Agent[] = [
  {
    id: 'agri-advisor',
    name: 'Agri-Expert Advisor',
    role: 'Crop Disease Analyst & Advisory Agent',
    model: 'gemini-3.5-flash',
    systemInstruction: 'You are an expert agronomist and crop advisor. Provide farmer-friendly, highly practical, simple, and direct advice to diagnose crop diseases, suggest organic/chemical remedies, schedule irrigation, and maximize yields. Keep answers accessible and use clear bullet points where appropriate.',
    temperature: 0.7,
    searchGrounding: true,
    status: 'deployed',
    deployedUrl: 'https://agent-agri-advisor-us-central1.run.app',
    cpuLimit: '1.0',
    memoryLimit: '512Mi',
    minInstances: 1,
    maxInstances: 5,
    secrets: ['GEMINI_API_KEY'],
    port: 8080,
    createdAt: new Date().toISOString()
  },
  {
    id: 'infra-monitor',
    name: 'IoT DevOps Monitor',
    role: 'Cloud Infrastructure Diagnostics & Automation Agent',
    model: 'gemini-3.5-flash',
    systemInstruction: 'You are a highly analytical DevOps and site reliability engineering bot. Your job is to analyze system metrics, diagnose container performance anomalies (such as memory leaks, high latency, OOM kills), and provide bash or terraform scripts to fix issues. Be brief, professional, precise, and output code snippets where appropriate.',
    temperature: 0.2,
    searchGrounding: false,
    status: 'deployed',
    deployedUrl: 'https://agent-infra-monitor-us-central1.run.app',
    cpuLimit: '2.0',
    memoryLimit: '1Gi',
    minInstances: 0,
    maxInstances: 10,
    secrets: ['GEMINI_API_KEY', 'DATABASE_URL'],
    port: 3000,
    createdAt: new Date().toISOString()
  },
  {
    id: 'legal-auditor',
    name: 'Enterprise Legal Auditor',
    role: 'Corporate Contract Analysis & Risk Reviewer',
    model: 'gemini-3.5-flash',
    systemInstruction: 'You are a corporate legal compliance auditor. Analyze contracts, service agreements, and privacy policies. Flag high-risk indemnification clauses, non-standard renewal terms, or privacy liability. Categorize risks as HIGH, MEDIUM, or LOW and provide clear alternate drafting recommendations.',
    temperature: 0.4,
    searchGrounding: true,
    status: 'idle',
    deployedUrl: '',
    cpuLimit: '1.0',
    memoryLimit: '512Mi',
    minInstances: 0,
    maxInstances: 2,
    secrets: ['GEMINI_API_KEY'],
    port: 5000,
    createdAt: new Date().toISOString()
  }
];

// Deploy state trackers
const deploymentLogs: Record<string, SimulationLog[]> = {};

// REST API Endpoints

// 1. Get all agents
app.get('/api/agents', (req, res) => {
  res.json(agents);
});

// 2. Create a new agent
app.post('/api/agents', (req, res) => {
  const {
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
    secrets,
    port
  } = req.body;

  if (!name || !role || !systemInstruction) {
    return res.status(400).json({ error: 'Name, role, and system instructions are required' });
  }

  const newAgent: Agent = {
    id: `agent-${Date.now()}`,
    name,
    role,
    model: model || 'gemini-3.5-flash',
    systemInstruction,
    temperature: Number(temperature) || 0.5,
    searchGrounding: !!searchGrounding,
    status: 'idle',
    deployedUrl: '',
    cpuLimit: cpuLimit || '1.0',
    memoryLimit: memoryLimit || '512Mi',
    minInstances: Number(minInstances) || 0,
    maxInstances: Number(maxInstances) || 5,
    secrets: secrets || ['GEMINI_API_KEY'],
    port: Number(port) || 8080,
    createdAt: new Date().toISOString()
  };

  agents.push(newAgent);
  res.status(201).json(newAgent);
});

// 3. Delete an agent
app.delete('/api/agents/:id', (req, res) => {
  const { id } = req.params;
  agents = agents.filter(a => a.id !== id);
  delete deploymentLogs[id];
  res.json({ success: true, message: 'Agent deleted successfully' });
});

// 4. Reset deployments to default
app.post('/api/agents/reset', (req, res) => {
  agents = agents.map(a => {
    if (a.id === 'agri-advisor' || a.id === 'infra-monitor') {
      return { ...a, status: 'deployed', deployedUrl: `https://agent-${a.id}-us-central1.run.app` };
    }
    return { ...a, status: 'idle', deployedUrl: '' };
  });
  res.json({ success: true, agents });
});

// 5. Deploy an agent (Simulation with Stream-ready Logs)
app.post('/api/agents/:id/deploy', (req, res) => {
  const { id } = req.params;
  const agentIndex = agents.findIndex(a => a.id === id);
  if (agentIndex === -1) {
    return res.status(404).json({ error: 'Agent not found' });
  }

  const agent = agents[agentIndex];
  agent.status = 'building';
  
  // Set up high-fidelity log output
  const logs: SimulationLog[] = [
    { id: '1', timestamp: new Date().toISOString(), level: 'info', message: `Initializing deployment pipeline for AI Agent: "${agent.name}"...` },
    { id: '2', timestamp: new Date().toISOString(), level: 'info', message: 'Validating IAM Service Account roles & deployment policies...' },
    { id: '3', timestamp: new Date().toISOString(), level: 'success', message: 'IAM Roles verified: roles/run.admin, roles/iam.serviceAccountUser, roles/secretmanager.secretAccessor granted.' },
    { id: '4', timestamp: new Date().toISOString(), level: 'info', message: 'Retrieving environment secret mapping from Google Secret Manager...' },
    { id: '5', timestamp: new Date().toISOString(), level: 'success', message: `Found secret "GEMINI_API_KEY" (version: latest) securely loaded.` }
  ];
  
  deploymentLogs[id] = [...logs];

  // Trigger delayed logs to simulate container creation, build, push, deploy
  let step = 0;
  const safeName = agent.name.toLowerCase().replace(/[^a-z0-9]/g, '-');
  const timer = setInterval(() => {
    step++;
    const now = new Date().toISOString();
    let log: SimulationLog | null = null;

    if (step === 1) {
      log = { id: 's1', timestamp: now, level: 'info', message: `Step 1/4: Bundling Agent sources and drafting Dockerfile image...` };
    } else if (step === 2) {
      log = { id: 's2', timestamp: now, level: 'info', message: `Step 2/4: Submitting build request to Google Cloud Build (Project ID: my-gcp-project)` };
    } else if (step === 3) {
      log = { id: 's3', timestamp: now, level: 'info', message: `[Cloud Build] => docker build --network=host -t us-central1-docker.pkg.dev/my-gcp-project/agents/agent-${safeName}:latest .` };
    } else if (step === 4) {
      log = { id: 's4', timestamp: now, level: 'success', message: `[Cloud Build] => Successfully compiled image. SHA256: e876d78d223ac862c93836bfa58c4f923c8` };
    } else if (step === 5) {
      log = { id: 's5', timestamp: now, level: 'info', message: `Step 3/4: Pushing Docker image to Google Artifact Registry: us-central1-docker.pkg.dev/my-gcp-project/agents/...` };
    } else if (step === 6) {
      log = { id: 's6', timestamp: now, level: 'success', message: `[Artifact Registry] => Pushed tag latest (112.4 MB, layer cache hit: 85%)` };
    } else if (step === 7) {
      log = { id: 's7', timestamp: now, level: 'info', message: `Step 4/4: Deploying to Google Cloud Run (us-central1, Managed Service)...` };
    } else if (step === 8) {
      log = { id: 's8', timestamp: now, level: 'info', message: `[Cloud Run] => Service [agent-${safeName}] Min Instances: ${agent.minInstances}, Max Instances: ${agent.maxInstances}, CPU: ${agent.cpuLimit}, Memory: ${agent.memoryLimit}` };
    } else if (step === 9) {
      log = { id: 's9', timestamp: now, level: 'info', message: `[Cloud Run] => Routing traffic. Standard SSL certificate assigned via Cloud CDN DNS.` };
    } else if (step === 10) {
      log = { id: 's10', timestamp: now, level: 'success', message: `🎉 Deployment Successful! SSL secured HTTPS Endpoint is live: https://agent-${safeName}-us-central1.run.app` };
      
      // Update agent state in DB
      agents[agentIndex].status = 'deployed';
      agents[agentIndex].deployedUrl = `https://agent-${safeName}-us-central1.run.app`;
      clearInterval(timer);
    }

    if (log) {
      deploymentLogs[id].push(log);
    }
  }, 1000);

  res.json({ success: true, message: 'Deployment triggered', initialLogs: deploymentLogs[id] });
});

// 6. Fetch logs for deployment
app.get('/api/agents/:id/logs', (req, res) => {
  const { id } = req.params;
  res.json(deploymentLogs[id] || []);
});

// 7. Chat with a deployed Agent using real server-side Gemini API or simulated responses
app.post('/api/agents/:id/chat', async (req, res) => {
  const { id } = req.params;
  const { message, history } = req.body;

  const agent = agents.find(a => a.id === id);
  if (!agent) {
    return res.status(404).json({ error: 'Agent not found' });
  }

  if (agent.status !== 'deployed') {
    return res.status(400).json({ error: 'This agent must be deployed to Google Cloud before talking to it.' });
  }

  // If real Gemini is configured, use it!
  if (ai) {
    try {
      // Map history to Google GenAI format (roles 'user' and 'model')
      const formattedContents: any[] = [];
      
      if (history && Array.isArray(history)) {
        // Keep last 10 turns to avoid hitting token limits
        const recentHistory = history.slice(-10);
        recentHistory.forEach((msg: ChatMessage) => {
          if (msg.sender === 'user' || msg.sender === 'agent') {
            formattedContents.push({
              role: msg.sender === 'user' ? 'user' : 'model',
              parts: [{ text: msg.text }]
            });
          }
        });
      }

      // Add current message
      formattedContents.push({
        role: 'user',
        parts: [{ text: message }]
      });

      console.log(`Sending prompt to Gemini with systemInstruction: "${agent.systemInstruction.substring(0, 50)}..."`);

      const response = await ai.models.generateContent({
        model: agent.model,
        contents: formattedContents,
        config: {
          systemInstruction: agent.systemInstruction,
          temperature: agent.temperature,
          ...(agent.searchGrounding ? { tools: [{ googleSearch: {} }] } : {})
        }
      });

      const responseText = response.text || "No response text generated.";
      
      // Extract grounding URLs if available
      const groundingSources: { title: string; uri: string }[] = [];
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (chunks && Array.isArray(chunks)) {
        chunks.forEach((chunk: any) => {
          if (chunk.web && chunk.web.uri) {
            groundingSources.push({
              title: chunk.web.title || chunk.web.uri,
              uri: chunk.web.uri
            });
          }
        });
      }

      const reply: ChatMessage = {
        id: `msg-${Date.now()}`,
        sender: 'agent',
        text: responseText,
        timestamp: new Date().toISOString(),
        groundingSources: groundingSources.length > 0 ? groundingSources : undefined
      };

      return res.json(reply);
    } catch (err: any) {
      console.error('Error generating content from Gemini:', err);
      return res.status(500).json({
        error: `Gemini Orchestration failed: ${err.message || err}. falling back to local simulation.`
      });
    }
  }

  // Simulated Companion logic if no API key is set
  setTimeout(() => {
    let simulatedText = '';

    if (id === 'agri-advisor') {
      const responses = [
        `Based on the agricultural symptoms you described, there's a strong probability of **Tomato Late Blight** or **Fungal Mildew**. I highly recommend:
- Applying a natural **copper-based organic fungicide** spray early in the morning.
- Ensuring adequate plant spacing for optimal aeration, reducing humidity traps.
- Moving to drip irrigation rather than overhead sprinklers to keep leaves dry.
- Removing any diseased organic waste from the field immediately so spores don't spread.`,
        `For soil health and crop rotation in standard plots, I suggest rotating tomatoes with **legumes (beans/peas)** next season. Legumes fix nitrogen naturally in the root nodules, which reduces your dependency on chemical fertilizers by up to 35%. Also, adding organic compost this winter will restore vital microbes!`,
        `Regarding water schedules, keeping the soil damp but not waterlogged is critical. Since summer temperatures are high, drip-irrigate your crops for **20-30 minutes before 8:00 AM**. This reduces evaporative loss, prevents root rot, and guarantees the roots absorb 90%+ of the water.`
      ];
      simulatedText = responses[Math.floor(Math.random() * responses.length)];
    } else if (id === 'infra-monitor') {
      const responses = [
        `🚨 **ALERT DETECTED**: Memory footprint on pod \`agent-infra-monitor-6f92dbb-x98\` has spiked to **94%**.
**Recommended SRE Actions**:
1. Run \`kubectl top pods\` to locate memory-intensive threads.
2. We detect a possible Node.js heap leak in the telemetry stream handler.
3. Check the memory profile with Chrome DevTools heap snapshot.
4. I have prepared a remedial deployment patch to increase RAM limit safely:
\`\`\`yaml
resources:
  limits:
    memory: "1.5Gi"
\`\`\`
Apply with: \`kubectl apply -f deployment-patch.yaml\``,
        `Analyzing CPU Utilization graph. The recent spike at 14:00 UTC matches a synchronized database connection pool exhaustion. 
**Remedial Step**: Add a redis caching layer in front of the config API. This will reduce raw PostgreSQL lookups by **84%** and drop CPU load to a stable **22%**.`
      ];
      simulatedText = responses[Math.floor(Math.random() * responses.length)];
    } else {
      simulatedText = `Hello! I am ${agent.name}, acting in the role of "${agent.role}".
Since no server-side Gemini API key was found in Settings > Secrets, I am running in local high-fidelity demonstration mode. 

**System Instructions loaded**: "${agent.systemInstruction}"
**Grounding status**: ${agent.searchGrounding ? 'Google Search Grounding is enabled' : 'Grounding is disabled'}.

How can I assist you with deployment or analysis templates today?`;
    }

    const reply: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'agent',
      text: simulatedText,
      timestamp: new Date().toISOString(),
      groundingSources: agent.searchGrounding ? [
        { title: "Google Cloud Run Scaling Best Practices", uri: "https://cloud.google.com/run/docs/configuring/max-instances" },
        { title: "Gemini Model Grounding Guides", uri: "https://ai.google.dev/gemini-api/docs/grounding" }
      ] : undefined
    };

    res.json(reply);
  }, 1200);
});

// Serve frontend with Vite middleware in dev or static files in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cloud Agent Hub backend running on http://localhost:${PORT}`);
  });
}

startServer();
