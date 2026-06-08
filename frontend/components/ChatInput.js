import { useState } from 'react';

/**
 * ChatInput — the message input bar at the bottom of the chat.
 *
 * Props:
 *   onSubmit(text: string) — called when the user submits a non-empty message
 *   disabled: boolean      — disables input and button while AI is responding
 */
export default function ChatInput({ onSubmit, disabled = false }) {
  const [value, setValue] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
    setValue('');
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '8px' }}>
      <input
        type="text"
        placeholder="Type your question..."
        value={value}
        onChange={(e) => setValue(e.target.value)}
        disabled={disabled}
        aria-label="Message input"
      />
      <button type="submit" disabled={disabled || !value.trim()}>
        Send
      </button>
    </form>
  );
}
