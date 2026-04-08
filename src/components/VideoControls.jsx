const VideoControls = ({
  isMuted,
  isCameraOff,
  audioOnly,
  onToggleMute,
  onToggleCamera,
  onEndCall,
  callDisabled
}) => {
  return (
    <div className="video-controls d-flex justify-content-center gap-2 flex-wrap">
      <button className="btn btn-light" onClick={onToggleMute} disabled={callDisabled}>
        {isMuted ? 'Unmute' : 'Mute'}
      </button>
      {!audioOnly && (
        <button className="btn btn-light" onClick={onToggleCamera} disabled={callDisabled}>
          {isCameraOff ? 'Camera On' : 'Camera Off'}
        </button>
      )}
      <button className="btn btn-danger" onClick={onEndCall}>
        End Call
      </button>
    </div>
  );
};

export default VideoControls;