import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  User,
  UserCredential,
  sendPasswordResetEmail
} from 'firebase/auth';
import { generate } from 'referral-codes';
import { 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  deleteDoc,
  collection, 
  addDoc, 
  query, 
  where, 
  getDocs,
  orderBy,
  limit,
  startAfter,
  Timestamp,
  writeBatch,
  increment,
  serverTimestamp
} from 'firebase/firestore';
import { Plan } from '@/data/plans';
import { PaymentMethod } from '@/data/paymentMethods';
import { PlanRequest } from '@/data/planRequests';
import { GamePlan } from '@/data/gamePlans';
import { GameSubmission } from '@/data/gameSubmissions';
import { GamePlanRequest } from '@/data/gamePlanRequests';
import { auth, db } from './firebase';

// Authentication functions
export const signInUser = async (email: string, password: string): Promise<UserCredential> => {
  return signInWithEmailAndPassword(auth, email, password);
};

export const signUpUser = async (email: string, password: string): Promise<UserCredential> => {
  return createUserWithEmailAndPassword(auth, email, password);
};

export const signOutUser = async (): Promise<void> => {
  return signOut(auth);
};

export const getCurrentUser = (): User | null => {
  return auth.currentUser;
};

export const resetUserPassword = async (email: string): Promise<void> => {
  const actionCodeSettings = {
    url: `${window.location.origin}/auth?reset=success`,
    handleCodeInApp: false,
  };
  
  return sendPasswordResetEmail(auth, email, actionCodeSettings);
};

// User profile functions
export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  role: 'user' | 'admin';
  balance: number;
  totalEarnings: number;
  bonus: number; // Bonus amount given by admin
  adsWatched: number;
  adsWatchEarning: number;
  directReferralEarning: number;
  indirectReferralEarning: number;
  country?: string;
  planId?: string; // Reference to the user's current plan
  adsEarningPerAd?: number; // Earning rate per ad based on plan
  initialPaymentId?: string; // Reference to the approved plan request
  parentId?: string; // Reference to the parent/referrer user
  referralCode?: string; // Unique referral code for the user
  createdAt: Timestamp;
  updatedAt: Timestamp;
  newUser: boolean;
  joinedByRefCode?: string; // Referral code used to join (optional)
  isAdmin?: boolean;
  isBlocked?: boolean; // Whether the user is blocked
  minWithdrawalLimit?: number; // Minimum withdrawal limit for the user's plan
  salaryProgram?: number; // Salary program for the user's plan
  gamePlanId?: string; // Reference to the user's game plan subscription
  gameBonus?: number; // Game bonus earnings
}

export const createUserProfile = async (
  user: User, 
  role: 'user' | 'admin' = 'user',
  additionalData?: { name?: string; country?: string; joinedByRefCode?: string; parentId?: string }
): Promise<void> => {
  // Generate unique referral code for the user
  const referralCode = await generateUniqueReferralCode();
  
  const userProfile: Omit<UserProfile, 'uid'> = {
    email: user.email || '',
    displayName: additionalData?.name || user.displayName || '',
    photoURL: user.photoURL || '',
    role,
    balance: 0,
    totalEarnings: 0,
    bonus: 0,
    adsWatched: 0,
    country: additionalData?.country || '',
    referralCode,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    newUser: true,
    adsWatchEarning: 0,
    directReferralEarning: 0,
    indirectReferralEarning: 0,
    minWithdrawalLimit: 100,
    salaryProgram: 0,
    gameBonus: 0,
  };

  // Only add joinedByRefCode if it has a value
  if (additionalData?.joinedByRefCode) {
    (userProfile as any).joinedByRefCode = additionalData.joinedByRefCode;
  }

  // Only add parentId if it has a value
  if (additionalData?.parentId) {
    (userProfile as any).parentId = additionalData.parentId;
  }

  await setDoc(doc(db, 'users', user.uid), userProfile);
};

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  const docRef = doc(db, 'users', uid);
  const docSnap = await getDoc(docRef);
  
  if (docSnap.exists()) {
    return { uid, ...docSnap.data() } as UserProfile;
  }
  return null;
};

export const updateUserProfile = async (uid: string, updates: Partial<UserProfile>): Promise<void> => {
  const docRef = doc(db, 'users', uid);
  await updateDoc(docRef, {
    ...updates,
    updatedAt: Timestamp.now(),
  });
};
export const updateDirectIndirectReferralEarning = async (uid: string, updates: Partial<UserProfile>): Promise<void> => {
  const docRef = doc(db, 'users', uid);
  await updateDoc(docRef, {
    balance: increment(updates.balance || 0),
    totalEarnings: increment(updates.totalEarnings || 0),
    directReferralEarning: increment(updates.directReferralEarning || 0),
    indirectReferralEarning: increment(updates.indirectReferralEarning || 0),
  });
};

// Set user's parent/referrer
export const setUserParent = async (userId: string, parentId: string): Promise<void> => {
  try {
    // Verify that the parent user exists
    const parentProfile = await getUserProfile(parentId);
    if (!parentProfile) {
      throw new Error('Parent user not found');
    }

    // Verify that the user exists
    const userProfile = await getUserProfile(userId);
    if (!userProfile) {
      throw new Error('User not found');
    }

    // Check if user already has a parent
    if (userProfile.parentId) {
      throw new Error('User already has a parent assigned');
    }

    // Update user's parent
    await updateUserProfile(userId, {
      parentId,
    });

    console.log(`Parent ${parentId} assigned to user ${userId}`);
  } catch (error) {
    console.error('Error setting user parent:', error);
    throw error;
  }
};

// Find users by parent ID (referred users)
export const findUsersByParentId = async (parentId: string): Promise<UserProfile[]> => {
  try {
    const q = query(
      collection(db, 'users'),
      where('parentId', '==', parentId),
      orderBy('createdAt', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      uid: doc.id,
      ...doc.data()
    })) as UserProfile[];
  } catch (error) {
    console.error('Error finding users by parent ID:', error);
    throw error;
  }
};

// Generate unique referral code
export const generateUniqueReferralCode = async (): Promise<string> => {
  let referralCode: string;
  let isUnique = false;
  let attempts = 0;
  const maxAttempts = 10;

  while (!isUnique && attempts < maxAttempts) {
    // Generate a referral code with custom configuration
    const codes = generate({
      count: 1,
      length: 8,
      charset: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
      pattern: '####-####'
    });
    
    referralCode = codes[0];
    
    // Check if this referral code already exists
    const existingUser = await findUserByReferralCode(referralCode);
    if (!existingUser) {
      isUnique = true;
    } else {
      attempts++;
    }
  }

  if (!isUnique) {
    // Fallback: use timestamp-based code
    referralCode = `REF${Date.now().toString(36).toUpperCase()}`;
  }

  return referralCode!;
};

// Generate different types of referral codes
export const generateReferralCodeByType = async (type: 'standard' | 'premium' | 'short' = 'standard'): Promise<string> => {
  let referralCode: string;
  let isUnique = false;
  let attempts = 0;
  const maxAttempts = 10;

  while (!isUnique && attempts < maxAttempts) {
    let config: any;
    
    switch (type) {
      case 'premium':
        // Premium codes: 10 characters, alphanumeric
        config = {
          count: 1,
          length: 10,
          charset: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
          pattern: '#####-#####'
        };
        break;
      case 'short':
        // Short codes: 6 characters, letters only
        config = {
          count: 1,
          length: 6,
          charset: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
          pattern: '###-###'
        };
        break;
      default:
        // Standard codes: 8 characters, alphanumeric
        config = {
          count: 1,
          length: 8,
          charset: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
          pattern: '####-####'
        };
    }
    
    const codes = generate(config);
    referralCode = codes[0];
    
    // Check if this referral code already exists
    const existingUser = await findUserByReferralCode(referralCode);
    if (!existingUser) {
      isUnique = true;
    } else {
      attempts++;
    }
  }

  if (!isUnique) {
    // Fallback: use timestamp-based code
    referralCode = `REF${Date.now().toString(36).toUpperCase()}`;
  }

  return referralCode!;
};

// Find user by referral code
export const findUserByReferralCode = async (referralCode: string): Promise<UserProfile | null> => {
  try {
    const q = query(
      collection(db, 'users'),
      where('referralCode', '==', referralCode),
      limit(1)
    );
    
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const doc = querySnapshot.docs[0];
      return {
        uid: doc.id,
        ...doc.data()
      } as UserProfile;
    }
    
    return null;
  } catch (error) {
    console.error('Error finding user by referral code:', error);
    return null;
  }
};

// Assign referral code to user
export const assignReferralCodeToUser = async (userId: string): Promise<string> => {
  try {
    // Check if user already has a referral code
    const userProfile = await getUserProfile(userId);
    if (userProfile?.referralCode) {
      return userProfile.referralCode;
    }

    // Determine code type based on user's plan
    let codeType: 'standard' | 'premium' | 'short' = 'standard';
    
    if (userProfile?.planId) {
      const plan = await getPlanById(userProfile.planId);
      if (plan) {
        if (plan.title.toLowerCase().includes('pro')) {
          codeType = 'premium';
        } else if (plan.title.toLowerCase().includes('basic')) {
          codeType = 'short';
        }
      }
    }

    // Generate unique referral code based on plan type
    const referralCode = await generateReferralCodeByType(codeType);
    
    // Update user profile with referral code
    await updateUserProfile(userId, {
      referralCode,
    });

    console.log(`Referral code ${referralCode} (${codeType}) assigned to user ${userId}`);
    return referralCode;
  } catch (error) {
    console.error('Error assigning referral code to user:', error);
    throw error;
  }
};

