# Scam Detector

An AI-based scam and phishing message detector. Paste in a message (SMS, email, DM) and get a 0-100 risk score, a Low/Medium/High label, and a breakdown of why it got that score.

This is our final project for an Applied Machine Learning class. It is built to be small and demoable, not production ready.

**Contents:** [Quick start](#quick-start) | [Features](#features) | [Setup](#setup) | [Running it](#running-it) | [How to use it](#how-to-use-it) | [How it works](#how-it-works) | [Codebase](#codebase) | [API](#api) | [Results](#results) | [Retraining](#retraining-the-model-optional) | [Troubleshooting](#troubleshooting) | [Datasets](#datasets)

## Quick start

On a Mac or Linux, with Python 3.11+, Node.js and Chrome installed, copy these lines into a terminal:

```
git clone https://github.com/SutejUpadhyaya/AAI-595-Project.git
cd AAI-595-Project
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
(cd frontend && npm install)
.venv/bin/uvicorn app.main:app --port 8000
```

Leave that terminal open. In a **second terminal**, from the same `AAI-595-Project` folder:

```
cd frontend
npm run dev
```

Then open http://localhost:5173, click **Fake toll**, and click **Analyze**. To add the Chrome extension, see [Chrome extension setup](#chrome-extension-setup). Windows commands and more detail are in [Setup](#setup) and [Running it](#running-it).

## Features

- Risk score, label, and a plain-English reason for every message
- Shows which words raised or lowered the score, and the math behind it
- Flags fake brand links (like paypa1.com), raw IP address links, and URL shorteners
- Highlights urgency, money, and password/code phrases in the message
- Web page that also shows how our midterm model scored the same message
- Chrome extension that checks text you highlight on a page

Everything runs on your own computer. Messages are not sent anywhere else or saved.

## Setup

You only do this once. You need:

- **Python 3.11 or newer** (check with `python3 --version`)
- **Node.js 20.19+ or 22.12+** (check with `node --version`)
- **Google Chrome**, for the extension

**1. Get the code**

```
git clone https://github.com/SutejUpadhyaya/AAI-595-Project.git
cd AAI-595-Project
```

**2. Install the Python packages**

Mac or Linux:

```
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

Windows:

```
py -m venv .venv
.venv\Scripts\pip install -r requirements.txt
```

**3. Install the web page packages**

```
cd frontend
npm install
cd ..
```

The trained model is already in `model/`, so you do not need to train anything.

## Running it

You need two terminals open at the same time, both starting in the repo root.

**Terminal 1: backend**

```
.venv/bin/uvicorn app.main:app --reload --port 8000
```

On Windows: `.venv\Scripts\uvicorn app.main:app --reload --port 8000`

Wait for "Application startup complete".

**Terminal 2: web page**

```
cd frontend
npm run dev
```

Open http://localhost:5173. Press Ctrl+C in each terminal to stop.

### Chrome extension setup

You only load it once. It is not in the Chrome Web Store, so you load it from the folder in this repo.

1. Open Chrome and type `chrome://extensions` in the address bar.
2. Turn on **Developer mode** with the switch in the top right corner.
3. Click **Load unpacked** (top left).
4. Pick the `extension` folder inside `AAI-595-Project`, the folder that contains `manifest.json`, and click **Select**.
5. **Scam Detector** now shows in the list. Click the puzzle piece icon to the right of the address bar, then the pin next to Scam Detector, so its icon stays in the toolbar.

To use it, the backend (terminal 1) must be running:

1. Go to any web page and highlight a message with your mouse.
2. Click the Scam Detector icon. The highlighted text is already in the box.
3. Click **Analyze**.

If you change the extension's code, click its reload icon on `chrome://extensions`.

## How to use it

**Web page:** click one of the example buttons or paste a message, then click Analyze.

**Extension:** highlight a message on a page, click the puzzle icon, open Scam Detector, then click Analyze. You can also paste text into it. It cannot read `chrome://` pages.

Some messages to try:

| message | expected |
|---|---|
| `E-ZPass: You have an unpaid toll of $6.99. Pay by Friday to avoid late fees: https://ezpass-pay.xyz` | 98, High |
| `Hi mom, I broke my phone, this is my new number. Can you text me on whatsapp?` | 100, High |
| `Your verification code is 482913. Never share this code with anyone.` | 0, Low |
| `Hey, are we still on for dinner tomorrow at 7? Let me know if you need to reschedule.` | 2, Low |
| `Can you please send me the notes?` | 81, High (wrong, a known false alarm) |

The model learned from texts, emails and chats. Scores for other text, like news articles, do not mean much.

## How it works

```
message -> clean up text -> TF-IDF -> Logistic Regression -> score
        -> rules (phrases and links) -> reasons, and a minimum score for bad links
```

1. **Clean up.** Lowercase the message and replace links, emails, phone numbers, money and numbers with placeholders. The model learns "there is a link" instead of memorizing one scammer's domain.
2. **TF-IDF.** Turn words and word pairs into numbers. Words that are rare across all messages count more.
3. **Logistic Regression.** Each word has a learned weight. Add them up with a starting point, and the sigmoid function turns the total into a scam probability. That is the score.
4. **Rules.** Word lists and a link checker add reasons. The model cannot see which domain a link goes to, so a fake-brand or raw IP link sets the score to at least 40.

| score | label |
|---|---|
| 0-39 | Low |
| 40-69 | Medium |
| 70-100 | High |

## Codebase

```
README.md
requirements.txt         Python packages
scam_detector.ipynb      midterm model
final_model.ipynb        final model: all experiments and test results
app/                     backend (Python, FastAPI)
  main.py                loads the models, POST /analyze, explains the score
  text.py                text cleanup, shared by training and the API
  rules.py               phrase lists, link checker, score labels
model/
  final_model.joblib     final vectorizer + Logistic Regression
  trained_model.joblib   midterm model, kept for the side by side comparison
  vectorizer.joblib      midterm vectorizer
frontend/                web page (React, Vite)
  src/App.jsx            the whole page
  src/App.css            styles
extension/               Chrome extension (plain HTML, CSS, JS)
  manifest.json          name and permissions
  popup.html             popup layout
  popup.js               reads highlighted text, calls the API, shows the result
  popup.css              styles
docs/
  figures/               charts from final_model.ipynb
  results.json           every number from final_model.ipynb
```

Where to make common changes:

- **Add a suspicious phrase or brand:** the lists at the top of `app/rules.py`
- **Change the Low/Medium/High cutoffs:** `score_message` in `app/rules.py`
- **Change the "why this score" sentence:** `summarize` in `app/main.py`
- **Change the example buttons:** the top of `frontend/src/App.jsx`
- **Change the text cleanup:** `app/text.py`, then retrain, because the model has to see the same cleanup it was trained on

`final_model.ipynb` goes in this order: the midterm model on modern scams, the effect of training data, Logistic Regression from scratch, five models compared, feature tests, rules vs. no rules, final test results, and mistakes.

## API

One endpoint. With the backend running, you can try it in the browser at http://localhost:8000/docs.

```
curl http://localhost:8000/analyze -H "Content-Type: application/json" \
  -d '{"message": "Your parcel is on hold. Pay here: http://paypa1.com"}'
```

| field | meaning |
|---|---|
| `score`, `label` | 0-100 and Low/Medium/High |
| `summary` | why it got this score, in plain English |
| `reasons` | what the rules found |
| `flagged_words`, `urls` | phrases to highlight, and links found |
| `model_probability` | final model's scam probability (0-1) |
| `midterm_probability` | midterm model's spam probability (0-1) |
| `baseline`, `scam_total`, `safe_total` | the three numbers that add up to the model's total |
| `top_words` | up to 4 words that raised the score most, then up to 4 that lowered it |

Messages can be 1 to 20,000 characters.

## Results

Test set, scam vs. not scam at threshold 0.5. "Safe flagged" is the false alarm rate on normal messages.

| model | test set | scams caught | safe flagged | F1 |
|---|---|---|---|---|
| midterm | real messages | 36% | 8.4% | 0.47 |
| **final** | real messages | **93%** | **3.9%** | **0.94** |
| midterm | modern (AI-written) | 35% | 27.2% | 0.35 |
| **final** | modern (AI-written) | **96%** | **4.2%** | **0.94** |

The midterm model was trained to find SMS spam, not scams, so compare "scams caught" and "safe flagged" rather than F1. Its 0.919 F1 was on its own 2000s SMS data.

What we found:

- **Data mattered more than the algorithm.** Logistic Regression, a linear SVM and a small neural net were within about 0.01 F1 of each other. We kept Logistic Regression because it can explain every score exactly.
- **Real data alone was a trap.** The public safe messages are old and the scams are new, so a model trained only on them flagged 66% of modern legitimate messages (dev set). Adding modern safe examples cut that to 4%.
- **Our midterm blend of 70% model and 30% rules did not help**, so the model now sets the score.

Known problems:

- Short polite requests get false alarms ("Can you please send me the notes?").
- Romance and "wrong number" scams are often missed (9 of 17 caught).
- The modern test set was written by AI models, so treat those numbers as optimistic.
- In the real test set, safe messages are older than scams, so part of that score may come from writing style.
- English only.

## Retraining the model (optional)

From the repo root. It takes about 2 minutes, downloads about 15 MB of data, and replaces `model/final_model.joblib` and the files in `docs/`.

```
.venv/bin/jupyter nbconvert --to notebook --execute --inplace final_model.ipynb
```

On Windows, use `.venv\Scripts\jupyter` instead. Restart the backend afterward so it loads the new model.

## Troubleshooting

| problem | fix |
|---|---|
| "Could not analyze the message" | The backend is not running. Start terminal 1, then try again. |
| `No module named 'app'` | Run the backend from the repo root, not from inside `app/`. |
| `No matching distribution found for scikit-learn==1.9.1` | Your Python is older than 3.11. Install a newer one, delete `.venv`, and redo step 2 of Setup. |
| `Address already in use` | Another copy is already running. Close it. The page and extension expect the backend on port 8000. |
| The extension box is empty | Highlight the text before opening the popup, or paste it in. Some pages block reading highlighted text. |
| The extension looks out of date | Click its reload icon in `chrome://extensions`. |

## Datasets

- **Final model:** [Scam Shield](https://huggingface.co/datasets/rasheq/scam-shield-sms) (CC BY 4.0), pinned to one version. It combines smishing reports from Agarwal et al. (IMC 2025) and Nahapetyan et al. (IEEE S&P 2024), the Mishra & Soni SMS phishing dataset, the Nazario phishing corpus, Enron-Spam (Metsis et al. 2006), and messages written by AI models.
- **Midterm model:** SMS Spam Collection (Almeida, Hidalgo, Yamakami).
