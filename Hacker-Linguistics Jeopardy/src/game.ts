export type MediaType = 'text' | 'image' | 'audio' | 'video'
export interface Content { type: MediaType; value: string }
export interface Clue {
  points: number
  dailyDouble: boolean
  answer: Content
  question: Content
}
export interface Category { name: string; clues: Clue[] }
export interface Round { name: string; categories: Category[] }
export interface Player { name: string; score: number }
export interface Cell { category: number; clue: number }
export interface Match {
  players: Player[]
  activePlayer: number
  // 0 = available, 1–6 = winner, 7 = nobody answered.
  board: number[][]
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseContent(item: Record<string, unknown>, side: 'answer' | 'question', label: string): Content {
  const type = item[`${side}_type`]
  const value = item[side]
  if (!['text', 'image', 'audio', 'video'].includes(String(type)) || typeof value !== 'string' || !value.trim()) {
    throw new Error(`${label}: invalid ${side} content or type.`)
  }
  if (type !== 'text') {
    const url = new URL(value, 'https://hacker-linguistics-jeopardy.local/')
    if (!['https:', 'http:'].includes(url.protocol)) throw new Error(`${label}: invalid media address.`)
  }
  return { type: type as MediaType, value }
}

export function parseRound(input: unknown, name = 'Match'): Round {
  if (!isRecord(input)) throw new Error('The file must contain an object with the categories.')
  const keys = Object.keys(input).sort((a, b) => Number(a.slice(8)) - Number(b.slice(8)))
  if (!keys.length || keys.length > 12 || keys.some((key, index) => key !== `category${index + 1}`)) {
    throw new Error('Use 1 to 12 consecutive categories: category1, category2, …')
  }
  let rows = 0
  const categories = keys.map(key => {
    const items = input[key]
    if (!Array.isArray(items) || items.length < 2 || items.length > 11 || typeof items[0] !== 'string' || !items[0].trim()) {
      throw new Error(`${key}: needs a name and 1 to 10 questions.`)
    }
    if (rows && rows !== items.length - 1) throw new Error('Every category must have the same number of questions.')
    rows = items.length - 1
    const clues = items.slice(1).map((item: unknown, index: number) => {
      const label = `${items[0]}, question ${index + 1}`
      if (!isRecord(item)) throw new Error(`${label}: invalid format.`)
      if (typeof item.points !== 'string' && typeof item.points !== 'number') throw new Error(`${label}: invalid points.`)
      const points = Number(item.points)
      if (!Number.isSafeInteger(points) || points <= 0 || points > 1000000) throw new Error(`${label}: invalid points.`)
      if (item.dailydouble !== 'yes' && item.dailydouble !== 'no') throw new Error(`${label}: dailydouble must be yes or no.`)
      return {
        points,
        dailyDouble: item.dailydouble === 'yes',
        answer: parseContent(item, 'answer', label),
        question: parseContent(item, 'question', label),
      }
    })
    return { name: items[0] as string, clues }
  })
  return { name, categories }
}

export function exportRound(round: Round): Record<string, unknown> {
  return Object.fromEntries(round.categories.map((category, index) => [
    `category${index + 1}`,
    [category.name, ...category.clues.map((clue, row) => ({
      order: String(row + 1), points: String(clue.points), dailydouble: clue.dailyDouble ? 'yes' : 'no',
      question: clue.question.value, question_type: clue.question.type,
      answer: clue.answer.value, answer_type: clue.answer.type,
    }))],
  ]))
}

export function createMatch(round: Round, players?: Player[]): Match {
  return {
    players: Array.from({ length: 6 }, (_, index) => ({ name: players?.[index]?.name || 'Player', score: 0 })),
    activePlayer: 1,
    board: round.categories.map(category => category.clues.map(() => 0)),
  }
}

export function restoreMatch(input: unknown, round: Round): Match {
  if (!isRecord(input) || !Array.isArray(input.players) || input.players.length !== 6 ||
    !Array.isArray(input.board) || input.board.length !== round.categories.length ||
    !Number.isInteger(input.activePlayer) || Number(input.activePlayer) < 1 || Number(input.activePlayer) > 7) {
    throw new Error('Invalid saved match.')
  }
  const players = input.players.map((player: unknown) => {
    if (!isRecord(player) || typeof player.name !== 'string' || !player.name.trim() || !Number.isSafeInteger(player.score)) {
      throw new Error('Invalid saved player.')
    }
    return { name: player.name, score: Number(player.score) }
  })
  const board = input.board.map((column: unknown, index: number) => {
    if (!Array.isArray(column) || column.length !== round.categories[index].clues.length ||
      column.some(value => !Number.isInteger(value) || value < 0 || value > 7)) throw new Error('Invalid saved board.')
    return [...column] as number[]
  })
  return { players, board, activePlayer: Number(input.activePlayer) }
}

export function scoreClue(match: Match, round: Round, cell: Cell, correct: boolean): boolean {
  const clue = round.categories[cell.category]?.clues[cell.clue]
  if (!clue || match.board[cell.category]?.[cell.clue] !== 0 || (!correct && match.activePlayer === 7)) return false
  const points = clue.points * (clue.dailyDouble ? 2 : 1)
  const player = match.players[match.activePlayer - 1]
  if (player) {
    const score = player.score + (correct ? points : -points)
    if (!Number.isSafeInteger(score)) return false
    player.score = score
  }
  if (correct) match.board[cell.category][cell.clue] = match.activePlayer
  return true
}
