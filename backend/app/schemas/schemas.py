
from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field


class ProfileCreate(BaseModel):
    profile_code: str = Field(min_length=1, max_length=50)
    display_name: str = Field(min_length=1, max_length=150)


class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    profile_code: str
    display_name: str
    created_at: datetime


class DocumentCreate(BaseModel):
    profile_id: int
    document_type: str = Field(default="general", max_length=50)
    source_transcript: Optional[str] = None
    source_language: Optional[str] = Field(default=None, max_length=30)
    structured_content: Optional[dict[str, Any]] = None


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    profile_id: int
    document_type: str
    source_transcript: Optional[str] = None
    source_language: Optional[str] = None
    structured_content: Optional[dict[str, Any]] = None
    status: str
    created_at: datetime
    updated_at: datetime

# -------------------------
# AI REQUEST / RESPONSE SCHEMAS
# -------------------------

class SummarizeRequest(BaseModel):
    text: str = Field(min_length=1)


class SummarizeResponse(BaseModel):
    summary: str
    model: str
    processing: str

# -------------------------
# STRUCTURED DOCUMENTATION SCHEMAS
# -------------------------

class StructuredDocumentRequest(BaseModel):
    text: str = Field(min_length=1)


class ActionItem(BaseModel):
    task: str
    assigned_to: str = "Not specified"
    deadline: str = "Not specified"


class StructuredDocumentResponse(BaseModel):
    title: str
    summary: str
    key_points: list[str]
    important_information: list[str]
    action_items: list[ActionItem]
    model: str
    processing: str


# -------------------------
# AUDIO TRANSCRIPTION SCHEMAS
# -------------------------

class TranscriptionRequest(BaseModel):
    filename: str = Field(min_length=1, max_length=255)
    language: Optional[str] = Field(default=None, max_length=10)


class TranscriptionSegment(BaseModel):
    start: float
    end: float
    text: str


class TranscriptionResponse(BaseModel):
    # Original Whisper transcript
    text: str
    raw_text: str

    # Gemma-refined transcript
    corrected_text: str
    correction_status: str

    # English translation
    translated_text: str | None = None
    translation_language: str | None = None
    translation_status: str

    # Language information
    language: str
    language_probability: float
    duration: float

    # Original Whisper segments and timestamps
    segments: list[TranscriptionSegment]

    # Processing information
    model: str
    device: str
    processing: str
