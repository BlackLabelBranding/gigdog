function clock(value) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return '';
  const [h,m] = value.split(':');
  return ((+h % 12) || 12) + ':' + m + (+h < 12 ? ' AM' : ' PM');
}

export function venueTime(event) {
  const start = clock(event?.start_local);
  const doors = clock(event?.doors_local);
  if (start) return start;
  if (doors) return 'Doors ' + doors;
  return '';
}

export function formatEventDate(datetime, day, event) {
  const time = venueTime(event);
  if (day && time) {
    const date = new Date(day+'T12:00:00').toLocaleDateString('en-US', {weekday:'short',month:'short',day:'numeric',year:'numeric'});
    return date + ' · ' + time + (event.start_local ? ' local time' : ' · Show time unconfirmed');
  }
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
