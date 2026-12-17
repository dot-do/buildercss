// Start with a readable document. Only collapse it once the controls are wired.
(() => {
  const deck = document.getElementById('main')
  const slides = [...deck.querySelectorAll(':scope > section')]
  const controls = deck.querySelector(':scope > nav')
  if (!slides.length || !controls) return

  const previous = controls.querySelector('[data-slide="prev"]')
  const next = controls.querySelector('[data-slide="next"]')
  const fullscreen = controls.querySelector('button:last-of-type')
  const count = controls.querySelector('output')
  const progress = document.createElement('progress')
  progress.max = slides.length
  progress.setAttribute('aria-hidden', 'true')
  controls.insertBefore(progress, fullscreen)
  const headings = slides.map(slide => slide.querySelector('h1, h2'))
  let index

  function show(n) {
    if (n === index || n < 0 || n >= slides.length) return
    index = n
    slides.forEach((slide, i) => { slide.hidden = i !== n })
    previous.disabled = n === 0
    next.disabled = n === slides.length - 1
    progress.value = n + 1
    count.textContent = (n + 1) + ' / ' + slides.length
    count.setAttribute('aria-label', 'Slide ' + (n + 1) + ' of ' + slides.length + ', ' + headings[n].textContent)
  }

  function navigate(n) {
    if (n < 0 || n >= slides.length) return
    show(n)
    // Sharing a slide includes the current appearance and doesn't scroll to the heading.
    const url = new URL(location.href)
    url.hash = headings[n].id
    history.replaceState(history.state, '', url)
  }

  function fromHash() {
    const hash = location.hash.slice(1)
    if (hash === deck.id && index !== undefined) return
    const n = headings.findIndex(h => encodeURIComponent(h.id) === hash)
    show(n < 0 ? 0 : n)
  }

  function presentationMode(active) {
    deck.toggleAttribute('data-fullscreen', active)
    fullscreen.textContent = active ? 'Exit' : 'Fullscreen'
    fullscreen.setAttribute('aria-label', active ? 'Exit fullscreen' : 'Fullscreen')
  }

  async function toggleFullscreen() {
    if (document.fullscreenElement === deck) return document.exitFullscreen()
    if (deck.hasAttribute('data-fullscreen')) return presentationMode(false)
    // Some embedded previews and mobile browsers disallow native fullscreen.
    if (document.fullscreenEnabled) {
      try {
        await deck.requestFullscreen()
        return
      } catch { /* Fall back to the viewport. */ }
    }
    presentationMode(true)
  }

  previous.addEventListener('click', () => navigate(index - 1))
  next.addEventListener('click', () => navigate(index + 1))
  fullscreen.addEventListener('click', toggleFullscreen)
  document.addEventListener('fullscreenchange', () => presentationMode(document.fullscreenElement === deck))
  window.addEventListener('hashchange', fromHash)
  window.addEventListener('beforeprint', () => slides.forEach(slide => { slide.hidden = false }))
  window.addEventListener('afterprint', () => slides.forEach((slide, i) => { slide.hidden = i !== index }))
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || event.isComposing) return
    if (event.target.closest('input, textarea, select, [contenteditable], dialog, #appearance')) return
    if (event.key === 'Escape' && deck.hasAttribute('data-fullscreen') && !document.fullscreenElement) {
      presentationMode(false)
      return
    }
    if (event.key === ' ' && event.target.closest('button, a')) return
    const to = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: slides.length - 1, ' ': index + 1 }
    if (!Object.hasOwn(to, event.key)) return
    event.preventDefault()
    navigate(to[event.key])
  })
  deck.setAttribute('data-presenting', '')
  controls.hidden = false
  fromHash()
})()
