export const SUPPORTED_PROJECT_LOCALES = ['en-US', 'ru-RU'] as const

export type SupportedProjectLocale = (typeof SUPPORTED_PROJECT_LOCALES)[number]

export type MarkdownBlockKind =
  | 'fence'
  | 'hr'
  | 'heading'
  | 'table'
  | 'blockquote'
  | 'list'
  | 'paragraph'

export interface MarkdownBlock {
  index: number
  kind: MarkdownBlockKind
  leading: string
  text: string
  trailing: string
  translatable: boolean
}

export type BlockDiffStatus = 'same' | 'added' | 'removed' | 'modified'

export interface BlockDiffEntry {
  status: BlockDiffStatus
  oldText: string
  newText: string
  kind: MarkdownBlockKind
}

export interface GallerySourceItem {
  url: string
  raw_url: string
  title?: string | null
  description?: string | null
}

export interface GalleryTranslationItem {
  title?: string | null
  description?: string | null
}

export interface TranslationSource {
  description: string
  body: string
  source_hash?: string | null
  gallery?: GallerySourceItem[]
}

export interface TranslationRecord {
  locale: string
  description?: string | null
  body?: string | null
  gallery?: Record<string, GalleryTranslationItem> | null
  based_on_source_hash?: string | null
  source_snapshot_description?: string | null
  source_snapshot_body?: string | null
  updated_at?: string | null
  updated_by?: string | null
}

export type BlockTranslationState = 'translated' | 'missing' | 'outdated' | 'passthrough'

export interface AlignedTranslationBlock {
  sourceIndex: number
  kind: MarkdownBlockKind
  translatable: boolean
  sourceText: string
  previousSourceText: string
  targetText: string
  status: BlockTranslationState
  diffStatus: BlockDiffStatus
}

export interface TranslationProgress {
  percent: number
  completed: number
  total: number
  outdated: boolean
  missingDescription: boolean
  structureDiverged: boolean
  descriptionOutdated: boolean
  blocks: AlignedTranslationBlock[]
}

