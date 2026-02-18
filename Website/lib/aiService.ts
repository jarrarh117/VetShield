/**
 * AI Service - Connects to VetShield 3-Model Backend API
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

// Helper function for retrying failed requests
async function fetchWithRetry(url: string, options: RequestInit, retries = MAX_RETRIES): Promise<Response> {
  try {
    const response = await fetch(url, options);
    
    // If rate limited (429), throw error immediately without retry
    if (response.status === 429) {
      throw new Error('Rate limit exceeded. Please wait a moment before trying again.');
    }
    
    return response;
  } catch (error) {
    if (retries > 0 && error instanceof TypeError) {
      // Network error - retry
      console.log(`Retrying request... (${MAX_RETRIES - retries + 1}/${MAX_RETRIES})`);
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
      return fetchWithRetry(url, options, retries - 1);
    }
    throw error;
  }
}

export interface DiagnosisRequest {
  symptoms: string;
  breed: string;
  age: number;
  species?: string;
  symptom_duration?: number;
  severity_score?: number;
  weight?: number;
  previous_diagnosis_count?: number;
  vaccination_status?: string;
  on_medication?: boolean;
  environment?: string;
  recent_diet_change?: boolean;
  activity_level?: string;
}

export interface DiagnosisResponse {
  emergency: 'Dangerous' | 'Safe';
  emergencyConfidence: number;
  diagnosis: string;
  diagnosisConfidence: number;
  extractedSymptoms: string[];
  breedWarning: string;
  breedAdvice: string;
  urgency: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  recommendation: string;
  processingTime: number;
  modelVersion: string;
}

/**
 * Check if API server is healthy
 */
export async function checkAPIHealth(): Promise<boolean> {
  try {
    const response = await fetchWithRetry(`${API_BASE_URL}/health`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    }, 1); // Only 1 retry for health check
    
    if (!response.ok) {
      return false;
    }
    
    const data = await response.json();
    return data.status === 'healthy' && data.models_loaded === true;
  } catch (error) {
    console.error('API health check failed:', error);
    return false;
  }
}

/**
 * Get AI diagnosis from 3-model pipeline
 */
export async function getDiagnosis(request: DiagnosisRequest): Promise<DiagnosisResponse> {
  try {
    const response = await fetchWithRetry(`${API_BASE_URL}/api/diagnose`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        symptoms: request.symptoms,
        breed: request.breed,
        age: request.age,
        species: request.species || 'cat',
        symptom_duration: request.symptom_duration || 1,
        severity_score: request.severity_score || 5,
        weight: request.weight,
        previous_diagnosis_count: request.previous_diagnosis_count || 0,
        vaccination_status: request.vaccination_status || 'unknown',
        on_medication: request.on_medication || false,
        environment: request.environment || 'indoor',
        recent_diet_change: request.recent_diet_change || false,
        activity_level: request.activity_level || 'normal',
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `API request failed: ${response.status}`);
    }

    const data: DiagnosisResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Diagnosis request failed:', error);
    throw error;
  }
}

/**
 * Get list of supported breeds
 */
export async function getSupportedBreeds(): Promise<string[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/breeds`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch breeds');
    }
    
    const data = await response.json();
    return data.breeds;
  } catch (error) {
    console.error('Failed to fetch breeds:', error);
    // Return default breeds as fallback
    return [
      'Persian', 'Siamese', 'Maine Coon', 'British Shorthair',
      'Labrador', 'German Shepherd', 'Golden Retriever', 'Bulldog',
      'Beagle', 'Poodle', 'Other'
    ];
  }
}

/**
 * Get list of possible diagnoses
 */
export async function getPossibleDiagnoses(): Promise<string[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/diagnoses`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch diagnoses');
    }
    
    const data = await response.json();
    return data.diagnoses;
  } catch (error) {
    console.error('Failed to fetch diagnoses:', error);
    return [];
  }
}
