import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  ExternalLink,
  MapPin,
  MessageCircle,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildLongSonKnowledge,
  CHAT_SUGGESTIONS,
  findRelevant,
  formatOfflineReply,
  isInLongSonScope,
  OUT_OF_SCOPE_REPLY,
} from '../shared/chatbotCore.js';
import '../styles/chat-assistant.css';

const CHAT_HISTORY_KEY = 'long_son_island_chat_history_v1';
const INITIAL_MESSAGE = {
  role: 'assistant',
  content:
    'Chào bạn! Mình là Trợ lý du lịch xã đảo Long Sơn. Bạn có thể hỏi về Nhà Lớn, làng bè hàu, lịch trình 1 ngày, đường đi hoặc các món đặc sản trên đảo.',
};

function renderInlineFormatting(line, keyPrefix) {
  const parts = line.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={`${keyPrefix}-b-${idx}`}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={`${keyPrefix}-i-${idx}`}>{part.slice(1, -1)}</em>;
    }
    return <span key={`${keyPrefix}-t-${idx}`}>{part}</span>;
  });
}

function renderFormattedContent(text = '') {
  const lines = String(text).split('\n');
  return lines.map((rawLine, idx) => {
    const line = rawLine.replace(/^\s*[-*]\s+/, '• ');
    return (
      <span key={`line-${idx}`}>
        {renderInlineFormatting(line, `l${idx}`)}
        {idx < lines.length - 1 && <br />}
      </span>
    );
  });
}

function loadHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(CHAT_HISTORY_KEY) || '[]');
    if (Array.isArray(saved) && saved.length) return saved.slice(-30);
  } catch {
  }
  return [INITIAL_MESSAGE];
}

