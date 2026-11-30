/**
 * Timestamp parsing and bucketing utilities designed for Snort 3 JSON alerts.
 *
 * Key integrity guarantees:
 * - Never silently assumes the current year or local timezone for yearless/tz-less
 *   Snort timestamps (e.g. "11/22-16:04:02.897059").
 * - Rejects malformed or out-of-range dates/times cleanly without JS Date rollover.
 * - Excludes invalid timestamps from time-series buckets and reports counts explicitly.
 * - Never fabricates zero-filled intervals between observed activity buckets.
 */

const MAX_DAYS_YEARLESS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const SNORT_YEARLESS_RE =
  /^(\d{2})\/(\d{2})-(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,6}))?$/;

const ISO_8601_RE =
  /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?(Z|[+-]\d{2}:?\d{2})?$/i;

function pad2(value) {
  return String(value).padStart(2, '0');
}

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function maxDaysInMonth(year, month) {
  if (month === 2) {
    if (year == null) return 29;
    return isLeapYear(year) ? 29 : 28;
  }
  return MAX_DAYS_YEARLESS[month - 1] ?? 0;
}

function isValidTimeParts(hour, minute, second) {
  return (
    hour >= 0 &&
    hour <= 23 &&
    minute >= 0 &&
    minute <= 59 &&
    second >= 0 &&
    second <= 59
  );
}

function parseTimezoneOffsetMinutes(tzToken) {
  if (!tzToken) return null;
  if (tzToken.toUpperCase() === 'Z') return 0;

  const cleaned = tzToken.replace(':', '');
  const sign = cleaned[0] === '-' ? -1 : 1;
  const hours = Number.parseInt(cleaned.slice(1, 3), 10);
  const minutes = Number.parseInt(cleaned.slice(3, 5), 10);

  if (Number.isNaN(hours) || Number.isNaN(minutes) || hours > 23 || minutes > 59) {
    return null;
  }
  return sign * (hours * 60 + minutes);
}

/**
 * Parse a raw alert timestamp string without inventing missing year or timezone metadata.
 */
