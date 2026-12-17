const root = document.documentElement
const toolbar = document.getElementById('appearance')
const main = document.querySelector('main')
const fields = [...toolbar.querySelectorAll('select')]
const designKeys = fields.map(f => f.name)
const storage = key => 'buildercss.' + key

function persist() {
  try {
    for (const key of designKeys) localStorage.setItem(storage(key), root.dataset[key])
  } catch { /* The URL and in-page controls also work without storage. */ }
}

function decorated(href) {
  const url = new URL(href, location.href)
  for (const key of designKeys) url.searchParams.set(key, root.dataset[key])
  return url
}

function showSelection() {
  for (const field of fields) field.value = root.dataset[field.name]
}

showSelection()
persist()
toolbar.hidden = false
toolbar.addEventListener('change', event => {
  const field = event.target
  // Preserve the reader's position in long documents across layout changes.
  const point = [...main.querySelectorAll('h2, article > header')]
    .filter(el => el.getBoundingClientRect().top <= 120 && el.getClientRects().length).at(-1)
  const top = point?.getBoundingClientRect().top
  root.dataset[field.name] = field.value
  persist()
  history.replaceState(history.state, '', decorated(location.href))
  if (point && document.body.dataset.page !== 'slides' && scrollY > 120)
    scrollBy(0, point.getBoundingClientRect().top - top)
})

// Keep an explicit appearance in links opened from a shared URL, even when
// localStorage is disabled. Native links, fragments and file downloads still work.
document.addEventListener('click', event => {
  const link = event.target.closest('a[href]')
  if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return
  if (link.origin !== location.origin || !/\/$|\.html$/i.test(link.pathname) || link.getAttribute('href').startsWith('#')) return
  if (!designKeys.some(key => new URLSearchParams(location.search).has(key))) return
  event.preventDefault()
  location.assign(decorated(link.href))
})
window.addEventListener('pageshow', event => {
  if (event.persisted) {
    try {
      for (const field of fields) {
        const saved = localStorage.getItem(storage(field.name))
        if ([...field.options].some(o => o.value === saved)) root.dataset[field.name] = saved
      }
      if (designKeys.some(k => new URLSearchParams(location.search).has(k)))
        history.replaceState(history.state, '', decorated(location.href))
      showSelection()
    } catch { /* Retain this document's selection. */ }
  }
})

function scrollState() {
  root.toggleAttribute('data-scrolled', scrollY > 72)
}
scrollState()
addEventListener('scroll', scrollState, { passive: true })
