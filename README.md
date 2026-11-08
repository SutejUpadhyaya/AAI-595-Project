# Scam Detector

An AI-based scam and phishing message detector. Paste in a message (SMS, email, DM) and get back a risk score, a Low/Medium/High label, and a short list of reasons it looks suspicious.

This is a progress draft for an Applied Machine Learning class project. It is built to be small and demoable, not production ready.

## Features

- Paste a message, get a 0-100 risk score, a Low/Medium/High label, and the reasons behind it
- Suspicious words get highlighted in the message (urgency language, money requests, password/code requests)
- Basic link check: flags lookalike brand domains (like paypa1.com), raw IP address links, and URL shorteners
- Chrome extension popup that does the same analysis on text you highlight on any page (placeholder for now, see Status below)

## Status

Working right now: the notebook, the rules, the API, and the React web page.

The Chrome extension is a placeholder for now, not part of this pass.

Not part of this draft on purpose (will come later): message history, a feedback button, screenshot/OCR support, a dedicated email dataset, and deployment.

## How it works

A Logistic Regression model, trained on the SMS Spam Collection dataset with TF-IDF features, gives a spam probability for the message. A small set of hand written rules checks for urgency language, money/prize language, requests for passwords or codes, and suspicious links. The final score is 70% the model's probability and 30% the rule based score, so the model carries most of the weight but the rules catch phishing patterns (like fake login links) that the SMS dataset does not have many examples of.

## Repo structure

```
README.md
requirements.txt
scam_detector.ipynb   # trains the model, run in Colab or locally
model/                # trained_model.joblib and vectorizer.joblib (output of the notebook)
app/
  main.py              # FastAPI app, one endpoint: POST /analyze
  rules.py             # word lists and the link checker
frontend/              # React (Vite) page that calls the API
extension/             # Chrome extension popup (placeholder for now)
```

## Running it

You need Python 3.10+ and Node.js installed.

### 1. Backend (API)

From the repo root:

```
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload --port 8000
```

This loads `model/trained_model.joblib` and `model/vectorizer.joblib`, so it has to be run from the repo root (that is where it looks for the `model/` folder). Once it is running, `http://localhost:8000/docs` has a Swagger page you can use to try the API directly.

The trained model is already committed in `model/`, so you do not need to run the notebook yourself to get the backend working. The notebook is there if you want to see how the model was trained or retrain it.

### 2. Frontend (web page)

In a second terminal:

```
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. The backend needs to be running on port 8000 at the same time, since the page calls it directly.

### 3. Extension

Placeholder for now, not built out yet in this pass.

## Retraining the model (optional)

Open `scam_detector.ipynb` in Google Colab (or run it locally with `pandas`, `scikit-learn`, and `joblib` installed) and run all cells top to bottom. It downloads the SMS Spam Collection dataset, trains a TF-IDF + Logistic Regression model, prints accuracy/precision/recall/F1 and a confusion matrix, and saves `model/trained_model.joblib` and `model/vectorizer.joblib`. If you run it in Colab, download those two files afterward and put them in the local `model/` folder.

Current metrics on the held out test set:

| metric | value |
|---|---|
| accuracy | 0.978 |
| precision | 0.925 |
| recall | 0.913 |
| F1 | 0.919 |

## Dataset

SMS Spam Collection dataset (Almeida, Hidalgo, Yamakami). Loaded in the notebook from a public GitHub mirror so there is no file to download by hand.
