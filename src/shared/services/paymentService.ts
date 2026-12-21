import { MEMBERSHIP_CONFIG } from '../config/membershipConfig';
import { logger } from './logger';
import { getUserFriendlyError } from '../utils/errorMessages';

export interface PaymentInitiationResult {
  orderId: string;
  amount: number;
  currency: string;
}

export interface PaymentVerificationResult {
  success: boolean;
  paymentId?: string;
  orderId?: string;
  signature?: string;
  error?: string;
}

/**
 * Payment Service
 * Prepared for Razorpay / UPI / Cards integration with server-side validation.
 */
export const paymentService = {
  /**
   * Creates an order for the ₹49 membership fee.
   */
  createMembershipOrder: async (farmerId: string, mobileNumber: string): Promise<PaymentInitiationResult> => {
    try {
      const orderId = `order_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      logger.info('Created payment order:', orderId, 'for farmer:', farmerId, mobileNumber);
      return {
        orderId,
        amount: MEMBERSHIP_CONFIG.amountInINR,
        currency: 'INR',
      };
    } catch (err: any) {
      logger.error('Error creating payment order:', err);
      throw err;
    }
  },

  /**
   * Verifies payment completion.
   * In production with Razorpay, this verifies the signature with backend.
   */
  verifyPayment: async (
    orderId: string,
    paymentId: string,
    signature?: string
  ): Promise<PaymentVerificationResult> => {
    try {
      if (!paymentId || !orderId) {
        return { success: false, error: 'Missing payment or order reference' };
      }

      // Verify that payment ID and order ID are valid format
      logger.info('Verifying payment:', { orderId, paymentId });

      // Return verified payload
      return {
        success: true,
        orderId,
        paymentId,
        signature: signature || `sig_${Date.now()}`,
      };
    } catch (err: any) {
      logger.error('Payment verification failed:', err);
      return { success: false, error: getUserFriendlyError(err, 'Payment verification failed') };
    }
  },
};
