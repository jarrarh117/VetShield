import React, { useState, useEffect } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { createDiagnosis } from '../lib/firestore';
import { getDiagnosis, checkAPIHealth } from '../lib/aiService';
import { validateSymptoms } from '../lib/geminiService';
import { 
  Stethoscope, 
  Send, 
  Loader2, 
  AlertTriangle, 
  CheckCircle2,
  Info,
  ArrowLeft,
  Sparkles,
  Brain,
  Shield,
  PawPrint,
  AlertCircle,
  Wifi,
  WifiOff,
  Clock
} from 'lucide-react';

interface DiagnosisProps {
  onBack: () => void;
  user: FirebaseUser;
}

const Diagnosis: React.FC<DiagnosisProps> = ({ onBack, user }) => {
  const [symptoms, setSymptoms] = useState('');
  const [breed, setBreed] = useState('');
  const [ageYears, setAgeYears] = useState('');
  const [ageMonths, setAgeMonths] = useState('');
  const [ageDays, setAgeDays] = useState('');
  const [species, setSpecies] = useState<'cat' | 'dog'>('cat');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isValidatingSymptoms, setIsValidatingSymptoms] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [apiStatus, setApiStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [unsupportedAnimal, setUnsupportedAnimal] = useState<string | null>(null);
  
  // Enhanced features for better triage
  const [symptomDuration, setSymptomDuration] = useState('1');
  const [severityScore, setSeverityScore] = useState(5);
  const [weight, setWeight] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  // Medical history features
  const [vaccinationStatus, setVaccinationStatus] = useState('unknown');
  const [onMedication, setOnMedication] = useState(false);
  
  // Environmental features
  const [environment, setEnvironment] = useState('indoor');
  const [recentDietChange, setRecentDietChange] = useState(false);
  const [activityLevel, setActivityLevel] = useState('normal');
  
  // Breed lists by species
  const catBreeds = ['Persian', 'Siamese', 'Maine Coon', 'British Shorthair', 'Ragdoll', 'Bengal', 'Sphynx', 'Scottish Fold', 'Other'];
  const dogBreeds = ['Labrador', 'German Shepherd', 'Golden Retriever', 'Bulldog', 'Beagle', 'Poodle', 'Rottweiler', 'Yorkshire Terrier', 'Boxer', 'Dachshund', 'Other'];
  
  const [breeds, setBreeds] = useState<string[]>(catBreeds);

  // Calculate total age in years (decimal)
  const calculateAgeInYears = (): number => {
    const years = parseInt(ageYears) || 0;
    const months = parseInt(ageMonths) || 0;
    const days = parseInt(ageDays) || 0;
    
    return years + (months / 12) + (days / 365);
  };

  // Auto-detect species and unsupported animals from symptoms
  useEffect(() => {
    if (!symptoms.trim()) {
      setUnsupportedAnimal(null);
      return;
    }

    const text = symptoms.toLowerCase();
    
    // Check for unsupported animals first
    const unsupportedAnimals = [
      'buffalo', 'cow', 'bull', 'horse', 'goat', 'sheep', 'pig', 
      'chicken', 'duck', 'bird', 'rabbit', 'hamster', 'guinea pig',
      'ferret', 'snake', 'lizard', 'turtle', 'fish'
    ];
    
    for (const animal of unsupportedAnimals) {
      if (text.includes(animal)) {
        setUnsupportedAnimal(animal);
        return;
      }
    }
    
    setUnsupportedAnimal(null);
    
    // Auto-detect cat or dog
    const catKeywords = ['cat', 'kitten', 'feline', 'kitty', 'meow'];
    const dogKeywords = ['dog', 'puppy', 'canine', 'pup', 'bark', 'woof'];
    
    const hasCat = catKeywords.some(keyword => text.includes(keyword));
    const hasDog = dogKeywords.some(keyword => text.includes(keyword));
    
    // Only auto-switch if one is clearly mentioned and not both
    if (hasCat && !hasDog && species !== 'cat') {
      setSpecies('cat');
      setBreeds(catBreeds);
      setBreed(''); // Reset breed selection
    } else if (hasDog && !hasCat && species !== 'dog') {
      setSpecies('dog');
      setBreeds(dogBreeds);
      setBreed(''); // Reset breed selection
    }
  }, [symptoms]);

  // Update breeds when species changes manually
  useEffect(() => {
    setBreeds(species === 'cat' ? catBreeds : dogBreeds);
    setBreed(''); // Reset breed when species changes
  }, [species]);

  // Check API health on mount
  useEffect(() => {
    const checkAPI = async () => {
      const isHealthy = await checkAPIHealth();
      setApiStatus(isHealthy ? 'online' : 'offline');
    };
    
    checkAPI();
    // Recheck every 30 seconds
    const interval = setInterval(checkAPI, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!symptoms.trim()) {
      setError('Please describe the symptoms');
      return;
    }
    
    if (symptoms.trim().length < 10) {
      setError('Please provide a more detailed description of symptoms (at least 10 characters)');
      return;
    }
    
    // Check for meaningful content (at least 3 words)
    const wordCount = symptoms.trim().split(/\s+/).filter(word => word.length > 0).length;
    if (wordCount < 3) {
      setError('Please describe the symptoms in detail (at least 3 words)');
      return;
    }
    
    // Check if it contains at least some letters (not just numbers or symbols)
    const hasLetters = /[a-zA-Z]{3,}/.test(symptoms);
    if (!hasLetters) {
      setError('Please provide a valid symptom description with actual words');
      return;
    }
    
    // Validate symptoms using Gemini AI
    setIsValidatingSymptoms(true);
    setError(null);
    
    try {
      const validation = await validateSymptoms(symptoms);
      
      if (!validation.isValid) {
        setError(validation.reason || 'Please provide a valid symptom description');
        if (validation.suggestions) {
          setError(`${validation.reason}\n\n💡 ${validation.suggestions}`);
        }
        setIsValidatingSymptoms(false);
        return;
      }
    } catch (err) {
      console.error('Symptom validation error:', err);
      // Continue even if validation fails
    } finally {
      setIsValidatingSymptoms(false);
    }
    
    if (!breed) {
      setError('Please select a breed');
      return;
    }
    
    // Calculate total age
    const ageInYears = calculateAgeInYears();
    
    if (ageInYears === 0) {
      setError('Please enter a valid age (at least 1 day)');
      return;
    }
    
    if (ageInYears > 30) {
      setError('Age cannot exceed 30 years');
      return;
    }

    // Validate individual fields
    const years = parseInt(ageYears) || 0;
    const months = parseInt(ageMonths) || 0;
    const days = parseInt(ageDays) || 0;
    
    if (months > 11) {
      setError('Months must be between 0-11');
      return;
    }
    
    if (days > 364) {
      setError('Days must be between 0-364');
      return;
    }

    // Check API status
    if (apiStatus === 'offline') {
      setError('AI service is offline. Please make sure the API server is running.');
      return;
    }

    setIsAnalyzing(true);
    setResult(null);
    setError(null);

    const startTime = Date.now();

    try {
      // Call real AI API with enhanced features
      const aiResult = await getDiagnosis({
        symptoms,
        breed,
        age: parseFloat(ageInYears.toFixed(2)),
        species,
        symptom_duration: parseInt(symptomDuration),
        severity_score: severityScore,
        weight: weight ? parseFloat(weight) : undefined,
        previous_diagnosis_count: 0,
        vaccination_status: vaccinationStatus,
        on_medication: onMedication,
        environment: environment,
        recent_diet_change: recentDietChange,
        activity_level: activityLevel
      });

      const processingTime = Date.now() - startTime;

      // Save to Firestore
      const savedDiagnosis = await createDiagnosis(user.uid, {
        symptoms,
        breed,
        age: parseFloat(ageInYears.toFixed(2)),
        species,
        emergency: aiResult.emergency,
        emergencyConfidence: aiResult.emergencyConfidence,
        diagnosis: aiResult.diagnosis,
        diagnosisConfidence: aiResult.diagnosisConfidence,
        extractedSymptoms: aiResult.extractedSymptoms,
        breedWarning: aiResult.breedWarning,
        recommendation: aiResult.recommendation,
        modelVersion: aiResult.modelVersion,
        processingTime: aiResult.processingTime
      });

      setResult({ 
        ...aiResult, 
        diagnosisId: savedDiagnosis.diagnosisId,
        breedAdvice: aiResult.breedAdvice,
        urgency: aiResult.urgency
      });
      
    } catch (err: any) {
      console.error('Error analyzing symptoms:', err);
      
      // Provide helpful error messages
      if (err.message?.includes('Failed to fetch') || err.message?.includes('NetworkError')) {
        setError('Cannot connect to AI service. Please ensure the API server is running on http://localhost:8000');
      } else {
        setError(err.message || 'Failed to analyze symptoms. Please try again.');
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={onBack}
          className="p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all group"
        >
          <ArrowLeft className="h-5 w-5 text-slate-400 group-hover:text-white group-hover:-translate-x-1 transition-all" />
        </button>
        <div className="flex-1">
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-violet-600 to-indigo-600 rounded-xl">
              <Stethoscope className="h-6 w-6 text-white" />
            </div>
            AI Diagnosis
          </h1>
          <p className="text-slate-400 text-sm font-medium mt-1">
            Powered by 3-model veterinary triage system
          </p>
        </div>
        
        {/* API Status Indicator */}
        <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${
          apiStatus === 'online' 
            ? 'bg-emerald-500/10 border-emerald-500/30' 
            : apiStatus === 'offline'
            ? 'bg-red-500/10 border-red-500/30'
            : 'bg-slate-500/10 border-slate-500/30'
        }`}>
          {apiStatus === 'online' ? (
            <>
              <Wifi className="h-4 w-4 text-emerald-400" />
              <span className="text-emerald-300 text-xs font-semibold">AI Online</span>
            </>
          ) : apiStatus === 'offline' ? (
            <>
              <WifiOff className="h-4 w-4 text-red-400" />
              <span className="text-red-300 text-xs font-semibold">AI Offline</span>
            </>
          ) : (
            <>
              <Loader2 className="h-4 w-4 text-slate-400 animate-spin" />
              <span className="text-slate-300 text-xs font-semibold">Checking...</span>
            </>
          )}
        </div>
      </div>

      {/* Info Banner */}
      <div className="rounded-2xl bg-blue-500/10 border border-blue-500/20 p-4 backdrop-blur-sm">
        <div className="flex gap-3">
          <Info className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-blue-300 text-sm font-semibold mb-1">How it works</p>
            <p className="text-blue-200/70 text-xs leading-relaxed">
              Our AI analyzes symptoms using PetBERT, classifies emergency level with XGBoost, 
              and identifies specific conditions with DistilBERT. Results in under 2 seconds.
            </p>
          </div>
        </div>
      </div>

      {/* Unsupported Animal Warning */}
      {unsupportedAnimal && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 backdrop-blur-sm animate-fade-in">
          <div className="flex gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-amber-300 text-sm font-semibold mb-1">Unsupported Animal Detected</p>
              <p className="text-amber-200/70 text-xs leading-relaxed">
                We detected "{unsupportedAnimal}" in your description. VetShield currently only supports cats and dogs. 
                Please consult a veterinarian specializing in {unsupportedAnimal}s for accurate diagnosis.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="rounded-2xl bg-red-500/10 border border-red-500/20 p-4 backdrop-blur-sm animate-fade-in">
          <div className="flex gap-3">
            <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-red-300 text-sm font-semibold mb-1">Error</p>
              <p className="text-red-200/70 text-xs">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Input Form */}
      <form onSubmit={handleAnalyze} className="space-y-6">
        <div className="rounded-2xl bg-white/5 border border-white/10 p-6 backdrop-blur-sm space-y-6">
          {/* Symptoms Input */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="h-3 w-3" />
              Describe Symptoms
              {(symptoms.toLowerCase().includes('cat') || symptoms.toLowerCase().includes('dog')) && (
                <span className="ml-auto text-[10px] font-semibold px-2 py-1 rounded-full bg-violet-500/20 text-violet-300 flex items-center gap-1">
                  <Sparkles className="h-2.5 w-2.5" />
                  Auto-detected
                </span>
              )}
            </label>
            <textarea
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              required
              minLength={10}
              rows={5}
              placeholder="Example: My cat has been vomiting after meals and seems lethargic. She's not eating as much as usual and has been hiding more than normal. This started 2 days ago..."
              className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-4 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all placeholder-slate-600 resize-none"
            />
            <p className="text-[10px] text-slate-500 flex items-center gap-1">
              <Info className="h-3 w-3" />
              Tip: Provide detailed symptoms (minimum 10 characters). Mention "cat" or "dog" to auto-select species.
            </p>
          </div>

          {/* Breed Selection */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2 animate-fade-in" style={{ animationDelay: '0.1s' }}>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <PawPrint className="h-3 w-3" />
                Species
              </label>
              <div className="relative group">
                <select
                  value={species}
                  onChange={(e) => setSpecies(e.target.value as 'cat' | 'dog')}
                  required
                  className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-4 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all hover:border-violet-500/30 appearance-none cursor-pointer"
                >
                  <option value="cat">🐱 Cat</option>
                  <option value="dog">🐶 Dog</option>
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                  <svg className="h-4 w-4 text-slate-400 group-hover:text-violet-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>
            
            <div className="space-y-2 animate-fade-in" style={{ animationDelay: '0.2s' }}>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <PawPrint className="h-3 w-3" />
                Breed
              </label>
              <div className="relative group">
                <select
                  value={breed}
                  onChange={(e) => setBreed(e.target.value)}
                  required
                  className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-4 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all hover:border-violet-500/30 appearance-none cursor-pointer"
                >
                  <option value="">Select breed</option>
                  {breeds.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                  <svg className="h-4 w-4 text-slate-400 group-hover:text-violet-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="space-y-2 animate-fade-in" style={{ animationDelay: '0.3s' }}>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <Clock className="h-3 w-3" />
                Age
              </label>
              <div className="grid grid-cols-3 gap-2">
                <div className="relative group">
                  <input
                    type="number"
                    value={ageYears}
                    onChange={(e) => setAgeYears(e.target.value)}
                    min="0"
                    max="30"
                    placeholder="0"
                    className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-4 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all placeholder-slate-600 hover:border-violet-500/30 text-center"
                  />
                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[10px] text-slate-500 font-semibold">Years</span>
                </div>
                <div className="relative group">
                  <input
                    type="number"
                    value={ageMonths}
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      if (val <= 11 || e.target.value === '') {
                        setAgeMonths(e.target.value);
                      }
                    }}
                    min="0"
                    max="11"
                    placeholder="0"
                    className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-4 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all placeholder-slate-600 hover:border-violet-500/30 text-center"
                  />
                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[10px] text-slate-500 font-semibold">Months</span>
                </div>
                <div className="relative group">
                  <input
                    type="number"
                    value={ageDays}
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      if (val <= 364 || e.target.value === '') {
                        setAgeDays(e.target.value);
                      }
                    }}
                    min="0"
                    max="364"
                    placeholder="0"
                    className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-4 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all placeholder-slate-600 hover:border-violet-500/30 text-center"
                  />
                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[10px] text-slate-500 font-semibold">Days</span>
                </div>
              </div>
              <p className="text-[10px] text-slate-500 flex items-center gap-1">
                <Info className="h-3 w-3" />
                {calculateAgeInYears() > 0 
                  ? `Total: ${calculateAgeInYears().toFixed(2)} years` 
                  : 'Enter at least one value (max 30 years total)'}
              </p>
            </div>
          </div>

          {/* Advanced Options Toggle */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-violet-400 hover:text-violet-300 text-sm font-semibold flex items-center gap-2 transition-colors"
            >
              <Sparkles className="h-4 w-4" />
              {showAdvanced ? 'Hide' : 'Show'} Advanced Options (Better Accuracy)
            </button>
            {showAdvanced && (
              <span className="text-xs text-slate-500">Optional but recommended</span>
            )}
          </div>

          {/* Advanced Options */}
          {showAdvanced && (
            <div className="space-y-4 p-6 rounded-xl bg-slate-900/50 border border-violet-500/20 animate-fade-in">
              <div className="flex items-center gap-2 mb-4">
                <Brain className="h-4 w-4 text-violet-400" />
                <h3 className="text-sm font-bold text-violet-300 uppercase tracking-wider">Enhanced Triage Features (28 Clinical Factors)</h3>
              </div>

              {/* Symptom Duration */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <Clock className="h-3 w-3" />
                  How long have symptoms been present?
                </label>
                <select
                  value={symptomDuration}
                  onChange={(e) => setSymptomDuration(e.target.value)}
                  className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all appearance-none cursor-pointer"
                >
                  <option value="1">Less than 1 day (Acute)</option>
                  <option value="2">1-2 days</option>
                  <option value="3">3-7 days (Subacute)</option>
                  <option value="14">1-2 weeks</option>
                  <option value="30">2-4 weeks</option>
                  <option value="60">1-2 months (Chronic)</option>
                  <option value="180">3-6 months</option>
                  <option value="365">More than 6 months</option>
                </select>
                <p className="text-[10px] text-slate-500">
                  Helps distinguish acute emergencies from chronic conditions
                </p>
              </div>

              {/* Severity Score */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <AlertTriangle className="h-3 w-3" />
                  How severe are the symptoms? (1=Mild, 10=Severe)
                </label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={severityScore}
                    onChange={(e) => setSeverityScore(parseInt(e.target.value))}
                    className="flex-1 h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-violet-500"
                    style={{
                      background: `linear-gradient(to right, 
                        ${severityScore <= 3 ? '#10b981' : severityScore <= 6 ? '#f59e0b' : '#ef4444'} 0%, 
                        ${severityScore <= 3 ? '#10b981' : severityScore <= 6 ? '#f59e0b' : '#ef4444'} ${(severityScore / 10) * 100}%, 
                        #1e293b ${(severityScore / 10) * 100}%, 
                        #1e293b 100%)`
                    }}
                  />
                  <span className={`text-2xl font-black w-12 text-center ${
                    severityScore <= 3 ? 'text-emerald-400' :
                    severityScore <= 6 ? 'text-amber-400' :
                    'text-red-400'
                  }`}>
                    {severityScore}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>😊 Mild</span>
                  <span>😐 Moderate</span>
                  <span>😰 Severe</span>
                </div>
              </div>

              {/* Weight (Optional) */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <PawPrint className="h-3 w-3" />
                  Pet's Weight (Optional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    min="0.1"
                    max="100"
                    step="0.1"
                    placeholder={species === 'cat' ? '3-7 kg typical' : '5-40 kg typical'}
                    className="flex-1 bg-slate-950/50 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all placeholder-slate-600"
                  />
                  <span className="flex items-center px-4 bg-slate-800 rounded-xl text-slate-400 text-sm font-semibold">
                    kg
                  </span>
                </div>
                <p className="text-[10px] text-slate-500">
                  💡 Helps detect malnutrition or dehydration
                </p>
              </div>

              {/* Divider */}
              <div className="border-t border-white/10 my-4"></div>

              {/* Medical History Section */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-violet-300 uppercase tracking-wider flex items-center gap-2">
                  <Shield className="h-3 w-3" />
                  Medical History
                </h4>

                {/* Vaccination Status */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Vaccination Status
                  </label>
                  <select
                    value={vaccinationStatus}
                    onChange={(e) => setVaccinationStatus(e.target.value)}
                    className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all appearance-none cursor-pointer"
                  >
                    <option value="up-to-date">✅ Up-to-date</option>
                    <option value="overdue">⚠️ Overdue</option>
                    <option value="unknown">❓ Unknown</option>
                    <option value="never">❌ Never vaccinated</option>
                  </select>
                  <p className="text-[10px] text-slate-500">
                    Vaccination status affects immune response and infection risk
                  </p>
                </div>

                {/* On Medication */}
                <div className="space-y-2">
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={onMedication}
                      onChange={(e) => setOnMedication(e.target.checked)}
                      className="w-5 h-5 rounded bg-slate-950/50 border-2 border-white/10 checked:bg-violet-600 checked:border-violet-600 focus:ring-2 focus:ring-violet-500/40 transition-all cursor-pointer"
                    />
                    <div>
                      <span className="text-sm font-semibold text-white group-hover:text-violet-300 transition-colors">
                        Currently on medication
                      </span>
                      <p className="text-[10px] text-slate-500">
                        May indicate pre-existing condition or ongoing treatment
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-white/10 my-4"></div>

              {/* Environmental Factors Section */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-violet-300 uppercase tracking-wider flex items-center gap-2">
                  <PawPrint className="h-3 w-3" />
                  Environmental Factors
                </h4>

                {/* Environment */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Living Environment
                  </label>
                  <select
                    value={environment}
                    onChange={(e) => setEnvironment(e.target.value)}
                    className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all appearance-none cursor-pointer"
                  >
                    <option value="indoor">🏠 Indoor only</option>
                    <option value="both">🏠🌳 Indoor & Outdoor</option>
                    <option value="outdoor">🌳 Outdoor only</option>
                  </select>
                  <p className="text-[10px] text-slate-500">
                    Outdoor pets have higher exposure to parasites, injuries, and diseases
                  </p>
                </div>

                {/* Activity Level */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Activity Level
                  </label>
                  <select
                    value={activityLevel}
                    onChange={(e) => setActivityLevel(e.target.value)}
                    className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all appearance-none cursor-pointer"
                  >
                    <option value="very-low">😴 Very Low (lethargic, barely moving)</option>
                    <option value="low">😔 Low (less active than usual)</option>
                    <option value="normal">😊 Normal (typical activity)</option>
                    <option value="high">😃 High (very active)</option>
                    <option value="very-high">🤪 Very High (hyperactive)</option>
                  </select>
                  <p className="text-[10px] text-slate-500">
                    Sudden changes in activity level can indicate health issues
                  </p>
                </div>

                {/* Recent Diet Change */}
                <div className="space-y-2">
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={recentDietChange}
                      onChange={(e) => setRecentDietChange(e.target.checked)}
                      className="w-5 h-5 rounded bg-slate-950/50 border-2 border-white/10 checked:bg-violet-600 checked:border-violet-600 focus:ring-2 focus:ring-violet-500/40 transition-all cursor-pointer"
                    />
                    <div>
                      <span className="text-sm font-semibold text-white group-hover:text-violet-300 transition-colors">
                        Recent diet change
                      </span>
                      <p className="text-[10px] text-slate-500">
                        Diet changes can cause digestive issues or indicate appetite loss
                      </p>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Analyze Button */}
        <button
          type="submit"
          disabled={isAnalyzing || isValidatingSymptoms || !!unsupportedAnimal}
          className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:shadow-[0_0_30px_rgba(139,92,246,0.4)] hover:scale-[1.02] active:scale-95 text-white font-bold py-5 px-6 rounded-2xl transition-all duration-300 flex items-center justify-center gap-3 shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
        >
          {isValidatingSymptoms ? (
            <>
              <Sparkles className="h-5 w-5 animate-pulse" />
              <span>Validating Symptoms with AI...</span>
            </>
          ) : isAnalyzing ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Analyzing with AI...</span>
            </>
          ) : unsupportedAnimal ? (
            <>
              <AlertTriangle className="h-5 w-5" />
              <span>Unsupported Animal - Cannot Analyze</span>
            </>
          ) : (
            <>
              <Brain className="h-5 w-5" />
              <span>Analyze Symptoms</span>
              <Send className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      {/* Results */}
      {result && (
        <div className="space-y-4 animate-fade-in">
          {/* Emergency Level */}
          <div className={`rounded-2xl border p-6 backdrop-blur-sm ${
            result.emergency === 'Dangerous' 
              ? 'bg-red-500/10 border-red-500/30' 
              : 'bg-emerald-500/10 border-emerald-500/30'
          }`}>
            <div className="flex items-start gap-4">
              <div className={`p-3 rounded-xl ${
                result.emergency === 'Dangerous' 
                  ? 'bg-red-500/20' 
                  : 'bg-emerald-500/20'
              }`}>
                {result.emergency === 'Dangerous' ? (
                  <AlertTriangle className="h-6 w-6 text-red-400" />
                ) : (
                  <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-bold text-white">Emergency Assessment</h3>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ${
                          result.emergency === 'Dangerous' ? 'bg-red-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${(result.emergencyConfidence * 100)}%` }}
                      ></div>
                    </div>
                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                      result.emergency === 'Dangerous' 
                        ? 'bg-red-500/20 text-red-300' 
                        : 'bg-emerald-500/20 text-emerald-300'
                    }`}>
                      {(result.emergencyConfidence * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
                <p className={`text-2xl font-black mb-2 ${
                  result.emergency === 'Dangerous' ? 'text-red-400' : 'text-emerald-400'
                }`}>
                  {result.emergency}
                </p>
                <p className="text-slate-300 text-sm">
                  {result.recommendation}
                </p>
              </div>
            </div>
          </div>

          {/* Diagnosis */}
          <div className="rounded-2xl bg-violet-500/10 border border-violet-500/20 p-6 backdrop-blur-sm">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-violet-500/20">
                <Brain className="h-6 w-6 text-violet-400" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-bold text-white">Diagnosis</h3>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-violet-500 rounded-full transition-all duration-1000"
                        style={{ width: `${(result.diagnosisConfidence * 100)}%` }}
                      ></div>
                    </div>
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-violet-500/20 text-violet-300">
                      {(result.diagnosisConfidence * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
                <p className="text-2xl font-black text-violet-400 mb-3">
                  {result.diagnosis}
                </p>
                {result.extractedSymptoms && result.extractedSymptoms.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {result.extractedSymptoms.map((symptom: string, index: number) => (
                      <span
                        key={index}
                        className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-slate-300 text-xs font-medium"
                      >
                        {symptom}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Breed Warning */}
          <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 p-6 backdrop-blur-sm">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-amber-500/20">
                <Shield className="h-6 w-6 text-amber-400" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-bold text-white">Breed-Specific Advice</h3>
                  {result.urgency && (
                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                      result.urgency === 'CRITICAL' ? 'bg-red-500/20 text-red-300' :
                      result.urgency === 'HIGH' ? 'bg-orange-500/20 text-orange-300' :
                      result.urgency === 'MEDIUM' ? 'bg-amber-500/20 text-amber-300' :
                      'bg-blue-500/20 text-blue-300'
                    }`}>
                      {result.urgency} Priority
                    </span>
                  )}
                </div>
                <p className="text-amber-200/80 text-sm leading-relaxed mb-2">
                  {result.breedWarning}
                </p>
                {result.breedAdvice && (
                  <p className="text-amber-100/60 text-xs leading-relaxed italic">
                    💡 {result.breedAdvice}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Diagnosis;
