from fastapi import APIRouter

router = APIRouter()


@router.get("/health")
def health_check():
    """Health check endpoint to verify backend is running."""
    return {"status": "ok", "service": "flight-telemetry-backend"}
