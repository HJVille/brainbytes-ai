// Sends fake tutoring traffic to the backend so there's something to see
// in Prometheus, since BrainBytes has no real users yet.
//
// Usage: node simulate-traffic.js [scenario]
// Scenarios: normal | high-load | error-spike | resource-pressure
const fetch = require('node-fetch');

const BASE_URL = process.env.BRAINBYTES_URL || 'http://localhost:3000';

const SUBJECTS = ['math', 'science', 'english', 'filipino', 'general'];

const SAMPLE_QUESTIONS = {
  math: ['What is the Pythagorean theorem?', 'How do I solve a quadratic equation?', 'Explain what a derivative means.'],
  science: ['What is photosynthesis?', "Explain Newton's three laws of motion.", 'How do vaccines work?'],
  english: ['What is a metaphor?', 'How do I write a strong thesis statement?', 'What is the difference between a simile and a metaphor?'],
  filipino: ['Ano ang pangungusap?', 'Paano gumawa ng maikling sanaysay?', 'Ano ang pagkakaiba ng pahayag at tanong?'],
  general: ['Can you help me make a study plan?', 'What should I review before an exam?', 'How do I stay focused while studying?']
};

const MOBILE_USER_AGENTS = [
  'Mozilla/5.0 (Linux; Android 13; SM-A536E) AppleWebKit/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15'
];
const DESKTOP_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

const SCENARIOS = {
  // Steady, light traffic -- what a quiet study period looks like.
  normal: { count: 30, concurrency: 2, errorRate: 0.02, delayMs: 500, longText: false },
  // A burst of concurrent requests, e.g. an exam-week spike.
  'high-load': { count: 150, concurrency: 15, errorRate: 0.02, delayMs: 50, longText: false },
  // Elevated failure rate to trigger the HighErrorRate alert.
  'error-spike': { count: 40, concurrency: 4, errorRate: 0.4, delayMs: 200, longText: false },
  // Sustained, concurrent, near-max-length payloads to stress CPU/memory
  // and populate the response-size histogram at its upper buckets.
  'resource-pressure': { count: 60, concurrency: 10, errorRate: 0.05, delayMs: 20, longText: true }
};

function randomObjectId() {
  return Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function padToLength(text, length) {
  if (text.length >= length) return text.slice(0, length);
  return `${text} ${'Please explain in detail with examples. '.repeat(30)}`.slice(0, length);
}

async function askQuestion(profileId, subject, { simulateError, longText }) {
  const base = pick(SAMPLE_QUESTIONS[subject]);
  const text = simulateError ? '' : (longText ? padToLength(base, 950) : base);
  const userAgent = Math.random() < 0.6 ? pick(MOBILE_USER_AGENTS) : DESKTOP_USER_AGENT;

  try {
    const res = await fetch(`${BASE_URL}/api/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': userAgent },
      body: JSON.stringify({ profileId, subject, text })
    });
    return res.status;
  } catch (err) {
    return `ERR:${err.code || err.message}`;
  }
}

async function runScenario(name) {
  const scenario = SCENARIOS[name];
  if (!scenario) {
    console.error(`Unknown scenario "${name}". Available: ${Object.keys(SCENARIOS).join(', ')}`);
    process.exit(1);
  }

  console.log(`\n>> Running scenario "${name}" against ${BASE_URL}`);
  console.log(`   count=${scenario.count} concurrency=${scenario.concurrency} errorRate=${scenario.errorRate}`);

  const profileId = randomObjectId();
  let sent = 0;

  while (sent < scenario.count) {
    const batchSize = Math.min(scenario.concurrency, scenario.count - sent);
    const batch = Array.from({ length: batchSize }, () => {
      const subject = pick(SUBJECTS);
      const simulateError = Math.random() < scenario.errorRate;
      return askQuestion(profileId, subject, { simulateError, longText: scenario.longText });
    });

    const results = await Promise.all(batch);
    sent += batchSize;
    console.log(`   sent ${sent}/${scenario.count} -- statuses: ${results.join(', ')}`);

    if (scenario.delayMs) {
      await new Promise((resolve) => setTimeout(resolve, scenario.delayMs));
    }
  }

  console.log(`\nDone. Inspect results at http://localhost:9090 -- try "brainbytes_http_requests_total" or "brainbytes:http_error_rate:ratio5m".`);
}

const scenarioName = process.argv[2] || 'normal';
runScenario(scenarioName);
