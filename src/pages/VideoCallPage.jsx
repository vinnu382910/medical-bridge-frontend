import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { toast } from 'react-toastify';
import { fetchChatAppointments } from '../api/chatApi';
import { updateUserPreferences } from '../api/userApi';
import AppShell from '../components/AppShell';
import Loader from '../components/Loader';
import VideoCallUI from '../components/VideoCallUI';
import { useAuth } from '../context/AuthContext';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'https://medical-bridge-backend.onrender.com';

const rtcConfig = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
};

const formatTimer = (seconds) => {
  const mm = `${Math.floor(seconds / 60)}`.padStart(2, '0');
  const ss = `${seconds % 60}`.padStart(2, '0');
  return `${mm}:${ss}`;
};

const VideoCallPage = () => {
  const { appointmentId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { token, user, updateUserLocal } = useAuth();

  const [loadingPage, setLoadingPage] = useState(true);
  const [startingCall, setStartingCall] = useState(false);
  const [callStatus, setCallStatus] = useState('Idle');
  const [blockedMessage, setBlockedMessage] = useState('');
  const [appointment, setAppointment] = useState(null);
  const [audioOnly, setAudioOnly] = useState(searchParams.get('mode') === 'audio');
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [remoteOnline, setRemoteOnline] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(user?.subtitlesEnabled !== false);
  const [subtitleLanguage, setSubtitleLanguage] = useState(user?.preferredLanguage || 'en');
  const [subtitleText, setSubtitleText] = useState('');
  const [subtitleDraft, setSubtitleDraft] = useState('');

  const socketRef = useRef(null);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const subtitleTimeoutRef = useRef(null);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const callAllowed = useMemo(() => Boolean(appointment?.canChatNow) && !blockedMessage, [appointment, blockedMessage]);

  const cleanupPeer = () => {
    if (peerRef.current) {
      peerRef.current.onicecandidate = null;
      peerRef.current.ontrack = null;
      peerRef.current.oniceconnectionstatechange = null;
      peerRef.current.close();
      peerRef.current = null;
    }
  };

  const cleanupMedia = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    if (remoteStreamRef.current) {
      remoteStreamRef.current.getTracks().forEach((track) => track.stop());
      remoteStreamRef.current = null;
    }

    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
  };

  const endCallLocally = () => {
    cleanupPeer();
    cleanupMedia();
    setCallStatus('Idle');
    setTimerSeconds(0);
    setStartingCall(false);
    setIsMuted(false);
    setIsCameraOff(false);
    setSubtitleText('');
  };

  const ensureLocalMedia = async (audioOnlyMode) => {
    if (localStreamRef.current) return localStreamRef.current;

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: !audioOnlyMode
    });

    localStreamRef.current = stream;

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream;
    }

    return stream;
  };

  const createPeerConnection = (roomAppointmentId) => {
    cleanupPeer();

    const peer = new RTCPeerConnection(rtcConfig);
    peerRef.current = peer;

    const remoteStream = new MediaStream();
    remoteStreamRef.current = remoteStream;
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
    }

    const stream = localStreamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => peer.addTrack(track, stream));
    }

    peer.ontrack = (event) => {
      event.streams[0].getTracks().forEach((track) => {
        remoteStream.addTrack(track);
      });
    };

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current?.emit('ice-candidate', {
          appointmentId: roomAppointmentId,
          candidate: event.candidate
        });
      }
    };

    peer.oniceconnectionstatechange = () => {
      const state = peer.iceConnectionState;

      if (state === 'connected' || state === 'completed') {
        setCallStatus('Connected');
      }

      if (state === 'disconnected' || state === 'failed') {
        setCallStatus('Reconnecting...');
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = setTimeout(() => {
          try {
            peer.restartIce();
          } catch (error) {
            toast.error('Connection recovery failed');
            endCallLocally();
          }
        }, 1500);
      }
    };

    return peer;
  };

  const joinCallRoom = () => {
    return new Promise((resolve, reject) => {
      socketRef.current?.emit('join-call', { appointmentId }, (ack) => {
        if (!ack?.ok) {
          reject(new Error(ack?.message || 'Unable to join call'));
          return;
        }

        setRemoteOnline(Boolean(ack.remoteOnline));
        resolve(ack);
      });
    });
  };

  const startCall = async (audioOnlyMode) => {
    if (!callAllowed) {
      toast.error('Call is allowed only during the booked slot.');
      return;
    }

    try {
      setStartingCall(true);
      setAudioOnly(audioOnlyMode);
      setCallStatus('Connecting...');

      await ensureLocalMedia(audioOnlyMode);
      await joinCallRoom();

      const peer = createPeerConnection(appointmentId);
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);

      socketRef.current?.emit(
        'call-user',
        {
          appointmentId,
          offer,
          audioOnly: audioOnlyMode
        },
        (ack) => {
          if (!ack?.ok) {
            setCallStatus('Idle');
            toast.error(ack?.message || 'Could not start call');
          }
        }
      );
    } catch (error) {
      toast.error(error.message || 'Failed to start call');
      setCallStatus('Idle');
      endCallLocally();
    } finally {
      setStartingCall(false);
    }
  };

  const handleIncomingOffer = async ({ offer, audioOnly: incomingAudioOnly }) => {
    try {
      setCallStatus('Connecting...');
      setAudioOnly(Boolean(incomingAudioOnly));

      await ensureLocalMedia(Boolean(incomingAudioOnly));
      await joinCallRoom();

      const peer = createPeerConnection(appointmentId);
      await peer.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);

      socketRef.current?.emit('answer-call', { appointmentId, answer });
    } catch (error) {
      toast.error('Failed to answer call');
      endCallLocally();
    }
  };

  const endCall = () => {
    socketRef.current?.emit('end-call', { appointmentId });
    endCallLocally();
  };

  const toggleMute = () => {
    if (!localStreamRef.current) return;
    const audioTrack = localStreamRef.current.getAudioTracks()[0];
    if (!audioTrack) return;
    audioTrack.enabled = !audioTrack.enabled;
    setIsMuted(!audioTrack.enabled);
  };

  const toggleCamera = () => {
    if (!localStreamRef.current) return;
    const videoTrack = localStreamRef.current.getVideoTracks()[0];
    if (!videoTrack) return;
    videoTrack.enabled = !videoTrack.enabled;
    setIsCameraOff(!videoTrack.enabled);
  };

  const toggleSubtitles = async () => {
    const next = !subtitlesEnabled;
    setSubtitlesEnabled(next);
    updateUserLocal({ subtitlesEnabled: next });

    try {
      await updateUserPreferences({ subtitlesEnabled: next });
    } catch (error) {
      toast.error('Failed to save subtitle preference');
    }

    if (!next) {
      setSubtitleText('');
    }
  };

  const changeSubtitleLanguage = async (lang) => {
    setSubtitleLanguage(lang);
    updateUserLocal({ preferredLanguage: lang });

    try {
      await updateUserPreferences({ preferredLanguage: lang });
    } catch (error) {
      toast.error('Failed to save language preference');
    }
  };

  const sendSubtitle = () => {
    const text = subtitleDraft.trim();
    if (!text || callStatus === 'Idle') return;

    socketRef.current?.emit('subtitle-chunk', {
      appointmentId,
      transcriptText: text,
      targetLanguage: subtitleLanguage
    });

    setSubtitleDraft('');
  };

  useEffect(() => {
    const loadAppointment = async () => {
      setLoadingPage(true);
      try {
        const data = await fetchChatAppointments();
        const found = (data.appointments || []).find((item) => item._id === appointmentId);

        if (!found) {
          setBlockedMessage('Appointment not found or access denied.');
          return;
        }

        setAppointment(found);

        if (!found.canChatNow) {
          setBlockedMessage('Call is available only within the booked appointment time slot.');
        }
      } catch (error) {
        setBlockedMessage(error.response?.data?.message || 'Unable to load call details.');
      } finally {
        setLoadingPage(false);
      }
    };

    loadAppointment();
  }, [appointmentId]);

  useEffect(() => {
    const socket = io(SOCKET_URL, { auth: { token } });
    socketRef.current = socket;

    socket.on('call-user-joined', ({ appointmentId: incomingId }) => {
      if (incomingId === appointmentId) {
        setRemoteOnline(true);
      }
    });

    socket.on('incoming-call', async ({ appointmentId: incomingId, offer, audioOnly: incomingAudioOnly }) => {
      if (incomingId !== appointmentId) return;
      await handleIncomingOffer({ offer, audioOnly: incomingAudioOnly });
    });

    socket.on('call-answered', async ({ appointmentId: incomingId, answer }) => {
      if (incomingId !== appointmentId || !peerRef.current) return;

      try {
        await peerRef.current.setRemoteDescription(new RTCSessionDescription(answer));
        setCallStatus('Connected');
      } catch (error) {
        toast.error('Failed to establish call connection');
      }
    });

    socket.on('ice-candidate', async ({ appointmentId: incomingId, candidate }) => {
      if (incomingId !== appointmentId || !peerRef.current || !candidate) return;
      try {
        await peerRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (error) {
        // Ignore transient ICE add errors
      }
    });

    socket.on('subtitle', ({ appointmentId: incomingId, translatedText, text, language }) => {
      if (incomingId !== appointmentId || !subtitlesEnabled) return;
      const displayText = translatedText || text || '';
      if (!displayText) return;
      console.log('[SUBTITLE] Received:', { language, displayText });
      setSubtitleText(displayText);
      clearTimeout(subtitleTimeoutRef.current);
      subtitleTimeoutRef.current = setTimeout(() => setSubtitleText(''), 4000);
    });

    socket.on('subtitle-error', ({ message }) => {
      toast.error(message || 'Subtitle processing error');
    });

    socket.on('call-ended', ({ appointmentId: incomingId }) => {
      if (incomingId !== appointmentId) return;
      toast.info('Call ended');
      endCallLocally();
      setRemoteOnline(false);
    });

    socket.on('presenceUpdate', ({ userId, isOnline }) => {
      const counterpartId = appointment?.counterpart?._id;
      if (counterpartId && userId === counterpartId) {
        setRemoteOnline(Boolean(isOnline));
      }
    });

    socket.on('connect_error', () => {
      toast.error('Signaling connection lost');
    });

    return () => {
      socket.disconnect();
      clearTimeout(reconnectTimeoutRef.current);
      clearTimeout(subtitleTimeoutRef.current);
      endCallLocally();
    };
  }, [token, appointmentId, appointment?.counterpart?._id, subtitlesEnabled]);

  useEffect(() => {
    if (callStatus !== 'Connected') return undefined;

    const interval = setInterval(() => {
      setTimerSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [callStatus]);

  if (loadingPage) {
    return (
      <AppShell title="Video & Voice Call">
        <Loader text="Loading call room..." />
      </AppShell>
    );
  }

  return (
    <AppShell title="Video & Voice Call">
      <div className="mb-3">
        <button className="btn btn-outline-secondary" onClick={() => navigate('/chat')}>
          Back to Chats
        </button>
      </div>
      <VideoCallUI
        appointmentName={appointment?.counterpart?.name}
        localVideoRef={localVideoRef}
        remoteVideoRef={remoteVideoRef}
        callStatus={callStatus}
        callTimer={formatTimer(timerSeconds)}
        remoteOnline={remoteOnline}
        loading={startingCall}
        blockedMessage={blockedMessage}
        audioOnly={audioOnly}
        isMuted={isMuted}
        isCameraOff={isCameraOff}
        subtitlesEnabled={subtitlesEnabled}
        subtitleText={subtitleText}
        subtitleLanguage={subtitleLanguage}
        subtitleDraft={subtitleDraft}
        onSubtitleInputChange={setSubtitleDraft}
        onSendSubtitle={sendSubtitle}
        onSubtitleToggle={toggleSubtitles}
        onSubtitleLanguageChange={changeSubtitleLanguage}
        onToggleMute={toggleMute}
        onToggleCamera={toggleCamera}
        onEndCall={endCall}
        callDisabled={!callAllowed}
        onStartVideo={() => startCall(false)}
        onStartAudio={() => startCall(true)}
      />
    </AppShell>
  );
};

export default VideoCallPage;
