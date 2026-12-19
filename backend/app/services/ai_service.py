
import json
import requests


# ==========================================
# LOCAL OLLAMA CONFIGURATION
# ==========================================

OLLAMA_URL = "http://127.0.0.1:11434"
OLLAMA_MODEL = "gemma4:latest"


class AIServiceError(Exception):
    """Raised when the local AI service fails."""
    pass


# ==========================================
# GENERATE LOCAL AI RESPONSE
# ==========================================

def generate_response(prompt: str) -> str:
    """Generate a response using the local Ollama model."""

    if not prompt or not prompt.strip():
        raise ValueError("Prompt cannot be empty.")

    payload = {
        "model": OLLAMA_MODEL,
        "messages": [
            {
                "role": "user",
                "content": prompt.strip(),
            }
        ],
        "think": False,
        "stream": False,
    }

    try:
        response = requests.post(
            f"{OLLAMA_URL}/api/chat",
            json=payload,
            timeout=180,
        )

        response.raise_for_status()

        result = response.json()
        content = result.get("message", {}).get("content", "")

        if not content.strip():
            raise AIServiceError(
                "The AI model returned an empty response."
            )

        return content.strip()

    except requests.exceptions.ConnectionError as exc:
        raise AIServiceError(
            "Cannot connect to Ollama. Make sure it is running."
        ) from exc

    except requests.exceptions.Timeout as exc:
        raise AIServiceError(
            "The AI model took too long to respond."
        ) from exc

    except requests.exceptions.RequestException as exc:
        raise AIServiceError(
            f"Ollama request failed: {exc}"
        ) from exc


# ==========================================
# TRANSCRIPT CORRECTION
# ==========================================

def correct_transcript(
    transcript: str,
    language: str,
) -> str:
    """
    Refine a Whisper transcript using the local AI model.

    Preserve the original language, script, meaning and names.
    """

    if not transcript or not transcript.strip():
        raise ValueError("Transcript cannot be empty.")

    if not language or not language.strip():
        raise ValueError("Source language cannot be empty.")

    prompt = f"""
You are Parrot.ai, a private on-device transcription refinement assistant.

Your task is to carefully review a speech-to-text transcript.

SOURCE LANGUAGE CODE:
{language}

RAW WHISPER TRANSCRIPT:
{transcript}

INSTRUCTIONS:

1. Keep the output in the same language and writing script as the source.
2. Correct clear spelling, grammar and obvious speech-recognition mistakes.
3. Preserve the speaker's original meaning and intention.
4. Preserve names, numbers, technical terms and important details.
5. Preserve natural code-switching between languages.
6. Do not translate the transcript.
7. Do not invent words or information that cannot reasonably be inferred.
8. If a word is uncertain, prefer the original wording over guessing.
9. Do not summarize or shorten the transcript.
10. Return only the refined transcript.

REFINED TRANSCRIPT:
"""

    return generate_response(prompt)


# ==========================================
# ENGLISH TRANSLATION
# ==========================================

def translate_transcript(
    transcript: str,
    source_language: str,
) -> str:
    """Translate a refined transcript into English locally."""

    if not transcript or not transcript.strip():
        raise ValueError("Transcript cannot be empty.")

    prompt = f"""
You are Parrot.ai, a private on-device translation assistant.

Translate the following refined transcript into natural, accurate English.

SOURCE LANGUAGE CODE:
{source_language}

REFINED SOURCE TRANSCRIPT:
{transcript}

INSTRUCTIONS:

1. Preserve the exact meaning and intention.
2. Do not summarize or omit information.
3. Preserve names, numbers, dates and technical terms.
4. Translate naturally without adding new information.
5. Preserve the speaker's tone where possible.
6. If a phrase is ambiguous, do not invent its meaning.
7. Return only the English translation.

ENGLISH TRANSLATION:
"""

    return generate_response(prompt)


# ==========================================
# SUMMARIZATION
# ==========================================

def summarize_text(text: str) -> str:
    """Summarize supplied text using the local AI model."""

    if not text or not text.strip():
        raise ValueError("Text to summarize cannot be empty.")

    prompt = f"""
You are Parrot.ai, a private on-device AI assistant.

Summarize the following text accurately.

Requirements:
- Preserve important information.
- Do not invent facts.
- Use concise bullet points.
- Return only the final summary.
- Do not reveal internal reasoning.

TEXT:
{text}
"""

    return generate_response(prompt)


# ==========================================
# STRUCTURED DOCUMENTATION
# ==========================================

def generate_structured_document(text: str) -> dict:
    """Generate structured documentation using the local AI model."""

    if not text or not text.strip():
        raise ValueError("Text cannot be empty.")

    prompt = f"""
You are Parrot.ai, a private on-device AI assistant.

Analyze the supplied text and return structured documentation.

Return ONLY valid JSON using exactly this structure:

{{
    "title": "Short descriptive title",
    "summary": "Brief summary",
    "key_points": [],
    "important_information": [],
    "action_items": [
        {{
            "task": "Task description",
            "assigned_to": "Not specified",
            "deadline": "Not specified"
        }}
    ]
}}

Rules:
- Use only information found in the supplied text.
- Never invent names, dates, deadlines, or tasks.
- If no action items exist, return an empty array.
- If information is missing, use "Not specified".
- Keep the summary concise.
- Return valid JSON only.
- Do not include Markdown code fences or reasoning.

SOURCE TEXT:
{text}
"""

    response = generate_response(prompt)

    try:
        result = json.loads(response)

        required_fields = [
            "title",
            "summary",
            "key_points",
            "important_information",
            "action_items",
        ]

        if not isinstance(result, dict):
            raise ValueError("Expected a JSON object.")

        if not all(field in result for field in required_fields):
            raise ValueError("Required documentation fields are missing.")

        if not all(
            isinstance(result[field], list)
            for field in [
                "key_points",
                "important_information",
                "action_items",
            ]
        ):
            raise ValueError("Invalid documentation field types.")

        return result

    except (json.JSONDecodeError, ValueError) as exc:
        raise AIServiceError(
            f"Could not generate valid structured documentation: {exc}"
        ) from exc
