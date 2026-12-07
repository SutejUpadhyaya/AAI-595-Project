import { useState } from 'react'
import './App.css'

const SCAM_EXAMPLE =
  "URGENT: Your bank account has been suspended. Verify your identity immediately by clicking http://paypa1-secure.com/verify and entering your password."

const TOLL_EXAMPLE =
  "E-ZPass: You have an unpaid toll of $6.99. Pay by Friday to avoid late fees: https://ezpass-pay.xyz"

const ALERT_EXAMPLE =
  "Chase: You made a $42.10 purchase at TARGET with card ending 4821. Not you? Call the number on your card."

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

function percent(p) {
  return `${Math.round(p * 100)}%`
}

function signed(n) {
  return (n > 0 ? '+' : '') + n.toFixed(2)
}

function ModelPanel({ result }) {
  const total = result.baseline + result.scam_total + result.safe_total
  const biggest = Math.max(...result.top_words.map((w) => Math.abs(w.weight)), 0.01)

  return (
    <section className="model-panel">
      <h2>What the model saw</h2>
      <p className="model-note">
        Each bar is one term's weight times its TF-IDF value. Right pushes toward scam, left
        toward safe.
      </p>
      {result.top_words.length === 0 && <p className="model-note">No words the model knows.</p>}
      {result.top_words.map((w) => {
        const width = `${(Math.abs(w.weight) / biggest) * 50}%`
        const side = w.weight > 0 ? { left: '50%', width } : { right: '50%', width }
        return (
          <div className="word-row" key={w.term}>
            <span className="word-term">{w.term}</span>
            <span className="word-track">
              <span className={w.weight > 0 ? 'word-bar scam' : 'word-bar safe'} style={side} />
            </span>
            <span className="word-weight">
              {signed(w.weight)}
            </span>
          </div>
        )
      })}
      <p className="model-math">
        Starting point {signed(result.baseline)}, all scam-like words {signed(result.scam_total)},
        all normal words {signed(result.safe_total)}. Total {signed(total)}, which is a{' '}
        <strong>{percent(result.model_probability)}</strong> scam probability.
      </p>
      <div className="versus">
        <div>
          <strong>{percent(result.midterm_probability)}</strong>
          <span>Midterm model (spam)</span>
        </div>
        <div>
          <strong>{percent(result.model_probability)}</strong>
          <span>Final model (scam)</span>
        </div>
      </div>
    </section>
  )
}

function App() {
  const [message, setMessage] = useState('')
  const [result, setResult] = useState(null)
  const [analyzed, setAnalyzed] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [loggedIn, setLoggedIn] = useState(false)

  async function handleAnalyze() {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('http://localhost:8000/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      })
      if (!res.ok) throw new Error(`status ${res.status}`)
      setResult(await res.json())
      setAnalyzed(message)
    } catch {
      setResult(null)
      setError('Could not analyze the message. Is the backend running on localhost:8000?')
    }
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
            <button onClick={() => setMessage(SCAM_EXAMPLE)}>Fake bank</button>
            <button onClick={() => setMessage(TOLL_EXAMPLE)}>Fake toll</button>
            <button onClick={() => setMessage(ALERT_EXAMPLE)}>Real bank alert</button>
            <button onClick={() => setMessage(LEGIT_EXAMPLE)}>Friend</button>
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

          {error && <p className="error">{error}</p>}

          {result && (
            <div className="result">
              <div className="result-top">
                <span className={`badge badge-${result.label.toLowerCase()}`}>
                  {result.label} risk
                </span>
                <span className="score-text">{result.score}/100</span>
              </div>

              <ScoreMeter score={result.score} label={result.label} />

              <h2 className="why">Why this score</h2>
              <p className="summary">{result.summary}</p>

              {result.reasons.length === 0 ? (
                <p className="model-note">Our hand-written rules found no matches, so this score comes from the model alone.</p>
              ) : (
                <ul className="reasons">
                  {result.reasons.map((reason, i) => (
                    <li key={i}>{reason}</li>
                  ))}
                </ul>
              )}

              <div className="message-preview">
                {highlightText(analyzed, result.flagged_words)}
              </div>

              <ModelPanel result={result} />
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default App
