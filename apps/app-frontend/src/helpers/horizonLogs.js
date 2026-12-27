/**
 * Parses real Horizon / Inner Core log formats:
 * - Main Horizon log (`log.txt`, `log.txt.N`) from `HzLogFileHandler::messageV` (`logger.cpp`)
 *   and `Logger.java`: `[V|D|I|W|E|F] TAG: message`, optional float time prefix,
 *   `Logger.warning` -> `[I] WARNING:`, `Logger.error` -> `[I] ERROR:`, `Logger.verbose` -> `[D] V:`,
 *   plus space-padded multiline continuations and stack traces.
 * - CoreEngine log (`core-log.txt`, `core-log.txt.N`) from `CoreLogger.java`: `[TAG] line`.
 * - Crash reports (`crash.txt`, `archived-crash-*.txt`) from `LogFileHandler.archiveCrashReport`.
 */

const HORIZON_LINE_RE = /^(?:(\d+\.\d+)\s+)?\[([VDIWEF])\](?:\s+([^:\r\n]+):)?(?: (.*)|)$/
const CORE_LINE_RE = /^\[([^\]]+)\]\s?(.*)$/
const TRUNCATED_RE = /^\.\.\.\s*\[truncated earlier lines,/i
const STARTUP_RE = /^Startup time:\s+\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}/
const CRASH_FATAL_RE = /(?:^signal \d+|^Fatal signal|^FATAL\b|^backtrace:)/i
const STACK_ERROR_RE = /^(?:\s+at\s+|\t+at\s+|Caused by:\s+|[\w.$]+(?:Exception|Error):)/

const LEVEL_BY_CHAR = {
  V: 'Verbose',
  D: 'Debug',
  I: 'Info',
  W: 'Warn',
  E: 'Error',
  F: 'Fatal',
}

export const HORIZON_LOG_LEVELS = ['Fatal', 'Error', 'Warn', 'Info', 'Debug', 'Verbose']

export function detectHorizonLogKind(filename) {
  if (!filename) return 'horizon'
  const lower = String(filename).toLowerCase()
  if (lower === 'crash.txt' || lower.startsWith('archived-crash-')) {
    return 'crash'
  }
  if (lower === 'core-log.txt' || lower.startsWith('core-log.txt.')) {
    return 'core'
  }
  return 'horizon'
}

function normalizeHorizonLevel(charLevel, tag) {
  const base = LEVEL_BY_CHAR[charLevel] ?? 'Info'
  if (!tag) return base
  const upperTag = tag.trim().toUpperCase()
  // Logger.java delegates warning() -> info("WARNING", ...), error() -> info("ERROR", ...), verbose() -> debug("V", ...)
  if (base === 'Info') {
    if (upperTag === 'ERROR' || upperTag === 'FATAL') return 'Error'
    if (upperTag === 'WARNING' || upperTag === 'WARN') return 'Warn'
  } else if (base === 'Debug') {
    if (upperTag === 'V' || upperTag === 'VERBOSE') return 'Verbose'
  }
  return base
}

function inferTagLevel(tag) {
  const upper = String(tag || '').trim().toUpperCase()
  if (upper.includes('FATAL')) return 'Fatal'
  if (upper.includes('ERROR') || upper.includes('EXCEPTION') || upper.includes('CRASH')) return 'Error'
  if (upper.includes('WARN')) return 'Warn'
  if (upper.includes('DEBUG')) return 'Debug'
  if (upper.includes('TRACE') || upper.includes('VERBOSE') || upper === 'V') return 'Verbose'
  return 'Info'
}

