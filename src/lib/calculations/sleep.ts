/**
 * Calculates sleep duration in minutes from bedtime and wake time in 'HH:mm' format.
 * Accurately handles crossing midnight (e.g. 23:30 to 07:15).
 */
export function calculateSleepDurationMinutes(bedtime?: string, wakeTime?: string): number | undefined {
  if (!bedtime || !wakeTime) return undefined;

  const [bedHour, bedMin] = bedtime.split(':').map(Number);
  const [wakeHour, wakeMin] = wakeTime.split(':').map(Number);

  if (isNaN(bedHour) || isNaN(bedMin) || isNaN(wakeHour) || isNaN(wakeMin)) {
    return undefined;
  }

  const bedTotalMinutes = bedHour * 60 + bedMin;
  let wakeTotalMinutes = wakeHour * 60 + wakeMin;

  if (wakeTotalMinutes < bedTotalMinutes) {
    // Crossed midnight, add 24 hours (1440 minutes)
    wakeTotalMinutes += 24 * 60;
  }

  const duration = wakeTotalMinutes - bedTotalMinutes;
  // Reasonable human sleep check: 0 to 24 hours
  return duration >= 0 && duration <= 1440 ? duration : undefined;
}

/**
 * Formats duration in minutes to human-friendly "Xh Ym" or "X.Yh"
 */
export function formatMinutesToHours(minutes?: number): string {
  if (minutes === undefined || minutes === null || isNaN(minutes) || minutes < 0) {
    return '0m';
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours === 0) return `${remainingMinutes}m`;
  if (remainingMinutes === 0) return `${hours}h`;
  return `${hours}h ${remainingMinutes}m`;
}

export function minutesToDecimalHours(minutes?: number): number {
  if (!minutes || minutes <= 0) return 0;
  return Number((minutes / 60).toFixed(1));
}