const FENCE_OPEN_RE = /^[ ]{0,3}(`{3,}|~{3,})/
const HR_RE = /^[ ]{0,3}(?:\*[ \t]*){3,}$|^[ ]{0,3}(?:-[ \t]*){3,}$|^[ ]{0,3}(?:_[ \t]*){3,}$/
const HEADING_RE = /^[ ]{0,3}#{1,6}[ \t]+/
const LIST_RE = /^[ ]{0,3}(?:[-*+]|\d+[.)])[ \t]+/
const BLOCKQUOTE_RE = /^[ ]{0,3}>/
const TABLE_ROW_RE = /^[ ]{0,3}\|.*\|[ \t]*$/

function isBlankLine(line: string): boolean {
  return /^[ \t]*\r?\n?$/.test(line)
}

function stripEol(line: string): string {
  return line.replace(/\r?\n$/, '')
}

function splitLinesKeepEol(input: string): string[] {
  if (!input) return []
  const lines: string[] = []
  let start = 0
  for (let i = 0; i < input.length; i++) {
    if (input[i] === '\n') {
      lines.push(input.slice(start, i + 1))
      start = i + 1
    }
  }
  if (start < input.length) {
    lines.push(input.slice(start))
  }
  return lines
}

function classifySingleLine(raw: string): MarkdownBlockKind {
  const line = stripEol(raw)
  if (HR_RE.test(line)) return 'hr'
  if (HEADING_RE.test(line)) return 'heading'
  if (BLOCKQUOTE_RE.test(line)) return 'blockquote'
  if (LIST_RE.test(line)) return 'list'
  if (TABLE_ROW_RE.test(line)) return 'table'
  return 'paragraph'
}

export function splitMarkdownBlocks(markdown: string): MarkdownBlock[] {
  if (!markdown) return []
  const lines = splitLinesKeepEol(markdown)
  const blocks: MarkdownBlock[] = []
  let i = 0
  let pendingLeading = ''

  const pushBlock = (kind: MarkdownBlockKind, rawLines: string[], leading: string) => {
    const joined = rawLines.join('')
    const trailingMatch = joined.match(/((?:\r?\n[ \t]*)+)$/)
    const trailing = trailingMatch ? trailingMatch[1] : ''
    const text = trailing ? joined.slice(0, joined.length - trailing.length) : joined
    blocks.push({
      index: blocks.length,
      kind,
      leading,
      text,
      trailing,
      translatable: kind !== 'fence' && kind !== 'hr',
    })
  }

  while (i < lines.length) {
    if (isBlankLine(lines[i])) {
      pendingLeading += lines[i]
      i++
      continue
    }

    const lineNoEol = stripEol(lines[i])
    const fenceMatch = lineNoEol.match(FENCE_OPEN_RE)
    if (fenceMatch) {
      const marker = fenceMatch[1]
      const fenceChar = marker[0]
      const fenceLen = marker.length
      const buf: string[] = [lines[i]]
      i++
      while (i < lines.length) {
        buf.push(lines[i])
        const closing = stripEol(lines[i]).match(/^[ ]{0,3}(`{3,}|~{3,})[ \t]*$/)
        i++
        if (closing && closing[1][0] === fenceChar && closing[1].length >= fenceLen) {
          break
        }
      }
      while (i < lines.length && isBlankLine(lines[i])) {
        buf.push(lines[i])
        i++
      }
      pushBlock('fence', buf, pendingLeading)
      pendingLeading = ''
      continue
    }

    const kind = classifySingleLine(lines[i])
    const buf: string[] = [lines[i]]
    i++

    if (kind === 'heading' || kind === 'hr') {
      while (i < lines.length && isBlankLine(lines[i])) {
        buf.push(lines[i])
        i++
      }
      pushBlock(kind, buf, pendingLeading)
      pendingLeading = ''
      continue
    }

    if (kind === 'table') {
      while (i < lines.length && !isBlankLine(lines[i]) && TABLE_ROW_RE.test(stripEol(lines[i]))) {
        buf.push(lines[i])
        i++
      }
    } else if (kind === 'blockquote') {
      while (
        i < lines.length &&
        !isBlankLine(lines[i]) &&
        (BLOCKQUOTE_RE.test(stripEol(lines[i])) || !FENCE_OPEN_RE.test(stripEol(lines[i])))
      ) {
        buf.push(lines[i])
        i++
      }
    } else if (kind === 'list') {
      while (i < lines.length) {
        if (isBlankLine(lines[i])) {
          let lookahead = i
          while (lookahead < lines.length && isBlankLine(lines[lookahead])) lookahead++
          if (lookahead < lines.length && LIST_RE.test(stripEol(lines[lookahead]))) {
            while (i < lookahead) {
              buf.push(lines[i])
              i++
            }
            continue
          }
          break
        }
        const nextLine = stripEol(lines[i])
        if (FENCE_OPEN_RE.test(nextLine) || HEADING_RE.test(nextLine) || HR_RE.test(nextLine)) {
          break
        }
        buf.push(lines[i])
        i++
      }
    } else {
      while (i < lines.length && !isBlankLine(lines[i])) {
        const nextLine = stripEol(lines[i])
        if (
          FENCE_OPEN_RE.test(nextLine) ||
          HEADING_RE.test(nextLine) ||
          HR_RE.test(nextLine) ||
          BLOCKQUOTE_RE.test(nextLine) ||
          LIST_RE.test(nextLine) ||
          TABLE_ROW_RE.test(nextLine)
        ) {
          break
        }
        buf.push(lines[i])
        i++
      }
    }

    while (i < lines.length && isBlankLine(lines[i])) {
      buf.push(lines[i])
      i++
    }
    pushBlock(kind, buf, pendingLeading)
    pendingLeading = ''
  }

  if (pendingLeading && blocks.length > 0) {
    blocks[blocks.length - 1].trailing += pendingLeading
  }

  return blocks
}

export function joinMarkdownBlocks(blocks: Pick<MarkdownBlock, 'leading' | 'text' | 'trailing'>[]): string {
  return blocks.map((b) => b.leading + b.text + b.trailing).join('')
}

