const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const aiService = require('./aiService');
const client = require('prom-client');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Prometheus Metrics Setup ──────────────────────────────────────────────────
// Collect default Node.js metrics (CPU, memory, event loop lag, GC, etc.)
const register = new client.Registry();
client.collectDefaultMetrics({ register });

// HTTP request duration histogram
const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.05, 0.1, 0.3, 0.5, 1, 2, 5],
  registers: [register],
});

// HTTP request counter
const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

// AI response duration histogram
const aiResponseDuration = new client.Histogram({
  name: 'brainbytes_ai_response_duration_seconds',
  help: 'Duration of AI tutor response generation in seconds',
  labelNames: ['subject', 'source'],
  buckets: [0.1, 0.5, 1, 2, 5, 10, 15],
  registers: [register],
});

// Active chat sessions gauge
const activeSessions = new client.Gauge({
  name: 'brainbytes_active_sessions_total',
  help: 'Number of unique profileIds that have sent a message in the last 5 minutes',
  registers: [register],
});

// Messages sent counter
const messagesSentTotal = new client.Counter({
  name: 'brainbytes_messages_sent_total',
  help: 'Total number of student messages sent to the AI tutor',
  labelNames: ['subject'],
  registers: [register],
});

// Database connection status gauge (1 = connected, 0 = disconnected)
const dbConnectionStatus = new client.Gauge({
  name: 'brainbytes_db_connected',
  help: 'MongoDB connection status (1 = connected, 0 = disconnected)',
  registers: [register],
});

// Track recent active sessions (profileIds with activity in last 5 min)
const recentSessions = new Set();
setInterval(() => activeSessions.set(recentSessions.size), 15000);

// Middleware: record duration + count for every request
app.use((req, res, next) => {
  const end = httpRequestDuration.startTimer();
  res.on('finish', () => {
    const route = req.route ? req.route.path : req.path;
    const labels = { method: req.method, route, status_code: res.statusCode };
    end(labels);
    httpRequestsTotal.inc(labels);
  });
  next();
});

app.use(cors());
app.use(express.json());

aiService.initializeAI();

mongoose.connect(process.env.MONGODB_URI, {
  retryWrites: true
}).then(() => {
  console.log('Connected to MongoDB Atlas');
}).catch(err => {
  console.error('Failed to connect to MongoDB Atlas:', err);
});

// ── Schemas ──────────────────────────────────────────────────────────────────
const messageSchema = new mongoose.Schema({
  text: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000
  },
  isUser: { type: Boolean, default: true },
  subject: { type: String, default: 'general' },
  questionType: { type: String, default: 'general' },
  sentiment: { type: String, default: 'neutral' },
  profileId: { type: mongoose.Schema.Types.ObjectId, ref: 'UserProfile', default: null, index: true },
  createdAt: { type: Date, default: Date.now }
});

messageSchema.index({ profileId: 1, createdAt: 1 });

const userProfileSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
  preferredSubjects: [{ type: String }],
  createdAt: { type: Date, default: Date.now }
});

const learningMaterialSchema = new mongoose.Schema({
  subject: { type: String, required: true, trim: true },
  topic: { type: String, required: true, trim: true, maxlength: 120 },
  content: { type: String, required: true, trim: true, maxlength: 5000 },
  profileId: { type: mongoose.Schema.Types.ObjectId, ref: 'UserProfile', default: null, index: true },
  createdAt: { type: Date, default: Date.now }
});

learningMaterialSchema.index({ profileId: 1, subject: 1, createdAt: -1 });

const flashcardSchema = new mongoose.Schema({
  question: { type: String, required: true, trim: true, maxlength: 1000 },
  answer: { type: String, required: true, trim: true, maxlength: 5000 },
  subject: { type: String, default: 'general', trim: true },
  profileId: { type: mongoose.Schema.Types.ObjectId, ref: 'UserProfile', default: null, index: true },
  createdAt: { type: Date, default: Date.now }
});

flashcardSchema.index({ profileId: 1, subject: 1, createdAt: -1 });

const Message = mongoose.model('Message', messageSchema);
const UserProfile = mongoose.model('UserProfile', userProfileSchema);
const LearningMaterial = mongoose.model('LearningMaterial', learningMaterialSchema);
const Flashcard = mongoose.model('Flashcard', flashcardSchema);

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const getPagination = (query) => {
  const requestedLimit = parseInt(query.limit, 10);
  const requestedSkip = parseInt(query.skip, 10);
  const limit = Number.isNaN(requestedLimit) ? 100 : Math.min(Math.max(requestedLimit, 1), 100);
  const skip = Number.isNaN(requestedSkip) ? 0 : Math.max(requestedSkip, 0);
  return { limit, skip };
};

