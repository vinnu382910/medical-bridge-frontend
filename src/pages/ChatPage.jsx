import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { toast } from 'react-toastify';
import { fetchChatAppointments, fetchChatMessages, markChatSeen } from '../api/chatApi';
import { getUserPreferences, updateUserPreferences } from '../api/userApi';
import ChatList from '../components/chat/ChatList';
import ChatWindow from '../components/chat/ChatWindow';
import MessageInput from '../components/chat/MessageInput';
import AppShell from '../components/AppShell';
import Loader from '../components/Loader';
import { useAuth } from '../context/AuthContext';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'https://medical-bridge-backend.onrender.com';

const ChatPage = () => {
  const navigate = useNavigate();
  const { user, token, updateUserLocal } = useAuth();
  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [typingUserName, setTypingUserName] = useState('');
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [blockedMessage, setBlockedMessage] = useState('');
  const [chatEnabled, setChatEnabled] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextBefore, setNextBefore] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [preferredLanguage, setPreferredLanguage] = useState(user?.preferredLanguage || 'en');
  const [translationEnabled, setTranslationEnabled] = useState(user?.translationEnabled !== false);

  const socketRef = useRef(null);
  const chatBodyRef = useRef(null);
  const selectedRef = useRef(null);

  const currentUserId = user?.id;

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  const persistPreferences = async (patch) => {
    try {
      const data = await updateUserPreferences(patch);
      updateUserLocal(data.preferences);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update preference');
    }
  };

  const loadAppointments = async () => {
    try {
      const data = await fetchChatAppointments();
      const list = data.appointments || [];
      setAppointments(list);

      if (!selectedRef.current && list.length) {
        setSelected(list[0]);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load chat list');
    }
  };

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      auth: { token }
    });

    socketRef.current = socket;

    socket.on('connect_error', () => {
      toast.error('Socket connection failed');
    });

    socket.on('onlineUsers', ({ userIds }) => {
      setOnlineUsers(new Set(userIds || []));
    });

    socket.on('receiveMessage', (payload) => {
      const roomId = payload.appointmentId?._id || payload.appointmentId;
      const senderId = payload.senderId?._id || payload.senderId;
      const isCurrentRoom = roomId === selectedRef.current?._id;

      if (isCurrentRoom) {
        setMessages((prev) => [...prev, payload]);
        if (senderId !== currentUserId) {
          socket.emit('markSeen', { appointmentId: roomId });
        }
      }

      setAppointments((prev) =>
        prev.map((item) => {
          if (item._id !== roomId) return item;

          const unreadCount = senderId !== currentUserId && !isCurrentRoom ? (item.unreadCount || 0) + 1 : item.unreadCount || 0;

          return {
            ...item,
            lastMessage: payload,
            unreadCount
          };
        })
      );
    });

    socket.on('typing', ({ appointmentId, userName, isTyping }) => {
      if (appointmentId === selectedRef.current?._id) {
        setTypingUserName(isTyping ? userName : '');
      }
    });

    socket.on('presenceUpdate', ({ userId, isOnline }) => {
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        if (isOnline) next.add(userId);
        else next.delete(userId);
        return next;
      });
    });

    socket.on('messagesSeen', ({ appointmentId, seenBy }) => {
      if (appointmentId === selectedRef.current?._id && seenBy !== currentUserId) {
        setMessages((prev) =>
          prev.map((msg) => {
            const senderId = msg.senderId?._id || msg.senderId;
            return senderId === currentUserId ? { ...msg, seen: true } : msg;
          })
        );
      }
    });

    socket.on('unreadCountUpdate', ({ appointmentId, receiverId, unreadCount }) => {
      if (receiverId !== currentUserId) return;

      setAppointments((prev) => prev.map((item) => (item._id === appointmentId ? { ...item, unreadCount } : item)));
    });

    return () => {
      socket.disconnect();
    };
  }, [token, currentUserId]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const prefData = await getUserPreferences();
        setPreferredLanguage(prefData.preferredLanguage || 'en');
        setTranslationEnabled(prefData.translationEnabled !== false);
        updateUserLocal(prefData);
      } catch (error) {
        // Keep local defaults
      }

      await loadAppointments();
      setLoading(false);
    };

    init();
  }, []);

  const loadMessages = async (appointment, before = null, append = false) => {
    if (!appointment) return;

    try {
      const data = await fetchChatMessages(appointment._id, { limit: 30, before });
      const incoming = data.messages || [];

      setMessages((prev) => (append ? [...incoming, ...prev] : incoming));
      setChatEnabled(Boolean(data.canChatNow));
      setBlockedMessage('');
      setHasMore(Boolean(data.pagination?.hasMore));
      setNextBefore(data.pagination?.nextBefore || null);

      socketRef.current?.emit('joinAppointmentRoom', { appointmentId: appointment._id });
      socketRef.current?.emit('markSeen', { appointmentId: appointment._id });
      await markChatSeen(appointment._id);

      setAppointments((prev) => prev.map((item) => (item._id === appointment._id ? { ...item, unreadCount: 0 } : item)));
    } catch (error) {
      if (!append) {
        setMessages([]);
        setChatEnabled(false);
        setBlockedMessage(error.response?.data?.message || 'Chat unavailable');
        setHasMore(false);
        setNextBefore(null);
      }
    }
  };

  useEffect(() => {
    if (selected) {
      loadMessages(selected);
    }
  }, [selected?._id]);

  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [messages, typingUserName]);

  const loadOlder = async () => {
    if (!selected || !hasMore || !nextBefore || loadingMore) return;
    setLoadingMore(true);
    await loadMessages(selected, nextBefore, true);
    setLoadingMore(false);
  };

  const onSendMessage = (text) => {
    if (!selected || !chatEnabled) return;

    socketRef.current?.emit('sendMessage', { appointmentId: selected._id, message: text }, (ack) => {
      if (!ack?.ok) {
        toast.error(ack?.message || 'Failed to send message');
      }
    });
  };

  const onTyping = (isTyping) => {
    if (!selected || !chatEnabled) return;
    socketRef.current?.emit('typing', { appointmentId: selected._id, isTyping });
  };

  const selectedName = useMemo(() => selected?.counterpart?.name || 'Select chat', [selected]);

  return (
    <AppShell title="Appointment Chats">
      {loading ? (
        <Loader text="Loading conversations..." />
      ) : (
        <div className="chat-layout card shadow-sm">
          <div className="row g-0 h-100">
            <div className="col-md-4 border-end">
              <ChatList items={appointments} selectedId={selected?._id} onSelect={setSelected} onlineUsers={onlineUsers} />
            </div>
            <div className="col-md-8 d-flex flex-column position-relative">
              <div className="chat-header border-bottom p-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
                <h6 className="mb-0">{selectedName}</h6>
                <div className="d-flex gap-2 align-items-center flex-wrap">
                  <select
                    className="form-select form-select-sm"
                    style={{ width: '100px' }}
                    value={preferredLanguage}
                    onChange={(e) => {
                      const value = e.target.value;
                      setPreferredLanguage(value);
                      persistPreferences({ preferredLanguage: value });
                    }}
                  >
                    <option value="en">EN</option>
                    <option value="hi">HI</option>
                    <option value="te">TE</option>
                    <option value="ta">TA</option>
                    <option value="ml">ML</option>
                  </select>
                  <button
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => {
                      const next = !translationEnabled;
                      setTranslationEnabled(next);
                      persistPreferences({ translationEnabled: next });
                    }}
                  >
                    {translationEnabled ? 'Translation On' : 'Translation Off'}
                  </button>
                  <button
                    className="btn btn-sm btn-outline-primary"
                    disabled={!selected || !chatEnabled}
                    onClick={() => navigate(`/call/${selected._id}?mode=audio`)}
                  >
                    Voice
                  </button>
                  <button
                    className="btn btn-sm btn-primary"
                    disabled={!selected || !chatEnabled}
                    onClick={() => navigate(`/call/${selected._id}?mode=video`)}
                  >
                    Video
                  </button>
                </div>
              </div>
              <div className="chat-body p-3" ref={chatBodyRef}>
                {hasMore && (
                  <div className="text-center mb-2">
                    <button className="btn btn-sm btn-outline-secondary" onClick={loadOlder} disabled={loadingMore}>
                      {loadingMore ? 'Loading...' : 'Load Older Messages'}
                    </button>
                  </div>
                )}
                <ChatWindow
                  messages={messages}
                  currentUserId={currentUserId}
                  typingUserName={typingUserName}
                  chatEnabled={chatEnabled}
                  blockedMessage={blockedMessage}
                  preferredLanguage={preferredLanguage}
                  translationEnabled={translationEnabled}
                />
              </div>
              <div className="border-top p-3">
                <MessageInput disabled={!selected || !chatEnabled} onSend={onSendMessage} onTyping={onTyping} />
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};

export default ChatPage;