export const assignPlanToUser = async (uid: string, planId: string, adsEarningPerAd: number, transactionId: string, minWithdrawalLimit: number): Promise<void> => {
  const docRef = doc(db, 'users', uid);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    const userProfile = docSnap.data() as UserProfile;
    if (userProfile.newUser) {
      await handleReferralEarnings(uid, planId);

      await updateDoc(docRef, {
        newUser: false,
        initialPaymentId: transactionId,
        minWithdrawalLimit: minWithdrawalLimit,
      });
    }
  }
  await updateDoc(docRef, {
    planId,
    adsEarningPerAd,
    updatedAt: Timestamp.now(),
    minWithdrawalLimit: minWithdrawalLimit,
  });
};

// Referral earnings tracking interface
export interface ReferralEarning {
  id: string;
  userId: string; // User who earned the referral
  fromUserId: string; // User who made the purchase
  fromPlanId: string; // Plan that was purchased
  level: number; // 1 = direct, 2-5 = indirect levels
  amount: number; // Amount earned
  percentage: number; // Percentage from the plan's referral earning
  source: 'direct' | 'indirect'; // Type of referral earning
  createdAt: Timestamp;
}

// Handle referral earnings when a plan is approved
export const handleReferralEarnings = async (userId: string, planId: string): Promise<void> => {
  console.log(`[REFERRAL] Starting referral earnings process for user: ${userId}, plan: ${planId}`);
  
  try {
    // Get the user's profile to find their parent
    console.log(`[REFERRAL] Fetching user profile for: ${userId}`);
    const userProfile = await getUserProfile(userId);
    if (!userProfile) {
      console.error(`[REFERRAL] User profile not found for referral earnings - userId: ${userId}`);
      return;
    }
    console.log(`[REFERRAL] User profile found - parentId: ${userProfile.parentId}, newUser: ${userProfile.newUser}`);

    // Update newUser status if needed
    if (userProfile.newUser) {
      console.log(`[REFERRAL] Updating newUser status to false for user: ${userId}`);
      await updateUserProfile(userId, {
        newUser: false,
      });
    }

    // If user has no parent, no referral earnings
    if (!userProfile.parentId) {
      console.log(`[REFERRAL] No parent found for user: ${userId}, skipping referral earnings`);
      return;
    }

    // Get the purchased plan details
    console.log(`[REFERRAL] Fetching plan details for planId: ${planId}`);
    const purchasedPlanDoc = await getDoc(doc(db, 'plans', planId));
    if (!purchasedPlanDoc.exists()) {
      console.error(`[REFERRAL] Purchased plan not found for referral earnings - planId: ${planId}`);
      return;
    }
    
    const purchasedPlanData = purchasedPlanDoc.data();
    const purchasedPlanRefEarning = purchasedPlanData.refEarning || 0;
    const maxLevels = purchasedPlanData.indirectEarningLevels || 5;
    const indirectPercentages = purchasedPlanData.indirectEarningPercentages || [];
    
    console.log(`[REFERRAL] Plan details - refEarning: ${purchasedPlanRefEarning}, maxLevels: ${maxLevels}, indirectPercentages:`, indirectPercentages);

    // Track current parent for level calculation
    let currentParentId = userProfile.parentId;
    console.log(`[REFERRAL] Starting with direct parent: ${currentParentId}`);

    // Process direct referral (level 1)
    if (currentParentId) {
      console.log(`[REFERRAL] Processing direct referral for parent: ${currentParentId}`);
      const directParentProfile = await getUserProfile(currentParentId);
      if (directParentProfile) {
        console.log(`[REFERRAL] Direct parent profile found - updating earnings with amount: ${purchasedPlanRefEarning}`);
        await updateDirectIndirectReferralEarning(currentParentId, {
          balance: purchasedPlanRefEarning,
          totalEarnings: purchasedPlanRefEarning,
          directReferralEarning: purchasedPlanRefEarning,
        });

        // Create referral earning record for direct referral
        console.log(`[REFERRAL] Creating direct referral earning record for parent: ${currentParentId}`);
        await createReferralEarning({
          userId: currentParentId,
          fromUserId: userId,
          fromPlanId: planId,
          level: 0,
          amount: purchasedPlanRefEarning,
          percentage: 100,
          source: 'direct',
        });
        console.log(`[REFERRAL] Direct referral earnings completed for parent: ${currentParentId}`);
      } else {
        console.warn(`[REFERRAL] Direct parent profile not found for: ${currentParentId}`);
      }
    }

    // Process indirect referrals (levels 2-5)
    console.log(`[REFERRAL] Starting indirect referral processing for up to ${maxLevels} levels`);
    for (let i = 1; i <= maxLevels; i++) {
      if (!currentParentId) {
        console.log(`[REFERRAL] No more parents in chain at level ${i}, stopping`);
        break;
      }

      console.log(`[REFERRAL] Processing level ${i} - current parent: ${currentParentId}`);
      const parentProfile = await getUserProfile(currentParentId);
      if (!parentProfile || !parentProfile.parentId) {
        console.log(`[REFERRAL] No parent profile or no parentId found at level ${i}, stopping`);
        break;
      }

      // Get the percentage for this level (0-indexed array)
      const percentageIndex = i ; // Level 2 = index 0, Level 3 = index 1, etc.
      const percentage = indirectPercentages[percentageIndex] || 0;
      console.log(`[REFERRAL] Level ${i} - percentageIndex: ${percentageIndex}, percentage: ${percentage}%`);

      if (percentage > 0) {
        const earnings = Math.round((purchasedPlanRefEarning * percentage) / 100);
        console.log(`[REFERRAL] Level ${i} - calculated earnings: ${earnings} (${percentage}% of ${purchasedPlanRefEarning})`);
        
        if (earnings > 0) {
          console.log(`[REFERRAL] Level ${i} - updating earnings for parent: ${parentProfile.parentId}`);
          await updateDirectIndirectReferralEarning(parentProfile.parentId, {
            balance: earnings,
            totalEarnings: earnings,
            indirectReferralEarning: earnings,
          });

          // Create referral earning record for indirect referral
          console.log(`[REFERRAL] Level ${i} - creating indirect referral earning record for parent: ${parentProfile.parentId}`);
          await createReferralEarning({
            userId: parentProfile.parentId,
            fromUserId: userId,
            fromPlanId: planId,
            level: i,
            amount: earnings,
            percentage: percentage,
            source: 'indirect',
          });
          console.log(`[REFERRAL] Level ${i} - indirect referral earnings completed for parent: ${parentProfile.parentId}`);
        } else {
          console.log(`[REFERRAL] Level ${i} - earnings too low (${earnings}), skipping`);
        }
      } else {
        console.log(`[REFERRAL] Level ${i} - no percentage configured (${percentage}%), skipping`);
      }

      // Move to next parent
      currentParentId = parentProfile.parentId;
      console.log(`[REFERRAL] Moving to next parent: ${currentParentId}`);
    }

    console.log(`[REFERRAL] Referral earnings process completed successfully for user: ${userId}`);

  } catch (error) {
    console.error(`[REFERRAL] Error handling referral earnings for user: ${userId}, plan: ${planId}:`, error);
    throw error;
  }
};

// Create referral earning record
export const createReferralEarning = async (referralData: Omit<ReferralEarning, 'id' | 'createdAt'>): Promise<string> => {
  try {
    const referralRef = await addDoc(collection(db, 'referralEarnings'), {
      ...referralData,
      createdAt: Timestamp.now(),
    });
    
    return referralRef.id;
  } catch (error) {
    console.error('Error creating referral earning:', error);
    throw error;
  }
};

