/**
 * Integration tests for the BrainBytes API.
 * Uses mongodb-memory-server — no Atlas connection needed.
 */

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');

let app;
let mongoServer;

beforeAll(async () => {
  // Give MongoMemoryServer up to 60 seconds to download and start
  mongoServer = await MongoMemoryServer.create({
    instance: { launchTimeout: 60000 }
  });
  process.env.MONGODB_URI = mongoServer.getUri();
  app = require('../server');

  // server.js kicks off mongoose.connect() without awaiting it (fine for
  // production startup), so wait here for the connection to actually be
  // ready before any test fires a request against it.
  if (mongoose.connection.readyState !== 1) {
    await new Promise((resolve, reject) => {
      mongoose.connection.once('connected', resolve);
      mongoose.connection.once('error', reject);
    });
  }
}, 60000);

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

// ── Health & Root ─────────────────────────────────────────────────────────────

describe('GET /', () => {
  test('returns welcome message', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Welcome to the BrainBytes API');
  });
});

describe('GET /api/health', () => {
  test('returns status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.timestamp).toBeDefined();
  });
});

// ── Profiles ──────────────────────────────────────────────────────────────────

describe('Profile API', () => {
  test('POST /api/profiles — creates a profile', async () => {
    const res = await request(app)
      .post('/api/profiles')
      .send({ name: 'Juan dela Cruz', email: 'juan@student.local' });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Juan dela Cruz');
    expect(res.body._id).toBeDefined();
  });

  test('POST /api/profiles — rejects missing name', async () => {
    const res = await request(app)
      .post('/api/profiles')
      .send({ email: 'noname@student.local' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/name is required/i);
  });

  test('POST /api/profiles — rejects missing email', async () => {
    const res = await request(app)
      .post('/api/profiles')
      .send({ name: 'Juan' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/email is required/i);
  });

  test('GET /api/profiles — returns list of profiles', async () => {
    await request(app).post('/api/profiles').send({ name: 'Maria', email: 'maria@student.local' });
    await request(app).post('/api/profiles').send({ name: 'Pedro', email: 'pedro@student.local' });
    const res = await request(app).get('/api/profiles');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(2);
  });

  test('GET /api/profiles/:id — returns a single profile', async () => {
    const created = await request(app)
      .post('/api/profiles')
      .send({ name: 'Ana', email: 'ana@student.local' });
    const res = await request(app).get(`/api/profiles/${created.body._id}`);
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Ana');
  });

  test('GET /api/profiles/:id — returns 404 for unknown id', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app).get(`/api/profiles/${fakeId}`);
    expect(res.status).toBe(404);
  });

  test('GET /api/profiles/:id — returns 400 for invalid id format', async () => {
    const res = await request(app).get('/api/profiles/not-an-id');
    expect(res.status).toBe(400);
  });

  test('PUT /api/profiles/:id — updates a profile', async () => {
    const created = await request(app)
      .post('/api/profiles')
      .send({ name: 'Old Name', email: 'old@student.local' });
    const res = await request(app)
      .put(`/api/profiles/${created.body._id}`)
      .send({ name: 'New Name', email: 'new@student.local' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('New Name');
  });

  test('DELETE /api/profiles/:id — deletes a profile', async () => {
    const created = await request(app)
      .post('/api/profiles')
      .send({ name: 'To Delete', email: 'del@student.local' });
    const del = await request(app).delete(`/api/profiles/${created.body._id}`);
    expect(del.status).toBe(200);
    const get = await request(app).get(`/api/profiles/${created.body._id}`);
    expect(get.status).toBe(404);
  });
});

// ── Messages ──────────────────────────────────────────────────────────────────

describe('Messages API', () => {
  let profileId;

  beforeEach(async () => {
    const res = await request(app)
      .post('/api/profiles')
      .send({ name: 'Test Student', email: 'test@student.local' });
    profileId = res.body._id;
  });

  test('POST /api/messages — rejects missing profileId', async () => {
    const res = await request(app)
      .post('/api/messages')
      .send({ text: 'Hello', subject: 'math' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/profile is required/i);
  });

  test('POST /api/messages — rejects empty text', async () => {
    const res = await request(app)
      .post('/api/messages')
      .send({ text: '   ', profileId, subject: 'math' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/text is required/i);
  });

  test('POST /api/messages — rejects text over 1000 characters', async () => {
    const res = await request(app)
      .post('/api/messages')
      .send({ text: 'a'.repeat(1001), profileId, subject: 'general' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/1000 characters/i);
  });

  test('GET /api/messages — returns empty array when no profileId given', async () => {
    const res = await request(app).get('/api/messages');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('GET /api/messages — returns 400 for invalid profileId format', async () => {
    const res = await request(app).get('/api/messages?profileId=bad-id');
    expect(res.status).toBe(400);
  });

  test('GET /api/messages — returns array for valid profile', async () => {
    const res = await request(app).get(`/api/messages?profileId=${profileId}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

// ── Flashcards ────────────────────────────────────────────────────────────────

describe('Flashcards API', () => {
  let profileId;

  beforeEach(async () => {
    const res = await request(app)
      .post('/api/profiles')
      .send({ name: 'Flash Student', email: 'flash@student.local' });
    profileId = res.body._id;
  });

  test('POST /api/flashcards — creates a flashcard', async () => {
    const res = await request(app)
      .post('/api/flashcards')
      .send({ question: 'What is photosynthesis?', answer: 'Plants making food.', subject: 'science', profileId });
    expect(res.status).toBe(201);
    expect(res.body.question).toBe('What is photosynthesis?');
    expect(res.body._id).toBeDefined();
  });

  test('POST /api/flashcards — rejects missing question', async () => {
    const res = await request(app)
      .post('/api/flashcards')
      .send({ answer: 'An answer', profileId });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/question and answer are required/i);
  });

  test('GET /api/flashcards — returns cards for profile', async () => {
    await request(app).post('/api/flashcards').send({ question: 'Q1', answer: 'A1', profileId });
    const res = await request(app).get(`/api/flashcards?profileId=${profileId}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
  });

  test('DELETE /api/flashcards/:id — deletes a flashcard', async () => {
    const created = await request(app)
      .post('/api/flashcards')
      .send({ question: 'Delete me', answer: 'gone', profileId });
    const del = await request(app).delete(`/api/flashcards/${created.body._id}`);
    expect(del.status).toBe(200);
    const list = await request(app).get(`/api/flashcards?profileId=${profileId}`);
    expect(list.body.length).toBe(0);
  });
});

// ── Learning Materials ────────────────────────────────────────────────────────

describe('Materials API', () => {
  let profileId;

  beforeEach(async () => {
    const res = await request(app)
      .post('/api/profiles')
      .send({ name: 'Notes Student', email: 'notes@student.local' });
    profileId = res.body._id;
  });

  test('POST /api/materials — creates a note', async () => {
    const res = await request(app)
      .post('/api/materials')
      .send({ subject: 'math', topic: 'Calculus', content: 'Derivatives are rates of change.', profileId });
    expect(res.status).toBe(201);
    expect(res.body.topic).toBe('Calculus');
  });

  test('POST /api/materials — rejects missing fields', async () => {
    const res = await request(app)
      .post('/api/materials')
      .send({ subject: 'math', profileId });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/subject, topic, and content are required/i);
  });

  test('DELETE /api/materials/:id — enforces ownership', async () => {
    const created = await request(app)
      .post('/api/materials')
      .send({ subject: 'science', topic: 'Cells', content: 'Cell theory.', profileId });
    const otherId = new mongoose.Types.ObjectId();
    const res = await request(app).delete(`/api/materials/${created.body._id}?profileId=${otherId}`);
    expect(res.status).toBe(404);
  });
});
