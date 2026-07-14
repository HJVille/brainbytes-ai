// Progressive load test for BrainBytes, using k6 (https://k6.io).
// Run with: k6 run load-testing/k6-load-test.js
// Or, without installing k6 locally:
//   docker run --rm -i --network host -e BASE_URL=http://localhost:3000 \
//     grafana/k6 run - < load-testing/k6-load-test.js
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

const SAMPLE_QUESTIONS = [
  'What is the Pythagorean theorem?',
  'Explain what photosynthesis is.',
  'What is a metaphor?',
  'Ano ang pangungusap?',
  'Can you help me make a study plan?'
];

// Three stages, matching the course guide's "Performance Profiles":
// normal operation, high traffic (exam-week spike), then a stress ramp
// to find where the app starts to degrade.
export const options = {
  scenarios: {
    progressive_load: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 3 },  // normal: light, steady load
        { duration: '30s', target: 3 },
        { duration: '20s', target: 15 }, // high-load: exam-week-style spike
        { duration: '40s', target: 15 },
        { duration: '20s', target: 40 }, // stress: push until it degrades
        { duration: '30s', target: 40 },
        { duration: '15s', target: 0 }
      ]
    }
  },
  thresholds: {
    // These match the SLOs documented in operations-docs/performance.md.
    http_req_duration: ['p(95)<3000'],
    http_req_failed: ['rate<0.1']
  }
};

// Runs once, before any VUs start: create one shared student profile so
// every virtual user has a valid profileId to post messages against.
export function setup() {
  const res = http.post(
    `${BASE_URL}/api/profiles`,
    JSON.stringify({ name: 'Load Test Student', email: `loadtest-${Date.now()}@example.com` }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  check(res, { 'profile created': (r) => r.status === 201 });
  return { profileId: res.json('_id') };
}

export default function (data) {
  const question = SAMPLE_QUESTIONS[Math.floor(Math.random() * SAMPLE_QUESTIONS.length)];
  const res = http.post(
    `${BASE_URL}/api/messages`,
    JSON.stringify({ profileId: data.profileId, subject: 'general', text: question }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  check(res, {
    'status is 201': (r) => r.status === 201,
    'got an AI reply': (r) => r.json('aiMessage') !== undefined
  });
  sleep(Math.random() * 2 + 1);
}
