/**
 * Intelligent Screen Time parser for Apple Screen Time, Android Digital Wellbeing,
 * RescueTime, ActivityWatch, and raw text/CSV exports.
 */

export interface ParsedScreenTimeItem {
  name: string;
  durationMinutes: number;
  category: 'focus' | 'entertainment' | 'reading' | 'neutral';
}

export interface ScreenTimeParseResult {
  date: string; // YYYY-MM-DD
  totalMinutes: number;
  focusMinutes: number;
  entertainmentMinutes: number;
  readingMinutes: number;
  neutralMinutes: number;
  items: ParsedScreenTimeItem[];
  rawSummary: string;
}

// App categorization dictionaries
const ENTERTAINMENT_APPS = new Set([
  'youtube', 'netflix', 'instagram', 'tiktok', 'twitter', 'x', 'reddit',
  'twitch', 'disney+', 'prime video', 'hulu', 'hbo', 'max', 'steam',
  'discord', 'facebook', 'snapchat', 'pinterest', 'spotify', 'games',
  'entertainment', 'social', 'social networking', 'gaming'
]);

const FOCUS_APPS = new Set([
  'vs code', 'vscode', 'visual studio code', 'xcode', 'terminal', 'iterm',
  'cursor', 'figma', 'notion', 'obsidian', 'slack', 'linear', 'jira',
  'github', 'gitlab', 'zoom', 'teams', 'google meet', 'docs', 'sheets',
  'excel', 'word', 'powerpoint', 'keynote', 'pages', 'numbers',
  'productivity', 'productivity & finance', 'developer tools', 'education', 'work'
]);

const READING_APPS = new Set([
  'books', 'apple books', 'kindle', 'audible', 'goodreads', 'medium',
  'substack', 'pocket', 'instapaper', 'readwise', 'reading', 'reading & reference'
]);

/**
 * Parses time strings like "2h 45m", "1h30m", "45m", "90 mins", "2 hours 15 minutes", "2:30"
 */
export function parseDurationStringToMinutes(str: string): number {
  if (!str) return 0;
  const cleaned = str.trim().toLowerCase();

  // Pattern: "2:30" (hours:minutes)
  const colonMatch = cleaned.match(/^(\d{1,2}):(\d{2})$/);
  if (colonMatch) {
    return parseInt(colonMatch[1], 10) * 60 + parseInt(colonMatch[2], 10);
  }

  let totalMin = 0;
  // Match hours
  const hoursMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)/);
  if (hoursMatch) {
    totalMin += Math.round(parseFloat(hoursMatch[1]) * 60);
  }

  // Match minutes
  const minsMatch = cleaned.match(/(\d+)\s*(?:m|min|mins|minute|minutes)/);
  if (minsMatch) {
    totalMin += parseInt(minsMatch[1], 10);
  }

  // Fallback: If just a naked number like "45" or "120"
  if (!hoursMatch && !minsMatch) {
    const nakedNumber = cleaned.match(/^(\d+)$/);
    if (nakedNumber) {
      totalMin = parseInt(nakedNumber[1], 10);
    }
  }

  return totalMin;
}

/**
 * Classifies an app or category name
 */
export function classifyScreenTimeName(rawName: string): 'focus' | 'entertainment' | 'reading' | 'neutral' {
  const name = rawName.trim().toLowerCase();

  // Exact set match
  if (FOCUS_APPS.has(name)) return 'focus';
  if (READING_APPS.has(name)) return 'reading';
  if (ENTERTAINMENT_APPS.has(name)) return 'entertainment';

  // Specific check for 'x' (Twitter)
  if (name === 'x' || name.startsWith('x ') || name.endsWith(' x')) {
    return 'entertainment';
  }

  // Focus apps check
  for (const app of FOCUS_APPS) {
    if (app.length > 2 && name.includes(app)) return 'focus';
  }
  // Reading apps check
  for (const app of READING_APPS) {
    if (app.length > 2 && name.includes(app)) return 'reading';
  }
  // Entertainment apps check (excluding 1-letter 'x')
  for (const app of ENTERTAINMENT_APPS) {
    if (app !== 'x' && app.length > 2 && name.includes(app)) return 'entertainment';
  }

  return 'neutral';
}

/**
 * Parses raw text from Screen Time (e.g. copied text, CSV, or formatted lines)
 */
