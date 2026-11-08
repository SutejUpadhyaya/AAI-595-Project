// extension is not part of this draft yet, coming in a later pass
console.log('Scam Detector extension placeholder')

/*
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
  const safe = escapeHtml(text)
  if (!words || words.length === 0) return safe

  const escapedWords = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const regex = new RegExp(`(${escapedWords.join('|')})`, 'gi')
  return safe.replace(regex, '<mark>$1</mark>')
}

function renderResult(data, message) {
  const label = data.label.toLowerCase()

  const reasonsHtml = data.reasons.length
    ? '<ul class="reasons">' +
      data.reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join('') +
      '</ul>'
    : ''

  document.getElementById('result').innerHTML = `
    <div class="result-top">
      <span class="badge badge-${label}">${data.label} risk</span>
      <span class="score-text">${data.score}/100</span>
    </div>
    <div class="meter-track">
      <div class="meter-fill meter-fill-${label}" style="width:${data.score}%"></div>
    </div>
    ${reasonsHtml}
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
    const data = await res.json()
    renderResult(data, message)
  } catch (err) {
    document.getElementById('result').innerHTML =
      '<p class="error">Could not reach the backend. Is it running on localhost:8000?</p>'
  }

  btn.disabled = false
  btn.textContent = 'Analyze'
})
*/
