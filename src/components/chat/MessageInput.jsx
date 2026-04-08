import { useState } from 'react';

const MessageInput = ({ disabled, onSend, onTyping }) => {
  const [value, setValue] = useState('');

  const submit = (event) => {
    event.preventDefault();
    if (!value.trim() || disabled) return;
    onSend(value.trim());
    setValue('');
    onTyping(false);
  };

  const onChange = (event) => {
    const next = event.target.value;
    setValue(next);
    onTyping(Boolean(next.trim()));
  };

  return (
    <form className="chat-input" onSubmit={submit}>
      <input
        className="form-control"
        placeholder={disabled ? 'Chat is disabled outside slot time' : 'Type a message'}
        value={value}
        onChange={onChange}
        disabled={disabled}
      />
      <button className="btn btn-primary" disabled={disabled || !value.trim()} type="submit">
        Send
      </button>
    </form>
  );
};

export default MessageInput;