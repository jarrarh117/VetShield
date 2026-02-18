/**
 * Gemini AI Service - Validates symptom descriptions using hybrid approach
 * Combines rule-based validation with AI validation for maximum accuracy
 */

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent';

export interface SymptomValidationResult {
  isValid: boolean;
  reason?: string;
  suggestions?: string;
}

// Medical symptom keywords that should be present
const VALID_SYMPTOM_KEYWORDS = [
  // Digestive symptoms
  'vomit', 'vomiting', 'diarrhea', 'constipation', 'nausea', 'bloat', 'regurgitat',
  // Behavioral/energy symptoms
  'letharg', 'weak', 'tired', 'fatigue', 'depressed', 'anxious', 'aggressive', 'hiding',
  // Eating/drinking symptoms
  'not eating', 'loss of appetite', 'refusing food', 'not drinking', 'excessive thirst', 'polydipsia',
  // Respiratory symptoms
  'cough', 'sneez', 'wheez', 'breathing', 'respiratory', 'panting', 'gasp',
  // Pain/discomfort symptoms
  'pain', 'limp', 'swelling', 'swell', 'lump', 'mass', 'injury', 'wound', 'bleeding', 'blood',
  // Skin/coat symptoms
  'scratch', 'itch', 'rash', 'bald', 'hair loss', 'lesion', 'sore', 'scab',
  // Urinary symptoms
  'urinat', 'pee', 'bladder', 'kidney', 'incontinence',
  // Neurological symptoms
  'seizure', 'tremor', 'shaking', 'paralysis', 'disoriented', 'confusion',
  // Eye/ear symptoms
  'discharge', 'cloudy', 'red eye', 'ear infection', 'head shaking',
  // General symptoms
  'fever', 'temperature', 'dehydrat', 'weight loss', 'pale', 'jaundice', 'collapse'
];

// Healthy behavior keywords that indicate NOT a symptom
const HEALTHY_KEYWORDS = [
  'playing', 'play', 'running', 'run', 'joking', 'joke', 'happy', 'active', 
  'energetic', 'normal', 'fine', 'healthy', 'eating well', 'drinking well',
  'jumping', 'jump', 'excited', 'playful', 'wagging', 'purring normally'
];

/**
 * Rule-based pre-validation (fast, deterministic)
 */
function preValidateSymptoms(description: string): SymptomValidationResult {
  const text = description.toLowerCase().trim();
  
  // Check 1: Must contain at least one valid symptom keyword
  const hasValidSymptom = VALID_SYMPTOM_KEYWORDS.some(keyword => 
    text.includes(keyword.toLowerCase())
  );
  
  if (!hasValidSymptom) {
    return {
      isValid: false,
      reason: 'No medical symptoms detected in your description',
      suggestions: 'Please describe specific health problems like vomiting, lethargy, loss of appetite, coughing, limping, or other concerning symptoms'
    };
  }
  
  // Check 2: Reject if ONLY healthy behavior is described
  const hasHealthyKeywords = HEALTHY_KEYWORDS.some(keyword => 
    text.includes(keyword.toLowerCase())
  );
  
  // If healthy keywords found, check if there are also symptom keywords
  // If ONLY healthy keywords (no symptoms), reject
  if (hasHealthyKeywords && !hasValidSymptom) {
    return {
      isValid: false,
      reason: 'Your description mentions healthy behavior, not medical symptoms',
      suggestions: 'Please describe health problems or concerns, not normal healthy activities'
    };
  }
  
  // Check 3: Reject if description is too short after passing keyword check
  if (text.length < 15) {
    return {
      isValid: false,
      reason: 'Description is too brief',
      suggestions: 'Please provide more details about the symptoms you\'re observing'
    };
  }
  
  // Passed pre-validation
  return { isValid: true };
}

/**
 * Validate if the user has entered proper veterinary symptoms
 * Uses hybrid approach: rule-based + AI validation
 */
