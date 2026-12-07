import os

import joblib
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .rules import score_message
from .text import TOKEN_NAMES, normalize

MODEL_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "model")

final = joblib.load(os.path.join(MODEL_DIR, "final_model.joblib"))
vectorizer, model = final["vectorizer"], final["model"]
feature_names = vectorizer.get_feature_names_out()

# midterm model, kept so the page can show the two side by side
old_model = joblib.load(os.path.join(MODEL_DIR, "trained_model.joblib"))
old_vectorizer = joblib.load(os.path.join(MODEL_DIR, "vectorizer.joblib"))

app = FastAPI(title="Scam Detector")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class AnalyzeRequest(BaseModel):
    message: str = Field(min_length=1, max_length=20000)


class WordWeight(BaseModel):
    term: str
    weight: float  # above 0 pushes toward scam, below 0 toward safe


class AnalyzeResponse(BaseModel):
    score: int
    label: str
    summary: str
    reasons: list[str]
    flagged_words: list[str]
    urls: list[str]
    model_probability: float
    midterm_probability: float
    # baseline + scam_total + safe_total goes through the sigmoid to give model_probability
    baseline: float
    scam_total: float
    safe_total: float
    top_words: list[WordWeight]  # up to 4 toward scam, then up to 4 toward safe


def explain(vec, per_side=4):
    """Logistic Regression adds up weight * tfidf for each term, so each term's share is exact."""
    shares = vec.multiply(model.coef_[0]).tocoo()
    terms = sorted(
        (
            {"term": " ".join(TOKEN_NAMES.get(t, t) for t in feature_names[i].split()), "weight": float(value)}
            for i, value in zip(shares.col, shares.data)
        ),
        key=lambda term: -abs(term["weight"]),
    )
    scam = [t for t in terms if t["weight"] > 0]
    safe = [t for t in terms if t["weight"] < 0]
    return {
        "baseline": float(model.intercept_[0]),
        "scam_total": sum(t["weight"] for t in scam),
        "safe_total": sum(t["weight"] for t in safe),
        "top_words": scam[:per_side] + safe[:per_side],
    }


def summarize(result, probability, words):
    """One or two plain sentences on why the message got its score."""
    if not words:
        text = "The model does not know any of these words, so this score means very little."
    else:
        def quote(side):
            return ", ".join(f"“{w['term']}”" for w in side[:3])

        scam = quote([w for w in words if w["weight"] > 0])
        safe = quote([w for w in words if w["weight"] < 0])
        if probability >= 0.7:
            text = f"Reads like a scam, mostly because of {scam}."
        elif probability >= 0.2:
            text = "Mixed signals, so the model is not sure."
            text += f" {scam} raised the score." if scam else ""
            text += f" {safe} lowered it." if safe else ""
        else:
            text = "Reads like a normal message" + (f", mostly because of {safe}." if safe else ".")

    if result["score"] > round(probability * 100):
        text += f" The suspicious link raised the score from {round(probability * 100)} to {result['score']}."
    return text


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze(req: AnalyzeRequest):
    vec = vectorizer.transform([normalize(req.message)])
    probability = float(model.predict_proba(vec)[0][1])
    midterm = float(old_model.predict_proba(old_vectorizer.transform([req.message]))[0][1])
    result = score_message(req.message, probability)
    explanation = explain(vec)
    return {
        **result,
        **explanation,
        "summary": summarize(result, probability, explanation["top_words"]),
        "model_probability": probability,
        "midterm_probability": midterm,
    }
