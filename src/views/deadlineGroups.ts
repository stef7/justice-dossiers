import { daysBetween } from './dates'
import type { OutstandingDeadline } from './records'

/** Deadlines due within this many days are listed as coming up. */
export const soonDays = 14

/**
 * Whose move it is. A deadline owed by a person in the case is ours, as the people in a case are
 * us and the people on our side; one owed by a body is theirs.
 */
export type Side = 'them' | 'us'

export const sideHeading: Record<Side, string> = { them: 'Waiting on them', us: 'Waiting on you' }

export const sideOf = (deadline: Pick<OutstandingDeadline, 'owedBy'>): Side =>
  deadline.owedBy?.kind === 'body' ? 'them' : 'us'

export type Urgency = 'later' | 'overdue' | 'soon'

export const urgencyOf = (dueDay: string, today: string): Urgency => {
  if (dueDay < today) return 'overdue'
  return daysBetween(today, dueDay) <= soonDays ? 'soon' : 'later'
}
