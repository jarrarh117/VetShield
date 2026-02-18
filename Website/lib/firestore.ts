import { getFirestore, collection, doc, setDoc, getDoc, getDocs, query, where, orderBy, limit, deleteDoc, updateDoc, Timestamp, addDoc } from 'firebase/firestore';
import app from './firebase';

export const db = getFirestore(app);

// Collection references
export const collections = {
  users: 'users',
  diagnoses: 'diagnoses',
  userSettings: 'userSettings',
  analytics: 'analytics'
};

// ============================================================================
// USER OPERATIONS
// ============================================================================

export interface UserData {
  userId: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  emailVerified: boolean;
  provider: string;
  createdAt: Timestamp;
  lastLoginAt: Timestamp;
  settings: {
    notifications: {
      email: boolean;
      push: boolean;
      sms: boolean;
    };
    theme: string;
    language: string;
  };
}

export const createUserDocument = async (userId: string, userData: Partial<UserData>) => {
  const userRef = doc(db, collections.users, userId);
  const defaultData: UserData = {
    userId,
    email: userData.email || '',
    displayName: userData.displayName || '',
    photoURL: userData.photoURL || null,
    emailVerified: userData.emailVerified || false,
    provider: userData.provider || 'password',
    createdAt: Timestamp.now(),
    lastLoginAt: Timestamp.now(),
    settings: {
      notifications: {
        email: true,
        push: false,
        sms: false
      },
      theme: 'dark',
      language: 'en'
    }
  };
  
  await setDoc(userRef, { ...defaultData, ...userData });
  return defaultData;
};

export const getUserDocument = async (userId: string) => {
  const userRef = doc(db, collections.users, userId);
  const userSnap = await getDoc(userRef);
  
  if (userSnap.exists()) {
    return userSnap.data() as UserData;
  }
  return null;
};

export const updateUserDocument = async (userId: string, data: Partial<UserData>) => {
  const userRef = doc(db, collections.users, userId);
  
  // Get current document to preserve required fields
  const userSnap = await getDoc(userRef);
  if (!userSnap.exists()) {
    throw new Error('User document not found');
  }
  
  const currentData = userSnap.data();
  
  // Merge with current data to ensure required fields are present
  await updateDoc(userRef, { 
    ...data, 
    email: currentData.email, // Preserve email
    createdAt: currentData.createdAt, // Preserve createdAt
    lastLoginAt: Timestamp.now() 
  });
};

// User Settings
export const getUserSettings = async (userId: string) => {
  const settingsRef = doc(db, collections.userSettings, userId);
  const settingsSnap = await getDoc(settingsRef);
  
  if (settingsSnap.exists()) {
    return settingsSnap.data();
  }
  return null;
};

export const updateUserSettings = async (userId: string, settings: any) => {
  const settingsRef = doc(db, collections.userSettings, userId);
  await setDoc(settingsRef, {
    userId,
    ...settings,
    updatedAt: Timestamp.now()
  }, { merge: true });
};

// ============================================================================
// DIAGNOSIS OPERATIONS
// ============================================================================

export interface DiagnosisData {
  diagnosisId?: string;
  userId: string;
  symptoms: string;
  breed: string;
  age: number;
  species: string;
  emergency: 'Dangerous' | 'Safe';
  emergencyConfidence: number;
  diagnosis: string;
  diagnosisConfidence: number;
  extractedSymptoms: string[];
  breedWarning: string;
  recommendation: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  modelVersion: string;
  processingTime: number;
}

export const createDiagnosis = async (userId: string, diagnosisData: Omit<DiagnosisData, 'diagnosisId' | 'userId' | 'createdAt' | 'updatedAt'>) => {
  const diagnosesRef = collection(db, collections.diagnoses);
  const newDiagnosis: Omit<DiagnosisData, 'diagnosisId'> = {
    userId,
    ...diagnosisData,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  };
  
  const docRef = await addDoc(diagnosesRef, newDiagnosis);
  return { diagnosisId: docRef.id, ...newDiagnosis };
};

