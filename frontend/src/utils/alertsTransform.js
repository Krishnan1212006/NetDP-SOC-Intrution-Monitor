import { parseAlertTimestamp } from './timestamps.js';

const STANDARD_PROTOCOLS = ['TCP', 'UDP', 'ICMP'];

export const PROTOCOL_COLORS = {
  TCP: '#38bdf8',     // sky-400
  UDP: '#a78bfa',     // violet-400
  ICMP: '#f59e0b',    // amber-500
  ARP: '#2dd4bf',     // teal-400
  IP: '#60a5fa',      // blue-400
  UNKNOWN: '#64748b', // slate-500
};

const FALLBACK_PALETTE = [
  '#34d399', // emerald-400
  '#fb7185', // rose-400
  '#facc15', // yellow-400
  '#22d3ee', // cyan-400
  '#c084fc', // purple-400
];

function asNonEmptyString(value) {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return null;
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Safely normalize an arbitrary record returned by /api/alerts without fabricating fields.
 */
export function normalizeAlert(rawRecord, index) {
  if (!isPlainObject(rawRecord)) {
    return {
      id: `malformed-${index}`,
      index,
      timestamp: null,
      parsedTimestamp: parseAlertTimestamp(null),
      srcAddr: null,
      srcPort: null,
      dstAddr: null,
      dstPort: null,
      protocol: 'UNKNOWN',
      rawProtocol: null,
      ruleId: null,
      message: null,
      action: null,
      pktNum: null,
      classification: null,
      isMalformed: true,
      raw: rawRecord,
    };
  }

  const timestamp = asNonEmptyString(rawRecord.timestamp);
  const parsedTimestamp = parseAlertTimestamp(timestamp);

  const rawProtocol = asNonEmptyString(rawRecord.proto ?? rawRecord.protocol);
  const protocol = rawProtocol ? rawProtocol.toUpperCase() : 'UNKNOWN';

  const srcAddr = asNonEmptyString(rawRecord.src_addr ?? rawRecord.src_ip);
  const dstAddr = asNonEmptyString(rawRecord.dst_addr ?? rawRecord.dst_ip);
  const srcPort = asNonEmptyString(rawRecord.src_port);
  const dstPort = asNonEmptyString(rawRecord.dst_port);

  const ruleId = asNonEmptyString(rawRecord.rule);
  const message = asNonEmptyString(rawRecord.msg ?? rawRecord.message);
  const action = asNonEmptyString(rawRecord.action);
  const pktNum = asNonEmptyString(rawRecord.pkt_num);
  const classification = asNonEmptyString(rawRecord.class);

  const idParts = [
    pktNum ?? 'np',
    timestamp ?? 'nt',
    ruleId ?? 'nr',
    srcAddr ?? 'ns',
    dstAddr ?? 'nd',
    String(index),
  ];

  return {
    id: idParts.join('|'),
    index,
    timestamp,
    parsedTimestamp,
    srcAddr,
    srcPort,
    dstAddr,
    dstPort,
    protocol,
    rawProtocol,
    ruleId,
    message,
    action,
    pktNum,
    classification,
    isMalformed: false,
    raw: rawRecord,
  };
}

export function normalizeAlerts(rawList) {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((record, index) => normalizeAlert(record, index));
}

export function formatPercentage(count, total) {
  if (!total || total <= 0) return '0.0%';
  return `${((count / total) * 100).toFixed(1)}%`;
}

/**
 * Compute KPI metrics strictly from the returned alert records.
 */
export function computeKpiMetrics(alerts) {
  const total = alerts.length;
  let tcpCount = 0;
  let udpCount = 0;
  let icmpCount = 0;

  for (const alert of alerts) {
    const proto = (alert.protocol || '').toUpperCase();
    if (proto === 'TCP') tcpCount += 1;
    else if (proto === 'UDP') udpCount += 1;
    else if (proto === 'ICMP') icmpCount += 1;
  }

  return {
    total,
    tcp: {
      count: tcpCount,
      percentage: formatPercentage(tcpCount, total),
      ratio: total > 0 ? tcpCount / total : 0,
    },
    udp: {
      count: udpCount,
      percentage: formatPercentage(udpCount, total),
      ratio: total > 0 ? udpCount / total : 0,
    },
    icmp: {
      count: icmpCount,
      percentage: formatPercentage(icmpCount, total),
      ratio: total > 0 ? icmpCount / total : 0,
    },
  };
}

export function getProtocolColor(protocol, fallbackIndex = 0) {
  const key = (protocol || 'UNKNOWN').toUpperCase();
  if (PROTOCOL_COLORS[key]) return PROTOCOL_COLORS[key];
  return FALLBACK_PALETTE[fallbackIndex % FALLBACK_PALETTE.length];
}

/**
 * Build protocol distribution solely from observed alert records.
 */
export function computeProtocolBreakdown(alerts) {
  const total = alerts.length;
  if (total === 0) return [];

  const counts = new Map();
  for (const alert of alerts) {
    const proto = (alert.protocol || 'UNKNOWN').toUpperCase();
    counts.set(proto, (counts.get(proto) || 0) + 1);
  }

  let fallbackIdx = 0;
  return Array.from(counts.entries())
    .sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0].localeCompare(b[0]);
    })
    .map(([protocol, count]) => {
      const color =
        PROTOCOL_COLORS[protocol] ??
        FALLBACK_PALETTE[fallbackIdx++ % FALLBACK_PALETTE.length];
      return {
        protocol,
        count,
        percentage: formatPercentage(count, total),
        numericPercentage: (count / total) * 100,
        color,
      };
    });
}

/**
 * Build filter pill list: All, TCP, UDP, ICMP, plus any additional detected protocols.
 */
export function getAvailableProtocols(alerts) {
  const extras = new Set();
  for (const alert of alerts) {
    const proto = (alert.protocol || 'UNKNOWN').toUpperCase();
    if (!STANDARD_PROTOCOLS.includes(proto)) {
      extras.add(proto);
    }
  }
  return ['All', ...STANDARD_PROTOCOLS, ...Array.from(extras).sort()];
}

export function filterAlerts(alerts, { protocol, srcIpQuery, messageQuery }) {
  const selectedProtocol = (protocol || 'All').toUpperCase();
  const normalizedSrc = (srcIpQuery || '').trim().toLowerCase();
  const normalizedMsg = (messageQuery || '').trim().toLowerCase();

  return alerts.filter((alert) => {
    if (selectedProtocol !== 'ALL') {
      if ((alert.protocol || 'UNKNOWN').toUpperCase() !== selectedProtocol) {
        return false;
      }
    }

    if (normalizedSrc) {
      const endpoint = alert.srcPort
        ? `${alert.srcAddr ?? ''}:${alert.srcPort}`
        : (alert.srcAddr ?? '');
      if (!endpoint.toLowerCase().includes(normalizedSrc)) {
        return false;
      }
    }

    if (normalizedMsg) {
      const msg = (alert.message ?? '').toLowerCase();
      if (!msg.includes(normalizedMsg)) {
        return false;
      }
    }

    return true;
  });
}

export function formatEndpoint(addr, port) {
  if (!addr && !port) return '—';
  if (addr && port) return `${addr}:${port}`;
  return addr || `:${port}`;
}
