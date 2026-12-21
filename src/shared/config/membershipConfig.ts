import { Timestamp } from 'firebase/firestore';

/**
 * Membership and Trial Configuration
 * All durations and amounts are centralized here for easy configuration.
 */
export const MEMBERSHIP_CONFIG = {
  // Amount to pay in INR (₹)
  amountInINR: 49,

  // Free trial duration in days
  trialDurationDays: 10,

  // Configurable paid duration in days after payment (e.g. 30 days, 365 days, etc.)
  paidDurationDays: 30,

  // Grace period in days after expiry before total lockdown
  gracePeriodDays: 0,
};

export interface SubscriptionTimeContext {
  subscriptionStatus?: string;
  paymentStatus?: string;
  trialStartAt?: Timestamp | null;
  trialEndAt?: Timestamp | null;
  paidUntil?: Timestamp | null;
  updatedAt?: Timestamp | null;
  lastServerCheckAt?: Timestamp | null;
}

export function timestampToMillis(ts?: Timestamp | null): number | null {
  if (!ts) return null;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof (ts as any).seconds === 'number') return (ts as any).seconds * 1000;
  return null;
}

/**
 * Returns the monotonic effective current time (ms), never allowing the device clock
 * to move backward past the latest Google server timestamp seen for this account.
 */
export function getEffectiveNowMs(user?: SubscriptionTimeContext | null): number {
  const deviceNowMs = Date.now();
  if (!user) return deviceNowMs;
  const serverMs = Math.max(
    timestampToMillis(user.lastServerCheckAt) ?? 0,
    timestampToMillis(user.trialStartAt) ?? 0,
    timestampToMillis(user.updatedAt) ?? 0
  );
  return Math.max(deviceNowMs, serverMs);
}

export function getEffectiveTrialEndMs(
  trialEndAt?: Timestamp | null,
  user?: SubscriptionTimeContext | null
): number | null {
  const endMs = timestampToMillis(trialEndAt);
  const startMs = timestampToMillis(user?.trialStartAt);
  const maxEndMs =
    startMs !== null
      ? startMs + MEMBERSHIP_CONFIG.trialDurationDays * 24 * 60 * 60 * 1000
      : null;
  if (endMs !== null && maxEndMs !== null) return Math.min(endMs, maxEndMs);
  return endMs ?? maxEndMs;
}

/**
 * Helper to calculate remaining trial days using monotonic server-backed time.
 * Returns 0 if expired.
 */
export function calculateRemainingTrialDays(
  trialEndAt?: Timestamp | null,
  user?: SubscriptionTimeContext | null
): number {
  const endMs = getEffectiveTrialEndMs(trialEndAt, user);
  if (endMs === null) return 0;
  const effectiveNowMs = getEffectiveNowMs(user);
  const diffMs = endMs - effectiveNowMs;
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / (24 * 60 * 60 * 1000));
}

/**
 * Checks if a user's subscription access should be locked.
 * Returns true if the trial has expired and no active payment exists,
 * or if obvious backwards device-clock tampering is detected.
 */
export function checkIsSubscriptionLocked(user?: SubscriptionTimeContext | null): boolean {
  if (!user) return false;

  const deviceNowMs = Date.now();
  const maxAllowedClockSkewMs = 24 * 60 * 60 * 1000;
  const latestServerMs = Math.max(
    timestampToMillis(user.lastServerCheckAt) ?? 0,
    timestampToMillis(user.trialStartAt) ?? 0,
    timestampToMillis(user.updatedAt) ?? 0
  );

  // Detect backwards device-clock tampering against previously recorded server timestamps
  if (latestServerMs > 0 && deviceNowMs + maxAllowedClockSkewMs < latestServerMs) {
    return true;
  }

  const effectiveNowMs = Math.max(deviceNowMs, latestServerMs);

  // If user has paid and paidUntil is still in the future
  const paidUntilMs = timestampToMillis(user.paidUntil);
  if (user.paymentStatus === 'paid' && paidUntilMs !== null) {
    if (paidUntilMs > effectiveNowMs) {
      return false; // Active paid membership!
    }
  }

  // If user is explicitly active and paid (legacy without paidUntil)
  if (user.subscriptionStatus === 'active' && user.paymentStatus === 'paid' && paidUntilMs === null) {
    return false;
  }

  // If user is on trial, check if trial period has expired against effective server time
  const endMs = getEffectiveTrialEndMs(user.trialEndAt, user);
  if (endMs !== null && effectiveNowMs <= endMs) {
    return false; // Still within 10-day trial!
  }

  // If trial expired and not paid -> Locked!
  return true;
}
