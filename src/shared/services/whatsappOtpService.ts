import { sha256Hex } from './pinService';
import { getUserFriendlyError } from '../utils/errorMessages';
import { logger } from './logger';

const WHATSAPP_OTP_EXPIRY_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_VERIFY_ATTEMPTS = 5;

export interface SendWhatsAppOtpResult {
  verificationId: string;
  maskedMobile: string;
  deliveryMode: 'whatsapp_api' | 'preview_fallback';
  previewOtp?: string;
}

export interface VerifyWhatsAppOtpResult {
  verified: boolean;
  error?: string;
}

interface PendingOtpSession {
  verificationId: string;
  mobile: string;
  otpHash: string;
  expiresAtMs: number;
  attempts: number;
}

const pendingSessions = new Map<string, PendingOtpSession>();
const lastSentByMobile = new Map<string, number>();

function getConfiguredWhatsAppApiUrl(): string {
  const raw = process.env.EXPO_PUBLIC_WHATSAPP_OTP_API_URL || '';
  return raw.trim().replace(/\/+$/, '');
}

function generateSixDigitOtp(): string {
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return String(100000 + (arr[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function maskMobileNumber(mobile: string): string {
  const clean = mobile.replace(/\D/g, '').slice(-10);
  if (clean.length < 4) return '+91 ******';
  return `+91 ••••••${clean.slice(-4)}`;
}

export const whatsappOtpService = {
  isLiveApiConfigured(): boolean {
    return getConfiguredWhatsAppApiUrl().length > 0;
  },

  async sendForgotPinOtp(mobileNumber: string): Promise<SendWhatsAppOtpResult> {
    const cleanMobile = mobileNumber.replace(/\D/g, '').slice(-10);
    if (!/^\d{10}$/.test(cleanMobile)) {
      throw new Error('Enter a valid 10-digit mobile number.');
    }

    const lastSent = lastSentByMobile.get(cleanMobile) || 0;
    const waitMs = RESEND_COOLDOWN_MS - (Date.now() - lastSent);
    if (waitMs > 0) {
      throw new Error(`Please wait ${Math.ceil(waitMs / 1000)}s before requesting another OTP.`);
    }

    const apiUrl = getConfiguredWhatsAppApiUrl();
    if (apiUrl) {
      const response = await fetch(`${apiUrl}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: 'whatsapp',
          purpose: 'forgot_pin',
          mobile: `91${cleanMobile}`,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || 'Failed to send WhatsApp OTP. Please try again.');
      }
      lastSentByMobile.set(cleanMobile, Date.now());
      return {
        verificationId: String(data?.verificationId || `wa_${Date.now()}_${cleanMobile}`),
        maskedMobile: maskMobileNumber(cleanMobile),
        deliveryMode: 'whatsapp_api',
      };
    }

    // Preview/local fallback until EXPO_PUBLIC_WHATSAPP_OTP_API_URL backend is connected
    const otp = generateSixDigitOtp();
    const verificationId = `wa_preview_${Date.now()}_${cleanMobile}`;
    pendingSessions.set(verificationId, {
      verificationId,
      mobile: cleanMobile,
      otpHash: sha256Hex(`${verificationId}:${otp}`),
      expiresAtMs: Date.now() + WHATSAPP_OTP_EXPIRY_MS,
      attempts: 0,
    });
    lastSentByMobile.set(cleanMobile, Date.now());
    logger.info('Generated WhatsApp OTP preview session for Forgot PIN.');

    return {
      verificationId,
      maskedMobile: maskMobileNumber(cleanMobile),
      deliveryMode: 'preview_fallback',
      previewOtp: otp,
    };
  },

  async verifyForgotPinOtp(
    verificationId: string,
    otp: string,
    mobileNumber: string
  ): Promise<VerifyWhatsAppOtpResult> {
    const cleanOtp = otp.replace(/\D/g, '');
    const cleanMobile = mobileNumber.replace(/\D/g, '').slice(-10);
    if (!/^\d{6}$/.test(cleanOtp)) {
      return { verified: false, error: 'Enter the 6-digit OTP sent to WhatsApp.' };
    }

    const apiUrl = getConfiguredWhatsAppApiUrl();
    if (apiUrl && !verificationId.startsWith('wa_preview_')) {
      try {
        const response = await fetch(`${apiUrl}/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            channel: 'whatsapp',
            purpose: 'forgot_pin',
            verificationId,
            mobile: `91${cleanMobile}`,
            otp: cleanOtp,
          }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data?.verified) {
          return {
            verified: false,
            error: data?.message || 'Invalid or expired WhatsApp OTP.',
          };
        }
        return { verified: true };
      } catch (err: any) {
        return {
          verified: false,
          error: getUserFriendlyError(err, 'Could not verify WhatsApp OTP. Check internet connection.'),
        };
      }
    }

    const session = pendingSessions.get(verificationId);
    if (!session || session.mobile !== cleanMobile) {
      return { verified: false, error: 'OTP session expired. Request a new WhatsApp OTP.' };
    }

    if (Date.now() > session.expiresAtMs) {
      pendingSessions.delete(verificationId);
      return { verified: false, error: 'WhatsApp OTP has expired. Request a new one.' };
    }

    if (session.attempts >= MAX_VERIFY_ATTEMPTS) {
      pendingSessions.delete(verificationId);
      return { verified: false, error: 'Too many wrong OTP attempts. Request a new OTP.' };
    }

    session.attempts += 1;
    const candidateHash = sha256Hex(`${verificationId}:${cleanOtp}`);
    if (candidateHash !== session.otpHash) {
      return { verified: false, error: 'Incorrect WhatsApp OTP. Please try again.' };
    }

    pendingSessions.delete(verificationId);
    return { verified: true };
  },
};
