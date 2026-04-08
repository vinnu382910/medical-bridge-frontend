import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { getChatbotHistory, sendChatbotMessage } from '../api/chatbotApi';

const ChatbotPanel = ({ open, onClose, doctorId, doctorOnline }) => {
  const [conversationId, setConversationId] = useState(null);
  const [history, setHistory] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const bodyRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    const loadHistory = async () => {
      try {
        const data = await getChatbotHistory();
        setConversationId(data.conversationId);
        setHistory(data.history || []);
      } catch (error) {
        toast.error(error.response?.data?.message || 'Unable to load chatbot history');
      }
    };

    loadHistory();
  }, [open]);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [history]);

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!message.trim() || loading || doctorOnline) return;

    const userMessage = message.trim();
    setMessage('');
    setLoading(true);

    setHistory((prev) => [...prev, { role: 'user', content: userMessage }]);

    try {
      const data = await sendChatbotMessage({
        message: userMessage,
        conversationId,
        doctorId
      });

      setConversationId(data.conversationId);
      setHistory(data.history || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Chatbot unavailable');
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="chatbot-panel card shadow-lg border-0">
      <div className="card-header chatbot-header d-flex justify-content-between align-items-center">
        <div>
          <strong>Medi AI Care Companion</strong>
          <div className="small text-muted">General guidance only. Not a diagnosis.</div>
        </div>
        <button className="btn btn-sm btn-outline-secondary" onClick={onClose}>
          Close
        </button>
      </div>
      <div className="card-body chatbot-history" ref={bodyRef}>
        {history.length === 0 && (
          <div className="chatbot-empty text-muted small">
            Tell me your symptoms and I will suggest possible causes, precautions, and when to consult a doctor.
          </div>
        )}
        {history.map((item, index) => (
          <div key={`${item.role}-${index}`} className={`chatbot-msg ${item.role}`}>
            <strong>{item.role === 'assistant' ? 'AI Doctor' : 'You'}</strong>
            <p className="mb-0">{item.content}</p>
          </div>
        ))}
      </div>
      <div className="card-footer bg-white">
        <form onSubmit={onSubmit} className="d-flex gap-2">
          <input
            className="form-control"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={doctorOnline ? 'Doctor is online. Chatbot paused.' : 'Describe your symptoms...'}
            disabled={loading || doctorOnline}
          />
          <button className="btn btn-primary" disabled={loading || doctorOnline || !message.trim()}>
            {loading ? 'Sending...' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatbotPanel;