// Get user's referral earnings history
export const getUserReferralEarnings = async (userId: string): Promise<ReferralEarning[]> => {
  try {
    const q = query(
      collection(db, 'referralEarnings'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ReferralEarning[];
  } catch (error) {
    console.error('Error fetching user referral earnings:', error);
    throw error;
  }
};

// Get user's referral earnings by source (direct/indirect)
export const getUserReferralEarningsBySource = async (userId: string, source: 'direct' | 'indirect'): Promise<ReferralEarning[]> => {
  try {
    const q = query(
      collection(db, 'referralEarnings'),
      where('userId', '==', userId),
      where('source', '==', source),
      orderBy('createdAt', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ReferralEarning[];
  } catch (error) {
    console.error('Error fetching user referral earnings by source:', error);
    throw error;
  }
};

// Get user's referral earnings by level
export const getUserReferralEarningsByLevel = async (userId: string, level: number): Promise<ReferralEarning[]> => {
  try {
    const q = query(
      collection(db, 'referralEarnings'),
      where('userId', '==', userId),
      where('level', '==', level),
      orderBy('createdAt', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ReferralEarning[];
  } catch (error) {
    console.error('Error fetching user referral earnings by level:', error);
    throw error;
  }
};

// Ad management functions
export interface Ad {
  id: string;
  title: string;
  watchUrl: string; // URL for users to watch
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export const getActiveAds = async (): Promise<Ad[]> => {
  const q = query(
    collection(db, 'ads'),
    where('isActive', '==', true),
    orderBy('createdAt', 'desc')
  );
  
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Ad[];
};

export const getAllAds = async (): Promise<Ad[]> => {
  const q = query(
    collection(db, 'ads'),
    orderBy('createdAt', 'desc')
  );
  
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Ad[];
};

export const getAdsByCategory = async (category: string): Promise<Ad[]> => {
  const q = query(
    collection(db, 'ads'),
    where('category', '==', category),
    where('isActive', '==', true),
    orderBy('createdAt', 'desc')
  );
  
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Ad[];
};

// Ad watching and earning functions
export interface AdWatch {
  id: string;
  userId: string;
  adId: string;
  watchedAt: Timestamp;
  reward: number;
  completed: boolean;
}

export const recordAdWatch = async (userId: string, adId: string): Promise<void> => {
  // Get user profile to check their plan
  const userProfile = await getUserProfile(userId);
  if (!userProfile) {
    throw new Error('User profile not found');
  }

  // Derive server-based current time and day boundary
  const serverNow = await getServerTime();
  const startOfUtcDay = new Date(serverNow.toDate());
  startOfUtcDay.setUTCHours(0, 0, 0, 0);

  const specificAdQuery = query(
    collection(db, 'adWatches'),
    where('userId', '==', userId),
    where('adId', '==', adId),
    where('watchedAt', '>=', Timestamp.fromDate(startOfUtcDay))
  );
  const specificAdSnapshot = await getDocs(specificAdQuery);
  if (specificAdSnapshot.size > 0) {
    throw new Error('You have already watched this ad today');
  }

  // Enforce daily limit (10 different ads per UTC day) before recording
  const todayQuery = query(
    collection(db, 'adWatches'),
    where('userId', '==', userId),
    where('watchedAt', '>=', Timestamp.fromDate(startOfUtcDay))
  );
  const todaySnapshot = await getDocs(todayQuery);
  if (todaySnapshot.size >= 10) {
    throw new Error('Daily ad watch limit reached');
  }

  // Get user's plan to determine reward amount
  let reward = 0;
  if (userProfile.planId) {
    const plan = await getPlanById(userProfile.planId);
    if (plan) {
      reward = plan.adsEarning; 
    }
  }

  // Use a batch to add the ad watch with server timestamp and atomically increment earnings
  const batch = writeBatch(db);
  const adWatchRef = doc(collection(db, 'adWatches'));
  batch.set(adWatchRef, {
    userId,
    adId,
    watchedAt: serverTimestamp(),
    reward,
    completed: true,
  });

  const userRef = doc(db, 'users', userId);
  batch.update(userRef, {
    balance: increment(reward),
    totalEarnings: increment(reward),
    adsWatched: increment(1),
    adsWatchEarning: increment(reward),
    updatedAt: serverTimestamp(),
  });

  await batch.commit();
};

export const getUserAdWatches = async (userId: string): Promise<AdWatch[]> => {
  const q = query(
    collection(db, 'adWatches'),
    where('userId', '==', userId),
    orderBy('watchedAt', 'desc')
  );
  
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as AdWatch[];
};

// Check how many times a user has watched any ad today
export const getUserAdWatchesToday = async (userId: string): Promise<number> => {
  // Use server time to avoid client clock manipulation
  const serverNow = await getServerTime();
  const startOfUtcDay = new Date(serverNow.toDate());
  startOfUtcDay.setUTCHours(0, 0, 0, 0);
  
  const q = query(
    collection(db, 'adWatches'),
    where('userId', '==', userId),
    where('watchedAt', '>=', Timestamp.fromDate(startOfUtcDay))
  );
  
  const querySnapshot = await getDocs(q);
  return querySnapshot.size;
};

// Get adIds watched today by a user using server time
export const getWatchedAdIdsToday = async (userId: string): Promise<Set<string>> => {
  const serverNow = await getServerTime();
  const startOfUtcDay = new Date(serverNow.toDate());
  startOfUtcDay.setUTCHours(0, 0, 0, 0);

  const q = query(
    collection(db, 'adWatches'),
    where('userId', '==', userId),
    where('watchedAt', '>=', Timestamp.fromDate(startOfUtcDay))
  );
  const querySnapshot = await getDocs(q);
  const ids = new Set<string>();
  querySnapshot.forEach(d => {
    const data = d.data() as any;
    if (data?.adId) ids.add(data.adId as string);
  });
  return ids;
};

// Helper: get server time by writing and reading a serverTimestamp field
export const getServerTime = async (): Promise<Timestamp> => {
  const serverTimeRef = doc(db, 'config', 'serverTime');
  // Write a server timestamp value (merge to avoid overwriting other fields)
  await setDoc(serverTimeRef, { now: serverTimestamp() }, { merge: true });
  const snap = await getDoc(serverTimeRef);
  const now = (snap.data() as any)?.now as Timestamp | undefined;
  if (!now) {
    // Fallback to Timestamp.now() only if server value is unexpectedly missing
    return Timestamp.now();
  }
  return now;
};

// Create a new ad
export const createAd = async (adData: Omit<Ad, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> => {
  const ad: Omit<Ad, 'id'> = {
    ...adData,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  };

  const docRef = await addDoc(collection(db, 'ads'), ad);
  return docRef.id;
};

// Update an existing ad
export const updateAd = async (adId: string, adData: Partial<Omit<Ad, 'id' | 'createdAt' | 'updatedAt'>>): Promise<void> => {
  const docRef = doc(db, 'ads', adId);
  await updateDoc(docRef, {
    ...adData,
    updatedAt: Timestamp.now(),
  });
};

// Delete an ad
export const deleteAd = async (adId: string): Promise<void> => {
  const docRef = doc(db, 'ads', adId);
  await deleteDoc(docRef);
};

// Get a single ad by ID
export const getAdById = async (adId: string): Promise<Ad | null> => {
  const docRef = doc(db, 'ads', adId);
  const docSnap = await getDoc(docRef);
  
  if (docSnap.exists()) {
    return { id: docSnap.id, ...docSnap.data() } as Ad;
  }
  return null;
};

// Withdrawal functions
export interface Withdrawal {
  id: string;
  userId: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  paymentMethod: string;
  paymentDetails: string;
  bankAccountTitle?: string;
  bankAccountNumber?: string;
  accountTitle?: string;
  accountNumber?: string;
  requestedAt: Timestamp;
  processedAt?: Timestamp;
  notes?: string;
}

export const requestWithdrawal = async (
  userId: string, 
  amount: number, 
  paymentMethod: string, 
  paymentDetails: string,
  bankAccountTitle?: string,
  bankAccountNumber?: string,
  accountTitle?: string,
  accountNumber?: string
): Promise<void> => {
  
  // Validate amount
  if (amount <= 0) {
    throw new Error('Invalid withdrawal amount');
  }
  
  if (amount < 100) {
    throw new Error('Minimum withdrawal amount is Rs. 100');
  }
  
  // Check if user has pending withdrawal
  const hasPending = await hasPendingWithdrawal(userId);
  if (hasPending) {
    throw new Error('You already have a pending withdrawal request');
  }
  
  // Get user profile and validate balance
  const userProfile = await getUserProfile(userId);
  if (!userProfile) {
    throw new Error('User profile not found');
  }
  
  if (userProfile.balance < amount) {
    throw new Error('Insufficient balance');
  }
  
  // Validate payment method requirements
  if (paymentMethod === 'bank_transfer') {
    if (!bankAccountTitle || !bankAccountTitle.trim()) {
      throw new Error('Bank account title is required for bank transfers');
    }
    if (!bankAccountNumber || !bankAccountNumber.trim()) {
      throw new Error('Bank account number is required for bank transfers');
    }
  } else if (paymentMethod === 'easypaisa' || paymentMethod === 'jazzcash') {
    if (!accountTitle || !accountTitle.trim()) {
      throw new Error(`${paymentMethod === 'easypaisa' ? 'EasyPaisa' : 'JazzCash'} account title is required`);
    }
    if (!accountNumber || !accountNumber.trim()) {
      throw new Error(`${paymentMethod === 'easypaisa' ? 'EasyPaisa' : 'JazzCash'} account number is required`);
    }
  }
  
  // Use transaction to ensure data consistency
  const batch = writeBatch(db);
  
  // Create withdrawal document - filter out undefined values
  const withdrawalRef = doc(collection(db, 'withdrawals'));
  const withdrawalData: any = {
    userId,
    amount,
    status: 'pending',
    paymentMethod,
    paymentDetails,
    requestedAt: Timestamp.now(),
  };

  // Only add fields that have values (not undefined)
  if (bankAccountTitle) withdrawalData.bankAccountTitle = bankAccountTitle;
  if (bankAccountNumber) withdrawalData.bankAccountNumber = bankAccountNumber;
  if (accountTitle) withdrawalData.accountTitle = accountTitle;
  if (accountNumber) withdrawalData.accountNumber = accountNumber;


  
  batch.set(withdrawalRef, withdrawalData);
  
  // Update user balance
  const userRef = doc(db, 'users', userId);
  batch.update(userRef, {
    balance: userProfile.balance - amount,
  });
  
  // Commit the transaction
  await batch.commit();
};

export const getUserWithdrawals = async (userId: string): Promise<Withdrawal[]> => {
  const q = query(
    collection(db, 'withdrawals'),
    where('userId', '==', userId),
    orderBy('requestedAt', 'desc')
  );
  
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Withdrawal[];
};

export const hasPendingWithdrawal = async (userId: string): Promise<boolean> => {
  const q = query(
    collection(db, 'withdrawals'),
    where('userId', '==', userId),
    where('status', '==', 'pending')
  );
  
  const querySnapshot = await getDocs(q);
  return !querySnapshot.empty;
};

export const getTotalWithdrawnAmount = async (userId: string): Promise<number> => {
  const q = query(
    collection(db, 'withdrawals'),
    where('userId', '==', userId),
    where('status', '==', 'approved')
  );
  
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.reduce((total, doc) => {
    const withdrawal = doc.data() as Withdrawal;
    return total + withdrawal.amount;
  }, 0);
};

// Admin functions
export const getAllUsers = async (): Promise<UserProfile[]> => {
  const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
  const querySnapshot = await getDocs(q);
  
  return querySnapshot.docs.map(doc => ({
    uid: doc.id,
    ...doc.data()
  })) as UserProfile[];
};

export const getUsersWithPagination = async (
  pageLimit: number = 20,
  lastDoc?: any,
  searchEmail?: string
): Promise<{ users: UserProfile[], lastDoc: any, hasMore: boolean }> => {
  let q;
  
  if (searchEmail && searchEmail.trim()) {
    // Search by email using Firebase query
    q = query(
      collection(db, 'users'),
      where('email', '>=', searchEmail.toLowerCase()),
      where('email', '<=', searchEmail.toLowerCase() + '\uf8ff'),
      orderBy('email'),
      limit(pageLimit)
    );
    
    if (lastDoc) {
      q = query(q, startAfter(lastDoc));
    }
  } else {
    // Regular pagination without search
    q = query(
      collection(db, 'users'),
      orderBy('createdAt', 'desc'),
      limit(pageLimit)
    );
    
    if (lastDoc) {
      q = query(q, startAfter(lastDoc));
    }
  }
  
  const querySnapshot = await getDocs(q);
  
  // Ensure unique users by UID
  const uniqueUsers = new Map<string, UserProfile>();
  querySnapshot.docs.forEach(doc => {
    const userData = {
      uid: doc.id,
      ...doc.data()
    } as UserProfile;
    uniqueUsers.set(doc.id, userData);
  });
  
  const users = Array.from(uniqueUsers.values());
  const lastVisible = querySnapshot.docs[querySnapshot.docs.length - 1];
  const hasMore = querySnapshot.docs.length === pageLimit;
  
  return {
    users,
    lastDoc: lastVisible,
    hasMore
  };
};

export const searchUsersByEmail = async (
  email: string,
  pageLimit: number = 20
): Promise<{ users: UserProfile[], lastDoc: any, hasMore: boolean }> => {
  const q = query(
    collection(db, 'users'),
    where('email', '>=', email.toLowerCase()),
    where('email', '<=', email.toLowerCase() + '\uf8ff'),
    orderBy('email'),
    limit(pageLimit)
  );
  
  const querySnapshot = await getDocs(q);
  
  // Ensure unique users by UID
  const uniqueUsers = new Map<string, UserProfile>();
  querySnapshot.docs.forEach(doc => {
    const userData = {
      uid: doc.id,
      ...doc.data()
    } as UserProfile;
    uniqueUsers.set(doc.id, userData);
  });
  
  const users = Array.from(uniqueUsers.values());
  const lastVisible = querySnapshot.docs[querySnapshot.docs.length - 1];
  const hasMore = querySnapshot.docs.length === pageLimit;
  
  return {
    users,
    lastDoc: lastVisible,
    hasMore
  };
};

export const blockUser = async (uid: string, isBlocked: boolean): Promise<void> => {
  await updateUserProfile(uid, { isBlocked });
};

export const updateUserBalance = async (uid: string, newBalance: number): Promise<void> => {
  await updateUserProfile(uid, { balance: newBalance });
};

export const addUserBonus = async (uid: string, bonusAmount: number): Promise<void> => {
  // Get current user profile
  const userProfile = await getUserProfile(uid);
  if (!userProfile) {
    throw new Error('User not found');
  }

  // Calculate new values
  const newBonus = (userProfile.bonus || 0) + bonusAmount;
  const newTotalEarnings = userProfile.totalEarnings + bonusAmount;
  const newBalance = userProfile.balance + bonusAmount;

  // Update user profile with new values
  await updateUserProfile(uid, {
    bonus: newBonus,
    totalEarnings: newTotalEarnings,
    balance: newBalance,
  });
};

// Add salary: mirrors addUserBonus but writes to a separate aggregate field and history
export const addUserSalary = async (uid: string, salaryAmount: number): Promise<void> => {
  const userProfile = await getUserProfile(uid);
  if (!userProfile) {
    throw new Error('User not found');
  }

  const newSalary = (userProfile.salaryProgram || 0) + salaryAmount;
  const newTotalEarnings = userProfile.totalEarnings + salaryAmount;
  const newBalance = userProfile.balance + salaryAmount;

  await updateUserProfile(uid, {
    salaryProgram: newSalary,
    totalEarnings: newTotalEarnings,
    balance: newBalance,
  });
};

export const getUserBonusHistory = async (uid: string): Promise<{
  id: string;
  amount: number;
  addedBy: string;
  reason?: string;
  addedAt: Timestamp;
}[]> => {
  const q = query(
    collection(db, 'bonusHistory'),
    where('userId', '==', uid),
    orderBy('addedAt', 'desc')
  );
  
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as any[];
};

export const addBonusWithHistory = async (
  uid: string, 
  bonusAmount: number, 
  addedBy: string, 
  reason?: string
): Promise<void> => {
  // Add bonus to user profile
  await addUserBonus(uid, bonusAmount);
  
  // Record bonus history
  const bonusHistoryRef = collection(db, 'bonusHistory');
  await addDoc(bonusHistoryRef, {
    userId: uid,
    amount: bonusAmount,
    addedBy,
    reason: reason || 'Admin bonus',
    addedAt: Timestamp.now(),
  });
};

export const getUserSalaryHistory = async (uid: string): Promise<{
  id: string;
  amount: number;
  addedBy: string;
  reason?: string;
  addedAt: Timestamp;
}[]> => {
  const q = query(
    collection(db, 'salaryHistory'),
    where('userId', '==', uid),
    orderBy('addedAt', 'desc')
  );
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as any[];
};

export const addSalaryWithHistory = async (
  uid: string,
  salaryAmount: number,
  addedBy: string,
  reason?: string
): Promise<void> => {
  await addUserSalary(uid, salaryAmount);
  const salaryHistoryRef = collection(db, 'salaryHistory');
  await addDoc(salaryHistoryRef, {
    userId: uid,
    amount: salaryAmount,
    addedBy,
    reason: reason || 'Admin salary',
    addedAt: Timestamp.now(),
  });
};

export const getUserStats = async (): Promise<{
  totalUsers: number;
  activeUsers: number;
  blockedUsers: number;
  totalEarnings: number;
}> => {
  const usersQuery = query(collection(db, 'users'));
  const activeUsersQuery = query(collection(db, 'users'), where('newUser', '!=', true));
  const blockedUsersQuery = query(collection(db, 'users'), where('isBlocked', '==', true));
  
  const [usersSnapshot, activeUsersSnapshot, blockedUsersSnapshot] = await Promise.all([
    getDocs(usersQuery),
    getDocs(activeUsersQuery),
    getDocs(blockedUsersQuery)
  ]);
  
  // Calculate total earnings
  let totalEarnings = 0;
  usersSnapshot.docs.forEach(doc => {
    const userData = doc.data();
    totalEarnings += userData.totalEarnings || 0;
  });
  
  return {
    totalUsers: usersSnapshot.size,
    activeUsers: activeUsersSnapshot.size,
    blockedUsers: blockedUsersSnapshot.size,
    totalEarnings
  };
};

export const getAllWithdrawals = async (): Promise<Withdrawal[]> => {
  const q = query(collection(db, 'withdrawals'), orderBy('requestedAt', 'desc'));
  const querySnapshot = await getDocs(q);
  
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Withdrawal[];
};

export const getWithdrawalsWithPagination = async (
  status: 'pending' | 'approved' | 'rejected' | 'all' = 'all',
  pageLimit: number = 10,
  lastDoc?: any
): Promise<{ withdrawals: Withdrawal[], lastDoc: any, hasMore: boolean }> => {
  let q;
  
  if (status === 'all') {
    q = query(
      collection(db, 'withdrawals'),
      orderBy('requestedAt', 'desc'),
      limit(pageLimit)
    );
  } else {
    q = query(
      collection(db, 'withdrawals'),
      where('status', '==', status),
      orderBy('requestedAt', 'desc'),
      limit(pageLimit)
    );
  }
  
  if (lastDoc) {
    q = query(q, startAfter(lastDoc));
  }
  
  const querySnapshot = await getDocs(q);
  const withdrawals = querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Withdrawal[];
  
  const lastVisible = querySnapshot.docs[querySnapshot.docs.length - 1];
  const hasMore = querySnapshot.docs.length === pageLimit;
  
  return {
    withdrawals,
    lastDoc: lastVisible,
    hasMore
  };
};

export const getWithdrawalStats = async (): Promise<{
  pending: number;
  approved: number;
  rejected: number;
  total: number;
}> => {
  const pendingQuery = query(collection(db, 'withdrawals'), where('status', '==', 'pending'));
  const approvedQuery = query(collection(db, 'withdrawals'), where('status', '==', 'approved'));
  const rejectedQuery = query(collection(db, 'withdrawals'), where('status', '==', 'rejected'));
  
  const [pendingSnapshot, approvedSnapshot, rejectedSnapshot] = await Promise.all([
    getDocs(pendingQuery),
    getDocs(approvedQuery),
    getDocs(rejectedQuery)
  ]);
  
  return {
    pending: pendingSnapshot.size,
    approved: approvedSnapshot.size,
    rejected: rejectedSnapshot.size,
    total: pendingSnapshot.size + approvedSnapshot.size + rejectedSnapshot.size
  };
};

export const updateWithdrawalStatus = async (
  withdrawalId: string, 
  status: 'approved' | 'rejected', 
  notes?: string
): Promise<void> => {
  const withdrawalRef = doc(db, 'withdrawals', withdrawalId);
  
  // Get the withdrawal details first
  const withdrawalDoc = await getDoc(withdrawalRef);
  if (!withdrawalDoc.exists()) {
    throw new Error('Withdrawal not found');
  }
  
  const withdrawalData = withdrawalDoc.data() as Withdrawal;
  
  // Use transaction to ensure data consistency
  const batch = writeBatch(db);
  
  // Update withdrawal status
  batch.update(withdrawalRef, {
    status,
    processedAt: Timestamp.now(),
    notes,
  });
  
  // If rejected, restore the user's balance
  if (status === 'rejected') {
    const userRef = doc(db, 'users', withdrawalData.userId);
    const userProfile = await getUserProfile(withdrawalData.userId);
    if (userProfile) {
      batch.update(userRef, {
        balance: userProfile.balance + withdrawalData.amount,
      });
    }
  }
  
  // Commit the transaction
  await batch.commit();
};

// Maintenance mode functions
export interface MaintenanceConfig {
  isEnabled: boolean;
  message: string;
  title: string;
  estimatedTime?: string;
  updatedAt: Timestamp;
}

export interface WhatsAppConfig {
  id: string;
  groupLink: string;
  chatLink: string;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface StoreConfig {
  id: string;
  storeUrl: string;
  storeName: string;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export const getMaintenanceConfig = async (): Promise<MaintenanceConfig | null> => {
  try {
    const docRef = doc(db, 'config', 'maintenance');
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return docSnap.data() as MaintenanceConfig;
    }
    return null;
  } catch (error) {
    console.error('Error fetching maintenance config:', error);
    return null;
  }
};

export const setMaintenanceMode = async (
  isEnabled: boolean, 
  message: string = 'We are currently performing maintenance. Please check back soon.',
  title: string = 'Under Maintenance',
  estimatedTime?: string
): Promise<void> => {
  try {
    const maintenanceConfig: MaintenanceConfig = {
      isEnabled,
      message,
      title,
      estimatedTime,
      updatedAt: Timestamp.now(),
    };

    await setDoc(doc(db, 'config', 'maintenance'), maintenanceConfig);
  } catch (error) {
    console.error('Error setting maintenance mode:', error);
    throw error;
  }
};

// WhatsApp config functions
export const getWhatsAppConfig = async (): Promise<WhatsAppConfig | null> => {
  try {
    const docRef = doc(db, 'config', 'whatsapp');
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return docSnap.data() as WhatsAppConfig;
    }
    
    return null;
  } catch (error) {
    console.error('Error getting WhatsApp config:', error);
    throw error;
  }
};

export const setWhatsAppConfig = async (config: Partial<WhatsAppConfig>): Promise<void> => {
  try {
    const existingConfig = await getWhatsAppConfig();
    
    const whatsappConfig: WhatsAppConfig = {
      id: 'default',
      groupLink: config.groupLink || existingConfig?.groupLink || '',
      chatLink: config.chatLink || existingConfig?.chatLink || '',
      isActive: config.isActive !== undefined ? config.isActive : (existingConfig?.isActive ?? true),
      createdAt: existingConfig?.createdAt || Timestamp.now(),
      updatedAt: Timestamp.now(),
    };

    await setDoc(doc(db, 'config', 'whatsapp'), whatsappConfig);
  } catch (error) {
    console.error('Error setting WhatsApp config:', error);
    throw error;
  }
};

// Store config functions
export const getStoreConfig = async (): Promise<StoreConfig | null> => {
  try {
    const docRef = doc(db, 'config', 'store');
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return docSnap.data() as StoreConfig;
    }
    
    return null;
  } catch (error) {
    console.error('Error getting store config:', error);
    throw error;
  }
};

export const setStoreConfig = async (config: Partial<StoreConfig>): Promise<void> => {
  try {
    const existingConfig = await getStoreConfig();
    
    const storeConfig: StoreConfig = {
      id: 'default',
      storeUrl: config.storeUrl || existingConfig?.storeUrl || '',
      storeName: config.storeName || existingConfig?.storeName || 'Store',
      isActive: config.isActive !== undefined ? config.isActive : (existingConfig?.isActive ?? true),
      createdAt: existingConfig?.createdAt || Timestamp.now(),
      updatedAt: Timestamp.now(),
    };

    await setDoc(doc(db, 'config', 'store'), storeConfig);
  } catch (error) {
    console.error('Error setting store config:', error);
    throw error;
  }
};

// Plans functions
export const getPlans = async (): Promise<Plan[]> => {
  try {
    const plansRef = collection(db, 'plans');
    const q = query(plansRef, orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    
    const plans: Plan[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      plans.push({
        id: doc.id,
        title: data.title,
        price: data.price,
        adsEarning: data.adsEarning,
        refEarning: data.refEarning,
        indirectEarningLevels: data.indirectEarningLevels,
        indirectEarningPercentages: data.indirectEarningPercentages,
        description: data.description,
        features: data.features,
        isActive: data.isActive,
        createdAt: data.createdAt.toDate(),
        updatedAt: data.updatedAt.toDate(),
        minWithdrawalLimit: data.minWithdrawalLimit || 100
      });
    });
    
    return plans;
  } catch (error) {
    console.error('Error fetching plans:', error);
    throw error;
  }
};

export const getPlanById = async (planId: string): Promise<Plan | null> => {
  try {
    const planDoc = await getDoc(doc(db, 'plans', planId));
    
    if (planDoc.exists()) {
      const data = planDoc.data();
      return {
        id: planDoc.id,
        title: data.title,
        price: data.price,
        adsEarning: data.adsEarning,
        refEarning: data.refEarning,
        indirectEarningLevels: data.indirectEarningLevels,
        indirectEarningPercentages: data.indirectEarningPercentages,
        description: data.description,
        features: data.features,
        isActive: data.isActive,
        createdAt: data.createdAt.toDate(),
        updatedAt: data.updatedAt.toDate(),
        minWithdrawalLimit: data.minWithdrawalLimit || 100,
      };
    }
    
    return null;
  } catch (error) {
    console.error('Error fetching plan by ID:', error);
    throw error;
  }
};

export const createPlan = async (planData: Omit<Plan, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> => {
  try {
    const planRef = await addDoc(collection(db, 'plans'), {
      ...planData,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    
    return planRef.id;
  } catch (error) {
    console.error('Error creating plan:', error);
    throw error;
  }
};

export const updatePlan = async (planId: string, planData: Partial<Plan>): Promise<void> => {
  try {
    const planRef = doc(db, 'plans', planId);
    await updateDoc(planRef, {
      ...planData,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error('Error updating plan:', error);
    throw error;
  }
};

export const deletePlan = async (planId: string): Promise<void> => {
  try {
    const planRef = doc(db, 'plans', planId);
    await deleteDoc(planRef);
  } catch (error) {
    console.error('Error deleting plan:', error);
    throw error;
  }
};

// Seed default plans (for testing)
export const seedDefaultPlans = async (): Promise<void> => {
  try {
    const defaultPlans = [
      {
        title: 'Basic Plan',
        price: 0,
        adsEarning: 70,
        refEarning: 28,
        indirectEarningLevels: 2,
        indirectEarningPercentages: [5, 2],
        description: 'Perfect for getting started with ad watching',
        features: [
          'Watch ads and earn Rs. 70 per ad',
          'Direct referral earning: Rs. 28',
          '2-level indirect referral earning',
          'Basic support'
        ],
        isActive: true,
        minWithdrawalLimit: 100,
      },
      {
        title: 'Premium Plan',
        price: 8400,
        adsEarning: 140,
        refEarning: 70,
        indirectEarningLevels: 3,
        indirectEarningPercentages: [10, 5, 2],
        description: 'Enhanced earning potential with premium features',
        features: [
          'Watch ads and earn Rs. 140 per ad',
          'Direct referral earning: Rs. 70',
          '3-level indirect referral earning',
          'Priority support',
          'Advanced analytics'
        ],
        isActive: true,
        minWithdrawalLimit: 200,
      },
      {
        title: 'Pro Plan',
        price: 28000,
        adsEarning: 280,
        refEarning: 140,
        indirectEarningLevels: 5,
        indirectEarningPercentages: [15, 10, 5, 3, 1],
        description: 'Maximum earning potential with all features',
        features: [
          'Watch ads and earn Rs. 280 per ad',
          'Direct referral earning: Rs. 140',
          '5-level indirect referral earning',
          'VIP support',
          'Advanced analytics',
          'Exclusive ad opportunities',
          'Early access to new features'
        ],
        isActive: true,
        minWithdrawalLimit: 500,
      },
    ];

    for (const planData of defaultPlans) {
      await createPlan(planData);
    }
    
         console.log('Default plans seeded successfully');
   } catch (error) {
     console.error('Error seeding default plans:', error);
     throw error;
   }
 };

// Plan request functions
export const createPlanRequest = async (planRequestData: Omit<PlanRequest, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> => {
  try {
    const planRequestRef = await addDoc(collection(db, 'planRequests'), {
      ...planRequestData,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    
    return planRequestRef.id;
  } catch (error) {
    console.error('Error creating plan request:', error);
    throw error;
  }
};

export const getPlanRequests = async (status: string): Promise<PlanRequest[]> => {
  try {
    const planRequestsRef = collection(db, 'planRequests');
    const q = query(planRequestsRef, where('status', '==', status), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    
    const planRequests: PlanRequest[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      planRequests.push({
        id: doc.id,
        userId: data.userId,
        userEmail: data.userEmail,
        userName: data.userName,
        planId: data.planId,
        planTitle: data.planTitle,
        planPrice: data.planPrice,
        paymentMethodId: data.paymentMethodId,
        paymentMethodTitle: data.paymentMethodTitle,
        accountTitle: data.accountTitle,
        accountNumber: data.accountNumber,
        transactionId: data.transactionId,
        screenshotUrl: data.screenshotUrl,
        status: data.status,
        adminNotes: data.adminNotes,
        createdAt: data.createdAt.toDate(),
        updatedAt: data.updatedAt.toDate(),
        approvedAt: data.approvedAt?.toDate(),
        approvedBy: data.approvedBy,
        rejectedAt: data.rejectedAt?.toDate(),
        rejectedBy: data.rejectedBy,
        planMinWithdrawalLimit: data.planMinWithdrawalLimit,
      });
    });
    
    return planRequests;
  } catch (error) {
    console.error('Error fetching plan requests:', error);
    throw error;
  }
};

export const getUserPlanRequests = async (userId: string): Promise<PlanRequest[]> => {
  try {
    const planRequestsRef = collection(db, 'planRequests');
    const q = query(
      planRequestsRef, 
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    
    const planRequests: PlanRequest[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      planRequests.push({
        id: doc.id,
        userId: data.userId,
        userEmail: data.userEmail,
        userName: data.userName,
        planId: data.planId,
        planTitle: data.planTitle,
        planPrice: data.planPrice,
        paymentMethodId: data.paymentMethodId,
        paymentMethodTitle: data.paymentMethodTitle,
        accountTitle: data.accountTitle,
        accountNumber: data.accountNumber,
        transactionId: data.transactionId,
        screenshotUrl: data.screenshotUrl,
        status: data.status,
        adminNotes: data.adminNotes,
        createdAt: data.createdAt.toDate(),
        updatedAt: data.updatedAt.toDate(),
        approvedAt: data.approvedAt?.toDate(),
        approvedBy: data.approvedBy,
        rejectedAt: data.rejectedAt?.toDate(),
        rejectedBy: data.rejectedBy,
        planMinWithdrawalLimit: data.planMinWithdrawalLimit,
      });
    });
    
    return planRequests;
  } catch (error) {
    console.error('Error fetching user plan requests:', error);
    throw error;
  }
};

export const updatePlanRequestStatus = async (
  planRequestId: string, 
  status: 'approved' | 'rejected', 
  adminId: string,
  adminNotes?: string
): Promise<void> => {
  try {
    const planRequestRef = doc(db, 'planRequests', planRequestId);
    const updateData: any = {
      status,
      updatedAt: Timestamp.now(),
    };

    if (status === 'approved') {
      updateData.approvedAt = Timestamp.now();
      updateData.approvedBy = adminId;
    } else if (status === 'rejected') {
      updateData.rejectedAt = Timestamp.now();
      updateData.rejectedBy = adminId;
    }

    if (adminNotes) {
      updateData.adminNotes = adminNotes;
    }

    await updateDoc(planRequestRef, updateData);
  } catch (error) {
    console.error('Error updating plan request status:', error);
    throw error;
  }
};
export const getParentByUserId = async (userId: string): Promise<Record<string, any> | null> => {
  try {
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    return userDoc.data() || null;
  } catch (error) {
    
    throw error;
  }
};
export const checkTransactionIdExists = async (transactionId: string): Promise<boolean> => {
  try {
    const planRequestsRef = collection(db, 'planRequests');
    const q = query(planRequestsRef, where('transactionId', '==', transactionId));
    const querySnapshot = await getDocs(q);
    
    return !querySnapshot.empty;
  } catch (error) {
    console.error('Error checking transaction ID:', error);
    throw error;
  }
};

// Payment methods functions
export const getPaymentMethods = async (): Promise<PaymentMethod[]> => {
  try {
    const paymentMethodsRef = collection(db, 'paymentMethods');
    const q = query(paymentMethodsRef, orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    
    const paymentMethods: PaymentMethod[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      paymentMethods.push({
        id: doc.id,
        title: data.title,
        type: data.type,
        accountTitle: data.accountTitle,
        accountNumber: data.accountNumber,
        bankName: data.bankName,
        description: data.description,
        isActive: data.isActive,
        createdAt: data.createdAt.toDate(),
        updatedAt: data.updatedAt.toDate(),
      });
    });
    
    return paymentMethods;
  } catch (error) {
    console.error('Error fetching payment methods:', error);
    throw error;
  }
};

export const createPaymentMethod = async (paymentMethodData: Omit<PaymentMethod, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> => {
  try {
    const paymentMethodRef = await addDoc(collection(db, 'paymentMethods'), {
      ...paymentMethodData,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    
    return paymentMethodRef.id;
  } catch (error) {
    console.error('Error creating payment method:', error);
    throw error;
  }
};

export const updatePaymentMethod = async (paymentMethodId: string, paymentMethodData: Partial<PaymentMethod>): Promise<void> => {
  try {
    const paymentMethodRef = doc(db, 'paymentMethods', paymentMethodId);
    await updateDoc(paymentMethodRef, {
      ...paymentMethodData,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error('Error updating payment method:', error);
    throw error;
  }
};

export const deletePaymentMethod = async (paymentMethodId: string): Promise<void> => {
  try {
    const paymentMethodRef = doc(db, 'paymentMethods', paymentMethodId);
    await deleteDoc(paymentMethodRef);
  } catch (error) {
    console.error('Error deleting payment method:', error);
    throw error;
  }
};

// Seed default payment methods (for testing)
export const seedDefaultPaymentMethods = async (): Promise<void> => {
  try {
    const defaultPaymentMethods = [
      {
        title: 'HBL Bank Account',
        type: 'bank' as const,
        accountTitle: 'Earn with Ads',
        accountNumber: '1234-5678-9012-3456',
        bankName: 'Habib Bank Limited',
        description: 'Main business account for plan payments',
        isActive: true,
      },
      {
        title: 'EasyPaisa Account',
        type: 'easypaisa' as const,
        accountTitle: 'Earn with Ads',
        accountNumber: '0300-1234567',
        description: 'EasyPaisa mobile account for quick payments',
        isActive: true,
      },
      {
        title: 'JazzCash Account',
        type: 'jazzcash' as const,
        accountTitle: 'Earn with Ads',
        accountNumber: '0300-7654321',
        description: 'JazzCash mobile account for digital payments',
        isActive: true,
      },
    ];

    for (const paymentMethodData of defaultPaymentMethods) {
      await createPaymentMethod(paymentMethodData);
    }
    
    console.log('Default payment methods seeded successfully');
  } catch (error) {
    console.error('Error seeding default payment methods:', error);
    throw error;
  }
};
export const setWithdrawalRequestsEnabledFirebase = async (checked: boolean) => {
  try {
    const maintenanceConfigRef = doc(db, 'config', 'withdrawalRequests');
    await updateDoc(maintenanceConfigRef, {
      isEnabled: checked,
    });
  } catch (error) {
    console.error('Error updating withdrawal requests status:', error);
    throw error;
  }
};
export const getWithdrawalRequestsEnabled = async (): Promise<boolean> => {
  try {
    const maintenanceConfigRef = doc(db, 'config', 'withdrawalRequests');
    const docSnap = await getDoc(maintenanceConfigRef);
    return docSnap.data()?.isEnabled || false;
  } catch (error) {
    console.error('Error getting withdrawal requests status:', error);
    throw error;
  }
};

// Search users by email and return their user IDs
export const searchUsersByEmailForIds = async (email: string): Promise<string[]> => {
  try {
    const q = query(
      collection(db, 'users'),
      where('email', '>=', email.toLowerCase()),
      where('email', '<=', email.toLowerCase() + '\uf8ff'),
      orderBy('email')
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => doc.id);
  } catch (error) {
    console.error('Error searching users by email for IDs:', error);
    throw error;
  }
};

// Search withdrawals by user IDs
export const searchWithdrawalsByUserIds = async (
  userIds: string[],
  status: 'pending' | 'approved' | 'rejected' | 'all' = 'all',
  pageLimit: number = 10,
  lastDoc?: any
): Promise<{ withdrawals: Withdrawal[], lastDoc: any, hasMore: boolean }> => {
  try {
    if (userIds.length === 0) {
      return {
        withdrawals: [],
        lastDoc: null,
        hasMore: false
      };
    }

    let q;
    
    if (status === 'all') {
      q = query(
        collection(db, 'withdrawals'),
        where('userId', 'in', userIds),
        orderBy('requestedAt', 'desc'),
        limit(pageLimit)
      );
    } else {
      q = query(
        collection(db, 'withdrawals'),
        where('userId', 'in', userIds),
        where('status', '==', status),
        orderBy('requestedAt', 'desc'),
        limit(pageLimit)
      );
    }
    
    if (lastDoc) {
      q = query(q, startAfter(lastDoc));
    }
    
    const querySnapshot = await getDocs(q);
    const withdrawals = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Withdrawal[];
    
    const lastVisible = querySnapshot.docs[querySnapshot.docs.length - 1];
    const hasMore = querySnapshot.docs.length === pageLimit;
    
    return {
      withdrawals,
      lastDoc: lastVisible,
      hasMore
    };
  } catch (error) {
    console.error('Error searching withdrawals by user IDs:', error);
    throw error;
  }
};

// Combined search function for withdrawals by email
export const searchWithdrawalsByEmail = async (
  email: string,
  status: 'pending' | 'approved' | 'rejected' | 'all' = 'all',
  pageLimit: number = 10,
  lastDoc?: any
): Promise<{ withdrawals: Withdrawal[], lastDoc: any, hasMore: boolean }> => {
  try {
    // First, get user IDs that match the email
    const userIds = await searchUsersByEmailForIds(email);
    
    // Then, search withdrawals using those user IDs
    return await searchWithdrawalsByUserIds(userIds, status, pageLimit, lastDoc);
  } catch (error) {
    console.error('Error searching withdrawals by email:', error);
    throw error;
  }
};

// ==================== GAME PLANS FUNCTIONS ====================

export const getGamePlans = async (): Promise<GamePlan[]> => {
  try {
    const gamePlansRef = collection(db, 'gamePlans');
    const q = query(gamePlansRef, where('isActive', '==', true), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    
    const gamePlans: GamePlan[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      gamePlans.push({
        id: doc.id,
        title: data.title,
        description: data.description,
        price: data.price,
        gameUrl: data.gameUrl,
        rewardAmount: data.rewardAmount,
        isActive: data.isActive,
        createdAt: data.createdAt.toDate(),
        updatedAt: data.updatedAt.toDate(),
      });
    });
    
    return gamePlans;
  } catch (error) {
    console.error('Error fetching game plans:', error);
    throw error;
  }
};

export const getAllGamePlans = async (): Promise<GamePlan[]> => {
  try {
    const gamePlansRef = collection(db, 'gamePlans');
    const q = query(gamePlansRef, orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    
    const gamePlans: GamePlan[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      gamePlans.push({
        id: doc.id,
        title: data.title,
        description: data.description,
        price: data.price,
        gameUrl: data.gameUrl,
        rewardAmount: data.rewardAmount,
        isActive: data.isActive,
        createdAt: data.createdAt.toDate(),
        updatedAt: data.updatedAt.toDate(),
      });
    });
    
    return gamePlans;
  } catch (error) {
    console.error('Error fetching all game plans:', error);
    throw error;
  }
};

export const getGamePlanById = async (gamePlanId: string): Promise<GamePlan | null> => {
  try {
    const gamePlanRef = doc(db, 'gamePlans', gamePlanId);
    const gamePlanSnap = await getDoc(gamePlanRef);
    
    if (gamePlanSnap.exists()) {
      const data = gamePlanSnap.data();
      return {
        id: gamePlanSnap.id,
        title: data.title,
        description: data.description,
        price: data.price,
        gameUrl: data.gameUrl,
        rewardAmount: data.rewardAmount,
        isActive: data.isActive,
        createdAt: data.createdAt.toDate(),
        updatedAt: data.updatedAt.toDate(),
      };
    }
    
    return null;
  } catch (error) {
    console.error('Error fetching game plan:', error);
    throw error;
  }
};

export const createGamePlan = async (gamePlanData: Omit<GamePlan, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> => {
  try {
    const gamePlanRef = await addDoc(collection(db, 'gamePlans'), {
      ...gamePlanData,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    
    return gamePlanRef.id;
  } catch (error) {
    console.error('Error creating game plan:', error);
    throw error;
  }
};

export const updateGamePlan = async (gamePlanId: string, gamePlanData: Partial<GamePlan>): Promise<void> => {
  try {
    const gamePlanRef = doc(db, 'gamePlans', gamePlanId);
    await updateDoc(gamePlanRef, {
      ...gamePlanData,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error('Error updating game plan:', error);
    throw error;
  }
};

export const deleteGamePlan = async (gamePlanId: string): Promise<void> => {
  try {
    const gamePlanRef = doc(db, 'gamePlans', gamePlanId);
    await deleteDoc(gamePlanRef);
  } catch (error) {
    console.error('Error deleting game plan:', error);
    throw error;
  }
};

// ==================== GAME SUBMISSIONS FUNCTIONS ====================

// Image compression utility
const compressImage = async (file: File, maxSizeKB: number): Promise<File> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const maxDimension = 1920;
        
        if (width > height && width > maxDimension) {
          height = (height * maxDimension) / width;
          width = maxDimension;
        } else if (height > maxDimension) {
          width = (width * maxDimension) / height;
          height = maxDimension;
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        
        let quality = 0.9;
        const maxSizeBytes = maxSizeKB * 1024;
        
        const tryCompress = () => {
          canvas.toBlob(
            (blob) => {
              if (blob) {
                if (blob.size <= maxSizeBytes || quality <= 0.1) {
                  const compressedFile = new File([blob], file.name, {
                    type: 'image/jpeg',
                    lastModified: Date.now(),
                  });
                  resolve(compressedFile);
                } else {
                  quality -= 0.1;
                  tryCompress();
                }
              } else {
                reject(new Error('Failed to compress image'));
              }
            },
            'image/jpeg',
            quality
          );
        };
        
        tryCompress();
      };
    };
    reader.onerror = reject;
  });
};

export const submitGameScreenshot = async (
  userId: string,
  userName: string,
  userEmail: string,
  gamePlanId: string,
  gamePlanTitle: string,
  screenshotFile: File,
  rewardAmount: number
): Promise<string> => {
  try {
    // Compress and convert screenshot to data URL for Firestore storage
    let screenshotDataUrl = '';
    if (screenshotFile) {
      try {
        // Compress image to reduce file size
        const compressedImage = await compressImage(screenshotFile, 1048487); // 1MB limit
        console.log('Screenshot compressed successfully');
        
        // Convert compressed file to base64 data URL
        const reader = new FileReader();
        screenshotDataUrl = await new Promise((resolve, reject) => {
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(compressedImage);
        });
        console.log('Compressed screenshot converted to data URL for Firestore storage');
      } catch (processingError) {
        console.error('Screenshot processing failed:', processingError);
        throw new Error(`Screenshot processing failed: ${String(processingError)}`);
      }
    }

    // Create game submission
    const submissionRef = await addDoc(collection(db, 'gameSubmissions'), {
      userId,
      userName,
      userEmail,
      gamePlanId,
      gamePlanTitle,
      screenshotUrl: screenshotDataUrl,
      status: 'pending',
      submittedAt: Timestamp.now(),
      rewardAmount,
    });

    return submissionRef.id;
  } catch (error) {
    console.error('Error submitting game screenshot:', error);
    throw error;
  }
};

export const getGameSubmissions = async (status?: 'pending' | 'approved' | 'rejected'): Promise<GameSubmission[]> => {
  try {
    const submissionsRef = collection(db, 'gameSubmissions');
    let q;
    
    if (status) {
      q = query(submissionsRef, where('status', '==', status), orderBy('submittedAt', 'desc'));
    } else {
      q = query(submissionsRef, orderBy('submittedAt', 'desc'));
    }
    
    const querySnapshot = await getDocs(q);
    
    const submissions: GameSubmission[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      submissions.push({
        id: doc.id,
        userId: data.userId,
        userName: data.userName,
        userEmail: data.userEmail,
        gamePlanId: data.gamePlanId,
        gamePlanTitle: data.gamePlanTitle,
        screenshotUrl: data.screenshotUrl,
        status: data.status,
        submittedAt: data.submittedAt,
        reviewedAt: data.reviewedAt,
        reviewedBy: data.reviewedBy,
        rejectionReason: data.rejectionReason,
        rewardAmount: data.rewardAmount,
      });
    });
    
    return submissions;
  } catch (error) {
    console.error('Error fetching game submissions:', error);
    throw error;
  }
};

export const getUserGameSubmissions = async (userId: string): Promise<GameSubmission[]> => {
  try {
    const submissionsRef = collection(db, 'gameSubmissions');
    const q = query(submissionsRef, where('userId', '==', userId), orderBy('submittedAt', 'desc'));
    const querySnapshot = await getDocs(q);
    
    const submissions: GameSubmission[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      submissions.push({
        id: doc.id,
        userId: data.userId,
        userName: data.userName,
        userEmail: data.userEmail,
        gamePlanId: data.gamePlanId,
        gamePlanTitle: data.gamePlanTitle,
        screenshotUrl: data.screenshotUrl,
        status: data.status,
        submittedAt: data.submittedAt,
        reviewedAt: data.reviewedAt,
        reviewedBy: data.reviewedBy,
        rejectionReason: data.rejectionReason,
        rewardAmount: data.rewardAmount,
      });
    });
    
    return submissions;
  } catch (error) {
    console.error('Error fetching user game submissions:', error);
    throw error;
  }
};

export const getUserPendingSubmission = async (userId: string): Promise<GameSubmission | null> => {
  try {
    const submissionsRef = collection(db, 'gameSubmissions');
    const q = query(
      submissionsRef,
      where('userId', '==', userId),
      where('status', '==', 'pending')
    );
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const doc = querySnapshot.docs[0];
      const data = doc.data();
      return {
        id: doc.id,
        userId: data.userId,
        userName: data.userName,
        userEmail: data.userEmail,
        gamePlanId: data.gamePlanId,
        gamePlanTitle: data.gamePlanTitle,
        screenshotUrl: data.screenshotUrl,
        status: data.status,
        submittedAt: data.submittedAt,
        reviewedAt: data.reviewedAt,
        reviewedBy: data.reviewedBy,
        rejectionReason: data.rejectionReason,
        rewardAmount: data.rewardAmount,
      };
    }
    
    return null;
  } catch (error) {
    console.error('Error fetching user pending submission:', error);
    throw error;
  }
};

export const approveGameSubmission = async (
  submissionId: string,
  adminId: string,
  adminName: string
): Promise<void> => {
  try {
    const submissionRef = doc(db, 'gameSubmissions', submissionId);
    const submissionDoc = await getDoc(submissionRef);
    
    if (!submissionDoc.exists()) {
      throw new Error('Submission not found');
    }
    
    const submissionData = submissionDoc.data();
    
    // Update submission status
    await updateDoc(submissionRef, {
      status: 'approved',
      reviewedAt: Timestamp.now(),
      reviewedBy: adminName,
    });
    
    // Update user balance and earnings
    const userRef = doc(db, 'users', submissionData.userId);
    await updateDoc(userRef, {
      balance: increment(submissionData.rewardAmount),
      totalEarnings: increment(submissionData.rewardAmount),
      gameBonus: increment(submissionData.rewardAmount),
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error('Error approving game submission:', error);
    throw error;
  }
};

export const rejectGameSubmission = async (
  submissionId: string,
  adminId: string,
  adminName: string,
  rejectionReason: string
): Promise<void> => {
  try {
    const submissionRef = doc(db, 'gameSubmissions', submissionId);
    
    await updateDoc(submissionRef, {
      status: 'rejected',
      reviewedAt: Timestamp.now(),
      reviewedBy: adminName,
      rejectionReason,
    });
  } catch (error) {
    console.error('Error rejecting game submission:', error);
    throw error;
  }
};

// ==================== GAME PLAN REQUESTS FUNCTIONS ====================

export const createGamePlanRequest = async (gamePlanRequestData: Omit<GamePlanRequest, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> => {
  try {
    const gamePlanRequestRef = await addDoc(collection(db, 'gamePlanRequests'), {
      ...gamePlanRequestData,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    
    return gamePlanRequestRef.id;
  } catch (error) {
    console.error('Error creating game plan request:', error);
    throw error;
  }
};

export const getGamePlanRequests = async (status?: 'pending' | 'approved' | 'rejected'): Promise<GamePlanRequest[]> => {
  try {
    const gamePlanRequestsRef = collection(db, 'gamePlanRequests');
    let q;
    
    if (status) {
      q = query(gamePlanRequestsRef, where('status', '==', status), orderBy('createdAt', 'desc'));
    } else {
      q = query(gamePlanRequestsRef, orderBy('createdAt', 'desc'));
    }
    
    const querySnapshot = await getDocs(q);
    
    const gamePlanRequests: GamePlanRequest[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      gamePlanRequests.push({
        id: doc.id,
        userId: data.userId,
        userEmail: data.userEmail,
        userName: data.userName,
        gamePlanId: data.gamePlanId,
        gamePlanTitle: data.gamePlanTitle,
        gamePlanPrice: data.gamePlanPrice,
        paymentMethodId: data.paymentMethodId,
        paymentMethodTitle: data.paymentMethodTitle,
        accountTitle: data.accountTitle,
        accountNumber: data.accountNumber,
        transactionId: data.transactionId,
        screenshotUrl: data.screenshotUrl,
        status: data.status,
        adminNotes: data.adminNotes,
        createdAt: data.createdAt.toDate(),
        updatedAt: data.updatedAt.toDate(),
        approvedAt: data.approvedAt?.toDate(),
        approvedBy: data.approvedBy,
        rejectedAt: data.rejectedAt?.toDate(),
        rejectedBy: data.rejectedBy,
      });
    });
    
    return gamePlanRequests;
  } catch (error) {
    console.error('Error fetching game plan requests:', error);
    throw error;
  }
};

export const getUserGamePlanRequests = async (userId: string): Promise<GamePlanRequest[]> => {
  try {
    const gamePlanRequestsRef = collection(db, 'gamePlanRequests');
    const q = query(gamePlanRequestsRef, where('userId', '==', userId), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    
    const gamePlanRequests: GamePlanRequest[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      gamePlanRequests.push({
        id: doc.id,
        userId: data.userId,
        userEmail: data.userEmail,
        userName: data.userName,
        gamePlanId: data.gamePlanId,
        gamePlanTitle: data.gamePlanTitle,
        gamePlanPrice: data.gamePlanPrice,
        paymentMethodId: data.paymentMethodId,
        paymentMethodTitle: data.paymentMethodTitle,
        accountTitle: data.accountTitle,
        accountNumber: data.accountNumber,
        transactionId: data.transactionId,
        screenshotUrl: data.screenshotUrl,
        status: data.status,
        adminNotes: data.adminNotes,
        createdAt: data.createdAt.toDate(),
        updatedAt: data.updatedAt.toDate(),
        approvedAt: data.approvedAt?.toDate(),
        approvedBy: data.approvedBy,
        rejectedAt: data.rejectedAt?.toDate(),
        rejectedBy: data.rejectedBy,
      });
    });
    
    return gamePlanRequests;
  } catch (error) {
    console.error('Error fetching user game plan requests:', error);
    throw error;
  }
};

export const updateGamePlanRequestStatus = async (
  requestId: string,
  status: 'approved' | 'rejected',
  adminId: string,
  adminName: string,
  adminNotes?: string
): Promise<void> => {
  try {
    const gamePlanRequestRef = doc(db, 'gamePlanRequests', requestId);
    const gamePlanRequestDoc = await getDoc(gamePlanRequestRef);
    
    if (!gamePlanRequestDoc.exists()) {
      throw new Error('Game plan request not found');
    }
    
    const gamePlanRequestData = gamePlanRequestDoc.data();
    const updateData: any = {
      status,
      updatedAt: Timestamp.now(),
    };
    
    if (status === 'approved') {
      updateData.approvedAt = Timestamp.now();
      updateData.approvedBy = adminName;
      
      // Update user's game plan
      const userRef = doc(db, 'users', gamePlanRequestData.userId);
      await updateDoc(userRef, {
        gamePlanId: gamePlanRequestData.gamePlanId,
        updatedAt: Timestamp.now(),
      });
    } else if (status === 'rejected') {
      updateData.rejectedAt = Timestamp.now();
      updateData.rejectedBy = adminName;
    }
    
    if (adminNotes) {
      updateData.adminNotes = adminNotes;
    }
    
    await updateDoc(gamePlanRequestRef, updateData);
  } catch (error) {
    console.error('Error updating game plan request status:', error);
    throw error;
  }
};

export const checkGameTransactionIdExists = async (transactionId: string): Promise<boolean> => {
  try {
    const gamePlanRequestsRef = collection(db, 'gamePlanRequests');
    const q = query(gamePlanRequestsRef, where('transactionId', '==', transactionId));
    const querySnapshot = await getDocs(q);
    
    return !querySnapshot.empty;
  } catch (error) {
    console.error('Error checking game transaction ID:', error);
    throw error;
  }
};
