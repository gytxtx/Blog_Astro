// @ts-check
export const CONTENT_TIME_ZONE = 'Asia/Shanghai';

const DATE_PARTS = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  timeZone: CONTENT_TIME_ZONE,
});

/** @param {Date} date */
function getDateParts(date) {
  /** @type {Record<string, string>} */
  const parts = {};
  for (const part of DATE_PARTS.formatToParts(date)) {
    if (part.type !== 'literal') parts[part.type] = part.value;
  }
  return parts;
}

/** @param {Date} date @param {boolean} [withYear] */
export function formatContentDate(date, withYear = true) {
  const { year, month, day } = getDateParts(date);
  return withYear ? `${year}-${month}-${day}` : `${month}-${day}`;
}

/** @param {Date} date */
export function formatContentDateTime(date) {
  const { year, month, day, hour, minute, second } = getDateParts(date);
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
}

/** @param {Date} published @param {Date | undefined} updated */
export function shouldShowUpdated(published, updated) {
  if (!updated || updated <= published) return false;
  return formatContentDate(published) !== formatContentDate(updated);
}
