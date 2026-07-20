import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import axios from 'axios';

const API_URL = 'https://brainbytes-ai-production-e5f7.up.railway.app';
const SanitizedHtml = dynamic(() => import('../components/SanitizedHtml'), { ssr: false });

const SUBJECT_META = {
  math:     { icon: '📐', label: 'Math',     bg: 'rgba(0,212,255,0.10)',   color: '#00D4FF', shadow: 'rgba(0,212,255,0.28)'   },
  science:  { icon: '🧪', label: 'Science',  bg: 'rgba(0,255,148,0.10)',   color: '#00FF94', shadow: 'rgba(0,255,148,0.24)'   },
  english:  { icon: '📖', label: 'English',  bg: 'rgba(168,85,247,0.12)',  color: '#A855F7', shadow: 'rgba(168,85,247,0.25)'  },
  filipino: { icon: '🌺', label: 'Filipino', bg: 'rgba(255,107,53,0.12)',  color: '#FF8A3D', shadow: 'rgba(255,107,53,0.25)'  },
  general:  { icon: '💬', label: 'General',  bg: 'rgba(255,184,0,0.10)',   color: '#FFB800', shadow: 'rgba(255,184,0,0.22)'   },
};

const QUICK_PROMPTS = {
  math:     ['Explain derivatives with examples', 'How do logarithms work?', 'Teach me probability and combinations'],
  science:  ['Explain chemical bonds', "What is Newton's third law?", 'How do genetics and Punnett squares work?'],
  english:  ['Help me write a thesis statement', 'Explain literary devices', 'How do I write a research paper?'],
  filipino: ['Ano ang tayutay at halimbawa?', 'Ipaliwanag ang pangngalan at pandiwa', 'Sino si Jose Rizal?'],
  general:  ['What is supply and demand?', 'Explain Philippine government branches', 'Help me review for college entrance exams'],
};

const GREETINGS = [
  n => `Hey ${n}! 👋 Ready to crush some studying today?`,
  n => `Welcome back, ${n}! 🌟 What are we learning today?`,
  n => `Hi ${n}! 😊 I'm here and ready to help you learn!`,
  n => `Hello ${n}! 🧠 Let's make today's study session awesome!`,
];

// ── Sub-components ────────────────────────────────────────────────────────────

function FloatingDecorations() {
  return (
    <div className="floating-bg" aria-hidden="true">
      <svg className="neural-wave" viewBox="0 0 1200 800" preserveAspectRatio="none">
        <path className="wave-path wave-cyan" d="M-50 210 C140 80 260 340 430 210 S760 110 930 250 S1110 410 1250 250" />
        <path className="wave-path wave-amber" d="M-60 510 C130 350 300 620 470 480 S730 330 910 520 S1090 700 1260 500" />
        <path className="wave-path wave-purple" d="M-40 360 C150 250 290 430 460 350 S770 240 950 380 S1120 520 1240 390" />
      </svg>
      <span className="float-el el-1" />
      <span className="float-el el-2" />
      <span className="float-el el-3" />
      <span className="float-el el-4" />
      <span className="float-el el-5" />
      <span className="float-el el-6" />
      <span className="float-el el-7" />
      <span className="float-el el-8" />
    </div>
  );
}