export function parseScreenTimeText(
  rawText: string,
  targetDate = new Date().toISOString().slice(0, 10)
): ScreenTimeParseResult {
  if (!rawText || !rawText.trim()) {
    return {
      date: targetDate,
      totalMinutes: 0,
      focusMinutes: 0,
      entertainmentMinutes: 0,
      readingMinutes: 0,
      neutralMinutes: 0,
      items: [],
      rawSummary: '',
    };
  }

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const items: ParsedScreenTimeItem[] = [];

  // Check for JSON first
  if (rawText.trim().startsWith('{') && rawText.trim().endsWith('}')) {
    try {
      const parsed = JSON.parse(rawText.trim());
      const date = parsed.date || targetDate;
      const focus = Number(parsed.studyMinutes || parsed.focusMinutes || parsed.productivityMinutes || 0);
      const entertainment = Number(parsed.entertainmentMinutes || parsed.socialMinutes || 0);
      const reading = Number(parsed.readingMinutes || 0);
      const total = focus + entertainment + reading;

      return {
        date,
        totalMinutes: total,
        focusMinutes: focus,
        entertainmentMinutes: entertainment,
        readingMinutes: reading,
        neutralMinutes: 0,
        items: [
          ...(focus > 0 ? [{ name: 'Productivity / Deep Work', durationMinutes: focus, category: 'focus' as const }] : []),
          ...(entertainment > 0 ? [{ name: 'Entertainment & Social', durationMinutes: entertainment, category: 'entertainment' as const }] : []),
          ...(reading > 0 ? [{ name: 'Reading & Reference', durationMinutes: reading, category: 'reading' as const }] : []),
        ],
        rawSummary: `${Math.round(total / 60)}h ${total % 60}m total screen time`,
      };
    } catch {
      // Continue to text parsing
    }
  }

  // Parse line-by-line (Text or CSV)
  for (const line of lines) {
    // CSV comma check: "YouTube, 45m" or "2026-10-31, YouTube, 45m"
    if (line.includes(',')) {
      const parts = line.split(',').map((p) => p.trim());
      if (parts.length >= 2) {
        const potentialDate = parts.find((p) => /^\d{4}-\d{2}-\d{2}$/.test(p));
        if (potentialDate) targetDate = potentialDate;

        const durationPart = parts.find((p) => /(?:\d+\s*(?:h|hr|m|min))|(?:\d{1,2}:\d{2})/i.test(p));
        const namePart = parts.find((p) => p !== potentialDate && p !== durationPart);

        if (namePart && durationPart) {
          const durationMinutes = parseDurationStringToMinutes(durationPart);
          if (durationMinutes > 0) {
            items.push({
              name: namePart,
              durationMinutes,
              category: classifyScreenTimeName(namePart),
            });
            continue;
          }
        }
      }
    }

    // Key-value pattern: "Entertainment: 1h 45m" or "YouTube: 45 min"
    const colonMatch = line.match(/^([^:\-]+)[:\-]\s*(.+)$/);
    if (colonMatch) {
      const name = colonMatch[1].trim();
      const durationStr = colonMatch[2].trim();
      const durationMinutes = parseDurationStringToMinutes(durationStr);
      if (durationMinutes > 0) {
        items.push({
          name,
          durationMinutes,
          category: classifyScreenTimeName(name),
        });
        continue;
      }
    }

    // Space-separated: "YouTube 45m" or "VS Code 2h 30m"
    const spaceMatch = line.match(/^(.+?)\s+((?:\d+\s*(?:h|hr|hrs|hour|hours))?\s*(?:\d+\s*(?:m|min|mins|minute|minutes))?)$/i);
    if (spaceMatch && spaceMatch[2].trim()) {
      const name = spaceMatch[1].trim();
      const durationStr = spaceMatch[2].trim();
      const durationMinutes = parseDurationStringToMinutes(durationStr);
      if (durationMinutes > 0) {
        items.push({
          name,
          durationMinutes,
          category: classifyScreenTimeName(name),
        });
        continue;
      }
    }
  }

  let focusMinutes = 0;
  let entertainmentMinutes = 0;
  let readingMinutes = 0;
  let neutralMinutes = 0;

  for (const item of items) {
    if (item.category === 'focus') focusMinutes += item.durationMinutes;
    else if (item.category === 'entertainment') entertainmentMinutes += item.durationMinutes;
    else if (item.category === 'reading') readingMinutes += item.durationMinutes;
    else neutralMinutes += item.durationMinutes;
  }

  const totalMinutes = focusMinutes + entertainmentMinutes + readingMinutes + neutralMinutes;

  return {
    date: targetDate,
    totalMinutes,
    focusMinutes,
    entertainmentMinutes,
    readingMinutes,
    neutralMinutes,
    items,
    rawSummary: `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m recorded (${focusMinutes}m focus, ${entertainmentMinutes}m entertainment)`,
  };
}
