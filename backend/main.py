
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.api.routes import router as api_router
from backend.app.api.audio_websocket import router as audio_router
from backend.app.database.database import Base, engine
from backend.app.models import models


# Initialize database tables.
Base.metadata.create_all(bind=engine)


# Create FastAPI application.
app = FastAPI(
    title="Parrot.ai API",
    description=(
        "A private, on-device AI assistant for transcription, "
        "speaker detection, and intelligent documentation."
    ),
    version="1.0.0",
)


# Allow frontend communication.
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"https?://.*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Register API routers.
app.include_router(api_router)
app.include_router(audio_router)


# -------------------------
# ROOT ENDPOINT
# -------------------------

@app.get("/")
def root():
    return {
        "application": "Parrot.ai",
        "message": "Welcome to Parrot.ai API",
        "version": "1.0.0",
    }


# -------------------------
# HEALTH CHECK
# -------------------------

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "application": "Parrot.ai",
        "version": "1.0.0",
    }


# -------------------------
# APPLICATION INFORMATION
# -------------------------

@app.get("/api/info")
def application_info():
    return {
        "application": "Parrot.ai",
        "purpose": "General-purpose on-device AI assistant",
        "features": [
            "Multilingual speech transcription",
            "Automatic speaker detection",
            "Local AI processing",
            "Intelligent summaries",
            "Structured documentation",
            "Local audio recording storage",
        ],
    }
