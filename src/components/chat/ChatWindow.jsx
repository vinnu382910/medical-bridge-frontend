const formatTime = (value) => new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const formatSectionLabel = (dateValue) => {
  const date = new Date(dateValue);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const normalize = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

  if (normalize(date) === normalize(today)) return 'Today';
  if (normalize(date) === normalize(yesterday)) return 'Yesterday';
  return date.toLocaleDateString();
};

const pickMessageContent = (msg, preferredLanguage, translationEnabled) => {
  if (!translationEnabled) return msg.message;

  const translations = msg.translations || {};

  if (translations.get && typeof translations.get === 'function') {
    return translations.get(preferredLanguage) || translations.get('en') || msg.message;
  }

  return translations[preferredLanguage] || translations.en || msg.message;
};

const ChatWindow = ({
  messages,
  currentUserId,
  typingUserName,
  chatEnabled,
  blockedMessage,
  preferredLanguage,
  translationEnabled
}) => {
  if (!chatEnabled) {
    return (
      <div className="chat-empty d-flex flex-column justify-content-center align-items-center h-100">
        <h6 className="mb-2">Chat unavailable</h6>
        <p className="text-muted mb-0">{blockedMessage || 'Chat is allowed only during the appointment slot.'}</p>
      </div>
    );
  }

  if (!messages.length) {
    return (
      <div className="chat-empty d-flex flex-column justify-content-center align-items-center h-100">
        <h6 className="mb-2">No messages yet</h6>
        <p className="text-muted mb-0">Start the conversation with your first message.</p>
      </div>
    );
  }

  let lastLabel = '';

  return (
    <div className="chat-window-inner">
      {messages.map((msg) => {
        const mine = msg.senderId?._id === currentUserId || msg.senderId === currentUserId;
        const label = formatSectionLabel(msg.createdAt);
        const showLabel = label !== lastLabel;
        lastLabel = label;

        return (
          <div key={msg._id}>
            {showLabel && <div className="chat-date-divider">{label}</div>}
            <div className={`chat-bubble-row ${mine ? 'mine' : 'other'}`}>
              <div className={`chat-bubble ${mine ? 'mine' : 'other'}`}>
                <p className="mb-1">{pickMessageContent(msg, preferredLanguage, translationEnabled)}</p>
                <div className="chat-meta">
                  {formatTime(msg.createdAt)} {mine && msg.seen ? '• Seen' : ''}
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {typingUserName && <div className="typing-indicator">{typingUserName} is typing...</div>}
    </div>
  );
};

export default ChatWindow;