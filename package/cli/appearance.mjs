export const options = {
  template: ['editorial', 'studio', 'technical', 'callboard', 'fenceline'],
  theme: ['pine', 'clay', 'blueprint'],
  mode: ['auto', 'light', 'dark']
}

const capitalize = s => s[0].toUpperCase() + s.slice(1)
export function appearance(button = '') {
  const fields = Object.entries(options).map(([key, values]) => `<label>
  <span>${capitalize(key)}</span>
  <select name="${key}" aria-label="${capitalize(key)}">
    ${values.map(v => `<option value="${v}">${capitalize(v)}</option>`).join('')}
  </select>
</label>`)
  return `<div id="appearance" role="group" aria-label="BuilderCSS preview" hidden>
  ${fields.join('\n')}
  ${button}
</div>`
}

export const controls = `<nav aria-label="Slide controls" hidden>
  <button type="button" data-slide="prev" aria-label="Previous slide">←</button>
  <output aria-live="polite"></output>
  <button type="button" data-slide="next" aria-label="Next slide">→</button>
  <button type="button" aria-label="Fullscreen">Fullscreen</button>
</nav>`

export function restore(initial = []) {
  return `// Restore the selection before the first paint. An explicit link wins.
  for (const [key, choices] of Object.entries(${JSON.stringify(options)})) {
    let value = new URLSearchParams(location.search).get(key)
    try { if (!${JSON.stringify(initial)}.includes(key)) value ??= localStorage.getItem('buildercss.' + key) } catch {}
    if (choices.includes(value)) document.documentElement.dataset[key] = value
  }`
}
