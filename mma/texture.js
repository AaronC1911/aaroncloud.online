// Static ink strokes and dust, painted once at startup.
export function paintBackdrop() {
  const canvas = document.getElementById('ink'),
    ctx = canvas.getContext('2d')
  let seed = 942
  function noise() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  ctx.translate(1130, 427)
  ctx.rotate(-0.68)
  for (let i = 0; i < 680; i++) {
    const x = noise() * 890 - 590,
      y = (noise() + noise() - 1) * 456,
      w = 15 + noise() ** 2 * 572
    ctx.fillStyle =
      noise() > 0.36
        ? 'rgba(216,210,205,' + noise() * 0.095 + ')'
        : 'rgba(0,0,0,.32)'
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + w * 0.14, y - noise() * 16)
    ctx.lineTo(x + w, y + noise() * 8)
    ctx.lineTo(x + w * 0.35, y + noise() ** 3 * 27)
    ctx.fill()
  }
  ctx.resetTransform()
  for (let i = 0; i < 2100; i++) {
    const x = noise() * 1600,
      y = noise() * 900
    ctx.fillStyle = 'rgba(255,249,235,' + noise() ** 2 * 0.55 + ')'
    ctx.beginPath()
    ctx.arc(x, y, noise() ** 6 * 2.4 + 0.15, 0, 7)
    ctx.fill()
  }
}
