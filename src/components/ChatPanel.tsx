import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ChatMessage } from '../../shared/types';

interface ChatPanelProps {
  messages: ChatMessage[];
  agentName: string;
  busy: boolean;
  onSend: (content: string) => Promise<void>;
}

export function ChatPanel({ messages, agentName, busy, onSend }: ChatPanelProps) {
  const [content, setContent] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = content.trim();
    if (!trimmed || busy) {
      return;
    }
    setContent('');
    try {
      await onSend(trimmed);
    } catch {
      setContent(trimmed);
    }
  };

  return (
    <section className="panel chat-panel" aria-labelledby="chat-title">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Direct</p>
          <h2 id="chat-title">Discussion</h2>
        </div>
        <span className="agent-chip">{agentName}</span>
      </div>
      <div className="messages" aria-live="polite">
        {messages.length === 0 ? (
          <p className="empty-state">Écrivez à votre adversaire pour lancer la conversation.</p>
        ) : messages.map((message) => (
          <div key={message.id} className={`message ${message.role}`}>
            <span className="message-author">{message.role === 'user' ? 'Vous' : agentName}</span>
            <p>{message.content}</p>
          </div>
        ))}
        {busy && <div className="typing-indicator" aria-label="L’agent écrit"><span /><span /><span /></div>}
        <div ref={endRef} />
      </div>
      <form className="chat-form" onSubmit={submit}>
        <label className="sr-only" htmlFor="chat-message">Message pour l’agent</label>
        <input
          id="chat-message"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Écrivez un message…"
          autoComplete="off"
        />
        <button type="submit" className="send-button" disabled={busy || !content.trim()} aria-label="Envoyer le message">
          ↗
        </button>
      </form>
    </section>
  );
}