export function parseAlertTimestamp(raw) {
  if (typeof raw !== 'string') {
    return {
      valid: false,
      raw: raw ?? null,
      display: '—',
      reason: 'missing',
      hasYear: false,
      hasTimezone: false,
    };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      raw,
      display: '—',
      reason: 'empty',
      hasYear: false,
      hasTimezone: false,
    };
  }

  // 1. Snort standard yearless format: MM/DD-HH:MM:SS(.ffffff)
  const snortMatch = SNORT_YEARLESS_RE.exec(trimmed);
  if (snortMatch) {
    const month = Number.parseInt(snortMatch[1], 10);
    const day = Number.parseInt(snortMatch[2], 10);
    const hour = Number.parseInt(snortMatch[3], 10);
    const minute = Number.parseInt(snortMatch[4], 10);
    const second = Number.parseInt(snortMatch[5], 10);
    const micros = (snortMatch[6] || '0').padEnd(6, '0');

    if (
      month < 1 ||
      month > 12 ||
      day < 1 ||
      day > maxDaysInMonth(null, month) ||
      !isValidTimeParts(hour, minute, second)
    ) {
      return {
        valid: false,
        raw: trimmed,
        display: trimmed,
        reason: 'out_of_range',
        hasYear: false,
        hasTimezone: false,
      };
    }

    const mm = pad2(month);
    const dd = pad2(day);
    const hh = pad2(hour);
    const mi = pad2(minute);
    const ss = pad2(second);

    return {
      valid: true,
      kind: 'snort_yearless',
      raw: trimmed,
      display: trimmed,
      hasYear: false,
      hasTimezone: false,
      parts: { year: null, month, day, hour, minute, second, micros },
      sortKey: `0000-${mm}-${dd} ${hh}:${mi}:${ss}.${micros}`,
      buckets: {
        second: {
          sortKey: `0000-${mm}-${dd} ${hh}:${mi}:${ss}`,
          label: `${mm}/${dd} ${hh}:${mi}:${ss}`,
          shortLabel: `${hh}:${mi}:${ss}`,
        },
        minute: {
          sortKey: `0000-${mm}-${dd} ${hh}:${mi}`,
          label: `${mm}/${dd} ${hh}:${mi}`,
          shortLabel: `${mm}/${dd} ${hh}:${mi}`,
        },
        hour: {
          sortKey: `0000-${mm}-${dd} ${hh}:00`,
          label: `${mm}/${dd} ${hh}:00`,
          shortLabel: `${mm}/${dd} ${hh}:00`,
        },
      },
    };
  }

  // 2. Full ISO-8601 format: YYYY-MM-DD[T ]HH:MM:SS(.fff)?(Z|±HH:MM)?
  const isoMatch = ISO_8601_RE.exec(trimmed);
  if (isoMatch) {
    const year = Number.parseInt(isoMatch[1], 10);
    const month = Number.parseInt(isoMatch[2], 10);
    const day = Number.parseInt(isoMatch[3], 10);
    const hour = Number.parseInt(isoMatch[4], 10);
    const minute = Number.parseInt(isoMatch[5], 10);
    const second = Number.parseInt(isoMatch[6], 10);
    const micros = (isoMatch[7] || '0').slice(0, 6).padEnd(6, '0');
    const tzToken = isoMatch[8] || null;

    if (
      month < 1 ||
      month > 12 ||
      day < 1 ||
      day > maxDaysInMonth(year, month) ||
      !isValidTimeParts(hour, minute, second)
    ) {
      return {
        valid: false,
        raw: trimmed,
        display: trimmed,
        reason: 'out_of_range',
        hasYear: true,
        hasTimezone: Boolean(tzToken),
      };
    }

    let tzOffsetMinutes = null;
    if (tzToken) {
      tzOffsetMinutes = parseTimezoneOffsetMinutes(tzToken);
      if (tzOffsetMinutes === null) {
        return {
          valid: false,
          raw: trimmed,
          display: trimmed,
          reason: 'invalid_timezone',
          hasYear: true,
          hasTimezone: false,
        };
      }
    }

    // If an explicit timezone is present, normalize to UTC for consistent cross-TZ bucketing
    // and label explicitly as UTC. If no timezone is present, preserve raw wall-clock fields
    // without silently converting to local timezone.
    let bYear = year;
    let bMonth = month;
    let bDay = day;
    let bHour = hour;
    let bMinute = minute;
    let bSecond = second;
    let tzSuffix = '';

    if (tzOffsetMinutes !== null) {
      const utcMs =
        Date.UTC(year, month - 1, day, hour, minute, second) -
        tzOffsetMinutes * 60_000;
      const utcDate = new Date(utcMs);
      bYear = utcDate.getUTCFullYear();
      bMonth = utcDate.getUTCMonth() + 1;
      bDay = utcDate.getUTCDate();
      bHour = utcDate.getUTCHours();
      bMinute = utcDate.getUTCMinutes();
      bSecond = utcDate.getUTCSeconds();
      tzSuffix = ' UTC';
    }

    const yyyy = String(bYear).padStart(4, '0');
    const mm = pad2(bMonth);
    const dd = pad2(bDay);
    const hh = pad2(bHour);
    const mi = pad2(bMinute);
    const ss = pad2(bSecond);

    return {
      valid: true,
      kind: tzOffsetMinutes !== null ? 'iso_utc' : 'iso_naive',
      raw: trimmed,
      display: trimmed,
      hasYear: true,
      hasTimezone: tzOffsetMinutes !== null,
      parts: { year: bYear, month: bMonth, day: bDay, hour: bHour, minute: bMinute, second: bSecond, micros },
      sortKey: `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}.${micros}`,
      buckets: {
        second: {
          sortKey: `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`,
          label: `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}${tzSuffix}`,
          shortLabel: `${hh}:${mi}:${ss}${tzSuffix}`,
        },
        minute: {
          sortKey: `${yyyy}-${mm}-${dd} ${hh}:${mi}`,
          label: `${yyyy}-${mm}-${dd} ${hh}:${mi}${tzSuffix}`,
          shortLabel: `${mm}/${dd} ${hh}:${mi}${tzSuffix}`,
        },
        hour: {
          sortKey: `${yyyy}-${mm}-${dd} ${hh}:00`,
          label: `${yyyy}-${mm}-${dd} ${hh}:00${tzSuffix}`,
          shortLabel: `${mm}/${dd} ${hh}:00${tzSuffix}`,
        },
      },
    };
  }

  return {
    valid: false,
    raw: trimmed,
    display: trimmed,
    reason: 'unrecognized_format',
    hasYear: false,
    hasTimezone: false,
  };
}

