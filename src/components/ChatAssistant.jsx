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
  findRelevant,
  formatOfflineReply,
  getChatSuggestions,
  getOutOfScopeReply,
  isInLongSonScope,
} from '../shared/chatbotCore.js';
import { localizeWaypoints } from '../shared/waypointLocale.js';
import { useI18n } from '../i18n/I18nContext';
import { translate } from '../i18n/ui';
import '../styles/chat-assistant.css';

const CHAT_HISTORY_KEY = 'long_son_island_chat_history_v1';
// Lời chào và lời "làm mới" lưu dưới dạng kind (không lưu chữ) để đổi ngôn ngữ thì hiện đúng ngôn ngữ mới.
const SYSTEM_KINDS = ['greeting', 'reset'];
const INITIAL_MESSAGE = { role: 'assistant', kind: 'greeting' };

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

// Lịch sử lưu từ trước khi có song ngữ chứa nguyên văn lời chào tiếng Việt: đổi về dạng kind.
function upgradeSavedMessage(msg) {
  if (!msg || msg.role !== 'assistant' || msg.kind) return msg;
  const kind = SYSTEM_KINDS.find((k) => msg.content === translate('vi', `chat.${k}`));
  return kind ? { role: 'assistant', kind } : msg;
}

function loadHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(CHAT_HISTORY_KEY) || '[]');
    // Chưa có câu hỏi nào của người dùng thì chỉ cần hiện lời chào (theo ngôn ngữ hiện tại).
    if (Array.isArray(saved) && saved.some((m) => m?.role === 'user')) {
      return saved.slice(-30).map(upgradeSavedMessage);
    }
  } catch {
  }
  return [INITIAL_MESSAGE];
}

export default function ChatAssistant({ story }) {
  const { lang, t } = useI18n();
  const messageText = (msg) => (msg?.kind ? t(`chat.${msg.kind}`) : msg?.content || '');
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [aiConnected, setAiConnected] = useState(false);
  const [messages, setMessages] = useState(loadHistory);
  const [rawWaypoints, setRawWaypoints] = useState([]);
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
    if (!open || rawWaypoints.length > 0) return;
    let cancelled = false;
    fetch('/long-son-map/waypoints.json')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!cancelled && Array.isArray(data)) setRawWaypoints(data);
      })
      .catch(() => {
      });
    return () => {
      cancelled = true;
    };
  }, [open, rawWaypoints.length]);

  const waypoints = useMemo(() => localizeWaypoints(rawWaypoints, lang), [rawWaypoints, lang]);

  const localKnowledge = useMemo(
    () => buildLongSonKnowledge(story, waypoints, lang),
    [story, waypoints, lang]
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
    const matches = findRelevant(question, localKnowledge, 6, lang);
    const matchedItems = matches.map(({ item }) => item);
    if (!isInLongSonScope(question, matchedItems, lang)) {
      return { mode: 'guardrail', reply: getOutOfScopeReply(lang), sources: [] };
    }
    return {
      mode: 'offline',
      reply: formatOfflineReply(question, matches, lang),
      sources: [],
    };
  }

  async function sendMessage(rawValue = input) {
    const question = String(rawValue || '').trim();
    if (!question || busy) return;

    const previous = messages.slice(-6).map((msg) => ({ role: msg.role, content: messageText(msg) }));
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
            body: JSON.stringify({ message: question, history: previous, lang }),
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
    setMessages([{ role: 'assistant', kind: 'reset' }]);
  }

  const isAiReady = online && aiConnected;
  const statusLabel = !online
    ? t('chat.statusOffline')
    : isAiReady
      ? t('chat.statusReady')
      : t('chat.statusNoAi');

  return (
    <>
      {!open && (
        <button
          type="button"
          className="ls-chat-launcher"
          onClick={() => setOpen(true)}
          aria-label={t('chat.openLabel')}
          title={t('chat.launcherTitle', { status: statusLabel })}
        >
          <MessageCircle size={19} strokeWidth={1.9} />
          <span
            className={`ls-chat-dot ${isAiReady ? 'is-ready' : 'is-offline'}`}
            aria-hidden="true"
          />
        </button>
      )}

      {open && (
        <section className="ls-chat-panel" aria-label={t('chat.panelLabel')}>
          <header className="ls-chat-header">
            <div className="ls-chat-avatar" title={statusLabel}>
              <Compass size={18} strokeWidth={1.8} aria-hidden="true" />
              <span
                className={`ls-chat-status-dot ${isAiReady ? 'is-ready' : 'is-offline'}`}
                aria-label={statusLabel}
              />
            </div>
            <div className="ls-chat-heading">
              <strong className="ls-chat-title">{t('chat.title')}</strong>
            </div>
            <button
              type="button"
              className="ls-chat-icon-btn"
              title={t('chat.newChat')}
              aria-label={t('chat.newChat')}
              onClick={resetChat}
            >
              <Trash2 size={15} />
            </button>
            <button
              type="button"
              className="ls-chat-icon-btn"
              title={t('chat.close')}
              aria-label={t('chat.closeLabel')}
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
                  <p>{renderFormattedContent(messageText(msg))}</p>
                  {msg.sources?.length > 0 && (
                    <div className="ls-chat-sources">
                      <span>{t('chat.sources')}</span>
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
                <em>{t('chat.searching')}</em>
              </div>
            )}

            {messages.length === 1 && (
              <div className="ls-chat-suggestions">
                {getChatSuggestions(lang).map((item) => (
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
              placeholder={t('chat.placeholder')}
              disabled={busy}
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label={t('chat.send')}
            >
              <Send size={16} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
