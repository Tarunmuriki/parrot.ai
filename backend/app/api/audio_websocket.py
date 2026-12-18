
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, WebSocket, WebSocketDisconnect


router = APIRouter()

PROJECT_ROOT = Path(__file__).resolve().parents[3]
AUDIO_DIRECTORY = PROJECT_ROOT / "storage" / "audio"

AUDIO_DIRECTORY.mkdir(parents=True, exist_ok=True)


@router.websocket("/ws/audio/{session_id}")
async def receive_audio(websocket: WebSocket, session_id: str):
    await websocket.accept()

    try:
        # Validate the session ID.
        try:
            UUID(session_id)
        except ValueError:
            await websocket.send_json({
                "status": "error",
                "message": "Invalid recording session ID."
            })
            await websocket.close(code=1008)
            return

        # Receive recording metadata.
        metadata = await websocket.receive_json()

        if metadata.get("type") != "start":
            await websocket.send_json({
                "status": "error",
                "message": "Recording metadata is missing."
            })
            await websocket.close(code=1008)
            return

        mime_type = metadata.get("mime_type", "")

        # Select the correct file extension.
        if "mp4" in mime_type:
            extension = ".mp4"
        elif "webm" in mime_type:
            extension = ".webm"
        else:
            await websocket.send_json({
                "status": "error",
                "message": "Unsupported audio format."
            })
            await websocket.close(code=1008)
            return

        audio_path = AUDIO_DIRECTORY / f"{session_id}{extension}"
        total_bytes = 0

        await websocket.send_json({
            "status": "recording",
            "message": "Audio receiver connected."
        })

        # Receive audio chunks until the phone sends stop.
        with audio_path.open("wb") as audio_file:

            while True:
                message = await websocket.receive()

                if message["type"] == "websocket.disconnect":
                    break

                if message.get("bytes") is not None:
                    chunk = message["bytes"]
                    audio_file.write(chunk)
                    total_bytes += len(chunk)

                elif message.get("text") is not None:
                    import json

                    control = json.loads(message["text"])

                    if control.get("type") == "stop":
                        break

        if total_bytes == 0:
            audio_path.unlink(missing_ok=True)

            await websocket.send_json({
                "status": "error",
                "message": "No audio data was received."
            })
            await websocket.close()
            return

        await websocket.send_json({
            "status": "saved",
            "session_id": session_id,
            "file": audio_path.name,
            "bytes_received": total_bytes,
            "message": "Audio saved successfully."
        })

        await websocket.close()

    except WebSocketDisconnect:
        print(f"Recording connection disconnected: {session_id}")

    except Exception as error:
        print(f"Audio receiver error: {error}")

        try:
            await websocket.send_json({
                "status": "error",
                "message": "Unable to receive audio."
            })
            await websocket.close(code=1011)
        except Exception:
            pass
