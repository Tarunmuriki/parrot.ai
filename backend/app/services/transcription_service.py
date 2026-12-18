from pathlib import Path
from threading import Lock

from faster_whisper import WhisperModel


# ==========================================
# WHISPER CONFIGURATION
# ==========================================

MODEL_SIZE = "small"
DEVICE = "cpu"
COMPUTE_TYPE = "int8"

_model = None
_model_lock = Lock()

# ==========================================
# LOAD WHISPER MODEL
# ==========================================

def get_model():
    global _model

    if _model is None:
        with _model_lock:
            if _model is None:
                print(f"Loading Whisper model: {MODEL_SIZE}...")

                _model = WhisperModel(
                    MODEL_SIZE,
                    device=DEVICE,
                    compute_type=COMPUTE_TYPE
                )

                print("Whisper model loaded successfully!")

    return _model

# ==========================================
# TRANSCRIBE AUDIO
# ==========================================

def transcribe_audio(
    audio_path: str | Path,
    language: str | None = None
) -> dict:

    audio_file = Path(audio_path)

    if not audio_file.exists():
        raise FileNotFoundError(
            f"Audio file not found: {audio_file}"
        )

    if not audio_file.is_file():
        raise ValueError("The supplied audio path is not a file.")

    model = get_model()

    print(f"Transcribing audio: {audio_file.name}")
    print(f"Language setting: {language or 'Automatic detection'}")

    segments, info = model.transcribe(
        str(audio_file),
        language=language,
        task="transcribe",
        beam_size=5,
        vad_filter=True,
        condition_on_previous_text=True
    )

    transcript_segments = []

    for segment in segments:
        text = segment.text.strip()

        if not text:
            continue

        transcript_segments.append({
            "start": round(segment.start, 2),
            "end": round(segment.end, 2),
            "text": text
        })

    full_transcript = " ".join(
        segment["text"]
        for segment in transcript_segments
    )

    result = {
        "text": full_transcript,
        "language": info.language,
        "language_probability": round(
            info.language_probability, 4
        ),
        "duration": round(info.duration, 2),
        "segments": transcript_segments,
        "model": MODEL_SIZE,
        "device": DEVICE
    }

    print("Transcription completed successfully!")
    print(f"Detected language: {info.language}")
    print(
        f"Language confidence: "
        f"{info.language_probability * 100:.2f}%"
    )

    return result
