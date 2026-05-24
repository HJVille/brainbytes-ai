const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const aiService = require('./aiService');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

aiService.initializeAI();

mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  retryWrites: true
}).then(() => {
  console.log('Connected to MongoDB Atlas');
}).catch(err => {
  console.error('Failed to connect to MongoDB Atlas:', err);
});

// ── Schemas ──────────────────────────────────────────────────────────────────
const messageSchema = new mongoose.Schema({
  text: String,
  isUser: { type: Boolean, default: true },
  subject: { type: String, default: 'general' },
  questionType: { type: String, default: 'general' },
  sentiment: { type: String, default: 'neutral' },
  profileId: { type: mongoose.Schema.Types.ObjectId, ref: 'UserProfile', default: null },
  createdAt: { type: Date, default: Date.now }
});

const userProfileSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  preferredSubjects: [{ type: String }],
  createdAt: { type: Date, default: Date.now }
});

const learningMaterialSchema = new mongoose.Schema({
  subject: { type: String, required: true },
  topic: { type: String, required: true },
  content: { type: String, required: true },
  profileId: { type: mongoose.Schema.Types.ObjectId, ref: 'UserProfile', default: null },
  createdAt: { type: Date, default: Date.now }
});

const flashcardSchema = new mongoose.Schema({
  question: { type: String, required: true },
  answer: { type: String, required: true },
  subject: { type: String, default: 'general' },
  profileId: { type: mongoose.Schema.Types.ObjectId, ref: 'UserProfile', default: null },
  createdAt: { type: Date, default: Date.now }
});

const Message = mongoose.model('Message', messageSchema);
const UserProfile = mongoose.model('UserProfile', userProfileSchema);
const LearningMaterial = mongoose.model('LearningMaterial', learningMaterialSchema);
const Flashcard = mongoose.model('Flashcard', flashcardSchema);

// ── Routes ───────────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to the BrainBytes API' });
});

// Messages
app.get('/api/messages', async (req, res) => {
  try {
    if (!req.query.profileId) return res.json([]);
    const filter = {};
    if (req.query.subject && req.query.subject !== 'general') {
      filter.subject = req.query.subject;
    }
    filter.profileId = req.query.profileId;
    const messages = await Message.find(filter).sort({ createdAt: 1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/messages', async (req, res) => {
  try {
    const selectedSubject = req.body.subject || 'general';
    const profileId = req.body.profileId;
    if (!profileId) return res.status(400).json({ error: 'A student profile is required to send messages.' });
    const subject = aiService.detectSubject(req.body.text, selectedSubject);
    const questionType = aiService.detectQuestionType(req.body.text);
    const sentiment = aiService.detectSentiment(req.body.text);

    const userMessage = new Message({
      text: req.body.text,
      isUser: true,
      subject,
      questionType,
      sentiment,
      profileId
    });
    await userMessage.save();

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Request timeout')), 15000)
    );

    const aiResult = await Promise.race([
      aiService.generateResponse(req.body.text, selectedSubject),
      timeoutPromise
    ]).catch(error => {
      console.error('AI response timed out or failed:', error);
      return {
        category: 'error',
        response: "I'm sorry, I couldn't process your request in time. Please try again with a different question."
      };
    });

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
    const profile = new UserProfile({
      name: req.body.name,
      email: req.body.email,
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
    const profile = await UserProfile.findById(req.params.id);
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/profiles/:id', async (req, res) => {
  try {
    const profile = await UserProfile.findByIdAndUpdate(
      req.params.id,
      { name: req.body.name, email: req.body.email, preferredSubjects: req.body.preferredSubjects || [] },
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
    if (!req.body.profileId) return res.status(400).json({ error: 'A student profile is required to save notes.' });
    const material = new LearningMaterial({
      subject: req.body.subject,
      topic: req.body.topic,
      content: req.body.content,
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

// Flashcards
app.post('/api/flashcards', async (req, res) => {
  try {
    if (!req.body.profileId) return res.status(400).json({ error: 'A student profile is required to save flashcards.' });
    const card = new Flashcard({
      question: req.body.question,
      answer: req.body.answer,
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
    await Flashcard.findByIdAndDelete(req.params.id);
    res.json({ message: 'Flashcard deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