export function diffBlocks(oldText: string, newText: string): BlockDiffEntry[] {
  const oldBlocks = splitMarkdownBlocks(oldText || '')
  const newBlocks = splitMarkdownBlocks(newText || '')
  const n = oldBlocks.length
  const m = newBlocks.length

  if (n * m > 160_000) {
    const out: BlockDiffEntry[] = []
    const maxLen = Math.max(n, m)
    for (let i = 0; i < maxLen; i++) {
      const a = oldBlocks[i]
      const b = newBlocks[i]
      if (a && b) {
        out.push({
          status: a.text.trim() === b.text.trim() ? 'same' : 'modified',
          oldText: a.text,
          newText: b.text,
          kind: b.kind,
        })
      } else if (b) {
        out.push({ status: 'added', oldText: '', newText: b.text, kind: b.kind })
      } else if (a) {
        out.push({ status: 'removed', oldText: a.text, newText: '', kind: a.kind })
      }
    }
    return out
  }

  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (oldBlocks[i].text.trim() === newBlocks[j].text.trim()) {
        dp[i][j] = dp[i + 1][j + 1] + 1
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1])
      }
    }
  }

  const raw: BlockDiffEntry[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (oldBlocks[i].text.trim() === newBlocks[j].text.trim()) {
      raw.push({
        status: 'same',
        oldText: oldBlocks[i].text,
        newText: newBlocks[j].text,
        kind: newBlocks[j].kind,
      })
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      raw.push({
        status: 'removed',
        oldText: oldBlocks[i].text,
        newText: '',
        kind: oldBlocks[i].kind,
      })
      i++
    } else {
      raw.push({
        status: 'added',
        oldText: '',
        newText: newBlocks[j].text,
        kind: newBlocks[j].kind,
      })
      j++
    }
  }
  while (i < n) {
    raw.push({ status: 'removed', oldText: oldBlocks[i].text, newText: '', kind: oldBlocks[i].kind })
    i++
  }
  while (j < m) {
    raw.push({ status: 'added', oldText: '', newText: newBlocks[j].text, kind: newBlocks[j].kind })
    j++
  }

  // Pair adjacent removed + added into modified for clearer diff display
  const merged: BlockDiffEntry[] = []
  for (let k = 0; k < raw.length; k++) {
    const cur = raw[k]
    const next = raw[k + 1]
    if (cur.status === 'removed' && next && next.status === 'added') {
      merged.push({
        status: 'modified',
        oldText: cur.oldText,
        newText: next.newText,
        kind: next.kind,
      })
      k++
    } else {
      merged.push(cur)
    }
  }
  return merged
}

export function computeSourceFingerprint(source: Pick<TranslationSource, 'description' | 'body'>): string {
  const input = `${source.description || ''}\0${source.body || ''}`
  let h1 = 0xdeadbeef ^ input.length
  let h2 = 0x41c6ce57 ^ input.length
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0')
}

