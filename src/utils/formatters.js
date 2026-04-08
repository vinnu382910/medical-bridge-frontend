export const formatDate = (value) => {
  if (!value) return '-';
  return new Date(value).toLocaleDateString();
};

export const formatDateTime = (date, start, end) => {
  if (!date) return '-';
  const day = new Date(date).toLocaleDateString();
  return `${day} | ${start || ''} - ${end || ''}`;
};

export const isPastDate = (value) => {
  const selected = new Date(value);
  const now = new Date();
  return selected < now;
};