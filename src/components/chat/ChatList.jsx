const formatLastTime = (value) => {
  if (!value) return '';
  return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const ChatList = ({ items, selectedId, onSelect, onlineUsers }) => {
  if (!items.length) {
    return <div className="chat-empty p-3">No appointment chats available.</div>;
  }

  return (
    <div className="chat-list">
      {items.map((item) => {
        const counterpartId = item.counterpart?._id;
        const isOnline = onlineUsers.has(counterpartId);

        return (
          <button
            key={item._id}
            className={`chat-list-item ${selectedId === item._id ? 'active' : ''}`}
            onClick={() => onSelect(item)}
          >
            <div className="d-flex justify-content-between align-items-start">
              <div>
                <strong>{item.counterpart?.name}</strong>
                <div className="small mt-1">
                  <span className={`presence-dot ${isOnline ? 'online' : 'offline'}`} />
                  {isOnline ? 'Online' : 'Offline'}
                </div>
              </div>
              <div className="text-end">
                <span className="small text-muted d-block">{formatLastTime(item.lastMessage?.createdAt)}</span>
                {item.unreadCount > 0 && <span className="badge bg-primary mt-1">{item.unreadCount}</span>}
              </div>
            </div>
            <div className="small text-muted text-truncate mt-1">
              {item.lastMessage?.message || 'No messages yet'}
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default ChatList;