export function computeTranslationProgress(
  source: TranslationSource,
  target: TranslationRecord | null | undefined,
): TranslationProgress {
  const sourceBlocks = splitMarkdownBlocks(source.body || '')
  const targetBlocks = splitMarkdownBlocks(target?.body || '')
  const translatableSourceCount = sourceBlocks.filter((b) => b.translatable).length
  const galleryItems = Array.isArray(source.gallery) ? source.gallery : []
  const galleryFieldTotal = galleryItems.reduce(
    (sum, item) =>
      sum +
      (item.title && item.title.trim() ? 1 : 0) +
      (item.description && item.description.trim() ? 1 : 0),
    0,
  )
  const total = 1 + translatableSourceCount + galleryFieldTotal

  if (!target) {
    return {
      percent: 0,
      completed: 0,
      total,
      outdated: false,
      missingDescription: true,
      structureDiverged: false,
      descriptionOutdated: false,
      blocks: sourceBlocks.map((b) => ({
        sourceIndex: b.index,
        kind: b.kind,
        translatable: b.translatable,
        sourceText: b.text,
        previousSourceText: '',
        targetText: '',
        status: b.translatable ? 'missing' : 'passthrough',
        diffStatus: 'added',
      })),
    }
  }

  const effectiveSourceHash = source.source_hash || computeSourceFingerprint(source)
  const hasHashMismatch =
    Boolean(target.based_on_source_hash) && target.based_on_source_hash !== effectiveSourceHash

  const descriptionFilled = Boolean(target.description && target.description.trim().length > 0)
  const descriptionOutdated =
    hasHashMismatch &&
    target.source_snapshot_description !== null &&
    target.source_snapshot_description !== undefined &&
    target.source_snapshot_description.trim() !== (source.description || '').trim()

  const structureDiverged =
    targetBlocks.length > sourceBlocks.length ||
    (!hasHashMismatch && targetBlocks.length > 0 && targetBlocks.length !== sourceBlocks.length)

  const snapshotDiff =
    target.source_snapshot_body !== null && target.source_snapshot_body !== undefined
      ? diffBlocks(target.source_snapshot_body, source.body || '').filter((d) => d.status !== 'removed')
      : null

  let completed = descriptionFilled && !descriptionOutdated ? 1 : 0
  let anyOutdated = descriptionOutdated

  const aligned: AlignedTranslationBlock[] = sourceBlocks.map((sb, idx) => {
    const tb = targetBlocks[idx]
    const diffEntry = snapshotDiff?.[idx]
    const diffStatus: BlockDiffStatus = diffEntry
      ? diffEntry.status
      : hasHashMismatch
        ? 'modified'
        : 'same'

    if (!sb.translatable) {
      return {
        sourceIndex: sb.index,
        kind: sb.kind,
        translatable: false,
        sourceText: sb.text,
        previousSourceText: diffEntry?.oldText || '',
        targetText: tb ? tb.text : sb.text,
        status: 'passthrough',
        diffStatus,
      }
    }

    const hasTargetText = Boolean(tb && tb.text.trim().length > 0)
    let status: BlockTranslationState
    if (!hasTargetText) {
      status = 'missing'
    } else if (hasHashMismatch && diffStatus !== 'same') {
      status = 'outdated'
      anyOutdated = true
    } else {
      status = 'translated'
      completed++
    }

    return {
      sourceIndex: sb.index,
      kind: sb.kind,
      translatable: true,
      sourceText: sb.text,
      previousSourceText: diffEntry?.oldText || '',
      targetText: tb ? tb.text : '',
      status,
      diffStatus,
    }
  })

  // If the author intentionally saved a custom-structured whole document matching the current source hash,
  // count every non-empty translatable block toward completion instead of penalizing extra regional sections.
  if (!hasHashMismatch && structureDiverged && targetBlocks.length > 0) {
    const targetTranslatableFilled = targetBlocks.filter(
      (b) => b.translatable && b.text.trim().length > 0,
    ).length
    const clampedBodyDone = Math.min(translatableSourceCount, targetTranslatableFilled)
    completed = (descriptionFilled ? 1 : 0) + clampedBodyDone
  }

  const galleryMap = target.gallery || {}
  for (const item of galleryItems) {
    const key = item.raw_url || item.url
    const entry = galleryMap[key]
    if (item.title && item.title.trim() && entry?.title && entry.title.trim()) {
      completed++
    }
    if (item.description && item.description.trim() && entry?.description && entry.description.trim()) {
      completed++
    }
  }

  const percent = total === 0 ? 100 : Math.min(100, Math.round((completed / total) * 100))

  return {
    percent,
    completed,
    total,
    outdated: anyOutdated || (hasHashMismatch && percent < 100),
    missingDescription: !descriptionFilled,
    structureDiverged,
    descriptionOutdated,
    blocks: aligned,
  }
}

export function hasIncompleteTranslations(
  source: TranslationSource,
  translations: TranslationRecord[],
): boolean {
  return translations.some((tr) => {
    const progress = computeTranslationProgress(source, tr)
    return progress.percent < 100 || progress.outdated
  })
}