function styleForLevel(level, colored) {
  if (!colored) {
    return {
      weight: 'normal',
      prefixColor: 'var(--color-contrast)',
      textColor: 'var(--color-contrast)',
    }
  }
  switch (level) {
    case 'Fatal':
      return {
        weight: 'bold',
        prefixColor: 'var(--color-red)',
        textColor: 'var(--color-red)',
      }
    case 'Error':
      return {
        weight: 'bold',
        prefixColor: 'var(--color-red)',
        textColor: 'var(--color-red)',
      }
    case 'Warn':
      return {
        weight: 'bold',
        prefixColor: 'var(--color-orange)',
        textColor: 'var(--color-orange)',
      }
    case 'Info':
      return {
        weight: 'normal',
        prefixColor: 'var(--color-blue)',
        textColor: undefined,
      }
    case 'Debug':
      return {
        weight: 'normal',
        prefixColor: 'var(--color-purple)',
        textColor: 'var(--color-secondary)',
      }
    case 'Verbose':
      return {
        weight: 'normal',
        prefixColor: 'var(--color-secondary)',
        textColor: 'var(--color-secondary)',
      }
    case 'Meta':
      return {
        weight: 'normal',
        prefixColor: 'var(--color-green)',
        textColor: 'var(--color-green)',
      }
    default:
      return {
        weight: 'normal',
        prefixColor: undefined,
        textColor: undefined,
      }
  }
}

export function parseHorizonLogs(raw, options = {}) {
  if (!raw) return []
  const kind = options.kind ?? 'horizon'
  const maxLines = options.maxLines ?? 5000
  const colored = options.colored !== false

  const lines = String(raw).replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
  const startIdx = Math.max(0, lines.length - maxLines)
  const parsed = []
  let currentLevel = kind === 'crash' ? 'Error' : null
  let currentTag = null

  // Peek one header line backwards when truncated at maxLines so multiline continuations inherit the right level
  if (startIdx > 0 && kind !== 'crash') {
    for (let j = startIdx - 1; j >= Math.max(0, startIdx - 64); j--) {
      const prev = lines[j]
      if (kind === 'core') {
        const m = CORE_LINE_RE.exec(prev)
        if (m) {
          currentTag = m[1]
          currentLevel = inferTagLevel(m[1])
          break
        }
      } else {
        const m = HORIZON_LINE_RE.exec(prev)
        if (m) {
          currentTag = m[3] ?? null
          currentLevel = normalizeHorizonLevel(m[2], currentTag)
          break
        }
      }
    }
  }

  for (let i = startIdx; i < lines.length; i++) {
    const line = lines[i]
    if (i === lines.length - 1 && line === '') continue

    let level = currentLevel
    let tag = currentTag
    let time = null
    let prefix = null
    let text = line

    if (TRUNCATED_RE.test(line) || (kind === 'crash' && STARTUP_RE.test(line))) {
      level = 'Meta'
      tag = null
    } else if (kind === 'crash') {
      if (i === 0 && !line.trim().startsWith('#') && !CRASH_FATAL_RE.test(line) && !line.includes('Exception')) {
        level = 'Meta'
        tag = null
      } else if (CRASH_FATAL_RE.test(line.trim())) {
        level = 'Fatal'
        tag = null
      } else {
        level = 'Error'
        tag = null
      }
    } else if (kind === 'core') {
      const m = CORE_LINE_RE.exec(line)
      if (m) {
        tag = m[1]
        level = inferTagLevel(tag)
        prefix = `[${tag}] `
        text = m[2]
        currentLevel = level
        currentTag = tag
      } else if (!currentLevel) {
        level = STACK_ERROR_RE.test(line) ? 'Error' : STARTUP_RE.test(line) ? 'Meta' : 'Info'
        tag = null
      }
    } else {
      const m = HORIZON_LINE_RE.exec(line)
      if (m) {
        time = m[1] ?? null
        tag = m[3] ?? null
        level = normalizeHorizonLevel(m[2], tag)
        const timePart = time ? `${time} ` : ''
        const tagPart = tag ? ` ${tag}:` : ''
        prefix = `${timePart}[${m[2]}]${tagPart} `
        text = m[4] ?? ''
        currentLevel = level
        currentTag = tag
      } else if (!currentLevel) {
        if (STARTUP_RE.test(line)) {
          level = 'Meta'
        } else if (STACK_ERROR_RE.test(line)) {
          level = 'Error'
        } else {
          level = 'Info'
        }
        tag = null
      }
    }

    const style = styleForLevel(level, colored)
    parsed.push({
      id: i,
      level,
      time,
      tag,
      prefix,
      text,
      prefixColor: style.prefixColor,
      textColor: style.textColor,
      weight: style.weight,
    })
  }

  return parsed
}
