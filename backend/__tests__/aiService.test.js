/**
 * Unit tests for aiService helper functions.
 * Pure logic — no network calls, no database needed.
 */

const { detectSubject, detectSentiment, detectQuestionType } = require('../aiService');

describe('detectSubject()', () => {
  test('detects math from keywords', () => {
    expect(detectSubject('what is algebra', 'general')).toBe('math');
    expect(detectSubject('solve this equation', 'general')).toBe('math');
    expect(detectSubject('explain geometry', 'general')).toBe('math');
  });

  test('detects science from keywords', () => {
    expect(detectSubject('explain photosynthesis', 'general')).toBe('science');
    expect(detectSubject('how does gravity work', 'general')).toBe('science');
    expect(detectSubject('what is an atom', 'general')).toBe('science');
  });

  test('detects filipino from keywords', () => {
    expect(detectSubject('ano ang tayutay', 'general')).toBe('filipino');
    expect(detectSubject('explain pangungusap', 'general')).toBe('filipino');
    expect(detectSubject('kasaysayan ng pilipinas', 'general')).toBe('filipino');
  });

  test('detects english from keywords', () => {
    expect(detectSubject('explain grammar rules', 'general')).toBe('english');
    expect(detectSubject('write an essay', 'general')).toBe('english');
    expect(detectSubject('what is a metaphor', 'general')).toBe('english');
  });

  test('falls back to the selected subject when no keyword matches', () => {
    expect(detectSubject('tell me a story', 'english')).toBe('english');
    expect(detectSubject('something random', 'math')).toBe('math');
  });

  test('falls back to general when nothing matches', () => {
    expect(detectSubject('something random xyz', 'general')).toBe('general');
  });
});

describe('detectSentiment()', () => {
  test('detects confused sentiment', () => {
    expect(detectSentiment("i don't understand this")).toBe('confused');
    expect(detectSentiment('I am confused about this topic')).toBe('confused');
  });

  test('detects frustrated sentiment', () => {
    expect(detectSentiment('I give up this is too hard')).toBe('frustrated');
    expect(detectSentiment('I am so frustrated')).toBe('frustrated');
  });

  test('returns neutral for normal questions', () => {
    expect(detectSentiment('explain the water cycle')).toBe('neutral');
    expect(detectSentiment('what is photosynthesis')).toBe('neutral');
  });
});

describe('detectQuestionType()', () => {
  test('detects example questions', () => {
    expect(detectQuestionType('give me an example of a simile')).toBe('example');
    expect(detectQuestionType('show me a sample')).toBe('example');
  });

  test('detects explanation questions', () => {
    expect(detectQuestionType('explain how gravity works')).toBe('explanation');
    expect(detectQuestionType('how does the water cycle work')).toBe('explanation');
  });

  test('detects definition questions', () => {
    expect(detectQuestionType('what is photosynthesis')).toBe('definition');
    expect(detectQuestionType('define mitosis')).toBe('definition');
  });

  test('returns general for unrecognized patterns', () => {
    expect(detectQuestionType('tell me about stars')).toBe('general');
  });
});
