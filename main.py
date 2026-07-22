from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.api.notes import router as notes_router

app = FastAPI(
    title="LectroNotes API",
    description="AI-powered lecture notes generator",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(notes_router)

@app.get("/")
def root():
    return {"status": "LectroNotes API is running"}