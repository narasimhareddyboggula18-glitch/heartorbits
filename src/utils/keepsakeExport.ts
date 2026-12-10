export function downloadLetterKeepsake(
  recipientName: string,
  letterText: string,
  occasionLabel: string,
  senderName = ''
): void {
  const width = 1080
  const paddingX = 110
  const maxTextWidth = width - paddingX * 2

  const tempCanvas = document.createElement('canvas')
  const tempCtx = tempCanvas.getContext('2d')
  if (!tempCtx) return

  tempCtx.font = '32px Georgia, serif'
  const paragraphs = letterText.split('\n')
  const wrappedLines: string[] = []

  for (const para of paragraphs) {
    if (!para.trim()) {
      wrappedLines.push('')
      continue
    }
    const words = para.split(' ')
    let line = ''
    for (const word of words) {
      const testLine = line ? `${line} ${word}` : word
      if (tempCtx.measureText(testLine).width > maxTextWidth) {
        wrappedLines.push(line)
        line = word
      } else {
        line = testLine
      }
    }
    if (line) wrappedLines.push(line)
  }

  const lineHeight = 46
  const height = Math.max(1200, 420 + wrappedLines.length * lineHeight)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Cosmic background
  const bg = ctx.createLinearGradient(0, 0, width, height)
  bg.addColorStop(0, '#1e0836')
  bg.addColorStop(0.5, '#2b0930')
  bg.addColorStop(1, '#10041c')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, width, height)

  // Subtle scattered stars
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(255, 220, 245, ${0.2 + (i % 5) * 0.14})`
    ctx.beginPath()
    ctx.arc(
      (i * 197) % width,
      (i * 313) % height,
      1.2 + (i % 3),
      0,
      Math.PI * 2
    )
    ctx.fill()
  }

  // Parchment letter card
  const cardX = 56
  const cardY = 64
  const cardW = width - 112
  const cardH = height - 128
  ctx.fillStyle = '#fff8fb'
  ctx.beginPath()
  ctx.roundRect(cardX, cardY, cardW, cardH, 36)
  ctx.fill()

  ctx.strokeStyle = 'rgba(236, 72, 153, 0.35)'
  ctx.lineWidth = 4
  ctx.stroke()

  // Header badge
  ctx.fillStyle = '#db2777'
  ctx.font = 'bold 22px system-ui, sans-serif'
  ctx.textAlign = 'center'
  const headerText = senderName.trim()
    ? `✨ ${occasionLabel.toUpperCase()} • FROM ${senderName.trim().toUpperCase()} ✨`
    : `✨ ${occasionLabel.toUpperCase()} ✨`
  ctx.fillText(headerText, width / 2, 132)

  // Divider line
  ctx.strokeStyle = 'rgba(236, 72, 153, 0.25)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(paddingX, 165)
  ctx.lineTo(width - paddingX, 165)
  ctx.stroke()

  // Letter body
  ctx.fillStyle = '#3a1228'
  ctx.font = 'italic 31px Georgia, serif'
  ctx.textAlign = 'left'
  let y = 230
  for (const line of wrappedLines) {
    if (line) {
      ctx.fillText(line, paddingX, y)
    }
    y += lineHeight
  }

  // Footer wax seal text
  ctx.fillStyle = '#be185d'
  ctx.font = 'bold 22px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(
    `HeartOrbits • Written in the Stars for ${recipientName} 💗`,
    width / 2,
    height - 102
  )

  const link = document.createElement('a')
  const safeName = (recipientName || 'special-wish')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
  link.download = `heartorbits-letter-${safeName}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}
