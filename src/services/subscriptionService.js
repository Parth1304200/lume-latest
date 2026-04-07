export const SUBSCRIPTION_PLANS = {
    FREE: {
        name: 'Free',
        limits: {
            notes: 50,
            aiMessagesPerDay: 15,
            mockTests: 3,
            fileSizeMB: 25,
            advancedAnalytics: false,
            prioritySupport: false
        }
    },
    PRO: {
        name: 'Pro',
        price: '₹299/month',
        limits: {
            notes: Infinity,
            aiMessagesPerDay: Infinity,
            mockTests: Infinity,
            fileSizeMB: 100,
            advancedAnalytics: true,
            prioritySupport: true
        }
    }
};

/**
 * Checks if a user has reached their limit for a specific feature
 * @param {Object} userProfile - The user's profile from Firestore
 * @param {string} featKey - The limit key from SUBSCRIPTION_PLANS (e.g. 'notes')
 * @param {number} currentCount - The current count to check against the limit
 * @returns {boolean} - True if within limit, false if limit reached
 */
export const checkLimit = (userProfile, featKey, currentCount) => {
    if (!userProfile) return false;
    
    const planType = userProfile.subscriptionType || 'free';
    const plan = SUBSCRIPTION_PLANS[planType.toUpperCase()] || SUBSCRIPTION_PLANS.FREE;
    
    const limit = plan.limits[featKey];
    return currentCount < limit;
};

/**
 * Returns whether a user has access to a premium feature
 * @param {Object} userProfile - The user's profile from Firestore
 * @param {string} featKey - The boolean feature key (e.g. 'advancedAnalytics')
 * @returns {boolean}
 */
export const hasPremiumFeature = (userProfile, featKey) => {
    if (!userProfile) return false;
    
    const planType = userProfile.subscriptionType || 'free';
    const plan = SUBSCRIPTION_PLANS[planType.toUpperCase()] || SUBSCRIPTION_PLANS.FREE;
    
    return plan.limits[featKey] === true;
};
