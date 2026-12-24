
from pathlib import Path
from threading import Lock

from faster_whisper import WhisperModel

from backend.app.services.ai_service import (
    correct_transcript,
    translate_transcript,
    AIServiceError,
)


# ==========================================
# WHISPER CONFIGURATION
# ==========================================

MODEL_SIZE = "small"
DEVICE = "cpu"
COMPUTE_TYPE = "int8"

# Project root directory
BASE_DIR = Path(__file__).resolve().parents[3]

# Local Whisper model directory
MODEL_PATH = BASE_DIR / "models" / "whisper-small"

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

                print("Loading local Whisper model...")

                # Verify local model directory
                if not MODEL_PATH.is_dir():
                    raise FileNotFoundError(
                        f"Local Whisper model directory not found: {MODEL_PATH}"
                    )

                # Verify required model files
                required_files = [
                    "model.bin",
                    "config.json",
                    "tokenizer.json",
                    "vocabulary.txt"
                ]

                missing_files = [
                    filename
                    for filename in required_files
                    if not (MODEL_PATH / filename).is_file()
                ]

                if missing_files:
                    raise FileNotFoundError(
                        f"Missing Whisper model files: {missing_files}"
                    )

                print(f"Model location: {MODEL_PATH}")

                _model = WhisperModel(
                    str(MODEL_PATH),
                    device=DEVICE,
                    compute_type=COMPUTE_TYPE,
                    local_files_only=True
                )

                print("Local Whisper model loaded successfully!")

    return _model

# ==========================================
# EXTRACT TRANSCRIPT
# ==========================================

def extract_segments(segments):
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

    full_text = " ".join(
        segment["text"]
        for segment in transcript_segments
    )

    return full_text, transcript_segments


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

    # --------------------------------------
    # 1. WHISPER ORIGINAL TRANSCRIPTION
    # --------------------------------------

    original_segments, info = model.transcribe(
        str(audio_file),
        language=language,
        task="transcribe",
        beam_size=5,
        vad_filter=True,
        condition_on_previous_text=True
    )

    raw_text, transcript_segments = extract_segments(
        original_segments
    )

    detected_language = info.language

    print("Whisper transcription completed!")
    print(f"Detected language: {detected_language}")

    # --------------------------------------
    # 2. GEMMA TRANSCRIPT REFINEMENT
    # --------------------------------------

    corrected_text = raw_text
    correction_status = "fallback"

    if raw_text:

        try:
            print("Refining transcript using local Gemma...")

            refined = correct_transcript(
                raw_text,
                detected_language
            )

            if refined and refined.strip():
                corrected_text = refined.strip()
                correction_status = "completed"

                print("Transcript refinement completed!")

            else:
                print("Gemma returned an empty correction.")
                print("Keeping the original Whisper transcript.")

        except Exception as exc:
            print(f"Transcript refinement failed: {exc}")
            print("Keeping the original Whisper transcript.")

    # --------------------------------------
    # 3. GEMMA ENGLISH TRANSLATION
    # --------------------------------------

    translated_text = None
    translation_language = None
    translation_status = "unavailable"

    if corrected_text:

        if detected_language == "en":

            translated_text = corrected_text
            translation_language = "en"
            translation_status = "not_required"

        else:

            try:
                print("Translating refined transcript using local Gemma...")

                translation = translate_transcript(
                    corrected_text,
                    detected_language
                )

                if translation and translation.strip():
                    translated_text = translation.strip()
                    translation_language = "en"
                    translation_status = "completed"

                    print("English translation completed!")

                else:
                    print("Gemma returned an empty translation.")

            except Exception as exc:
                print(f"Translation failed: {exc}")
                print("Original and refined transcripts are preserved.")

    # --------------------------------------
    # 4. FINAL RESPONSE
    # --------------------------------------

    result = {
        "text": raw_text,
        "raw_text": raw_text,
        "corrected_text": corrected_text,
        "translated_text": translated_text,
        "translation_language": translation_language,
        "correction_status": correction_status,
        "translation_status": translation_status,
        "language": detected_language,
        "language_probability": round(
            info.language_probability, 4
        ),
        "duration": round(info.duration, 2),
        "segments": transcript_segments,
        "model": MODEL_SIZE,
        "device": DEVICE
    }

    print("Transcription pipeline completed!")
    print(f"Detected language: {detected_language}")
    print(
        f"Language confidence: "
        f"{info.language_probability * 100:.2f}%"
    )
    print(f"Correction status: {correction_status}")
    print(f"Translation status: {translation_status}")

    return result
