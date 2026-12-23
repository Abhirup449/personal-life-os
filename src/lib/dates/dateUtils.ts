import { 
  format, 
  parseISO, 
  subDays, 
  startOfWeek, 
  endOfWeek, 
  startOfMonth, 
  endOfMonth, 
  startOfYear, 
  endOfYear, 
  eachDayOfInterval, 
  isSameDay, 
  isWithinInterval, 
  isBefore, 
  isAfter, 
  addDays 
} from 'date-fns';

/**
 * Returns today's date in YYYY-MM-DD format
 */
export function getTodayDateString(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

/**
 * Formats a date string nicely (e.g. "Monday, Oct 11, 2026")
 */
export function formatDisplayDate(dateStr?: string): string {
  if (!dateStr) return '';
  try {
    const date = parseISO(dateStr);
    return format(date, 'EEE, MMM d, yyyy');
  } catch {
    return dateStr;
  }
}

/**
 * Formats a short date string (e.g. "Oct 11")
 */
export function formatShortDate(dateStr?: string): string {
  if (!dateStr) return '';
  try {
    const date = parseISO(dateStr);
    return format(date, 'MMM d');
  } catch {
    return dateStr;
  }
}

/**
 * Generates an array of YYYY-MM-DD dates between start and end inclusive
 */
export function getDaysInRange(startDate: string, endDate: string): string[] {
  try {
    const start = parseISO(startDate);
    const end = parseISO(endDate);
    if (isAfter(start, end)) return [];
    const intervalDays = eachDayOfInterval({ start, end });
    return intervalDays.map((d) => format(d, 'yyyy-MM-dd'));
  } catch {
    return [];
  }
}

/**
 * Returns standard date ranges based on range selector
 */
export function getDateRangePresets(range: '7d' | '30d' | '90d' | 'month' | 'year', todayStr = getTodayDateString()) {
  const today = parseISO(todayStr);
  let startDate: Date;
  let endDate: Date = today;

  switch (range) {
    case '7d':
      startDate = subDays(today, 6);
      break;
    case '30d':
      startDate = subDays(today, 29);
      break;
    case '90d':
      startDate = subDays(today, 89);
      break;
    case 'month':
      startDate = startOfMonth(today);
      endDate = today; // up to today or endOfMonth
      break;
    case 'year':
      startDate = startOfYear(today);
      endDate = today;
      break;
    default:
      startDate = subDays(today, 6);
  }

  return {
    start: format(startDate, 'yyyy-MM-dd'),
    end: format(endDate, 'yyyy-MM-dd'),
  };
}

/**
 * Calculates current greeting based on hour of day
 */
export function getTimeOfDayGreeting(hour = new Date().getHours()): string {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 22) return 'Good evening';
  return 'Good night';
}
