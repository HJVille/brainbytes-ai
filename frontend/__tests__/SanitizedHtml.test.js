import { render } from '@testing-library/react';
import SanitizedHtml from '../components/SanitizedHtml';

// Mock the dynamic imports used inside SanitizedHtml
jest.mock('marked', () => ({
  marked: { parse: (text) => `<p>${text}</p>` },
}));

jest.mock('dompurify', () => ({
  default: () => ({
    sanitize: (html) => html,
  }),
}));

describe('SanitizedHtml', () => {
  test('renders a div container without crashing', () => {
    const { container } = render(<SanitizedHtml source="Hello" />);
    expect(container.querySelector('div')).toBeInTheDocument();
  });

  test('renders without crashing when source is an empty string', () => {
    expect(() => render(<SanitizedHtml source="" />)).not.toThrow();
  });

  test('renders without crashing when source is undefined', () => {
    expect(() => render(<SanitizedHtml source={undefined} />)).not.toThrow();
  });

  test('renders without crashing when source contains markdown-like text', () => {
    expect(() => render(<SanitizedHtml source="**bold** and _italic_" />)).not.toThrow();
  });
});
