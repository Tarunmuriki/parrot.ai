
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
    UploadFile,
    File,
    Form,
)
from sqlalchemy.orm import Session
from pathlib import Path
from datetime import datetime, timezone, timedelta
from uuid import uuid4

from backend.app.services.transcription_service import transcribe_audio

from backend.app.services.ai_service import (
    summarize_text,
    generate_structured_document,
    AIServiceError,
)

from backend.app.database.database import get_db
from backend.app.models.models import Profile, Document, AudioRecording, AudioTranscript

from backend.app.schemas.schemas import (
    ProfileCreate,
    ProfileResponse,
    DocumentCreate,
    DocumentResponse,
    SummarizeRequest,
    SummarizeResponse,
    StructuredDocumentRequest,
    StructuredDocumentResponse,
    TranscriptionRequest,
    TranscriptionResponse,
)

router = APIRouter(prefix="/api", tags=["Parrot.ai"])


# -------------------------
# PROJECT PATHS
# -------------------------

PROJECT_ROOT = Path(__file__).resolve().parents[3]
AUDIO_DIRECTORY = PROJECT_ROOT / "storage" / "audio"

AUDIO_DIRECTORY.mkdir(parents=True, exist_ok=True)


# -------------------------
# PROFILE ENDPOINTS
# -------------------------

