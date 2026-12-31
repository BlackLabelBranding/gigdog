export function formatEventDate(datetime, day) {
  if (!datetime && day) {
    const date = new Date(day + 'T12:00:00');
    return date.toLocaleDateString('en-US', {weekday:'short',month:'short',day:'numeric',year:'numeric'}) + ' · Check venue for time';
  }
  if (!datetime) return '';

  const date = new Date(datetime);
  const options = {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  };

  return date.toLocaleString('en-US', options);
}

export function formatDateOnly(datetime) {
  if (!datetime) return '';

  const date = new Date(datetime);
  const options = {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  };

  return date.toLocaleDateString('en-US', options);
}

export function formatTimeOnly(datetime) {
  if (!datetime) return '';

  const date = new Date(datetime);
  const options = {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  };

  return date.toLocaleTimeString('en-US', options);
}
