/** Dates on these screens are read and shown as they fall in Melbourne. */
export const timeZone = 'Australia/Melbourne'

const dayParts = new Intl.DateTimeFormat('en-CA', {
  day: '2-digit',
  month: '2-digit',
  timeZone,
  year: 'numeric',
})

/** The Melbourne calendar day a moment falls on, as `YYYY-MM-DD`. */
export const melbourneDay = (value: Date | string): string => dayParts.format(new Date(value))

/** Whole days from one calendar day to another: negative when `to` is earlier. */
export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)

const dateFormat = new Intl.DateTimeFormat('en-AU', {
  day: 'numeric',
  month: 'short',
  timeZone,
  weekday: 'short',
  year: 'numeric',
})

const dateTimeFormat = new Intl.DateTimeFormat('en-AU', {
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  month: 'short',
  timeZone,
  year: 'numeric',
})

/** A day, such as "Thu, 30 Jan 2020". */
export const formatDate = (value: Date | string): string => dateFormat.format(new Date(value))

/** A calendar day from `melbourneDay`, such as "Thu, 30 Jan 2020". Noon UTC is that day in Melbourne. */
export const formatDay = (day: string): string => formatDate(`${day}T12:00:00Z`)

/** A day and time, such as "2 Jan 2020, 11:00 am". */
export const formatDateTime = (value: Date | string): string =>
  dateTimeFormat.format(new Date(value))

/** How far a due day is from today, in words: "due today", "3 days left", "1 day overdue". */
export const describeDue = (dueDay: string, today: string): string => {
  const days = daysBetween(today, dueDay)
  if (days === 0) return 'due today'
  const count = Math.abs(days)
  const unit = count === 1 ? 'day' : 'days'
  return days > 0 ? `${count} ${unit} left` : `${count} ${unit} overdue`
}

const monthFormat = new Intl.DateTimeFormat('en-AU', { month: 'long', timeZone, year: 'numeric' })

/** When a source happened, shown only as precisely as it is known. */
export type When = {
  at?: null | string | undefined
  by?: null | string | undefined
  precision?: 'day' | 'exact' | 'month' | 'range' | 'unknown' | null | undefined
}

/** "2 Jan 2020, 11:00 am", "Thu, 2 Jan 2020", "January 2020", a range, or "Date unknown". */
export const formatWhen = ({ at, by, precision }: When): string => {
  if (!at || precision === 'unknown') return 'Date unknown'
  if (precision === 'day') return formatDate(at)
  if (precision === 'month') return monthFormat.format(new Date(at))
  if (precision === 'range') return `${formatDate(at)} to ${by ? formatDate(by) : 'unknown'}`
  return formatDateTime(at)
}