@router.post(
    "/profiles",
    response_model=ProfileResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_profile(
    profile_data: ProfileCreate,
    db: Session = Depends(get_db),
):
    existing = db.query(Profile).filter(
        Profile.profile_code == profile_data.profile_code
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Profile code already exists",
        )

    profile = Profile(**profile_data.model_dump())

    db.add(profile)
    db.commit()
    db.refresh(profile)

    return profile


@router.get("/profiles", response_model=list[ProfileResponse])
def get_profiles(db: Session = Depends(get_db)):
    return db.query(Profile).order_by(Profile.id.desc()).all()


@router.get("/profiles/{profile_id}", response_model=ProfileResponse)
def get_profile(profile_id: int, db: Session = Depends(get_db)):
    profile = db.query(Profile).filter(
        Profile.id == profile_id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Profile not found",
        )

    return profile


# -------------------------
# DOCUMENT ENDPOINTS
# -------------------------

@router.post(
    "/documents",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_document(
    document_data: DocumentCreate,
    db: Session = Depends(get_db),
):
    profile = db.query(Profile).filter(
        Profile.id == document_data.profile_id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Profile not found",
        )

    document = Document(**document_data.model_dump())

    db.add(document)
    db.commit()
    db.refresh(document)

    return document


@router.get("/documents", response_model=list[DocumentResponse])
def get_documents(db: Session = Depends(get_db)):
    return db.query(Document).order_by(Document.id.desc()).all()


@router.get(
    "/profiles/{profile_id}/documents",
    response_model=list[DocumentResponse],
)
def get_profile_documents(
    profile_id: int,
    db: Session = Depends(get_db),
):
    profile = db.query(Profile).filter(
        Profile.id == profile_id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Profile not found",
        )

    return db.query(Document).filter(
        Document.profile_id == profile_id
    ).order_by(Document.id.desc()).all()


# -------------------------
# AI SUMMARIZATION
# -------------------------

@router.post(
    "/ai/summarize",
    response_model=SummarizeResponse,
)
def summarize_document(request: SummarizeRequest):
    try:
        summary = summarize_text(request.text)

        return SummarizeResponse(
            summary=summary,
            model="gemma4:latest",
            processing="local",
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except AIServiceError as exc:
        raise HTTPException(
            status_code=503,
            detail=str(exc),
        )


# -------------------------
# STRUCTURED DOCUMENTATION
# -------------------------

@router.post(
    "/ai/structured-document",
    response_model=StructuredDocumentResponse,
)
def create_structured_document(request: StructuredDocumentRequest):
    try:
        document = generate_structured_document(request.text)

        return StructuredDocumentResponse(
            **document,
            model="gemma4:latest",
            processing="local",
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except AIServiceError as exc:
        raise HTTPException(
            status_code=503,
            detail=str(exc),
        )


# -------------------------
# SAVE AUDIO RECORDING
# -------------------------

@router.post(
    "/audio/recordings",
    status_code=status.HTTP_201_CREATED,
    tags=["Audio Recordings"],
)
async def save_audio_recording(
    audio: UploadFile = File(...),
    display_name: str = Form(...),
    db: Session = Depends(get_db),
):
    supported_formats = {
        ".mp3",
        ".wav",
        ".m4a",
        ".ogg",
        ".webm",
        ".mp4",
    }

    original_name = Path(audio.filename or "").name
    extension = Path(original_name).suffix.lower()

    if extension not in supported_formats:
        raise HTTPException(
            status_code=400,
            detail="Unsupported audio format.",
        )

    display_name = display_name.strip()

    if not display_name or len(display_name) > 255:
        raise HTTPException(
            status_code=400,
            detail="Recording name must contain 1–255 characters.",
        )

    unique_filename = f"{uuid4().hex}{extension}"
    audio_path = AUDIO_DIRECTORY / unique_filename

    try:
        contents = await audio.read()

        if not contents:
            raise HTTPException(
                status_code=400,
                detail="The uploaded audio file is empty.",
            )

        audio_path.write_bytes(contents)

        recording = AudioRecording(
            filename=unique_filename,
            display_name=display_name,
        )

        db.add(recording)
        db.commit()
        db.refresh(recording)

        return {
            "message": "Recording saved successfully.",
            "filename": recording.filename,
            "display_name": recording.display_name,
        }

    except HTTPException:
        raise

    except Exception:
        db.rollback()

        if audio_path.exists():
            audio_path.unlink()

        raise HTTPException(
            status_code=500,
            detail="Unable to save audio recording.",
        )

    finally:
        await audio.close()

# -------------------------
# RENAME AUDIO RECORDING
# -------------------------

@router.patch(
    "/audio/recordings/{filename}",
    tags=["Audio Recordings"],
)
def rename_audio_recording(
    filename: str,
    display_name: str = Form(...),
    db: Session = Depends(get_db),
):
    audio_filename = Path(filename)

    if (
        audio_filename.name != filename
        or audio_filename.suffix.lower()
        not in {".mp3", ".wav", ".m4a", ".ogg", ".webm", ".mp4"}
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid audio filename.",
        )

    audio_path = AUDIO_DIRECTORY / filename

    if not audio_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Audio recording not found.",
        )

    display_name = display_name.strip()

    if not display_name or len(display_name) > 255:
        raise HTTPException(
            status_code=400,
            detail="Recording name must contain 1–255 characters.",
        )

    recording = db.query(AudioRecording).filter(
        AudioRecording.filename == filename
    ).first()

    if recording is None:
        recording = AudioRecording(
            filename=filename,
            display_name=display_name,
        )
        db.add(recording)
    else:
        recording.display_name = display_name

    db.commit()
    db.refresh(recording)

    return {
        "message": "Recording renamed successfully.",
        "filename": recording.filename,
        "display_name": recording.display_name,
    }

# -------------------------
# DELETE AUDIO RECORDING
# -------------------------

@router.delete(
    "/audio/recordings/{filename}",
    tags=["Audio Recordings"],
)
def delete_audio_recording(
    filename: str,
    db: Session = Depends(get_db),
):
    audio_filename = Path(filename)

    if (
        audio_filename.name != filename
        or audio_filename.suffix.lower()
        not in {".mp3", ".wav", ".m4a", ".ogg", ".webm", ".mp4"}
    ):
        raise HTTPException(status_code=400, detail="Invalid audio filename.")

    audio_path = AUDIO_DIRECTORY / filename
    recording = db.query(AudioRecording).filter(
        AudioRecording.filename == filename
    ).first()

    if not audio_path.is_file():
        raise HTTPException(status_code=404, detail="Audio recording not found.")

    try:
        audio_path.unlink()
        if recording is not None:
            db.query(AudioTranscript).filter(
                AudioTranscript.recording_id == recording.id
            ).delete(synchronize_session=False)

            db.delete(recording)
            db.commit()
        return {"message": "Recording deleted successfully.", "filename": filename}
    except Exception:
        db.rollback()
        raise HTTPException(status_code=500, detail="Unable to delete audio recording.")


# -------------------------
# AUDIO TRANSCRIPTION
# -------------------------

@router.post(
    "/audio/transcribe",
    response_model=TranscriptionResponse,
)
def transcribe_recording(
    request: TranscriptionRequest,
    db: Session = Depends(get_db),
):
    filename = request.filename
    audio_filename = Path(filename)

    if (
        audio_filename.name != filename
        or audio_filename.suffix.lower() not in {
            ".mp3", ".wav", ".m4a", ".ogg", ".webm", ".mp4"
        }
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid audio filename or format.",
        )

    audio_path = AUDIO_DIRECTORY / filename

    if not audio_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Audio recording not found.",
        )

    try:
        result = transcribe_audio(
            audio_path,
            language=request.language,
        )

        recording = db.query(AudioRecording).filter(
            AudioRecording.filename == filename
        ).first()

        if recording is None:
            recording = AudioRecording(
                filename=filename,
                display_name=audio_path.stem,
            )
            db.add(recording)
            db.flush()

        transcript = db.query(AudioTranscript).filter(
            AudioTranscript.recording_id == recording.id
        ).first()

        if transcript is None:
            transcript = AudioTranscript(
                recording_id=recording.id,
                raw_text=result.get("raw_text") or result.get("text") or "",
                corrected_text=result.get("corrected_text") or "",
                translated_text=result.get("translated_text"),
                source_language=result.get("language"),
                language_probability=result.get("language_probability"),
                duration=result.get("duration"),
                segments=result.get("segments", []),
                model=result.get("model"),
                device=result.get("device"),
            )
            db.add(transcript)
        else:
            transcript.raw_text = result.get("raw_text") or result.get("text") or ""
            transcript.corrected_text = result.get("corrected_text") or ""
            transcript.translated_text = result.get("translated_text")
            transcript.source_language = result.get("language")
            transcript.language_probability = result.get("language_probability")
            transcript.duration = result.get("duration")
            transcript.segments = result.get("segments", [])
            transcript.model = result.get("model")
            transcript.device = result.get("device")

        db.commit()

        print(f"Transcript saved for recording: {recording.display_name}")

        return TranscriptionResponse(
            **result,
            processing="local",
        )

    except FileNotFoundError:
        db.rollback()
        raise HTTPException(
            status_code=404,
            detail="Audio recording not found.",
        )

    except ValueError as exc:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except Exception as exc:
        db.rollback()
        print(f"Transcription error: {exc}")
        raise HTTPException(
            status_code=500,
            detail="Audio transcription failed. Check the backend terminal.",
        )


# -------------------------
# LIST SAVED AUDIO RECORDINGS
# -------------------------

@router.get(
    "/audio/recordings",
    tags=["Audio Recordings"],
)
def list_audio_recordings(
    db: Session = Depends(get_db),
):
    supported_formats = {
        ".mp3",
        ".wav",
        ".m4a",
        ".ogg",
        ".webm",
        ".mp4",
    }

    recordings = []

    for audio_file in AUDIO_DIRECTORY.iterdir():

        if (
            audio_file.is_file()
            and audio_file.suffix.lower() in supported_formats
        ):
            file_info = audio_file.stat()

            recording = db.query(AudioRecording).filter(
                AudioRecording.filename == audio_file.name
            ).first()

            display_name = (
                recording.display_name
                if recording
                else audio_file.stem
            )

            recordings.append({
                "filename": audio_file.name,
                "display_name": display_name,
                "format": audio_file.suffix.lower().replace(".", "").upper(),
                "size_bytes": file_info.st_size,
                "modified_at": file_info.st_mtime,
            })

    recordings.sort(
        key=lambda item: item["modified_at"],
        reverse=True,
    )

    return {
        "total": len(recordings),
        "recordings": recordings,
    }


# DASHBOARD ANALYTICS
@router.get("/analytics/dashboard")
def get_dashboard_analytics(db: Session = Depends(get_db)):
    supported_formats = {
        ".mp3", ".wav", ".m4a", ".ogg", ".webm", ".mp4"
    }

    recordings_by_filename = {
        item.filename: item
        for item in db.query(AudioRecording).all()
    }

    transcripts_by_recording = {
        item.recording_id: item
        for item in db.query(AudioTranscript).all()
    }

    local_timezone = datetime.now().astimezone().tzinfo
    today = datetime.now(local_timezone).date()
    first_day = today - timedelta(days=6)

    daily_counts = {
        (first_day + timedelta(days=i)).isoformat(): 0
        for i in range(7)
    }

    language_counts = {}
    time_counts = {
        "Morning": 0,
        "Afternoon": 0,
        "Evening": 0,
        "Night": 0,
    }

    recent_recordings = []
    total_recordings = 0
    transcribed_recordings = 0
    total_duration_seconds = 0.0

    for audio_file in AUDIO_DIRECTORY.iterdir():
        if not audio_file.is_file() or audio_file.suffix.lower() not in supported_formats:
            continue

        total_recordings += 1
        file_info = audio_file.stat()
        recording = recordings_by_filename.get(audio_file.name)

        if recording and recording.created_at:
            created_at = recording.created_at
            if created_at.tzinfo is None:
                created_at = created_at.replace(tzinfo=timezone.utc)
        else:
            created_at = datetime.fromtimestamp(file_info.st_mtime, timezone.utc)

        local_created_at = created_at.astimezone(local_timezone)
        recording_date = local_created_at.date().isoformat()
        hour = local_created_at.hour

        if recording_date in daily_counts:
            daily_counts[recording_date] += 1

        if 5 <= hour <= 11:
            time_counts["Morning"] += 1
        elif 12 <= hour <= 16:
            time_counts["Afternoon"] += 1
        elif 17 <= hour <= 20:
            time_counts["Evening"] += 1
        else:
            time_counts["Night"] += 1

        transcript = (
            transcripts_by_recording.get(recording.id)
            if recording else None
        )

        language = None
        duration = 0.0

        if transcript:
            transcribed_recordings += 1
            language = transcript.source_language
            duration = float(transcript.duration or 0)
            total_duration_seconds += duration

            if language and language.lower() not in {"unknown", "none", "und"}:
                language_counts[language] = language_counts.get(language, 0) + 1

        recent_recordings.append({
            "filename": audio_file.name,
            "display_name": recording.display_name if recording else audio_file.stem,
            "created_at": local_created_at.isoformat(),
            "transcribed": transcript is not None,
            "language": language,
            "duration_seconds": duration,
        })

    recent_recordings.sort(
        key=lambda item: item["created_at"],
        reverse=True,
    )

    return {
        "total_recordings": total_recordings,
        "transcribed_recordings": transcribed_recordings,
        "total_duration_seconds": round(total_duration_seconds, 2),
        "total_duration_minutes": round(total_duration_seconds / 60, 2),
        "distinct_languages": len(language_counts),
        "language_distribution": [
            {"language": language, "count": count}
            for language, count in sorted(
                language_counts.items(),
                key=lambda item: item[1],
                reverse=True,
            )
        ],
        "daily_activity": [
            {"date": date, "count": count}
            for date, count in daily_counts.items()
        ],
        "usage_by_time": [
            {"period": period, "count": count}
            for period, count in time_counts.items()
        ],
        "recent_recordings": recent_recordings[:5],
    }