export default function ChatAssistant({ story }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [aiConnected, setAiConnected] = useState(false);
  const [messages, setMessages] = useState(loadHistory);
  const [waypoints, setWaypoints] = useState([]);
  const bottomRef = useRef(null);

  useEffect(() => {
    const syncOnline = () => {
      const nextOnline = navigator.onLine;
      setOnline(nextOnline);
      if (!nextOnline) setAiConnected(false);
    };
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    return () => {
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
    };
  }, []);

  useEffect(() => {
    if (!online) {
      setAiConnected(false);
      return;
    }
    let cancelled = false;
    fetch('/api/chat', { method: 'GET' })
      .then((res) => (res.ok ? res.json() : { aiEnabled: false }))
      .then((data) => {
        if (!cancelled) setAiConnected(Boolean(data?.aiEnabled));
      })
      .catch(() => {
        if (!cancelled) setAiConnected(false);
      });
    return () => {
      cancelled = true;
    };
  }, [online, open]);

  useEffect(() => {
    if (!open || waypoints.length > 0) return;
    let cancelled = false;
    fetch('/long-son-map/waypoints.json')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!cancelled && Array.isArray(data)) setWaypoints(data);
      })
      .catch(() => {
      });
    return () => {
      cancelled = true;
    };
  }, [open, waypoints.length]);

  const localKnowledge = useMemo(
    () => buildLongSonKnowledge(story, waypoints),
    [story, waypoints]
  );

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
    }
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  function computeLocalFallback(question) {
    const matches = findRelevant(question, localKnowledge);
    const matchedItems = matches.map(({ item }) => item);
    if (!isInLongSonScope(question, matchedItems)) {
      return { mode: 'guardrail', reply: OUT_OF_SCOPE_REPLY, sources: [] };
    }
    return {
      mode: 'offline',
      reply: formatOfflineReply(question, matches),
      sources: [],
    };
  }

  async function sendMessage(rawValue = input) {
    const question = String(rawValue || '').trim();
    if (!question || busy) return;

    const previous = messages.slice(-6).map(({ role, content }) => ({ role, content }));
    setMessages((prev) => [...prev, { role: 'user', content: question }]);
    setInput('');
    setBusy(true);

    try {
      let result = null;
      if (navigator.onLine) {
        try {
          const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: question, history: previous }),
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const data = await response.json();
          if (data?.reply) {
            const mode = data.mode || 'gemini';
            if (mode === 'gemini' || mode === 'gemini-search') setAiConnected(true);
            else if (mode === 'offline') setAiConnected(false);
            result = {
              mode,
              reply: data.reply,
              sources: Array.isArray(data.sources) ? data.sources : [],
            };
          }
        } catch {
          setAiConnected(false);
          result = null;
        }
      }

      if (!result) {
        result = computeLocalFallback(question);
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: result.reply,
          mode: result.mode,
          sources: result.sources,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function resetChat() {
    setMessages([
      {
        role: 'assistant',
        content: 'Mình đã làm mới cuộc trò chuyện. Bạn muốn tìm hiểu điểm nào ở xã đảo Long Sơn?',
      },
    ]);
  }

  const isAiReady = online && aiConnected;
  const statusLabel = !online
    ? 'Ngoại tuyến · Dữ liệu trang'
    : isAiReady
      ? 'AI sẵn sàng'
      : 'Chưa kết nối AI · Dữ liệu trang';

  return (
    <>
      {!open && (
        <button
          type="button"
          className="ls-chat-launcher"
          onClick={() => setOpen(true)}
          aria-label="Mở trợ lý du lịch Long Sơn"
          title={`Trợ lý Long Sơn (${statusLabel})`}
        >
          <MessageCircle size={19} strokeWidth={1.9} />
          <span
            className={`ls-chat-dot ${isAiReady ? 'is-ready' : 'is-offline'}`}
            aria-hidden="true"
          />
        </button>
      )}

      {open && (
        <section className="ls-chat-panel" aria-label="Trợ lý du lịch Long Sơn">
          <header className="ls-chat-header">
            <div className="ls-chat-avatar" title={statusLabel}>
              <Compass size={18} strokeWidth={1.8} aria-hidden="true" />
              <span
                className={`ls-chat-status-dot ${isAiReady ? 'is-ready' : 'is-offline'}`}
                aria-label={statusLabel}
              />
            </div>
            <div className="ls-chat-heading">
              <strong className="ls-chat-title">Trợ lý Long Sơn</strong>
            </div>
            <button
              type="button"
              className="ls-chat-icon-btn"
              title="Cuộc trò chuyện mới"
              aria-label="Cuộc trò chuyện mới"
              onClick={resetChat}
            >
              <Trash2 size={15} />
            </button>
            <button
              type="button"
              className="ls-chat-icon-btn"
              title="Đóng"
              aria-label="Đóng hộp thoại"
              onClick={() => setOpen(false)}
            >
              <X size={17} />
            </button>
          </header>

          <div className="ls-chat-messages" data-lenis-prevent>
            {messages.map((msg, idx) => (
              <div
                key={`${idx}-${msg.role}`}
                className={`ls-chat-row ${msg.role === 'user' ? 'is-user' : 'is-assistant'}`}
              >
                <div className="ls-chat-bubble">
                  <p>{renderFormattedContent(msg.content)}</p>
                  {msg.sources?.length > 0 && (
                    <div className="ls-chat-sources">
                      <span>Nguồn tham khảo:</span>
                      {msg.sources.slice(0, 3).map((src) => (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink size={11} />
                          <span>{src.title}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {busy && (
              <div className="ls-chat-typing" aria-live="polite">
                <span />
                <span />
                <span />
                <em>Đang tìm thông tin...</em>
              </div>
            )}

            {messages.length === 1 && (
              <div className="ls-chat-suggestions">
                {CHAT_SUGGESTIONS.map((item) => (
                  <button key={item} type="button" onClick={() => sendMessage(item)}>
                    <MapPin size={12} />
                    <span>{item}</span>
                  </button>
                ))}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <form
            className="ls-chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi về Nhà Lớn, bè hàu, lịch trình..."
              disabled={busy}
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Gửi câu hỏi"
            >
              <Send size={16} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
