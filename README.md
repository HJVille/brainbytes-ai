# BrainBytes AI Tutoring Platform
## CI/CD Status

| Workflow | Status |
|---|---|
| Main CI/CD | [![BrainBytes CI/CD](https://github.com/HJVille/brainbytes-ai/actions/workflows/main.yml/badge.svg)](https://github.com/HJVille/brainbytes-ai/actions/workflows/main.yml) |
| Deploy | [![BrainBytes Deploy](https://github.com/HJVille/brainbytes-ai/actions/workflows/deploy.yml/badge.svg)](https://github.com/HJVille/brainbytes-ai/actions/workflows/deploy.yml) |

An AI-powered tutoring platform for Filipino students (ages 12–22), built with a multi-container Docker setup using Next.js, Node.js, and MongoDB.

## Team Members

| Name | Role | Email |
|---|---|---|
| Harty Joy G. Villegas | Full-Stack / DevOps, implementation, testing, documentation finalization, repository maintenance | lr.hjvillegas@mmdc.mcl.edu.ph |
| Broose Henrik Membreve | Milestone 1 draft demo video support | lr.bhmembreve@mmdc.mcl.edu.ph
 |

## Milestone 1 Contribution Notes

Harty Joy G. Villegas implemented the Week 1 to Week 3 project tasks, including the Docker setup, frontend and backend containers, MongoDB Atlas integration, AI tutor features, profile and learning material endpoints, chat persistence, validation, health checks, and responsive frontend updates.

After the Week 1 to Week 3 documentation draft was prepared, Broose Henrik Membreve joined for Milestone 1 draft support and created the demo video for the draft submission.

Harty Joy G. Villegas continued the Week 4 work, including final container testing, Hadolint checks, Trivy scans, image validation, persistence testing, final documentation updates, and GitHub push/commit preparation.

---

## How to Run the Application

### Prerequisites

- [Docker](https://www.docker.com/) and Docker Compose installed
- A free [Hugging Face](https://huggingface.co/) account with an API token
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) account with a cluster created

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd brainbytes-ai
```

### 2. Set up environment variables

Copy the example file and fill in your token:

```bash
cp .env.example .env
```

Open `.env` and replace the placeholders:

```
HUGGINGFACE_TOKEN=your_actual_token_here
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/brainbytes?retryWrites=true&w=majority&appName=brainbytes
```

### 3. Start the application

```bash
docker-compose up --build
```

This starts two containers:
- **frontend** — Next.js app at `http://localhost:8080`
- **backend** — Node.js API at `http://localhost:3000`

The database is hosted on MongoDB Atlas (cloud) — no local database container is needed.

### 4. Verify container communication

Open a second terminal while the containers are running:

```bash
docker-compose ps
curl http://localhost:3000/api/health
curl "http://localhost:3000/api/profiles"
```

For the Week 3 chat persistence test, run:

```bash
docker-compose exec backend node tests/chat.test.js
```

This test checks the backend health endpoint, creates a temporary student profile, sends a chat message, confirms the message history was saved in MongoDB Atlas, verifies empty-message validation, and removes the temporary profile.

### 5. Stop the application

```bash
docker-compose down
```

Data is stored in MongoDB Atlas and is not affected by stopping the containers.

---

## API Documentation

Base URL: `http://localhost:3000`

### Health Check

#### `GET /api/health`

Returns the backend container status and database connection state.

**Example response:**
```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-05-25T00:00:00.000Z"
}
```

---

### Messages

#### `GET /api/messages`

Returns stored messages for a student profile. Optionally filter by subject and paginate the history.

**Query parameters:**

| Parameter | Type | Description |
|---|---|---|
| `subject` | string | Filter by subject (`math`, `science`, `english`, `filipino`) |
| `profileId` | string | Required. Filter messages by student profile ID |
| `limit` | number | Optional. Number of messages to return, maximum `100` |
| `skip` | number | Optional. Number of recent messages to skip before returning results |

**Example request:**
```
GET /api/messages?subject=math&profileId=664abc...&limit=20&skip=0
```

**Example response:**
```json
[
  {
    "_id": "664abc...",
    "text": "What is a quadratic equation?",
    "isUser": true,
    "subject": "math",
    "questionType": "definition",
    "sentiment": "neutral",
    "createdAt": "2025-05-15T10:00:00.000Z"
  },
  {
    "_id": "664abd...",
    "text": "A quadratic equation is an equation where the highest power of the variable is 2...",
    "isUser": false,
    "subject": "math",
    "questionType": "definition",
    "sentiment": "neutral",
    "createdAt": "2025-05-15T10:00:01.000Z"
  }
]
```

---

#### `POST /api/messages`

Sends a user message and returns both the saved user message and the tutor response.

**Request body:**
```json
{
  "text": "What is photosynthesis?",
  "subject": "science",
  "profileId": "664abc..."
}
```

`profileId` is required so each student only sees their own conversation history.

**Response:**
```json
{
  "userMessage": {
    "_id": "664abc...",
    "text": "What is photosynthesis?",
    "isUser": true,
    "subject": "science",
    "questionType": "definition",
    "sentiment": "neutral",
    "createdAt": "2025-05-15T10:00:00.000Z"
  },
  "aiMessage": {
    "_id": "664abd...",
    "text": "Photosynthesis is the process plants use to make food...",
    "isUser": false,
    "subject": "science",
    "questionType": "definition",
    "sentiment": "neutral",
    "createdAt": "2025-05-15T10:00:01.000Z"
  },
  "category": "science",
  "questionType": "definition",
  "sentiment": "neutral"
}
```

---

### User Profiles

#### `POST /api/profiles`

Creates a new student profile.

**Request body:**
```json
{
  "name": "Maria Santos",
  "email": "maria@example.com",
  "preferredSubjects": ["math", "science"]
}
```

**Response:** `201 Created` — the saved profile object.

---

#### `GET /api/profiles`

Returns all student profiles, sorted by newest first.

**Response:**
```json
[
  {
    "_id": "664abc...",
    "name": "Maria Santos",
    "email": "maria@example.com",
    "preferredSubjects": ["math", "science"],
    "createdAt": "2025-05-15T10:00:00.000Z"
  }
]
```

---

#### `GET /api/profiles/:id`

Returns a single profile by ID.

---

#### `PUT /api/profiles/:id`

Updates a profile by ID.

**Request body:** Same fields as POST — `name`, `email`, `preferredSubjects`.

---

#### `DELETE /api/profiles/:id`

Deletes a profile by ID.

---

### Learning Materials

#### `POST /api/materials`

Adds a new learning material.

**Request body:**
```json
{
  "subject": "science",
  "topic": "The Water Cycle",
  "content": "The water cycle describes how water moves through evaporation, condensation, and precipitation.",
  "profileId": "664abc..."
}
```

**Response:** `201 Created` — the saved material object.

---

#### `GET /api/materials`

Returns all learning materials. Optionally filter by subject.

**Query parameters:**

| Parameter | Type | Description |
|---|---|---|
| `profileId` | string | Required. Filter notes by student profile ID |
| `subject` | string | Filter by subject |

**Example request:**
```
GET /api/materials?profileId=664abc...&subject=science
```

---

#### `PUT /api/materials/:id`

Updates an existing learning material for the active student profile.

**Request body:**
```json
{
  "subject": "science",
  "topic": "Updated Water Cycle",
  "content": "Water moves through evaporation, condensation, and precipitation.",
  "profileId": "664abc..."
}
```

---

#### `DELETE /api/materials/:id`

Deletes a learning material for the active student profile.

**Example request:**
```
DELETE /api/materials/664abc...?profileId=664abc...
```

**Response:** `200 OK` — `{ "message": "Learning material deleted" }`

---

### Flashcards

#### `POST /api/flashcards`

Creates a new flashcard.

**Request body:**
```json
{
  "question": "What is the powerhouse of the cell?",
  "answer": "The mitochondria.",
  "subject": "science",
  "profileId": "664abc..."
}
```

`profileId` is required so each student only sees their own flashcards. `subject` is optional.

**Response:** `201 Created` — the saved flashcard object.

---

#### `GET /api/flashcards`

Returns flashcards. Optionally filter by profile or subject.

**Query parameters:**

| Parameter | Type | Description |
|---|---|---|
| `profileId` | string | Required. Filter by student profile ID |
| `subject` | string | Filter by subject |

**Example request:**
```
GET /api/flashcards?profileId=664abc...&subject=science
```

---

#### `DELETE /api/flashcards/:id`

Deletes a flashcard by ID.

**Response:** `200 OK` — `{ "message": "Flashcard deleted" }`

---

## Database Schema Design

MongoDB is used for all data storage. Four collections are defined:

### `messages`

Stores every chat message (both user and AI).

| Field | Type | Description |
|---|---|---|
| `text` | String | The message content |
| `isUser` | Boolean | `true` for user messages, `false` for AI responses |
| `subject` | String | Subject the message belongs to (default: `general`) |
| `questionType` | String | Detected type: `definition`, `explanation`, `example`, `general` |
| `sentiment` | String | Detected sentiment: `neutral`, `confused`, `frustrated` |
| `profileId` | ObjectId | Reference to the student profile (required by API) |
| `createdAt` | Date | Auto-set timestamp |

**Indexes and validation:**
- `profileId` and `{ profileId, createdAt }` are indexed for faster chat history retrieval.
- Message text is required, trimmed, and limited to 1000 characters.

### `userprofiles`

Stores student profile information.

| Field | Type | Description |
|---|---|---|
| `name` | String | Student's full name (required) |
| `email` | String | Student's email address (required) |
| `preferredSubjects` | [String] | List of subjects the student studies |
| `createdAt` | Date | Auto-set timestamp |

**Validation:** Name and email are required, trimmed, and length-limited.

### `learningmaterials`

Stores reviewer notes and study materials.

| Field | Type | Description |
|---|---|---|
| `subject` | String | Subject category (required) |
| `topic` | String | Title or topic name (required) |
| `content` | String | The material content or notes (required) |
| `profileId` | ObjectId | Reference to the student profile (required by API) |
| `createdAt` | Date | Auto-set timestamp |

**Indexes and validation:**
- `{ profileId, subject, createdAt }` is indexed for profile and subject filtering.
- Subject, topic, and content are required and trimmed.

### `flashcards`

Stores flashcard question-and-answer pairs for self-testing.

| Field | Type | Description |
|---|---|---|
| `question` | String | The flashcard question (required) |
| `answer` | String | The flashcard answer (required) |
| `subject` | String | Subject category (default: `general`) |
| `profileId` | ObjectId | Reference to the student profile (required by API) |
| `createdAt` | Date | Auto-set timestamp |

**Indexes and validation:**
- `{ profileId, subject, createdAt }` is indexed for profile and subject filtering.
- Question and answer are required, trimmed, and length-limited.

---

## AI Enhancements

The AI service (`backend/aiService.js`) uses three layers of intelligence before optionally calling the Hugging Face API.

### 1. Subject Detection (`detectSubject`)

Automatically classifies questions into one of five subjects based on keywords, independent of what the user selected in the UI:

| Subject | Example keywords |
|---|---|
| Math | `calculate`, `algebra`, `fraction`, `trigonometry`, `derivative`, `integral`, `probability` |
| Science | `photosynthesis`, `evaporation`, `chemistry`, `physics`, `genetics`, `electricity`, `volcano` |
| English | `grammar`, `essay`, `thesis`, `literary device`, `research paper`, `citation` |
| Filipino | `tagalog`, `salita`, `kahulugan`, `tayutay`, `pangngalan`, `pandiwa` |
| General | fallback for anything unmatched |

### 2. Question Type Detection (`detectQuestionType`)

Identifies what kind of answer is needed and tailors the response accordingly:

| Type | Trigger keywords |
|---|---|
| `definition` | "what is", "ano ang", "define", "kahulugan" |
| `explanation` | "explain", "why", "how", "bakit", "paano", "paliwanag" |
| `example` | "example", "halimbawa", "sample" |
| `general` | everything else |

### 3. Sentiment Analysis (`detectSentiment`)

Detects when a student is struggling and prepends a supportive phrase ("Let's break it down simply.") to the response:

| Sentiment | Trigger keywords |
|---|---|
| `confused` | "don't get", "confused", "nalilito", "di ko gets" |
| `frustrated` | "frustrated", "nakakainis", "ang hirap", "i give up" |
| `neutral` | default |

### 4. Fallback Response System

For common questions, the local knowledge base returns curated answers directly without an API call, keeping response times fast on low-bandwidth connections. The built-in coverage includes Grade 7 through early college topics such as algebra, trigonometry, calculus, statistics, biology, chemistry, physics, English writing, research writing, Filipino grammar, Philippine history, economics, and government. The Hugging Face API (`facebook/bart-large-cnn`) is called only for questions not covered by the built-in responses.

**Flow:**

```
User question
    │
    ▼
detectSubject() + detectQuestionType() + detectSentiment()
    │
    ▼
Is it a known question? ──Yes──▶ Return curated answer (fast)
    │
    No
    ▼
HUGGINGFACE_TOKEN set? ──No──▶ Return generic subject fallback
    │
    Yes
    ▼
Hugging Face API (15s timeout)
    │
    ├─ Success ──▶ Return API response
    └─ Fail / Timeout ──▶ Return generic subject fallback
```

---

## Week 3 Enhancements: Chat Persistence and Container Readiness

Week 3 focuses on complete chat functionality, database-backed message history, cross-platform support, container optimization, and container communication testing.

### Complete Chat Functionality

- The frontend chat interface sends user messages to the backend through `POST /api/messages`.
- The backend saves both the student message and the AI response in MongoDB Atlas.
- The frontend retrieves conversation history through `GET /api/messages`.
- Messages are separated by `profileId`, so each student profile has its own chat history.
- The UI includes typing feedback while the AI response is loading.

### Message Persistence

The `messages` collection stores every chat entry with:

- `text`
- `isUser`
- `subject`
- `questionType`
- `sentiment`
- `profileId`
- `createdAt`

For Week 3 database best practices, the backend now includes:

- Required and trimmed message text
- 1000-character message limit
- ObjectId validation for profile-based routes
- Indexed message history queries using `profileId` and `createdAt`
- Optional `limit` and `skip` query parameters for message history pagination

### Cross-Platform Support

The frontend uses responsive CSS media queries so the same app works across desktop and mobile browser widths. The chat panel, dashboard cards, subject filter, profile section, notes, and flashcards adjust for smaller screens.

### Container Optimization

The Docker setup includes:

- `.dockerignore` files for frontend and backend image cleanup
- Non-root users inside both containers
- Restart policy: `unless-stopped`
- Resource limits for frontend and backend containers
- Health checks for backend and frontend readiness

### Container Communication Testing

Run these checks while Docker Compose is active:

```bash
docker-compose ps
curl http://localhost:3000/api/health
curl http://localhost:8080
docker-compose exec backend node tests/chat.test.js
```

Expected result:

- Backend health endpoint returns `status: "ok"`
- Frontend serves the Next.js app on port `8080`
- Backend test confirms chat messages are saved and retrieved from MongoDB Atlas
## CI/CD Pipeline

This project uses GitHub Actions for automated code quality checks and deployment.
See [cicd-documentation.md](./cicd-documentation.md) for the full breakdown.

### Pipeline Stages
1. **Lint** — ESLint + Prettier formatting check
2. **Security** — npm audit + secret/large file scanning
3. **Test** — Syntax validation on Node 18 and Node 20
4. **Build** — Docker image builds with layer caching

### Running a Workflow Manually
1. Go to the **Actions** tab on GitHub
2. Select a workflow from the left sidebar
3. Click **Run workflow**

## Week 5 Changes

- Added `.github/workflows/main.yml` — CI pipeline with lint, security, test, and build jobs
- Added `.github/workflows/deploy.yml` — Deployment pipeline for test environment
- Added ESLint configuration for backend and frontend
- Added Prettier formatting configuration
- Added `deploy.sh` deployment script
- Added issue templates for bug reports and feature requests
- Added `cicd-documentation.md` with full pipeline documentation