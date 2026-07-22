from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse
from backend.services.transcriber import transcribe_audio
from backend.services.summarizer import summarize_text
from backend.services.extractor import (
    extract_key_concepts,
    cluster_into_sections,
    get_pca_data
)
from backend.services.quiz_generator import generate_quiz, generate_flashcards
from backend.services.quality_scorer import predict_quality
import shutil, os, uuid

router = APIRouter(prefix="/api/notes", tags=["Notes"])

@router.post("/generate")
async def generate_notes(file: UploadFile = File(...)):
    import os
    ext = os.path.splitext(file.filename)[1] or ".wav"
    temp_path = f"temp_{uuid.uuid4()}{ext}"

    try:
        with open(temp_path, "wb") as f:
            shutil.copyfileobj(file.file, f)

        # Step 1 — Whisper
        print("Step 1: Transcribing audio...")
        transcript = transcribe_audio(temp_path)
        text = transcript["text"]

        # Step 2 — BART
        print("Step 2: Summarizing...")
        summary = summarize_text(text)

        # Step 3 — BERT
        print("Step 3: Extracting concepts...")
        concepts = extract_key_concepts(text)

        # Step 4 — Clustering
        print("Step 4: Clustering topics...")
        sections = cluster_into_sections(text)

        # Step 5 — Quiz
        print("Step 5: Generating quiz...")
        quiz = generate_quiz(concepts)
        flashcards = generate_flashcards(concepts)

        # Step 6 — PCA
        print("Step 6: PCA visualization data...")
        pca_data = get_pca_data(text)

        # Step 7 — TensorFlow ANN quality score
        print("Step 7: Scoring lecture quality...")
        quality = predict_quality(text)

        return JSONResponse({
            "transcript":   text,
            "summary":      summary,
            "key_concepts": concepts,
            "sections":     sections,
            "quiz":         quiz,
            "flashcards":   flashcards,
            "pca_data":     pca_data,
            "quality":      quality,
            "language":     transcript["language"]
        })

    except Exception as e:
        import traceback
        raise HTTPException(status_code=500, detail=str(e) + "\n" + traceback.format_exc())

    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)