// ── Routes ───────────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to the BrainBytes API' });
});

app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  dbConnectionStatus.set(connected ? 1 : 0);
  res.status(200).json({
    status: 'ok',
    database: connected ? 'connected' : 'connecting',
    timestamp: new Date().toISOString()
  });
});

// Prometheus metrics endpoint — scraped by Grafana Cloud
app.get('/metrics', async (req, res) => {
  dbConnectionStatus.set(mongoose.connection.readyState === 1 ? 1 : 0);
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

// Messages
app.get('/api/messages', async (req, res) => {
  try {
    if (!req.query.profileId) return res.json([]);
    if (!isValidObjectId(req.query.profileId)) return res.status(400).json({ error: 'A valid student profile ID is required.' });

    const filter = {};
    if (req.query.subject && req.query.subject !== 'general') {
      filter.subject = req.query.subject;
    }
    filter.profileId = req.query.profileId;
    const { limit, skip } = getPagination(req.query);
    const messages = await Message.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit);
    res.json(messages.reverse());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/messages', async (req, res) => {
  try {
    const selectedSubject = req.body.subject || 'general';
    const profileId = req.body.profileId;
    const text = (req.body.text || '').trim();
    if (!profileId) return res.status(400).json({ error: 'A student profile is required to send messages.' });
    if (!isValidObjectId(profileId)) return res.status(400).json({ error: 'A valid student profile ID is required.' });
    if (!text) return res.status(400).json({ error: 'Message text is required.' });
    if (text.length > 1000) return res.status(400).json({ error: 'Message text must be 1000 characters or fewer.' });

    const subject = aiService.detectSubject(text, selectedSubject);
    const questionType = aiService.detectQuestionType(text);
    const sentiment = aiService.detectSentiment(text);

    const userMessage = new Message({
      text,
      isUser: true,
      subject,
      questionType,
      sentiment,
      profileId
    });
    await userMessage.save();

    // Track active session and message count for Prometheus
    if (profileId) recentSessions.add(profileId.toString());
    messagesSentTotal.inc({ subject });

    const aiEnd = aiResponseDuration.startTimer({ subject, source: 'api' });
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Request timeout')), 15000)
    );

    const aiResult = await Promise.race([
      aiService.generateResponse(text, selectedSubject),
      timeoutPromise
    ]).catch(error => {
      console.error('AI response timed out or failed:', error);
      return {
        category: 'error',
        response: "I'm sorry, I couldn't process your request in time. Please try again with a different question."
      };
    });
    aiEnd({ source: aiResult.category === 'error' ? 'error' : 'success' });

    const aiMessage = new Message({
      text: aiResult.response,
      isUser: false,
      subject: aiResult.category || subject,
      questionType: aiResult.questionType || questionType,
      sentiment: aiResult.sentiment || sentiment,
      profileId
    });
    await aiMessage.save();

    res.status(201).json({
      userMessage,
      aiMessage,
      category: aiResult.category,
      questionType: aiResult.questionType,
      sentiment: aiResult.sentiment
    });
  } catch (err) {
    console.error('Error in /api/messages route:', err);
    res.status(400).json({ error: err.message });
  }
});

// User Profiles
app.post('/api/profiles', async (req, res) => {
  try {
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim();
    if (!name) return res.status(400).json({ error: 'Student name is required.' });
    if (!email) return res.status(400).json({ error: 'Student email is required.' });

    const profile = new UserProfile({
      name,
      email,
      preferredSubjects: req.body.preferredSubjects || []
    });
    const savedProfile = await profile.save();
    res.status(201).json(savedProfile);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/profiles', async (req, res) => {
  try {
    const profiles = await UserProfile.find().sort({ createdAt: -1 });
    res.json(profiles);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/profiles/:id', async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(400).json({ error: 'A valid profile ID is required.' });
    const profile = await UserProfile.findById(req.params.id);
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/profiles/:id', async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(400).json({ error: 'A valid profile ID is required.' });
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim();
    if (!name) return res.status(400).json({ error: 'Student name is required.' });
    if (!email) return res.status(400).json({ error: 'Student email is required.' });

    const profile = await UserProfile.findByIdAndUpdate(
      req.params.id,
      { name, email, preferredSubjects: req.body.preferredSubjects || [] },
      { new: true, runValidators: true }
    );
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    res.json(profile);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/profiles/:id', async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(400).json({ error: 'A valid profile ID is required.' });
    const profile = await UserProfile.findByIdAndDelete(req.params.id);
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    res.json({ message: 'Profile deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Learning Materials
app.post('/api/materials', async (req, res) => {
  try {
    const topic = (req.body.topic || '').trim();
    const content = (req.body.content || '').trim();
    const subject = (req.body.subject || '').trim();
    if (!req.body.profileId) return res.status(400).json({ error: 'A student profile is required to save notes.' });
    if (!isValidObjectId(req.body.profileId)) return res.status(400).json({ error: 'A valid student profile ID is required.' });
    if (!subject || !topic || !content) return res.status(400).json({ error: 'Subject, topic, and content are required.' });

    const material = new LearningMaterial({
      subject,
      topic,
      content,
      profileId: req.body.profileId
    });
    const savedMaterial = await material.save();
    res.status(201).json(savedMaterial);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/materials', async (req, res) => {
  try {
    if (!req.query.profileId) return res.json([]);
    if (!isValidObjectId(req.query.profileId)) return res.status(400).json({ error: 'A valid student profile ID is required.' });

    const filter = { profileId: req.query.profileId };
    if (req.query.subject && req.query.subject !== 'general') {
      filter.subject = req.query.subject;
    }
    const materials = await LearningMaterial.find(filter).sort({ createdAt: -1 });
    res.json(materials);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/materials/:id', async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(400).json({ error: 'A valid material ID is required.' });
    if (!req.body.profileId) return res.status(400).json({ error: 'A student profile is required to update notes.' });
    if (!isValidObjectId(req.body.profileId)) return res.status(400).json({ error: 'A valid student profile ID is required.' });

    const topic = (req.body.topic || '').trim();
    const content = (req.body.content || '').trim();
    const subject = (req.body.subject || '').trim();
    if (!subject || !topic || !content) return res.status(400).json({ error: 'Subject, topic, and content are required.' });

    const material = await LearningMaterial.findOneAndUpdate(
      { _id: req.params.id, profileId: req.body.profileId },
      { subject, topic, content },
      { new: true, runValidators: true }
    );
    if (!material) return res.status(404).json({ error: 'Learning material not found' });
    res.json(material);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/materials/:id', async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(400).json({ error: 'A valid material ID is required.' });
    if (!req.query.profileId) return res.status(400).json({ error: 'A student profile is required to delete notes.' });
    if (!isValidObjectId(req.query.profileId)) return res.status(400).json({ error: 'A valid student profile ID is required.' });

    const material = await LearningMaterial.findOneAndDelete({ _id: req.params.id, profileId: req.query.profileId });
    if (!material) return res.status(404).json({ error: 'Learning material not found' });
    res.json({ message: 'Learning material deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Flashcards
app.post('/api/flashcards', async (req, res) => {
  try {
    const question = (req.body.question || '').trim();
    const answer = (req.body.answer || '').trim();
    if (!req.body.profileId) return res.status(400).json({ error: 'A student profile is required to save flashcards.' });
    if (!isValidObjectId(req.body.profileId)) return res.status(400).json({ error: 'A valid student profile ID is required.' });
    if (!question || !answer) return res.status(400).json({ error: 'Flashcard question and answer are required.' });

    const card = new Flashcard({
      question,
      answer,
      subject: req.body.subject || 'general',
      profileId: req.body.profileId
    });
    const saved = await card.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/flashcards', async (req, res) => {
  try {
    if (!req.query.profileId) return res.json([]);
    if (!isValidObjectId(req.query.profileId)) return res.status(400).json({ error: 'A valid student profile ID is required.' });

    const filter = { profileId: req.query.profileId };
    if (req.query.subject && req.query.subject !== 'general') filter.subject = req.query.subject;
    const cards = await Flashcard.find(filter).sort({ createdAt: -1 });
    res.json(cards);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/flashcards/:id', async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(400).json({ error: 'A valid flashcard ID is required.' });
    await Flashcard.findByIdAndDelete(req.params.id);
    res.json({ message: 'Flashcard deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;
