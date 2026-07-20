# BrainBytes Testing Documentation

## Testing Strategy

BrainBytes uses the **testing pyramid** model:

- **Unit tests (base):** Fast, isolated tests for pure functions in `aiService.js` — subject detection, sentiment detection, and question-type detection. No network or database required.
- **Integration tests (middle):** Supertest-based tests that hit every Express route against an in-memory MongoDB instance. These verify API contracts, validation logic, and ownership rules.
- **Component tests (frontend):** React Testing Library tests for `ChatInput` and `SanitizedHtml`. These test real browser-like behavior (DOM events, state updates) without a real browser.

End-to-end tests (Playwright) were out of scope for Week 6 — they exist now as part of the CI/CD pipeline (see "Full Pipeline Run" below), running a real browser against the deployed app after every production deploy.

---

## Running Tests

### Backend

```bash
cd backend
npm test               # run all tests once
npm run test:watch     # re-run on file save (development)
npm run test:coverage  # run with line-by-line coverage report
```

Coverage report is saved to `backend/coverage/`. Open `backend/coverage/lcov-report/index.html` in a browser to see it.

### Frontend

```bash
cd frontend
npm test               # run all tests once
npm run test:watch     # re-run on file save
npm run test:coverage  # run with coverage report
```

---

## Test File Locations

```
backend/
  __tests__/
    api.test.js           — integration tests for all API endpoints
    aiService.test.js     — unit tests for AI helper functions

frontend/
  __tests__/
    ChatInput.test.js     — component tests for the message input bar
    SanitizedHtml.test.js — component tests for the markdown renderer
```

---

## What Each Test Suite Covers

### `api.test.js` — Integration Tests

| Endpoint | Tests |
|---|---|
| `GET /` | Returns welcome message |
| `GET /api/health` | Returns `status: ok` and timestamp |
| `POST /api/profiles` | Creates profile; rejects missing name or email |
| `GET /api/profiles` | Returns full list |
| `GET /api/profiles/:id` | Returns single profile; 404 on unknown id; 400 on bad id format |
| `PUT /api/profiles/:id` | Updates name and email |
| `DELETE /api/profiles/:id` | Deletes; confirms gone with follow-up GET |
| `POST /api/messages` | Rejects missing profileId, empty text, text over 1000 chars |
| `GET /api/messages` | Returns empty array with no profileId; 400 on bad format; array on valid profile |
| `POST /api/flashcards` | Creates card; rejects missing question/answer |
| `GET /api/flashcards` | Returns cards for a profile |
| `DELETE /api/flashcards/:id` | Deletes card |
| `POST /api/materials` | Creates note; rejects missing fields |
| `DELETE /api/materials/:id` | Enforces ownership — cannot delete another profile's note |

### `aiService.test.js` — Unit Tests

| Function | Scenarios tested |
|---|---|
| `detectSubject()` | Detects math, science, filipino, english; falls back to selected subject; falls back to general |
| `detectSentiment()` | Detects confused, frustrated, neutral |
| `detectQuestionType()` | Detects definition, explanation, example, general |

### `ChatInput.test.js` — Component Tests

| Scenario | What is asserted |
|---|---|
| Renders correctly | Input placeholder and Send button are present |
| Happy path | `onSubmit` called with trimmed text |
| Input cleared | Value is `''` after submit |
| Empty input | `onSubmit` not called |
| Whitespace-only input | `onSubmit` not called |
| Disabled state | Input and button are both disabled |
| Typing | Input value reflects what was typed |
| Enter key | Form submit event triggers `onSubmit` |

### `SanitizedHtml.test.js` — Component Tests

| Scenario | What is asserted |
|---|---|
| Normal source | Renders a div without throwing |
| Empty string source | Does not throw |
| Undefined source | Does not throw |
| Markdown-like text | Does not throw |

---

## Testing Patterns Used

### Arrange–Act–Assert

Every test follows the same three-part structure:

```js
test('deletes a profile', async () => {
  // Arrange — create the thing we will delete
  const created = await request(app)
    .post('/api/profiles')
    .send({ name: 'To Delete', email: 'del@student.local' });

  // Act — delete it
  const del = await request(app).delete(`/api/profiles/${created.body._id}`);

  // Assert — verify the outcome
  expect(del.status).toBe(200);
  expect(del.body.message).toBe('Profile deleted');
});
```

