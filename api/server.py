"""
FastAPI Server for VetShield Model Inference
Provides REST API endpoint for the React frontend
"""

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional
import uvicorn
from model_inference import get_predictor
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from functools import lru_cache
import hashlib
import json
import logging
from datetime import datetime

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('vetshield_api.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# Initialize rate limiter
limiter = Limiter(key_func=get_remote_address)

# Initialize FastAPI app
app = FastAPI(
    title="VetShield AI API",
    description="3-Model Veterinary Triage System",
    version="1.0.0"
)

# Add rate limit handler
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Configure CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",  # Main dev server
        "http://localhost:5173",  # Vite dev server
        "http://localhost:3001",  # Alternative port
        "http://localhost:4173",  # Vite preview
        "http://127.0.0.1:3000",  # Localhost alternative
        "http://127.0.0.1:5173",  # Localhost alternative
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request model
class DiagnosisRequest(BaseModel):
    symptoms: str = Field(..., description="Description of pet's symptoms", min_length=10, max_length=2000)
    breed: str = Field(..., description="Pet's breed", min_length=2, max_length=50)
    age: float = Field(..., ge=0, le=30, description="Pet's age in years (can be decimal)")
    species: str = Field(default="cat", description="Pet's species (cat/dog)", pattern="^(cat|dog)$")
    
    # Enhanced features for better triage (28 features total)
    symptom_duration: Optional[int] = Field(default=1, ge=0, le=365, description="How many days symptoms have been present")
    severity_score: Optional[int] = Field(default=5, ge=1, le=10, description="User-rated severity (1=mild, 10=severe)")
    weight: Optional[float] = Field(default=None, ge=0.1, le=100, description="Pet's weight in kg (optional)")
    previous_diagnosis_count: Optional[int] = Field(default=0, ge=0, description="Number of previous diagnoses (chronic indicator)")
    
    # Medical history features
    vaccination_status: Optional[str] = Field(default="unknown", description="Vaccination status (up-to-date/overdue/unknown/never)", pattern="^(up-to-date|overdue|unknown|never)$")
    on_medication: Optional[bool] = Field(default=False, description="Currently on medication")
    
    # Environmental features
    environment: Optional[str] = Field(default="indoor", description="Living environment (indoor/outdoor/both)", pattern="^(indoor|outdoor|both)$")
    recent_diet_change: Optional[bool] = Field(default=False, description="Recent change in diet")
    activity_level: Optional[str] = Field(default="normal", description="Activity level (very-low/low/normal/high/very-high)", pattern="^(very-low|low|normal|high|very-high)$")

# Response model
class DiagnosisResponse(BaseModel):
    emergency: str
    emergencyConfidence: float
    diagnosis: str
    diagnosisConfidence: float
    extractedSymptoms: list[str]
    breedWarning: str
    breedAdvice: str
    urgency: str
    recommendation: str
    processingTime: int
    modelVersion: str

@app.on_event("startup")
async def startup_event():
    """Load models on startup"""
    print("🚀 Starting VetShield API Server...")
    try:
        get_predictor()
        print("✅ Models loaded successfully!")
    except Exception as e:
        print(f"❌ Error loading models: {e}")
        raise

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "status": "online",
        "service": "VetShield AI API",
        "version": "1.0.0",
        "models": {
            "model1": "PetBERT Translator",
            "model2": "XGBoost Triage",
            "model3": "DistilBERT Brain"
        }
    }

@app.get("/health")
async def health_check():
    """Detailed health check"""
    try:
        predictor = get_predictor()
        return {
            "status": "healthy",
            "models_loaded": True,
            "model1": "PetBERT Translator - Ready",
            "model2": "XGBoost Triage - Ready",
            "model3": "DistilBERT Brain - Ready",
            "logic_layer": "Breed Knowledge - Ready"
        }
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Service unhealthy: {str(e)}")

@app.post("/api/diagnose", response_model=DiagnosisResponse)
@limiter.limit("10/minute")  # Max 10 diagnoses per minute per IP
async def diagnose(request: Request, diagnosis_request: DiagnosisRequest):
    """
    Main diagnosis endpoint
    
    Runs the complete 3-model pipeline:
    1. Model 1: Extract symptoms from text
    2. Model 2: Classify emergency level
    3. Model 3: Diagnose specific illness
    4. Logic Layer: Add breed-specific advice
    
    Note: ML inference is CPU-bound, so we run it in a thread pool
    to avoid blocking the event loop
    """
    try:
        # Create cache key from request
        cache_key = hashlib.md5(
            json.dumps({
                "symptoms": diagnosis_request.symptoms.lower().strip(),
                "breed": diagnosis_request.breed.lower(),
                "age": round(diagnosis_request.age, 2),
                "species": diagnosis_request.species
            }, sort_keys=True).encode()
        ).hexdigest()
        
        logger.info(f"Diagnosis request received - Species: {diagnosis_request.species}, Breed: {diagnosis_request.breed}, Age: {diagnosis_request.age}")
        
        # Get predictor instance
        predictor = get_predictor()
        
        # Run CPU-bound inference in thread pool (best practice for FastAPI)
        import asyncio
        from concurrent.futures import ThreadPoolExecutor
        
        loop = asyncio.get_event_loop()
        with ThreadPoolExecutor() as pool:
            result = await loop.run_in_executor(
                pool,
                predictor.predict,
                diagnosis_request.symptoms,
                diagnosis_request.breed,
                diagnosis_request.age,
                diagnosis_request.species,
                diagnosis_request.symptom_duration,
                diagnosis_request.severity_score,
                diagnosis_request.weight,
                diagnosis_request.previous_diagnosis_count,
                diagnosis_request.vaccination_status,
                diagnosis_request.on_medication,
                diagnosis_request.environment,
                diagnosis_request.recent_diet_change,
                diagnosis_request.activity_level
            )
        
        logger.info(f"Diagnosis completed - Emergency: {result['emergency']}, Diagnosis: {result['diagnosis']}, Time: {result['processingTime']}ms")
        return result
        
    except Exception as e:
        logger.error(f"Prediction error: {str(e)}", exc_info=True)
        print(f"❌ Prediction error: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(e)}"
        )

@app.get("/api/breeds")
async def get_breeds():
    """Get list of supported breeds"""
    predictor = get_predictor()
    breeds = list(predictor.breed_knowledge.keys())
    breeds.remove("default")  # Remove default entry
    return {"breeds": sorted(breeds)}

@app.get("/api/diagnoses")
async def get_diagnoses():
    """Get list of possible diagnoses"""
    predictor = get_predictor()
    return {"diagnoses": predictor.model3_metadata["classes"]}

if __name__ == "__main__":
    # Run server
    uvicorn.run(
        "server:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
