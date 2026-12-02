const TIMEZONE = 'Africa/Casablanca';

const dateTime = new Intl.DateTimeFormat('fr-FR', {
  timeZone: TIMEZONE,
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

const timeOnly = new Intl.DateTimeFormat('fr-FR', { timeZone: TIMEZONE, hour: '2-digit', minute: '2-digit' });

export { TIMEZONE };
export const formatDateTime = (value) => (value ? dateTime.format(new Date(value)) : '—');
export const formatTime = (value) => (value ? timeOnly.format(new Date(value)) : '');
export const formatPrice = (value) => (value == null ? '—' : `${value} DH`);
