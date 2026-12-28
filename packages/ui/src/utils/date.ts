import { useVIntl } from '@vintl/vintl'

export type DateInput = Date | string | number | null | undefined

export function toDate(value: DateInput): Date | null {
  if (value == null || value === '') return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDateValue(
  value: DateInput,
  locale?: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'long' },
): string {
  const date = toDate(value)
  if (!date) return ''
  return new Intl.DateTimeFormat(locale || 'en-US', options).format(date)
}

export function formatShortDateValue(value: DateInput, locale?: string): string {
  return formatDateValue(value, locale, { dateStyle: 'medium' })
}

export function formatDayMonthValue(value: DateInput, locale?: string): string {
  return formatDateValue(value, locale, { day: 'numeric', month: 'short' })
}

export function formatDateTimeValue(value: DateInput, locale?: string): string {
  return formatDateValue(value, locale, { dateStyle: 'long', timeStyle: 'short' })
}

export function formatRelativeTimeValue(
  value: DateInput,
  locale?: string,
  now: DateInput = Date.now(),
): string {
  const date = toDate(value)
  const base = toDate(now)
  if (!date || !base) return ''
  const diffSec = Math.round((date.getTime() - base.getTime()) / 1000)
  const abs = Math.abs(diffSec)
  const rtf = new Intl.RelativeTimeFormat(locale || 'en-US', { numeric: 'auto' })
  if (abs < 45) return rtf.format(diffSec, 'second')
  const diffMin = Math.round(diffSec / 60)
  if (Math.abs(diffMin) < 45) return rtf.format(diffMin, 'minute')
  const diffHour = Math.round(diffSec / 3600)
  if (Math.abs(diffHour) < 22) return rtf.format(diffHour, 'hour')
  const diffDay = Math.round(diffSec / 86400)
  if (Math.abs(diffDay) < 26) return rtf.format(diffDay, 'day')
  const diffMonth = Math.round(diffSec / 2629800)
  if (Math.abs(diffMonth) < 11) return rtf.format(diffMonth, 'month')
  return rtf.format(Math.round(diffSec / 31557600), 'year')
}

export function useDateFormat() {
  const vintl = useVIntl()
  const getLocale = () => vintl.locale || 'en-US'

  const formatDate = (value: DateInput, style: 'long' | 'medium' | 'short' = 'long') =>
    formatDateValue(value, getLocale(), { dateStyle: style })

  const formatShortDate = (value: DateInput) => formatShortDateValue(value, getLocale())

  const formatDayMonth = (value: DateInput) => formatDayMonthValue(value, getLocale())

  const formatDateTime = (value: DateInput) => formatDateTimeValue(value, getLocale())

  const formatRelativeTime = (value: DateInput, now?: DateInput) =>
    formatRelativeTimeValue(value, getLocale(), now)

  return {
    formatDate,
    formatShortDate,
    formatDayMonth,
    formatDateTime,
    formatRelativeTime,
  }
}