function ProfileModal({ profiles, onSelect, onProfileUpdated, onProfileDeleted }) {
  const [showForm, setShowForm] = useState(profiles.length === 0);
  const [name, setName]         = useState('');
  const [saving, setSaving]     = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editProfile, setEditProfile] = useState({ name: '', email: '', preferredSubjects: [] });

  useEffect(() => {
    if (profiles.length > 0) setShowForm(false);
  }, [profiles.length]);

  const handleCreate = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await axios.post(`${API_URL}/api/profiles`, {
        name: name.trim(),
        email: `${name.trim().toLowerCase().replace(/\s+/g, '.')}@student.local`,
        preferredSubjects: [],
      });
      onSelect(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (profile) => {
    setEditingId(profile._id);
    setEditProfile({
      name: profile.name || '',
      email: profile.email || '',
      preferredSubjects: profile.preferredSubjects || [],
    });
  };

  const handleUpdate = async (id) => {
    if (!editProfile.name.trim() || !editProfile.email.trim()) return;
    try {
      const res = await axios.put(`${API_URL}/api/profiles/${id}`, editProfile);
      onProfileUpdated(res.data);
      setEditingId(null);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API_URL}/api/profiles/${id}`);
      onProfileDeleted(id);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="welcome-shell">
      <div className="welcome-bg-shape shape-one" />
      <div className="welcome-bg-shape shape-two" />

      <div className="welcome-content">
        <section className="welcome-hero">
          <div className="welcome-brand">
            <img src="/brainbytes-logo.jpeg" alt="BrainBytes logo" className="welcome-logo" />
            <div>
              <div className="welcome-brand-sub">AI Tutoring Platform</div>
            </div>
          </div>

          <h1>Easy-to-use AI study hub for Filipino learners</h1>
          <p>
            Chat with Brainy, save flashcards, review notes, and practice topics from Grade 7 to college in one friendly workspace.
          </p>

          <div className="welcome-tabs" aria-hidden="true">
            <span>AI Tutor</span>
            <span>Flashcards</span>
            <span>Quiz Mode</span>
            <span>My Notes</span>
          </div>

          <div className="device-stage" aria-hidden="true">
            <div className="device-menu">
              <span className="active">Virtual Tutor</span>
              <span>Study Notes</span>
              <span>Self Quiz</span>
              <span>Progress</span>
            </div>
            <div className="laptop-mockup">
              <div className="mockup-topbar">
                <span />
                <span />
                <span />
                <strong>BrainBytes Classroom</strong>
              </div>
              <div className="mockup-body">
                <div className="mockup-video">
                  <img src="/brainy.png" alt="" />
                  <small>Brainy is online</small>
                </div>
                <div className="mockup-board">
                  <div className="orbit orbit-a" />
                  <div className="orbit orbit-b" />
                  <div className="orbit-dot d1" />
                  <div className="orbit-dot d2" />
                  <div className="orbit-dot d3" />
                  <strong>Photosynthesis</strong>
                  <button>Start quiz</button>
                </div>
              </div>
            </div>
            <div className="phone-mockup">
              <div className="phone-screen">
                <strong>Flashcard</strong>
                <span>What is mitosis?</span>
                <button>Reveal</button>
              </div>
            </div>
          </div>
        </section>

        <aside className="welcome-auth">
          <img src="/brainy.png" alt="Brainy" className="modal-brainy-img" />
          <h2 className="modal-title">{showForm ? 'Create your study account' : 'Welcome back'}</h2>
          <p className="modal-subtitle">
            {showForm
              ? 'Save your chats, flashcards, and notes under your own student profile.'
              : 'Choose your profile and continue your learning session.'}
          </p>

          {!showForm && profiles.length > 0 && (
            <div className="modal-profiles">
              {profiles.map(p => (
                <div key={p._id} className="modal-profile-row">
                  {editingId === p._id ? (
                    <div className="profile-edit-form">
                      <input
                        className="profile-edit-input"
                        value={editProfile.name}
                        onChange={e => setEditProfile({ ...editProfile, name: e.target.value })}
                        placeholder="Name"
                      />
                      <input
                        className="profile-edit-input"
                        type="email"
                        value={editProfile.email}
                        onChange={e => setEditProfile({ ...editProfile, email: e.target.value })}
                        placeholder="Email"
                      />
                      <div className="pref-subjects-label">Preferred subjects:</div>
                      <div className="pref-subjects">
                        {['math', 'science', 'english', 'filipino'].map(subj => (
                          <label key={subj} className="pref-subj-check">
                            <input
                              type="checkbox"
                              checked={editProfile.preferredSubjects.includes(subj)}
                              onChange={e => {
                                const updated = e.target.checked
                                  ? [...editProfile.preferredSubjects, subj]
                                  : editProfile.preferredSubjects.filter(s => s !== subj);
                                setEditProfile({ ...editProfile, preferredSubjects: updated });
                              }}
                            />
                            {SUBJECT_META[subj].icon} {SUBJECT_META[subj].label}
                          </label>
                        ))}
                      </div>
                      <div className="profile-edit-actions">
                        <button className="btn primary btn-sm" onClick={() => handleUpdate(p._id)}>Save</button>
                        <button className="btn ghost btn-sm" onClick={() => setEditingId(null)}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <button className="modal-profile-btn" onClick={() => onSelect(p)}>
                        <span className="modal-p-avatar">{p.name[0]?.toUpperCase()}</span>
                        <span className="modal-p-name">{p.name}</span>
                        <span className="modal-p-arrow">→</span>
                      </button>
                      <div className="modal-profile-actions">
                        <button className="profile-action-btn" title="Edit" onClick={() => startEdit(p)}>✏️</button>
                        <button className="profile-action-btn delete" title="Delete" onClick={() => handleDelete(p._id)}>🗑️</button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}

          {showForm && (
            <div className="modal-form">
              <input
                className="modal-input"
                placeholder="Student name"
                value={name}
                onChange={e => setName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreate()}
                autoFocus
              />
              <button
                className="btn primary"
                style={{ width: '100%' }}
                onClick={handleCreate}
                disabled={!name.trim() || saving}
              >
                {saving ? 'Creating...' : 'Start Learning →'}
              </button>
              {profiles.length > 0 && (
                <button className="modal-back-btn" onClick={() => setShowForm(false)}>I already have a profile</button>
              )}
            </div>
          )}

          {!showForm && (
            <button className="modal-add-btn" onClick={() => setShowForm(true)}>Create a new student profile</button>
          )}

          <div className="profile-required-note">Choose or create a profile to open your private study workspace.</div>
        </aside>
      </div>
    </div>
  );
}

function UserAvatar({ profile, size = 30 }) {
  if (profile) {
    return (
      <span className="p-avatar" style={{ width: size, height: size, fontSize: size * 0.43, flexShrink: 0 }}>
        {profile.name[0]?.toUpperCase()}
      </span>
    );
  }
  return <span style={{ fontSize: 20, lineHeight: 1 }}>👤</span>;
}

function formatLabel(value) {
  if (!value) return 'General';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function Home() {
  const [messages, setMessages]               = useState([]);
  const [profiles, setProfiles]               = useState([]);
  const [materials, setMaterials]             = useState([]);
  const [flashcards, setFlashcards]           = useState([]);
  const [newMessage, setNewMessage]           = useState('');
  const [selectedSubject, setSelectedSubject] = useState('general');
  const [loading, setLoading]                 = useState(true);
  const [isTyping, setIsTyping]               = useState(false);
  const [activeProfile, setActiveProfile]     = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(true);
  const [heroHidden, setHeroHidden]           = useState(false);

  // Quiz
  const [quizMode, setQuizMode]         = useState(false);
  const [quizIndex, setQuizIndex]       = useState(0);
  const [quizRevealed, setQuizRevealed] = useState(false);
  const [quizCorrect, setQuizCorrect]   = useState(0);
  const [quizWrong, setQuizWrong]       = useState(0);
  const [quizDone, setQuizDone]         = useState(false);
  const [quizOrder, setQuizOrder]       = useState([]);

  // Profile editing (CRUD)
  const [editingProfileId, setEditingProfileId] = useState(null);
  const [editForm, setEditForm]                 = useState({ name: '', email: '', preferredSubjects: [] });
  const [editingMaterialId, setEditingMaterialId] = useState(null);
  const [materialEditForm, setMaterialEditForm]   = useState({ subject: 'math', topic: '', content: '' });

  // Forms
  const [profileForm, setProfileForm]   = useState({ name: '', email: '' });
  const [materialForm, setMaterialForm] = useState({ subject: 'math', topic: '', content: '' });

  const messageEndRef = useRef(null);
  const composerRef   = useRef(null);
  const chatPanelRef  = useRef(null);

  // Derived
  const subjectMeta      = SUBJECT_META[selectedSubject] || SUBJECT_META.general;
  const orderedCards     = quizOrder.length ? quizOrder.map(i => flashcards[i]) : flashcards;
  const currentCard      = orderedCards[quizIndex];
  const firstName        = activeProfile?.name.split(' ')[0];
  const greeting         = activeProfile
    ? GREETINGS[activeProfile.name.length % GREETINGS.length](firstName)
    : null;

  // ── Data fetchers ───────────────────────────────────────────────────────────

  const fetchMessages = async (subject = selectedSubject, profileId = activeProfile?._id) => {
    try {
      if (!profileId) {
        setMessages([]);
        return;
      }
      const p = new URLSearchParams();
      if (subject && subject !== 'general') p.set('subject', subject);
      p.set('profileId', profileId);
      const res = await axios.get(`${API_URL}/api/messages${p.toString() ? `?${p}` : ''}`);
      setMessages(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchProfiles = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/profiles`);
      setProfiles(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchMaterials = async (subject = selectedSubject, profileId = activeProfile?._id) => {
    try {
      if (!profileId) {
        setMaterials([]);
        return;
      }
      const p = new URLSearchParams();
      p.set('profileId', profileId);
      if (subject && subject !== 'general') p.set('subject', subject);
      const res = await axios.get(`${API_URL}/api/materials?${p}`);
      setMaterials(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchFlashcards = async (profileId = activeProfile?._id) => {
    try {
      if (!profileId) {
        setFlashcards([]);
        return;
      }
      const res = await axios.get(`${API_URL}/api/flashcards?profileId=${profileId}`);
      setFlashcards(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleSubjectChange = (subject) => {
    setSelectedSubject(subject);
    setLoading(true);
    fetchMessages(subject, activeProfile?._id);
    fetchMaterials(subject, activeProfile?._id);
  };

  const handleProfileSelect = (profile) => {
    setShowProfileModal(false);
    if (activeProfile?._id === profile._id) return;
    setActiveProfile(profile);
    setLoading(true);
    fetchMessages(selectedSubject, profile._id);
    fetchMaterials(selectedSubject, profile._id);
    fetchFlashcards(profile._id);
  };

  const handleLogout = () => {
    setActiveProfile(null);
    setMessages([]);
    setMaterials([]);
    setFlashcards([]);
    setQuizMode(false);
    setQuizDone(false);
    setLoading(false);
    setShowProfileModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeProfile) {
      setShowProfileModal(true);
      return;
    }
    if (!newMessage.trim()) return;
    try {
      setIsTyping(true);
      const userMsg = newMessage;
      setNewMessage('');
      const temp = { _id: Date.now().toString(), text: userMsg, isUser: true, subject: selectedSubject, createdAt: new Date().toISOString() };
      setMessages(prev => [...prev, temp]);

      const res = await axios.post(`${API_URL}/api/messages`, {
        text: userMsg,
        subject: selectedSubject,
        profileId: activeProfile._id,
      });
      setMessages(prev => [...prev.filter(m => m._id !== temp._id), res.data.userMessage, res.data.aiMessage]);
    } catch (e) {
      console.error(e);
      setMessages(prev => [...prev, {
        _id: Date.now().toString(),
        text: "Sorry, I couldn't process that. Please try again.",
        isUser: false,
        subject: selectedSubject,
        createdAt: new Date().toISOString(),
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSaveFlashcard = async (aiMsg, idx) => {
    if (!activeProfile) {
      setShowProfileModal(true);
      return;
    }
    const userMsg = messages.slice(0, idx).reverse().find(m => m.isUser);
    if (!userMsg) return;
    try {
      await axios.post(`${API_URL}/api/flashcards`, {
        question: userMsg.text,
        answer: aiMsg.text,
        subject: aiMsg.subject || selectedSubject,
        profileId: activeProfile._id,
      });
      fetchFlashcards(activeProfile._id);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteFlashcard = async (cardId) => {
    try {
      await axios.delete(`${API_URL}/api/flashcards/${cardId}`);
      setFlashcards(prev => prev.filter(c => c._id !== cardId));
    } catch (e) {
      console.error(e);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!profileForm.name.trim()) return;
    try {
      const email = profileForm.email.trim() || `${profileForm.name.trim().toLowerCase().replace(/\s+/g, '.')}@student.local`;
      await axios.post(`${API_URL}/api/profiles`, { name: profileForm.name, email, preferredSubjects: [] });
      setProfileForm({ name: '', email: '' });
      fetchProfiles();
    } catch (e) {
      console.error(e);
    }
  };

  const handleProfileUpdate = async (id) => {
    try {
      const res = await axios.put(`${API_URL}/api/profiles/${id}`, editForm);
      updateProfileState(res.data);
      setEditingProfileId(null);
    } catch (e) {
      console.error(e);
    }
  };

  const updateProfileState = (profile) => {
    setProfiles(prev => prev.map(p => p._id === profile._id ? profile : p));
    if (activeProfile?._id === profile._id) setActiveProfile(profile);
  };

  const deleteProfileState = (id) => {
    setProfiles(prev => prev.filter(p => p._id !== id));
    if (activeProfile?._id === id) {
      handleLogout();
    }
    if (editingProfileId === id) setEditingProfileId(null);
  };

  const handleProfileDelete = async (id) => {
    try {
      await axios.delete(`${API_URL}/api/profiles/${id}`);
      deleteProfileState(id);
    } catch (e) {
      console.error(e);
    }
  };

  const handleMaterialSubmit = async (e) => {
    e.preventDefault();
    if (!activeProfile) {
      setShowProfileModal(true);
      return;
    }
    if (!materialForm.topic.trim() || !materialForm.content.trim()) return;
    try {
      const subject = selectedSubject !== 'general' ? selectedSubject : materialForm.subject;
      await axios.post(`${API_URL}/api/materials`, { ...materialForm, subject, profileId: activeProfile._id });
      setMaterialForm({ ...materialForm, topic: '', content: '' });
      fetchMaterials(selectedSubject, activeProfile._id);
    } catch (e) {
      console.error(e);
    }
  };

  const startMaterialEdit = (material) => {
    setEditingMaterialId(material._id);
    setMaterialEditForm({
      subject: material.subject || 'general',
      topic: material.topic || '',
      content: material.content || '',
    });
  };

  const handleMaterialUpdate = async (id) => {
    if (!activeProfile) {
      setShowProfileModal(true);
      return;
    }
    if (!materialEditForm.topic.trim() || !materialEditForm.content.trim()) return;
    try {
      const res = await axios.put(`${API_URL}/api/materials/${id}`, {
        ...materialEditForm,
        profileId: activeProfile._id,
      });
      setMaterials(prev => prev.map(m => m._id === id ? res.data : m));
      setEditingMaterialId(null);
    } catch (e) {
      console.error(e);
    }
  };

  const handleMaterialDelete = async (id) => {
    if (!activeProfile) {
      setShowProfileModal(true);
      return;
    }
    try {
      await axios.delete(`${API_URL}/api/materials/${id}?profileId=${activeProfile._id}`);
      setMaterials(prev => prev.filter(m => m._id !== id));
      if (editingMaterialId === id) setEditingMaterialId(null);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAskAboutCard = (card) => {
    setNewMessage(`Can you explain more about: ${card.question}`);
    chatPanelRef.current?.scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => composerRef.current?.focus(), 400);
  };

  // Quiz helpers
  const startQuizMode = () => {
    setQuizMode(true);
    setQuizIndex(0);
    setQuizRevealed(false);
    setQuizCorrect(0);
    setQuizWrong(0);
    setQuizDone(false);
    setQuizOrder([]);
  };

  const shuffleAndQuiz = () => {
    const indices = [...Array(flashcards.length).keys()];
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    setQuizOrder(indices);
    setQuizIndex(0);
    setQuizRevealed(false);
    setQuizCorrect(0);
    setQuizWrong(0);
    setQuizDone(false);
    setQuizMode(true);
  };

  const handleQuizAnswer = (correct) => {
    if (correct) setQuizCorrect(c => c + 1);
    else setQuizWrong(w => w + 1);
    if (quizIndex === orderedCards.length - 1) {
      setQuizDone(true);
    } else {
      setQuizIndex(i => i + 1);
      setQuizRevealed(false);
    }
  };

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    fetchProfiles();
    setMessages([]);
    setMaterials([]);
    setFlashcards([]);
    setLoading(false);
  }, []);

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="app-root">
      <FloatingDecorations />

      {showProfileModal && !activeProfile && (
        <ProfileModal
          profiles={profiles}
          onSelect={handleProfileSelect}
          onProfileUpdated={updateProfileState}
          onProfileDeleted={deleteProfileState}
        />
      )}

      {/* NAVBAR */}
      <header className="navbar">
        <div className="logo">
          <img src="/brainbytes-logo.jpeg" alt="BrainBytes" className="navbar-logo-img" />
        </div>
        <div className="nav-links">
          <a href="#dashboard">Dashboard</a>
          <a href="#materials">My Notes</a>
          <a href="#flashcards">Flashcards</a>
          <a href="#profile">Profile</a>
        </div>
        <div className="cta">
          {activeProfile ? (
            <button className="navbar-profile-btn" onClick={() => document.getElementById('profile')?.scrollIntoView({ behavior: 'smooth' })} title="View current profile">
              <span className="p-avatar" style={{ width: 22, height: 22, fontSize: 10 }}>
                {activeProfile.name[0]?.toUpperCase()}
              </span>
              {firstName}
            </button>
          ) : (
            <button className="btn ghost" onClick={() => setShowProfileModal(true)}>👤 Select Profile</button>
          )}
          <button className="btn primary" onClick={() => chatPanelRef.current?.scrollIntoView({ behavior: 'smooth' })}>Start Learning</button>
        </div>
      </header>

      <main className="app-container">

        {/* COMPACT HERO BANNER */}
        {!heroHidden && (
          <section className="hero-banner">
            <div className="hero-banner-left">
              <img src="/brainy.png" alt="Brainy" className="hero-banner-img" />
              <div>
                <div className="hero-banner-title">
                  {activeProfile
                    ? `Hey ${firstName}! Ready to learn? 🌟`
                    : 'Your personal AI tutor, always ready to help'}
                </div>
                <div className="hero-banner-sub">Math · Science · English · Filipino — Grade 7 to College</div>
              </div>
            </div>
            <div className="hero-banner-right">
              <div className="hero-stats">
                <div className="stat-item"><strong>4</strong><span>Subjects</span></div>
                <div className="stat-divider" />
                <div className="stat-item"><strong>AI</strong><span>Powered</span></div>
                <div className="stat-divider" />
                <div className="stat-item"><strong>Free</strong><span>to Use</span></div>
              </div>
              <button className="hero-dismiss-btn" onClick={() => setHeroHidden(true)} aria-label="Dismiss banner">×</button>
            </div>
          </section>
        )}

        {/* DASHBOARD */}
        <section className="dashboard-section" id="dashboard">
          <h2 className="dashboard-heading">
            {activeProfile ? `${firstName}'s Dashboard` : 'Learning Dashboard'}
          </h2>
          <div className="dashboard-summary">
            <div className="dash-stat-card">
              <div className="dash-stat-value">{messages.filter(m => m.isUser).length}</div>
              <div className="dash-stat-label">Questions Asked</div>
            </div>
            <div className="dash-stat-card">
              <div className="dash-stat-value">{materials.length}</div>
              <div className="dash-stat-label">Notes Saved</div>
            </div>
            <div className="dash-stat-card">
              <div className="dash-stat-value">{flashcards.length}</div>
              <div className="dash-stat-label">Flashcards</div>
            </div>
            <div className="dash-stat-card">
              <div className="dash-stat-value">{profiles.length}</div>
              <div className="dash-stat-label">Profiles</div>
            </div>
          </div>
          <div className="dashboard-panels">
            <div className="dash-panel">
              <div className="dash-panel-title">💬 Recent Questions</div>
              {messages.filter(m => m.isUser).length === 0 ? (
                <div className="dash-empty">No questions yet — start chatting below!</div>
              ) : (
                messages.filter(m => m.isUser).slice(-5).reverse().map(m => (
                  <div key={m._id} className="dash-recent-item">
                    <span className="dash-recent-icon">{SUBJECT_META[m.subject]?.icon || '💬'}</span>
                    <span className="dash-recent-text">{m.text}</span>
                    <span className="dash-recent-time">
                      {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))
              )}
            </div>
            <div className="dash-panel">
              <div className="dash-panel-title">📝 Recent Notes</div>
              {materials.length === 0 ? (
                <div className="dash-empty">No notes yet — save your first one below!</div>
              ) : (
                materials.slice(0, 4).map(m => (
                  <div key={m._id} className="dash-recent-item">
                    <span className="dash-recent-icon">{SUBJECT_META[m.subject]?.icon || '📝'}</span>
                    <span className="dash-recent-text"><strong>{m.topic}</strong></span>
                    <span className="dash-recent-time">{SUBJECT_META[m.subject]?.label || m.subject}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* MAIN GRID */}
        <div className="grid-layout" style={{ marginTop: 14 }}>

          {/* SIDEBAR */}
          <aside className="sidebar">

            {/* Subject cards — single source of truth, no dropdown in chat */}
            <div className="card">
              <h3 style={{ marginTop: 0, marginBottom: 12 }}>📚 Subjects</h3>
              <div className="subjects">
                {Object.entries(SUBJECT_META).filter(([k]) => k !== 'general').map(([key, meta]) => (
                  <div
                    key={key}
                    className={`subject-card${selectedSubject === key ? ' active' : ''}`}
                    style={{ '--subj-bg': meta.bg, '--subj-color': meta.color, '--subj-shadow': meta.shadow }}
                    onClick={() => handleSubjectChange(key)}
                    role="button" tabIndex={0}
                    onKeyDown={e => e.key === 'Enter' && handleSubjectChange(key)}
                  >
                    <span className="subj-icon">{meta.icon}</span>
                    <span>{meta.label}</span>
                  </div>
                ))}
                <div
                  className={`subject-card${selectedSubject === 'general' ? ' active' : ''}`}
                  style={{ '--subj-bg': SUBJECT_META.general.bg, '--subj-color': SUBJECT_META.general.color, '--subj-shadow': SUBJECT_META.general.shadow }}
                  onClick={() => handleSubjectChange('general')}
                  role="button" tabIndex={0}
                  onKeyDown={e => e.key === 'Enter' && handleSubjectChange('general')}
                >
                  <span className="subj-icon">💬</span>
                  <span>General</span>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="card dashboard-cards">
              <div className="dash-small">
                <div className="dash-value">{messages.length}</div>
                <div className="dash-label">Questions</div>
              </div>
              <div className="dash-small">
                <div className="dash-value">{flashcards.length}</div>
                <div className="dash-label">Flashcards</div>
              </div>
            </div>

            {/* Profile panel */}
            <div className="card profile-panel" id="profile">
              <div className="profile-title">👤 Student Profiles</div>
              {activeProfile ? (
                <div className="active-profile-bar">
                  <span>Logged in as <strong>{activeProfile.name}</strong></span>
                  <button className="logout-btn" onClick={() => {
                    handleLogout();
                  }}>Log out</button>
                </div>
              ) : (
                <button className="btn primary btn-sm" style={{ width: '100%', marginBottom: 10 }} onClick={() => setShowProfileModal(true)}>
                  👤 Select Profile
                </button>
              )}
              {!activeProfile && (
                <form onSubmit={handleProfileSubmit} className="profile-form">
                  <input
                    value={profileForm.name}
                    onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
                    placeholder="Student name"
                  />
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={e => setProfileForm({ ...profileForm, email: e.target.value })}
                    placeholder="Email (optional)"
                  />
                  <button className="btn ghost btn-sm" type="submit">Add Student</button>
                </form>
              )}
              {activeProfile ? (
                <div className="profile-locked-session">
                  {editingProfileId === activeProfile._id ? (
                    <div className="profile-edit-form">
                      <input
                        className="profile-edit-input"
                        value={editForm.name}
                        onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                        placeholder="Name"
                      />
                      <input
                        className="profile-edit-input"
                        type="email"
                        value={editForm.email}
                        onChange={e => setEditForm({ ...editForm, email: e.target.value })}
                        placeholder="Email"
                      />
                      <div className="pref-subjects-label">Preferred subjects:</div>
                      <div className="pref-subjects">
                        {['math', 'science', 'english', 'filipino'].map(subj => (
                          <label key={subj} className="pref-subj-check">
                            <input
                              type="checkbox"
                              checked={editForm.preferredSubjects.includes(subj)}
                              onChange={e => {
                                const updated = e.target.checked
                                  ? [...editForm.preferredSubjects, subj]
                                  : editForm.preferredSubjects.filter(s => s !== subj);
                                setEditForm({ ...editForm, preferredSubjects: updated });
                              }}
                            />
                            {SUBJECT_META[subj].icon} {SUBJECT_META[subj].label}
                          </label>
                        ))}
                      </div>
                      <div className="profile-edit-actions">
                        <button className="btn primary btn-sm" onClick={() => handleProfileUpdate(activeProfile._id)}>Save</button>
                        <button className="btn ghost btn-sm" onClick={() => setEditingProfileId(null)}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="profile-chip active locked">
                        <span className="p-avatar">{activeProfile.name?.[0]?.toUpperCase() || '?'}</span>
                        <span className="p-name">{activeProfile.name}</span>
                        {activeProfile.preferredSubjects?.length > 0 && (
                          <span className="p-subj-icons">
                            {activeProfile.preferredSubjects.map(s => SUBJECT_META[s]?.icon).join('')}
                          </span>
                        )}
                        <span className="p-active-dot">●</span>
                      </div>
                      <div className="profile-edit-actions">
                        <button
                          className="btn ghost btn-sm"
                          onClick={() => {
                            setEditingProfileId(activeProfile._id);
                            setEditForm({
                              name: activeProfile.name,
                              email: activeProfile.email,
                              preferredSubjects: activeProfile.preferredSubjects || [],
                            });
                          }}
                        >
                          Edit Profile
                        </button>
                        <button className="btn ghost btn-sm" onClick={() => handleProfileDelete(activeProfile._id)}>
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                  <div className="session-lock-note">
                    Your workspace is locked to this profile. Log out first to use another student profile.
                  </div>
                </div>
              ) : profiles.length > 0 && (
                <div className="profile-list">
                  {profiles.map(p => (
                    <div key={p._id} className="profile-chip-wrap">
                      {editingProfileId === p._id ? (
                        <div className="profile-edit-form">
                          <input
                            className="profile-edit-input"
                            value={editForm.name}
                            onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                            placeholder="Name"
                          />
                          <input
                            className="profile-edit-input"
                            type="email"
                            value={editForm.email}
                            onChange={e => setEditForm({ ...editForm, email: e.target.value })}
                            placeholder="Email"
                          />
                          <div className="pref-subjects-label">Preferred subjects:</div>
                          <div className="pref-subjects">
                            {['math', 'science', 'english', 'filipino'].map(subj => (
                              <label key={subj} className="pref-subj-check">
                                <input
                                  type="checkbox"
                                  checked={editForm.preferredSubjects.includes(subj)}
                                  onChange={e => {
                                    const updated = e.target.checked
                                      ? [...editForm.preferredSubjects, subj]
                                      : editForm.preferredSubjects.filter(s => s !== subj);
                                    setEditForm({ ...editForm, preferredSubjects: updated });
                                  }}
                                />
                                {SUBJECT_META[subj].icon} {SUBJECT_META[subj].label}
                              </label>
                            ))}
                          </div>
                          <div className="profile-edit-actions">
                            <button className="btn primary btn-sm" onClick={() => handleProfileUpdate(p._id)}>Save</button>
                            <button className="btn ghost btn-sm" onClick={() => setEditingProfileId(null)}>Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <div
                          className={`profile-chip${activeProfile?._id === p._id ? ' active' : ''}`}
                          onClick={() => handleProfileSelect(p)}
                          title={activeProfile?._id === p._id ? 'Click to log out' : 'Click to log in'}
                        >
                          <span className="p-avatar">{p.name?.[0]?.toUpperCase() || '?'}</span>
                          <span className="p-name">{p.name}</span>
                          {p.preferredSubjects?.length > 0 && (
                            <span className="p-subj-icons">
                              {p.preferredSubjects.map(s => SUBJECT_META[s]?.icon).join('')}
                            </span>
                          )}
                          {activeProfile?._id === p._id && <span className="p-active-dot">●</span>}
                          <div className="profile-chip-actions" onClick={e => e.stopPropagation()}>
                            <button
                              className="profile-action-btn"
                              title="Edit"
                              onClick={() => {
                                setEditingProfileId(p._id);
                                setEditForm({ name: p.name, email: p.email, preferredSubjects: p.preferredSubjects || [] });
                              }}
                            >✏️</button>
                            <button
                              className="profile-action-btn delete"
                              title="Delete"
                              onClick={() => handleProfileDelete(p._id)}
                            >🗑️</button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* MAIN PANEL */}
          <section className="main-panel">

            {/* CHAT */}
            <div className="card chat-panel" ref={chatPanelRef}>
              <div className="chat-header">
                <div className="chat-header-left">
                  <div className="ai-avatar-badge">
                    <img src="/brainy.png" alt="Brainy" className="brainy-avatar" />
                  </div>
                  <div>
                    <div className="chat-title">BrainBytes AI Tutor</div>
                    <div className="chat-subtitle">
                      <span className="online-dot" />
                      {activeProfile ? `Chatting as ${firstName}` : 'Always online · Ready to help'}
                    </div>
                  </div>
                </div>
                <div className="chat-subject-pill">
                  {subjectMeta.icon} {subjectMeta.label}
                </div>
              </div>

              <div className="messages">
                {loading ? (
                  <div className="chat-empty">
                    <div className="typing"><span /><span /><span /></div>
                    <p>Loading conversation...</p>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="chat-empty">
                    <div className="greeting-avatar">
                      <img src="/brainy.png" alt="Brainy" className="greeting-img" />
                    </div>
                    <h4>{greeting || 'Ready to help you learn!'}</h4>
                    <p>
                      {activeProfile
                        ? `Ask me anything about ${subjectMeta.label} — explanations, examples, practice problems, definitions!`
                        : 'Select or create a profile first so your chats, notes, and flashcards stay private.'}
                    </p>
                    {activeProfile ? (
                      <div className="quick-prompts">
                        {(QUICK_PROMPTS[selectedSubject] || QUICK_PROMPTS.general).map((prompt, i) => (
                          <button key={i} className="quick-prompt-btn" onClick={() => setNewMessage(prompt)}>
                            {prompt}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <button className="btn primary btn-sm" onClick={() => setShowProfileModal(true)}>Select Profile</button>
                    )}
                  </div>
                ) : (
                  messages.map((message, idx) => (
                    <div key={message._id} className={`message ${message.isUser ? 'user' : 'ai'} fade-in`}>
                      {!message.isUser && (
                        <div className="msg-avatar ai-msg-avatar">
                          <img src="/brainy.png" alt="Brainy" className="brainy-msg" />
                        </div>
                      )}
                      <div className="msg-bubble">
                        <div className="msg-text"><SanitizedHtml source={message.text} /></div>
                        <div className="msg-footer">
                          <div className="meta">
                            {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                          {!message.isUser && (
                            <button className="save-card-btn" onClick={() => handleSaveFlashcard(message, idx)} title="Save as Flashcard">
                              💾 Save Card
                            </button>
                          )}
                        </div>
                      </div>
                      {message.isUser && (
                        <div className="msg-avatar user-msg-avatar">
                          <UserAvatar profile={activeProfile} size={30} />
                        </div>
                      )}
                    </div>
                  ))
                )}
                {isTyping && (
                  <div className="message ai fade-in">
                    <div className="msg-avatar ai-msg-avatar">
                      <img src="/brainy.png" alt="Brainy" className="brainy-msg" />
                    </div>
                    <div className="msg-bubble">
                      <div className="typing"><span /><span /><span /></div>
                    </div>
                  </div>
                )}
                <div ref={messageEndRef} />
              </div>

              <form onSubmit={handleSubmit} className="composer">
                <input
                  ref={composerRef}
                  type="text"
                  value={newMessage}
                  onChange={e => setNewMessage(e.target.value)}
                  placeholder={`Ask about ${subjectMeta.label}...`}
                  disabled={isTyping || !activeProfile}
                />
                <button type="submit" className="send-btn" disabled={isTyping || !activeProfile || !newMessage.trim()} aria-label="Send">
                  {isTyping ? (
                    <span className="typing"><span /><span /><span /></span>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                      <path d="M2 9h14M9 2l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
              </form>
            </div>

            {/* FLASHCARDS */}
            <div className="card" id="flashcards">
              <div className="flashcard-header">
                <h3 style={{ margin: 0 }}>
                  🃏 Flashcards
                  {flashcards.length > 0 && <span className="count-badge">{flashcards.length}</span>}
                </h3>
                <div className="flashcard-header-right">
                  {flashcards.length > 0 && (
                    <>
                      <button className="btn ghost btn-sm" onClick={shuffleAndQuiz} title="Shuffle cards and start quiz">
                        🔀 Shuffle
                      </button>
                      <button
                        className={`btn ${quizMode ? 'ghost' : 'primary'} btn-sm`}
                        onClick={() => quizMode ? setQuizMode(false) : startQuizMode()}
                      >
                        {quizMode ? '📋 List' : '🎯 Quiz'}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {flashcards.length === 0 ? (
                <div className="empty-materials" style={{ marginTop: 12 }}>
                  {activeProfile ? <>No flashcards yet — hit <strong>💾 Save Card</strong> on any AI response to save it here.</> : 'Select a profile to view your private flashcards.'}
                </div>
              ) : quizMode ? (
                <div className="quiz-panel">
                  {quizDone ? (
                    // Score screen
                    <div className="quiz-score-final">
                      <div className="quiz-score-emoji">
                        {quizCorrect === orderedCards.length ? '🏆' : quizCorrect > quizWrong ? '🌟' : '💪'}
                      </div>
                      <h3 style={{ margin: '8px 0 4px' }}>Quiz Complete!</h3>
                      <div className="quiz-score-row">
                        <span className="score-correct">✅ {quizCorrect} correct</span>
                        <span className="score-wrong">❌ {quizWrong} wrong</span>
                      </div>
                      <div className="quiz-score-pct">
                        {Math.round((quizCorrect / orderedCards.length) * 100)}%
                        {quizCorrect === orderedCards.length ? ' — Perfect! 🎉' : quizCorrect > quizWrong ? ' — Great job!' : ' — Keep studying!'}
                      </div>
                      <div className="quiz-score-actions">
                        <button className="btn primary btn-sm" onClick={startQuizMode}>Retry</button>
                        <button className="btn ghost btn-sm" onClick={shuffleAndQuiz}>🔀 Shuffle &amp; Retry</button>
                        <button className="btn ghost btn-sm" onClick={() => setQuizMode(false)}>📋 List</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="quiz-progress-bar-wrap">
                        <div className="quiz-progress-bar" style={{ width: `${(quizIndex / orderedCards.length) * 100}%` }} />
                      </div>
                      <div className="quiz-progress">
                        Card {quizIndex + 1} of {orderedCards.length} &nbsp;·&nbsp; ✅ {quizCorrect} &nbsp;·&nbsp; ❌ {quizWrong}
                      </div>
                      <div className="quiz-card">
                        <div className="quiz-subject-tag">
                          {SUBJECT_META[currentCard?.subject]?.icon}{' '}
                          {SUBJECT_META[currentCard?.subject]?.label || 'General'}
                        </div>
                        <div className="quiz-question">{currentCard?.question}</div>
                        {quizRevealed ? (
                          <>
                            <div className="quiz-answer">
                              <div className="quiz-answer-label">Answer</div>
                              <div className="quiz-answer-text">{currentCard?.answer}</div>
                            </div>
                            <div className="quiz-answer-btns">
                              <button className="quiz-btn-correct" onClick={() => handleQuizAnswer(true)}>✅ Got it!</button>
                              <button className="quiz-btn-wrong"   onClick={() => handleQuizAnswer(false)}>❌ Not yet</button>
                            </div>
                          </>
                        ) : (
                          <button className="btn primary" onClick={() => setQuizRevealed(true)}>Show Answer</button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="flashcard-list">
                  {flashcards.map(card => (
                    <div key={card._id} className="flashcard-item">
                      <div className="flashcard-subject-tag">
                        {SUBJECT_META[card.subject]?.icon}{' '}
                        {SUBJECT_META[card.subject]?.label || 'General'}
                      </div>
                      <div className="flashcard-q">{card.question}</div>
                      <div className="flashcard-a">{card.answer}</div>
                      <div className="flashcard-actions">
                        <button className="ask-about-btn" onClick={() => handleAskAboutCard(card)} title="Ask Brainy about this">
                          💬 Ask Brainy
                        </button>
                        <button className="delete-card-btn" onClick={() => handleDeleteFlashcard(card._id)} title="Delete">✕</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* MY NOTES */}
            <div className="card" id="materials">
              <h3 style={{ margin: '0 0 14px' }}>📝 My Notes</h3>
              <form onSubmit={handleMaterialSubmit} className="materials-form">
                <input
                  value={materialForm.topic}
                  onChange={e => setMaterialForm({ ...materialForm, topic: e.target.value })}
                  placeholder="Topic or title"
                  disabled={!activeProfile}
                />
                <textarea
                  value={materialForm.content}
                  onChange={e => setMaterialForm({ ...materialForm, content: e.target.value })}
                  placeholder={activeProfile ? 'Write your notes here...' : 'Select a profile before saving notes'}
                  rows={3}
                  disabled={!activeProfile}
                />
                <button className="btn primary btn-sm" type="submit" disabled={!activeProfile}>Save Note</button>
              </form>
              <div className="materials-list" style={{ marginTop: 10 }}>
                {materials.length === 0 ? (
                  <div className="empty-materials">{activeProfile ? 'No notes yet. Write your first one above!' : 'Select a profile to view your private notes.'}</div>
                ) : (
                  materials.map(m => (
                    <div key={m._id} className="material-item">
                      {editingMaterialId === m._id ? (
                        <div className="profile-edit-form">
                          <select
                            className="profile-edit-input"
                            value={materialEditForm.subject}
                            onChange={e => setMaterialEditForm({ ...materialEditForm, subject: e.target.value })}
                          >
                            {Object.keys(SUBJECT_META).map(subject => (
                              <option key={subject} value={subject}>{SUBJECT_META[subject].label}</option>
                            ))}
                          </select>
                          <input
                            className="profile-edit-input"
                            value={materialEditForm.topic}
                            onChange={e => setMaterialEditForm({ ...materialEditForm, topic: e.target.value })}
                            placeholder="Topic or title"
                          />
                          <textarea
                            className="profile-edit-input"
                            value={materialEditForm.content}
                            onChange={e => setMaterialEditForm({ ...materialEditForm, content: e.target.value })}
                            rows={3}
                          />
                          <div className="profile-edit-actions">
                            <button className="btn primary btn-sm" onClick={() => handleMaterialUpdate(m._id)}>Save</button>
                            <button className="btn ghost btn-sm" onClick={() => setEditingMaterialId(null)}>Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="material-subject-tag">
                            {SUBJECT_META[m.subject]?.icon}{' '}
                            {SUBJECT_META[m.subject]?.label || formatLabel(m.subject)}
                          </div>
                          <strong className="material-topic">{m.topic}</strong>
                          <div className="material-content">{m.content}</div>
                          <div className="flashcard-actions">
                            <button className="ask-about-btn" onClick={() => startMaterialEdit(m)} title="Edit note">Edit</button>
                            <button className="delete-card-btn" onClick={() => handleMaterialDelete(m._id)} title="Delete">✕</button>
                          </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

          </section>
        </div>
      </main>
    </div>
  );
}