### Test Isolation

- Each backend test file starts a fresh in-memory MongoDB via `mongodb-memory-server`.
- `afterEach` wipes all collections so tests cannot bleed into each other.
- Frontend tests use `render()` from React Testing Library, which mounts a fresh DOM for each test.

### Mocking

- `SanitizedHtml.test.js` mocks `marked` and `dompurify` with `jest.mock()` because these libraries use browser-only APIs that are not available in Jest's jsdom environment.
- `aiService.test.js` tests pure functions — no mocking needed.

---

## Debugging Failing Tests

### Print output inside a test

```js
test('debug example', async () => {
  const res = await request(app).get('/api/profiles');
  console.log('Body:', res.body); // inspect the actual response
  expect(res.status).toBe(200);
});
```

### Run a single test by name

```bash
npm test -- -t "creates a profile"
```

### Run a single test file

```bash
npm test -- api.test.js
```

### Print a React component's DOM tree

```jsx
test('debug component', () => {
  const { debug } = render(<ChatInput onSubmit={() => {}} />);
  debug(); // prints the full DOM to the console
});
```

### Backend tests hang on startup

This usually means `mongodb-memory-server` is downloading its binary for the first time (~60MB). Wait for it to finish. If it keeps failing, try:

```bash
npm install mongodb-memory-server@latest
```

---

## Challenges Encountered

1. **`server.js` needed refactoring** — The original file called `app.listen()` unconditionally. Importing it in a test immediately started a real server. Fixed by wrapping the listen call in `if (require.main === module)` and adding `module.exports = app`.

2. **`mongodb-memory-server` startup time** — The first run downloads a MongoDB binary. `testTimeout: 30000` in `jest` config handles this. Subsequent runs use the cached binary and are fast.

3. **Frontend dynamic imports** — `SanitizedHtml.js` uses `import()` inside a `useEffect`, which does not work in Jest's jsdom environment because `dompurify` requires `window`. Fixed with `jest.mock()` for both `marked` and `dompurify`.

4. **No `ChatInput` component existed** — The chat input was inline in `pages/index.js` with no way to test it in isolation. Extracted it into `components/ChatInput.js` so it could be tested independently.

5. **Old test file used `console.assert`** — The original `tests/chat.test.js` used raw `axios` and `console.assert`, which does not throw on failure in Node. A failing assertion would silently pass CI. Replaced entirely with proper Jest tests using `expect()`.

---

## Full Pipeline Run — Real Output (Week 11)

The unit and integration tests above are only part of the picture — the
full CI/CD pipeline also runs a real deploy and checks the live result,
not just the code. This is real output from an actual run against the
production environment, not a description of what should happen.

Every job in the pipeline passed, in order: lint and code quality,
backend tests (Node 20.x and 22.x), frontend tests, a Trivy security
scan (0 leaks found), Docker image build, deploy to Railway, then three
checks against the real, live result:

```
$ curl -s https://brainbytes-ai-production-e5f7.up.railway.app/api/health
{"status":"ok","database":"connected","timestamp":"2026-07-20T08:53:21.766Z"}

$ curl -s https://brainbytes-ai-production-e5f7.up.railway.app/api/profiles
[{"_id":"6a5611ce...","name":"Incident Test Recovery", ...}, ...]
```

The health check confirms the backend is up **and** actually connected
to the database (not just that the process is running). The
`/api/profiles` check confirms a real API route returns real data, not
a placeholder response. A Playwright test then opens the deployed
frontend in a real headless browser and confirms the homepage loads and
the chat UI renders correctly.

This run didn't pass on the first try — see worked incident #4 in
`operations-docs/troubleshooting.md` for the four separate problems
found and fixed to get here, each one confirmed individually with the
same kind of direct check shown above, not assumed from a green
checkmark alone.

## Known Limitations

1. `POST /api/messages` triggers `aiService.generateResponse()`, which may call the Hugging Face API. In CI, `HUGGINGFACE_TOKEN` is not set, so it falls back to the local knowledge base — this is intentional and produces a deterministic response.

2. `DELETE /api/flashcards/:id` has no ownership check (a known bug from Week 5). The current test documents the existing behavior. The fix is to change the route from `Flashcard.findByIdAndDelete(req.params.id)` to `Flashcard.findOneAndDelete({ _id: req.params.id, profileId: req.query.profileId })`.
