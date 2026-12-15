import { Agent } from './types';

export function generateDockerfile(agent: Agent): string {
  return `FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package descriptors
COPY package*.json ./

# Install production dependencies
RUN npm ci --only=production

# Copy server code
COPY . .

# Expose port configured for the agent
EXPOSE ${agent.port}

# Define environment variables
ENV PORT=${agent.port}
ENV NODE_ENV=production

# Start the agent microservice
CMD ["npm", "start"]`;
}

export function generateCloudRunYaml(agent: Agent): string {
  const safeName = agent.name.toLowerCase().replace(/[^a-z0-9]/g, '-');
  return `apiVersion: serving.knative.dev/v1
kind: Service
metadata:
  name: agent-${safeName}
  namespace: '123456789012' # Google Cloud Project Number
  labels:
    cloud.googleapis.com/location: us-central1
    app: ai-agent
spec:
  template:
    metadata:
      annotations:
        autoscaling.knative.dev/minScale: '${agent.minInstances}'
        autoscaling.knative.dev/maxScale: '${agent.maxInstances}'
    spec:
      containerConcurrency: 80
      containers:
        - image: us-central1-docker.pkg.dev/my-gcp-project/agents/agent-${safeName}:latest
          ports:
            - name: http1
              containerPort: ${agent.port}
          resources:
            limits:
              cpu: ${agent.cpuLimit}
              memory: ${agent.memoryLimit}
          env:
            - name: NODE_ENV
              value: "production"
            - name: PORT
              value: "${agent.port}"
            # Injecting GEMINI_API_KEY safely from Google Secret Manager
            - name: GEMINI_API_KEY
              valueFrom:
                secretKeyRef:
                  name: GEMINI_API_KEY
                  key: latest
          startupProbe:
            httpGet:
              path: /health
              port: ${agent.port}
            initialDelaySeconds: 5
            periodSeconds: 10
            failureThreshold: 3`;
}

export function generateCloudBuildYaml(agent: Agent): string {
  const safeName = agent.name.toLowerCase().replace(/[^a-z0-9]/g, '-');
  return `# Continuous Integration & Deployment via Google Cloud Build
steps:
  # Step 1: Install dependencies and build frontend
  - name: 'gcr.io/cloud-builders/npm'
    args: ['install']
    id: 'Install dependencies'

  # Step 2: Build and tag OCI Docker image in Artifact Registry
  - name: 'gcr.io/cloud-builders/docker'
    args: [
      'build',
      '-t', 'us-central1-docker.pkg.dev/\${_PROJECT_ID}/agents/agent-${safeName}:\${SHORT_SHA}',
      '-t', 'us-central1-docker.pkg.dev/\${_PROJECT_ID}/agents/agent-${safeName}:latest',
      '.'
    ]
    id: 'Build Docker Image'

  # Step 3: Push image to Google Artifact Registry
  - name: 'gcr.io/cloud-builders/docker'
    args: ['push', 'us-central1-docker.pkg.dev/\${_PROJECT_ID}/agents/agent-${safeName}:latest']
    id: 'Push Image to Artifact Registry'

  # Step 4: Deploy to Google Cloud Run
  - name: 'gcr.io/google.com/cloudsdktool/cloud-sdk'
    entrypoint: gcloud
    args: [
      'run', 'deploy', 'agent-${safeName}',
      '--image', 'us-central1-docker.pkg.dev/\${_PROJECT_ID}/agents/agent-${safeName}:latest',
      '--region', 'us-central1',
      '--platform', 'managed',
      '--allow-unauthenticated',
      '--min-instances', '${agent.minInstances}',
      '--max-instances', '${agent.maxInstances}',
      '--cpu', '${agent.cpuLimit}',
      '--memory', '${agent.memoryLimit}',
      '--set-secrets', 'GEMINI_API_KEY=GEMINI_API_KEY:latest'
    ]
    id: 'Deploy to Cloud Run'

images:
  - 'us-central1-docker.pkg.dev/\${_PROJECT_ID}/agents/agent-${safeName}:latest'

substitutions:
  _PROJECT_ID: 'my-gcp-project'
`;
}

export function generateSecretCommands(agent: Agent): string {
  return `# Enable Secret Manager API
gcloud services enable secretmanager.googleapis.com

# Create the GEMINI_API_KEY secret
gcloud secrets create GEMINI_API_KEY \\
    --replication-policy="automatic" \\
    --description="API key for server-side Gemini agent orchestration"

# Add the API key value
echo -n "YOUR_GEMINI_API_KEY" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# Grant Cloud Run Service Account permission to read the secret
gcloud secrets add-iam-policy-binding GEMINI_API_KEY \\
    --member="serviceAccount:123456789012-compute@developer.gserviceaccount.com" \\
    --role="roles/secretmanager.secretAccessor"`;
}
