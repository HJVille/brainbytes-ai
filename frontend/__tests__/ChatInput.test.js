import { render, screen, fireEvent } from '@testing-library/react';
import ChatInput from '../components/ChatInput';

describe('ChatInput', () => {
  test('renders input and send button', () => {
    render(<ChatInput onSubmit={() => {}} />);
    expect(screen.getByPlaceholderText(/type your question/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send/i })).toBeInTheDocument();
  });

  test('calls onSubmit with trimmed text when form is submitted', () => {
    const mockSubmit = jest.fn();
    render(<ChatInput onSubmit={mockSubmit} />);

    const input = screen.getByPlaceholderText(/type your question/i);
    fireEvent.change(input, { target: { value: '  Hello AI  ' } });
    fireEvent.click(screen.getByRole('button', { name: /send/i }));

    expect(mockSubmit).toHaveBeenCalledWith('Hello AI');
  });

  test('clears the input after a successful submission', () => {
    render(<ChatInput onSubmit={() => {}} />);
    const input = screen.getByPlaceholderText(/type your question/i);

    fireEvent.change(input, { target: { value: 'My question' } });
    fireEvent.click(screen.getByRole('button', { name: /send/i }));

    expect(input.value).toBe('');
  });

  test('does not call onSubmit when input is empty', () => {
    const mockSubmit = jest.fn();
    render(<ChatInput onSubmit={mockSubmit} />);

    fireEvent.click(screen.getByRole('button', { name: /send/i }));

    expect(mockSubmit).not.toHaveBeenCalled();
  });

  test('does not call onSubmit for whitespace-only input', () => {
    const mockSubmit = jest.fn();
    render(<ChatInput onSubmit={mockSubmit} />);

    const input = screen.getByPlaceholderText(/type your question/i);
    fireEvent.change(input, { target: { value: '    ' } });
    fireEvent.click(screen.getByRole('button', { name: /send/i }));

    expect(mockSubmit).not.toHaveBeenCalled();
  });

  test('disables input and button when disabled prop is true', () => {
    render(<ChatInput onSubmit={() => {}} disabled={true} />);

    expect(screen.getByPlaceholderText(/type your question/i)).toBeDisabled();
    expect(screen.getByRole('button', { name: /send/i })).toBeDisabled();
  });

  test('reflects typed value in the input field', () => {
    render(<ChatInput onSubmit={() => {}} />);
    const input = screen.getByPlaceholderText(/type your question/i);

    fireEvent.change(input, { target: { value: 'What is algebra?' } });

    expect(input.value).toBe('What is algebra?');
  });

  test('can submit via Enter key (form submit)', () => {
    const mockSubmit = jest.fn();
    render(<ChatInput onSubmit={mockSubmit} />);

    const input = screen.getByPlaceholderText(/type your question/i);
    fireEvent.change(input, { target: { value: 'Press enter test' } });
    fireEvent.submit(input.closest('form'));

    expect(mockSubmit).toHaveBeenCalledWith('Press enter test');
  });
});
