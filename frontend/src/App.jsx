import { useState } from 'react'
import './App.css'

const SCAM_EXAMPLE =
  "URGENT: Your bank account has been suspended. Verify your identity immediately by clicking http://paypa1-secure.com/verify and entering your password."

const LEGIT_EXAMPLE =
  "Hey, are we still on for dinner tomorrow at 7? Let me know if you need to reschedule."

function highlightText(text, words) {
  if (!words || words.length === 0) return text

  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi')
  const parts = text.split(regex)

  return parts.map((part, i) =>
    words.some((w) => w.toLowerCase() === part.toLowerCase()) ? (
      <mark key={i}>{part}</mark>
    ) : (
      <span key={i}>{part}</span>
    )
  )
}

function ScoreMeter({ score, label }) {
  return (
    <div className="meter-track">
      <div
        className={`meter-fill meter-fill-${label.toLowerCase()}`}
        style={{ width: `${score}%` }}
      />
    </div>
  )
}

function App() {
  const [message, setMessage] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [loggedIn, setLoggedIn] = useState(false)

  async function handleAnalyze() {
    setLoading(true)
    const res = await fetch('http://localhost:8000/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    })
    const data = await res.json()
    setResult(data)
    setLoading(false)
  }

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" />
          <span className="brand-name">Scam Detector</span>
        </div>
        {loggedIn ? (
          <div className="account">
            <span className="avatar">D</span>
            <span>demo user</span>
            <button className="link-button" onClick={() => setLoggedIn(false)}>
              Log out
            </button>
          </div>
        ) : (
          <button className="link-button" onClick={() => setLoggedIn(true)}>
            Log in
          </button>
        )}
      </header>

      <main className="content">
        <h1>Check a message for scam signals</h1>
        <p className="subtitle">
          Paste in an SMS, email, or DM and get a risk score with the reasons behind it.
        </p>

        <div className="card">
          <div className="examples">
            <span className="examples-label">Quick try:</span>
            <button onClick={() => setMessage(SCAM_EXAMPLE)}>Scam example</button>
            <button onClick={() => setMessage(LEGIT_EXAMPLE)}>Legit example</button>
          </div>

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Paste an SMS, email, or DM here..."
            rows={6}
          />

          <button
            className="analyze-button"
            onClick={handleAnalyze}
            disabled={!message || loading}
          >
            {loading ? 'Analyzing...' : 'Analyze'}
          </button>

          {result && (
            <div className="result">
              <div className="result-top">
                <span className={`badge badge-${result.label.toLowerCase()}`}>
                  {result.label} risk
                </span>
                <span className="score-text">{result.score}/100</span>
              </div>

              <ScoreMeter score={result.score} label={result.label} />

              {result.reasons.length > 0 && (
                <ul className="reasons">
                  {result.reasons.map((reason, i) => (
                    <li key={i}>{reason}</li>
                  ))}
                </ul>
              )}

              <div className="message-preview">
                {highlightText(message, result.flagged_words)}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default App
