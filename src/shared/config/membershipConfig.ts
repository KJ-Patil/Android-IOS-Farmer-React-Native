import { Timestamp } from 'firebase/firestore';

/**
 * Membership and Trial Configuration
 * All durations and amounts are centralized here for easy configuration.
 */
export const MEMBERSHIP_CONFIG = {
  // Amount to pay in INR (₹)
  amountInINR: 49,

  // Free trial duration in days
  trialDurationDays: 21,

  // Configurable paid duration in days after payment (e.g. 30 days, 365 days, etc.)
  paidDurationDays: 30,

  // Grace period in days after expiry before total lockdown
  gracePeriodDays: 0,
};

/**
 * Helper to calculate remaining trial days based on server timestamp.
 * Returns 0 if expired.
 */
export function calculateRemainingTrialDays(trialEndAt?: Timestamp | null): number {
  if (!trialEndAt) return 0;
  const nowMs = Date.now();
  const endMs = trialEndAt.toMillis ? trialEndAt.toMillis() : new Date((trialEndAt as any).seconds * 1000).getTime();
  const diffMs = endMs - nowMs;
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / (24 * 60 * 60 * 1000));
}

/**
 * Checks if a user's subscription access should be locked.
 * Returns true if the trial has expired and no active payment exists.
 */
export function checkIsSubscriptionLocked(user?: {
  subscriptionStatus?: string;
  paymentStatus?: string;
  trialEndAt?: Timestamp | null;
  paidUntil?: Timestamp | null;
} | null): boolean {
  if (!user) return false;

  // If user has paid and paidUntil is still in the future
  if (user.paymentStatus === 'paid' && user.paidUntil) {
    const paidUntilMs = user.paidUntil.toMillis
      ? user.paidUntil.toMillis()
      : new Date((user.paidUntil as any).seconds * 1000).getTime();
    if (paidUntilMs > Date.now()) {
      return false; // Active paid membership!
    }
  }

  // If user is explicitly active and paid
  if (user.subscriptionStatus === 'active' && user.paymentStatus === 'paid') {
    return false;
  }

  // If user is on trial, check if trial period has expired
  if (user.trialEndAt) {
    const endMs = user.trialEndAt.toMillis
      ? user.trialEndAt.toMillis()
      : new Date((user.trialEndAt as any).seconds * 1000).getTime();
    if (Date.now() <= endMs) {
      return false; // Still within 21-day trial!
    }
  }

  // If trial expired and not paid -> Locked!
  return true;
}
