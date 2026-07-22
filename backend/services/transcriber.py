import whisper
import os
import static_ffmpeg

# automatically download and set up working ffmpeg
static_ffmpeg.add_paths()

model = None

def load_model():
    global model
    if model is None:
        print("Loading Whisper model...")
        model = whisper.load_model("base")
    return model

def transcribe_audio(file_path: str) -> dict:
    m = load_model()
    print(f"Transcribing: {file_path}")
    result = m.transcribe(file_path)
    return {
        "text": result["text"],
        "segments": result["segments"],
        "language": result["language"]
    }                                                                                                                                                                                                                                                                                                                                                                                              
 