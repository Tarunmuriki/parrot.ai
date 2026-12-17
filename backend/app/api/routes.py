
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.services.ai_service import (
    summarize_text,
    generate_structured_document,
    AIServiceError,
)
from backend.app.database.database import get_db
from backend.app.models.models import Profile, Document
from backend.app.schemas.schemas import (
    ProfileCreate,
    ProfileResponse,
    DocumentCreate,
    DocumentResponse,
    SummarizeRequest,
    SummarizeResponse,
    StructuredDocumentRequest,
    StructuredDocumentResponse
)

router = APIRouter(prefix="/api", tags=["Parrot.ai"])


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
        raise HTTPException(status_code=404, detail="Profile not found")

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
        raise HTTPException(status_code=404, detail="Profile not found")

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
        raise HTTPException(status_code=404, detail="Profile not found")

    return db.query(Document).filter(
        Document.profile_id == profile_id
    ).order_by(Document.id.desc()).all()

# -------------------------
# LOCAL AI ENDPOINTS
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
# STRUCTURED DOCUMENTATION ENDPOINT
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