export async function validateSymptoms(description: string): Promise<SymptomValidationResult> {
  console.log('🔍 Starting hybrid symptom validation...');
  console.log('Description:', description);
  
  // LAYER 1: Rule-based pre-validation (fast, deterministic)
  const preValidation = preValidateSymptoms(description);
  if (!preValidation.isValid) {
    console.log('❌ Failed pre-validation:', preValidation.reason);
    return preValidation;
  }
  
  console.log('✅ Passed pre-validation, proceeding to AI validation...');
  
  // LAYER 2: AI validation (contextual understanding)
  if (!GEMINI_API_KEY) {
    console.warn('⚠️ Gemini API key not found! Skipping AI validation. Add VITE_GEMINI_API_KEY to .env.local');
    // Fail-closed: reject if AI validation unavailable
    return { 
      isValid: false,
      reason: 'AI validation service unavailable',
      suggestions: 'Please contact support or try again later'
    };
  }

  try {
    const prompt = `You are a strict veterinary symptom validator. Your job is to determine if the text describes ACTUAL MEDICAL SYMPTOMS requiring veterinary attention.

Text to analyze: "${description}"

STRICT VALIDATION RULES:
1. ACCEPT ONLY if the text describes:
   - Physical illness signs (vomiting, diarrhea, coughing, limping, bleeding, wounds)
   - Behavioral changes indicating illness (lethargy, hiding, aggression, confusion)
   - Eating/drinking problems (loss of appetite, refusing food, excessive thirst)
   - Pain indicators (whining, crying, sensitivity to touch)
   - Visible abnormalities (swelling, lumps, discharge, rashes)

2. REJECT if the text describes:
   - Normal healthy behavior (playing, running, jumping, being active, happy)
   - Vague statements without specific symptoms
   - Nonsense, random words, or jokes
   - Questions without symptom descriptions
   - Mixed messages (e.g., "playing but also vomiting" - focus on whether real symptoms exist)

3. CRITICAL: Even if healthy words appear, ACCEPT if genuine symptoms are also present
   Example: "my cat is usually playful but now vomiting" → ACCEPT (vomiting is a symptom)
   Example: "my cat is running and playing and joking" → REJECT (no symptoms, only healthy behavior)

Respond ONLY with valid JSON (no markdown):
{
  "isValid": true/false,
  "confidence": 0.0-1.0,
  "reason": "brief explanation",
  "suggestions": "helpful tip if invalid"
}

Be strict. When in doubt, reject.`;

    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.1, // Low temperature for consistent, strict validation
          maxOutputTokens: 250,
        }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Gemini API error:', response.status, errorText);
      // Fail-closed: reject if API fails
      return { 
        isValid: false,
        reason: 'AI validation service error',
        suggestions: 'Please try again or contact support if the issue persists'
      };
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    console.log('📝 Gemini raw response:', text);
    
    if (!text) {
      console.error('❌ No text in Gemini response');
      // Fail-closed
      return { 
        isValid: false,
        reason: 'AI validation failed to process',
        suggestions: 'Please try again'
      };
    }

    // Extract JSON from response (Gemini might wrap it in markdown)
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('❌ No JSON found in response');
      // Fail-closed
      return { 
        isValid: false,
        reason: 'AI validation error',
        suggestions: 'Please try again'
      };
    }

    const result = JSON.parse(jsonMatch[0]);
    
    console.log('✅ Gemini validation result:', result);
    
    // LAYER 3: Confidence threshold check
    // Only accept if AI is confident (>= 0.7) that symptoms are valid
    const confidence = result.confidence || 0;
    const isHighConfidence = confidence >= 0.7;
    
    if (result.isValid === true && !isHighConfidence) {
      console.warn('⚠️ Low confidence validation, rejecting for safety');
      return {
        isValid: false,
        reason: 'Unable to clearly identify valid symptoms',
        suggestions: 'Please provide more specific symptom details'
      };
    }
    
    return {
      isValid: result.isValid === true && isHighConfidence,
      reason: result.reason,
      suggestions: result.suggestions
    };

  } catch (error) {
    console.error('❌ Symptom validation error:', error);
    // Fail-closed: reject if validation fails
    return { 
      isValid: false,
      reason: 'Validation service temporarily unavailable',
      suggestions: 'Please try again in a moment'
    };
  }
}