export const getUserDiagnoses = async (userId: string, limitCount: number = 50) => {
  const diagnosesRef = collection(db, collections.diagnoses);
  
  try {
    // Try with orderBy first (requires composite index)
    const q = query(
      diagnosesRef,
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    
    const querySnapshot = await getDocs(q);
    const diagnoses: DiagnosisData[] = [];
    
    querySnapshot.forEach((doc) => {
      diagnoses.push({ diagnosisId: doc.id, ...doc.data() } as DiagnosisData);
    });
    
    return diagnoses;
  } catch (error: any) {
    // If index doesn't exist, fall back to simple query without orderBy
    if (error.code === 'failed-precondition' || error.message?.includes('index')) {
      console.warn('Firestore index not found, using simple query. Create index at:', error.message);
      
      const simpleQ = query(
        diagnosesRef,
        where('userId', '==', userId),
        limit(limitCount)
      );
      
      const querySnapshot = await getDocs(simpleQ);
      const diagnoses: DiagnosisData[] = [];
      
      querySnapshot.forEach((doc) => {
        diagnoses.push({ diagnosisId: doc.id, ...doc.data() } as DiagnosisData);
      });
      
      // Sort in memory
      diagnoses.sort((a, b) => {
        const dateA = a.createdAt?.toMillis?.() || 0;
        const dateB = b.createdAt?.toMillis?.() || 0;
        return dateB - dateA;
      });
      
      return diagnoses;
    }
    throw error;
  }
};

export const getDiagnosisById = async (diagnosisId: string) => {
  const diagnosisRef = doc(db, collections.diagnoses, diagnosisId);
  const diagnosisSnap = await getDoc(diagnosisRef);
  
  if (diagnosisSnap.exists()) {
    return { diagnosisId: diagnosisSnap.id, ...diagnosisSnap.data() } as DiagnosisData;
  }
  return null;
};

export const updateDiagnosis = async (diagnosisId: string, data: Partial<DiagnosisData>) => {
  const diagnosisRef = doc(db, collections.diagnoses, diagnosisId);
  await updateDoc(diagnosisRef, { ...data, updatedAt: Timestamp.now() });
};

export const deleteDiagnosis = async (diagnosisId: string) => {
  const diagnosisRef = doc(db, collections.diagnoses, diagnosisId);
  await deleteDoc(diagnosisRef);
};

// ============================================================================
// ANALYTICS OPERATIONS
// ============================================================================

export interface AnalyticsData {
  userId: string;
  totalDiagnoses: number;
  dangerousCount: number;
  safeCount: number;
  mostCommonDiagnosis: string;
  avgResponseTime: number;
  lastUpdated: Timestamp;
  monthlyStats: Record<string, { count: number; dangerous: number; safe: number }>;
  diagnosisBreakdown: Record<string, number>;
}

export const getAnalytics = async (userId: string) => {
  const analyticsRef = doc(db, collections.analytics, userId);
  const analyticsSnap = await getDoc(analyticsRef);
  
  if (analyticsSnap.exists()) {
    return analyticsSnap.data() as AnalyticsData;
  }
  return null;
};

export const calculateAnalytics = async (userId: string) => {
  const diagnoses = await getUserDiagnoses(userId, 1000);
  
  if (diagnoses.length === 0) {
    return {
      userId,
      totalDiagnoses: 0,
      dangerousCount: 0,
      safeCount: 0,
      mostCommonDiagnosis: '',
      avgResponseTime: 0,
      lastUpdated: Timestamp.now(),
      monthlyStats: {},
      diagnosisBreakdown: {}
    };
  }
  
  const dangerousCount = diagnoses.filter(d => d.emergency === 'Dangerous').length;
  const safeCount = diagnoses.filter(d => d.emergency === 'Safe').length;
  
  // Calculate diagnosis breakdown
  const diagnosisBreakdown: Record<string, number> = {};
  diagnoses.forEach(d => {
    diagnosisBreakdown[d.diagnosis] = (diagnosisBreakdown[d.diagnosis] || 0) + 1;
  });
  
  // Find most common diagnosis
  const mostCommonDiagnosis = Object.entries(diagnosisBreakdown)
    .sort(([, a], [, b]) => b - a)[0]?.[0] || '';
  
  // Calculate monthly stats
  const monthlyStats: Record<string, { count: number; dangerous: number; safe: number }> = {};
  diagnoses.forEach(d => {
    const date = d.createdAt.toDate();
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    
    if (!monthlyStats[monthKey]) {
      monthlyStats[monthKey] = { count: 0, dangerous: 0, safe: 0 };
    }
    
    monthlyStats[monthKey].count++;
    if (d.emergency === 'Dangerous') {
      monthlyStats[monthKey].dangerous++;
    } else {
      monthlyStats[monthKey].safe++;
    }
  });
  
  // Calculate average response time
  const avgResponseTime = diagnoses.reduce((sum, d) => sum + d.processingTime, 0) / diagnoses.length;
  
  const analytics: AnalyticsData = {
    userId,
    totalDiagnoses: diagnoses.length,
    dangerousCount,
    safeCount,
    mostCommonDiagnosis,
    avgResponseTime: Math.round(avgResponseTime),
    lastUpdated: Timestamp.now(),
    monthlyStats,
    diagnosisBreakdown
  };
  
  // Save to Firestore (requires Admin SDK or Cloud Function in production)
  // For now, just return the calculated data
  return analytics;
};

// ============================================================================
// USER SETTINGS OPERATIONS
// ============================================================================

export interface UserSettings {
  userId: string;
  notifications: {
    email: boolean;
    push: boolean;
    sms: boolean;
    urgentOnly: boolean;
  };
  preferences: {
    theme: string;
    language: string;
    defaultBreed: string | null;
    autoSave: boolean;
  };
  privacy: {
    shareData: boolean;
    analytics: boolean;
  };
  updatedAt: Timestamp;
}

