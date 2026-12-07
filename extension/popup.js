async function getSelectedText() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => window.getSelection().toString(),
    })
    return results[0].result
  } catch (err) {
    return ''
  }
}

function escapeHtml(text) {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

function highlightHtml(text, words) {
  if (!words || words.length === 0) return escapeHtml(text)

  const escapedWords = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const regex = new RegExp(`(${escapedWords.join('|')})`, 'gi')
  // split with a capture group puts the matches at odd positions
  return text
    .split(regex)
    .map((part, i) => (i % 2 ? `<mark>${escapeHtml(part)}</mark>` : escapeHtml(part)))
    .join('')
}

function signed(n) {
  return (n > 0 ? '+' : '') + n.toFixed(2)
}

function wordRows(words, biggest, side) {
  return words
    .map(
      (w) => `
        <div class="word-row">
          <span>${escapeHtml(w.term)}</span>
          <span class="word-track"><span class="word-bar ${side}" style="width:${(Math.abs(w.weight) / biggest) * 100}%"></span></span>
          <span class="word-weight">${signed(w.weight)}</span>
        </div>`
    )
    .join('')
}

function breakdownHtml(data) {
  const scam = data.top_words.filter((w) => w.weight > 0)
  const safe = data.top_words.filter((w) => w.weight < 0)
  const biggest = Math.max(...data.top_words.map((w) => Math.abs(w.weight)), 0.01)
  const total = data.baseline + data.scam_total + data.safe_total

  return `
    ${scam.length ? `<h3>Raised the score</h3>${wordRows(scam, biggest, 'scam')}` : ''}
    ${safe.length ? `<h3>Lowered the score</h3>${wordRows(safe, biggest, 'safe')}` : ''}
    <h3>The math</h3>
    <div class="math-row"><span>Starting point</span><span>${signed(data.baseline)}</span></div>
    <div class="math-row"><span>All scam-like words</span><span>${signed(data.scam_total)}</span></div>
    <div class="math-row"><span>All normal words</span><span>${signed(data.safe_total)}</span></div>
    <div class="math-row math-total"><span>Total ${signed(total)}, as a probability</span><span>${Math.round(data.model_probability * 100)}%</span></div>
  `
}

function renderResult(data, message) {
  const label = data.label.toLowerCase()

  const reasonsHtml = data.reasons.length
    ? '<ul class="reasons">' +
      data.reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join('') +
      '</ul>'
    : '<p class="subtitle">Our hand-written rules found no matches, so this score comes from the model alone.</p>'

  document.getElementById('result').innerHTML = `
    <div class="result-top">
      <span class="badge badge-${label}">${data.label} risk</span>
      <span class="score-text">${data.score}/100</span>
    </div>
    <div class="meter-track">
      <div class="meter-fill meter-fill-${label}" style="width:${data.score}%"></div>
    </div>
    <h2>Why this score</h2>
    <p class="summary">${escapeHtml(data.summary)}</p>
    ${reasonsHtml}
    ${breakdownHtml(data)}
    <div class="message-preview">${highlightHtml(message, data.flagged_words)}</div>
  `
}

document.addEventListener('DOMContentLoaded', async () => {
  const selected = await getSelectedText()
  if (selected) {
    document.getElementById('message').value = selected
  }
})

document.getElementById('analyzeBtn').addEventListener('click', async () => {
  const messageBox = document.getElementById('message')
  const message = messageBox.value
  if (!message) return

  const btn = document.getElementById('analyzeBtn')
  btn.disabled = true
  btn.textContent = 'Analyzing...'

  try {
    const res = await fetch('http://localhost:8000/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    })
    if (!res.ok) throw new Error(`status ${res.status}`)
    const data = await res.json()
    renderResult(data, message)
  } catch (err) {
    document.getElementById('result').innerHTML =
      '<p class="error">Could not analyze the message. Is the backend running on localhost:8000?</p>'
  }

  btn.disabled = false
  btn.textContent = 'Analyze'
})
