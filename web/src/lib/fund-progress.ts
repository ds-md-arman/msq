export interface FundProgress {
  /** 0 to 100, whole number. 0 when the fund has no goal. */
  percent: number
  remaining: number
  reached: boolean
  hasGoal: boolean
}

export function fundProgress(raised: number, goal: number): FundProgress {
  const hasGoal = goal > 0
  if (!hasGoal) return { percent: 0, remaining: 0, reached: false, hasGoal }
  const safeRaised = Math.max(0, raised)
  return {
    percent: Math.min(100, Math.floor((safeRaised / goal) * 100)),
    remaining: Math.max(0, goal - safeRaised),
    reached: safeRaised >= goal,
    hasGoal,
  }
}

/** Converts the goal text box into a number. Empty means no goal. */
export function parseGoal(text: string): number {
  const trimmed = text.trim()
  return trimmed === '' ? 0 : Number(trimmed)
}
