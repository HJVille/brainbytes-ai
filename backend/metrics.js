const client = require('prom-client');

const register = new client.Registry();
client.collectDefaultMetrics({ register, prefix: 'brainbytes_' });

// HTTP traffic metrics
const httpRequestsTotal = new client.Counter({
  name: 'brainbytes_http_requests_total',
  help: 'Total number of HTTP requests received',
  labelNames: ['method', 'route', 'status'],
  registers: [register]
});

const httpRequestDuration = new client.Histogram({
  name: 'brainbytes_http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 2, 5],
  registers: [register]
});

const responseSizeBytes = new client.Histogram({
  name: 'brainbytes_response_size_bytes',
  help: 'Size of HTTP responses in bytes, used to track payload cost for low-bandwidth mobile users',
  labelNames: ['route'],
  buckets: [500, 1000, 5000, 10000, 50000, 100000],
  registers: [register]
});

// Tutoring / business metrics
const activeSessions = new client.Gauge({
  name: 'brainbytes_active_sessions',
  help: 'Number of tutoring interactions currently being processed (request received, AI response not yet returned)',
  registers: [register]
});

const aiResponseTime = new client.Histogram({
  name: 'brainbytes_ai_response_time_seconds',
  help: 'Time taken for the AI service to generate a tutoring response',
  labelNames: ['subject'],
  buckets: [0.1, 0.5, 1, 2, 5, 10],
  registers: [register]
});

const tutoringSessionsTotal = new client.Counter({
  name: 'brainbytes_tutoring_sessions_total',
  help: 'Total tutoring interactions handled, labeled by subject (one increment per question asked)',
  labelNames: ['subject'],
  registers: [register]
});

const questionsTotal = new client.Counter({
  name: 'brainbytes_questions_total',
  help: 'Total number of questions asked, labeled by subject and outcome status',
  labelNames: ['subject', 'status'],
  registers: [register]
});

// Filipino / mobile-context metrics
const mobileRequestsTotal = new client.Counter({
  name: 'brainbytes_mobile_requests_total',
  help: 'Total requests identified as coming from mobile devices, by platform',
  labelNames: ['platform'],
  registers: [register]
});

const connectionDropsTotal = new client.Counter({
  name: 'brainbytes_connection_drops_total',
  help: 'Requests that were aborted by the client before a response was sent, a proxy for dropped/unstable connections',
  labelNames: ['reason'],
  registers: [register]
});

module.exports = {
  register,
  httpRequestsTotal,
  httpRequestDuration,
  responseSizeBytes,
  activeSessions,
  aiResponseTime,
  tutoringSessionsTotal,
  questionsTotal,
  mobileRequestsTotal,
  connectionDropsTotal
};
