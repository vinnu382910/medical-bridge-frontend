import { useState } from 'react';
import ChatbotPanel from './ChatbotPanel';

const FloatingChatWidget = () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        className="floating-chat-trigger btn btn-primary shadow"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Toggle medical AI assistant"
      >
        {open ? 'Close AI' : 'Ask AI'}
      </button>

      <div className="floating-chat-wrapper">
        <ChatbotPanel open={open} onClose={() => setOpen(false)} />
      </div>
    </>
  );
};

export default FloatingChatWidget;
