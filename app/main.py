import os
import joblib

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .rules import score_message

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(BASE_DIR, "model", "trained_model.joblib")
VECTORIZER_PATH = os.path.join(BASE_DIR, "model", "vectorizer.joblib")

model = joblib.load(MODEL_PATH)
vectorizer = joblib.load(VECTORIZER_PATH)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class AnalyzeRequest(BaseModel):
    message: str


class AnalyzeResponse(BaseModel):
    score: int
    label: str
    reasons: list[str]
    flagged_words: list[str]
    urls: list[str]


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze(req: AnalyzeRequest):
    vec = vectorizer.transform([req.message])
    probability = model.predict_proba(vec)[0][1]
    return score_message(req.message, probability)
