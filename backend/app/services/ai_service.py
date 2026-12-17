
import requests


OLLAMA_URL = "http://127.0.0.1:11434"
OLLAMA_MODEL = "gemma4:latest"


class AIServiceError(Exception):
    """Raised when the local AI service fails."""
    pass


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


import json


def generate_structured_document(text: str) -> dict:
    """
    Convert supplied text into structured documentation
    using the local AI model.
    """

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
