const original = main.outerHTML
const source = document.getElementById('source')
const code = source.querySelector('code')
const tabs = [...source.querySelectorAll('[aria-pressed]')]
let markdown
function displaySource() {
  code.textContent = tabs[0].getAttribute('aria-pressed') === 'true' ? markdown ?? 'Loading…' : original
  code.parentElement.scrollTop = 0
}
tabs.forEach(tab => tab.addEventListener('click', () => {
  for (const t of tabs) t.setAttribute('aria-pressed', String(t === tab))
  displaySource()
}))
toolbar.querySelector('button').addEventListener('click', async () => {
  source.showModal()
  displaySource()
  if (markdown != null) return
  try {
    const response = await fetch(source.querySelector('a').href)
    if (!response.ok) throw Error()
    markdown = await response.text()
    displaySource()
  } catch {
    code.textContent = 'Markdown unavailable. Try the download link.'
  }
})
source.querySelector('header button').onclick = () => source.close()
source.addEventListener('click', event => {
  if (event.target === source) source.close()
})

const search = main.querySelector('form[role="search"]')
if (search) {
  const query = search.querySelector('input')
  const level = search.querySelector('select')
  const entries = [...main.querySelectorAll('section > article')]
  function filter() {
    let count = 0
    for (const entry of entries) {
      const match = entry.querySelector('header').textContent.toLowerCase().includes(query.value.trim().toLowerCase())
      entry.hidden = !match || (level.value !== '' && level.value !== entry.querySelector('li:last-child').textContent)
      if (!entry.hidden) count++
    }
    search.querySelector('output').value = count ? `${count} ${count === 1 ? 'walk' : 'walks'}` : 'No matching walks'
  }
  search.onsubmit = event => event.preventDefault()
  search.addEventListener('input', filter)
  window.addEventListener('pageshow', filter)
  search.hidden = false
  filter()
}