/**
 * Group alerts into observed time buckets without inventing missing intervals.
 * Invalid timestamps are excluded and tracked in `stats.invalidCount`.
 */
export function buildActivityBuckets(alerts, requestedGranularity = 'auto') {
  const validAlerts = [];
  let invalidCount = 0;
  let missingYearCount = 0;
  let missingTimezoneCount = 0;
  const distinctKinds = new Set();

  for (const alert of alerts) {
    const parsed = alert?.parsedTimestamp;
    if (!parsed || !parsed.valid) {
      invalidCount += 1;
      continue;
    }

    validAlerts.push(alert);
    distinctKinds.add(parsed.kind);
    if (!parsed.hasYear) missingYearCount += 1;
    if (!parsed.hasTimezone) missingTimezoneCount += 1;
  }

  const baseStats = {
    totalEvaluated: alerts.length,
    validCount: validAlerts.length,
    invalidCount,
    missingYearCount,
    missingTimezoneCount,
    hasMixedFormats: distinctKinds.size > 1,
  };

  if (validAlerts.length === 0) {
    return {
      buckets: [],
      granularity: requestedGranularity === 'auto' ? 'second' : requestedGranularity,
      stats: baseStats,
    };
  }

  let granularity = requestedGranularity;
  if (granularity === 'auto') {
    const secondKeys = new Set();
    const minuteKeys = new Set();
    for (const alert of validAlerts) {
      secondKeys.add(alert.parsedTimestamp.buckets.second.sortKey);
      minuteKeys.add(alert.parsedTimestamp.buckets.minute.sortKey);
    }

    if (minuteKeys.size <= 3 && secondKeys.size <= 60) {
      granularity = 'second';
    } else if (minuteKeys.size <= 60) {
      granularity = 'minute';
    } else {
      granularity = 'hour';
    }
  }

  // Detect whether all valid alerts fall on a single calendar day so short axis labels stay concise.
  const distinctDays = new Set(
    validAlerts.map((a) => `${a.parsedTimestamp.parts.year ?? 'XXXX'}-${pad2(a.parsedTimestamp.parts.month)}-${pad2(a.parsedTimestamp.parts.day)}`)
  );
  const spansMultipleDays = distinctDays.size > 1;

  const bucketMap = new Map();
  for (const alert of validAlerts) {
    const bucketInfo = alert.parsedTimestamp.buckets[granularity];
    const mapKey = bucketInfo.sortKey;

    if (!bucketMap.has(mapKey)) {
      bucketMap.set(mapKey, {
        sortKey: bucketInfo.sortKey,
        label: bucketInfo.label,
        axisLabel: spansMultipleDays ? bucketInfo.label : bucketInfo.shortLabel,
        count: 0,
        protocols: {},
      });
    }

    const entry = bucketMap.get(mapKey);
    entry.count += 1;
    const proto = alert.protocol || 'UNKNOWN';
    entry.protocols[proto] = (entry.protocols[proto] || 0) + 1;
  }

  const buckets = Array.from(bucketMap.values()).sort((a, b) =>
    a.sortKey.localeCompare(b.sortKey)
  );

  return {
    buckets,
    granularity,
    stats: baseStats,
  };
}

/**
 * Format a client-side Date object for the "Last Successful Refresh" UI indicator.
 */
export function formatClientTimestamp(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return 'Never';
  }
  const hh = pad2(date.getHours());
  const mm = pad2(date.getMinutes());
  const ss = pad2(date.getSeconds());
  return `${hh}:${mm}:${ss}`;
}
