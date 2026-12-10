/**
 * Generates an offscreen illustrated artwork data URL when a user hasn't uploaded photos yet.
 */
export function createMemoryArtwork(
  title: string,
  accentA: string,
  accentB: string,
  emoji: string
): string {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  const bg = ctx.createLinearGradient(0, 0, size, size)
  bg.addColorStop(0, accentA)
  bg.addColorStop(1, accentB)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, size, size)

  // Soft warm bokeh dots
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(255, 232, 200, ${0.12 + (i % 4) * 0.08})`
    ctx.beginPath()
    ctx.arc(
      (i * 137) % size,
      (i * 193) % size,
      6 + (i % 5) * 4,
      0,
      Math.PI * 2
    )
    ctx.fill()
  }

  // Center luminous medallion
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)'
  ctx.beginPath()
  ctx.arc(size / 2, size / 2 - 24, 110, 0, Math.PI * 2)
  ctx.fill()

  ctx.font = '112px serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(emoji, size / 2, size / 2 - 20)

  ctx.fillStyle = '#fff5ea'
  ctx.font = 'bold 26px Georgia, serif'
  ctx.fillText(title.slice(0, 28), size / 2, size - 78)

  return canvas.toDataURL('image/png')
}

/**
 * Generates a guaranteed-solvable shuffled 3x3 sliding puzzle board (0..7 tiles, 8 empty).
 */
export function createSolvablePuzzle(): number[] {
  const board = [0, 1, 2, 3, 4, 5, 6, 7, 8]
  let emptyIdx = 8
  let prevIdx = -1
  for (let step = 0; step < 36; step++) {
    const r = Math.floor(emptyIdx / 3)
    const c = emptyIdx % 3
    const neighbors: number[] = []
    if (r > 0) neighbors.push(emptyIdx - 3)
    if (r < 2) neighbors.push(emptyIdx + 3)
    if (c > 0) neighbors.push(emptyIdx - 1)
    if (c < 2) neighbors.push(emptyIdx + 1)
    const valid = neighbors.filter((n) => n !== prevIdx)
    const pick = valid[Math.floor(Math.random() * valid.length)]
    board[emptyIdx] = board[pick]
    board[pick] = 8
    prevIdx = emptyIdx
    emptyIdx = pick
  }
  return board
}

export function isPuzzleSolved(board: number[]): boolean {
  return board.every((v, idx) => v === idx)
}
