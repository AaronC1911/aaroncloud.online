for (const v of document.querySelectorAll('video')) {
  const a = v.closest('a')
  function start() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData)
      return
    if (!v.src) v.src = v.dataset.src
    v.muted = true
    v.play().catch(() => {})
  }
  v.onplaying = () => {
    if (!v.paused) v.style.opacity = 1
  }
  function stop() {
    v.style.opacity = 0
    v.pause()
    if (v.readyState) v.currentTime = 0
  }
  a.onmouseenter = a.onfocus = start
  a.onmouseleave = a.onblur = stop
}
