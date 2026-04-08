import VideoControls from './VideoControls';

const VideoCallUI = ({
  appointmentName,
  localVideoRef,
  remoteVideoRef,
  callStatus,
  callTimer,
  remoteOnline,
  loading,
  blockedMessage,
  audioOnly,
  isMuted,
  isCameraOff,
  subtitlesEnabled,
  subtitleText,
  subtitleLanguage,
  subtitleDraft,
  onSubtitleInputChange,
  onSendSubtitle,
  onSubtitleToggle,
  onSubtitleLanguageChange,
  onToggleMute,
  onToggleCamera,
  onEndCall,
  callDisabled,
  onStartVideo,
  onStartAudio
}) => {
  return (
    <div className="video-call-wrapper card shadow-sm p-3">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div>
          <h5 className="mb-0">Call with {appointmentName || 'Participant'}</h5>
          <small className="text-muted">Status: {callStatus}</small>
        </div>
        <div className="d-flex align-items-center gap-3">
          <span className={`presence-dot ${remoteOnline ? 'online' : 'offline'}`}> </span>
          <small>{remoteOnline ? 'User is online' : 'User is offline'}</small>
          <span className="badge bg-dark">{callTimer}</span>
        </div>
      </div>

      {blockedMessage ? <div className="alert alert-warning mb-3">{blockedMessage}</div> : null}

      <div className="d-flex justify-content-end align-items-center gap-2 mb-2">
        <button className="btn btn-sm btn-outline-secondary" onClick={onSubtitleToggle}>
          {subtitlesEnabled ? 'Subtitles On' : 'Subtitles Off'}
        </button>
        <select className="form-select form-select-sm" style={{ width: '95px' }} value={subtitleLanguage} onChange={(e) => onSubtitleLanguageChange(e.target.value)}>
          <option value="en">EN</option>
          <option value="hi">HI</option>
          <option value="te">TE</option>
          <option value="ta">TA</option>
          <option value="ml">ML</option>
        </select>
      </div>

      <div className="video-grid mb-3 position-relative">
        <div className="video-card">
          <video ref={localVideoRef} autoPlay muted playsInline className="video-feed" />
          <small className="video-label">You</small>
        </div>
        <div className="video-card">
          <video ref={remoteVideoRef} autoPlay playsInline className="video-feed" />
          <small className="video-label">Remote</small>
        </div>

        {subtitlesEnabled && subtitleText && <div className="subtitle-overlay">{subtitleText}</div>}
      </div>

      {subtitlesEnabled && (
        <div className="d-flex gap-2 mb-3">
          <input
            className="form-control"
            placeholder="Type spoken text for subtitle translation"
            value={subtitleDraft}
            onChange={(e) => onSubtitleInputChange(e.target.value)}
            disabled={callStatus === 'Idle'}
          />
          <button className="btn btn-outline-primary" onClick={onSendSubtitle} disabled={!subtitleDraft.trim() || callStatus === 'Idle'}>
            Send Subtitle
          </button>
        </div>
      )}

      {!loading && !blockedMessage && callStatus === 'Idle' && (
        <div className="d-flex gap-2 justify-content-center mb-3">
          <button className="btn btn-primary" onClick={onStartVideo} disabled={callDisabled}>
            Start Video Call
          </button>
          <button className="btn btn-outline-primary" onClick={onStartAudio} disabled={callDisabled}>
            Start Voice Call
          </button>
        </div>
      )}

      {loading && <div className="text-center py-2 text-muted">Preparing media devices...</div>}

      {(callStatus !== 'Idle' || loading) && (
        <VideoControls
          isMuted={isMuted}
          isCameraOff={isCameraOff}
          audioOnly={audioOnly}
          onToggleMute={onToggleMute}
          onToggleCamera={onToggleCamera}
          onEndCall={onEndCall}
          callDisabled={callDisabled}
        />
      )}
    </div>
  );
};

export default VideoCallUI;