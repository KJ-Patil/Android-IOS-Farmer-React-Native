import { Timestamp } from 'firebase/firestore';

export interface BankDetails {
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  branchName: string;
}

export interface FamilyMember {
  name: string;
  relation: string;
  age?: number;
}

export type MembershipType = 'free' | 'paid' | 'gold' | 'premium';
export type SubscriptionStatus = 'trial' | 'active' | 'expired' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'paid' | 'pending' | 'failed';

export interface UserProfile {
  uid: string;
  fullName: string;
  mobileNumber: string;
  emailId: string;
  country?: string;
  village: string;
  taluka: string;
  district: string;
  state: string;
  pincode: string;
  geoLocation?: { lat: number; lng: number };
  language: 'en' | 'hi' | 'mr' | 'te' | 'ta' | 'kn' | 'bn' | 'gu' | 'ml' | 'pa' | 'od';
  membershipType: MembershipType;
  trialStartAt?: Timestamp;
  trialEndAt?: Timestamp;
  subscriptionStatus?: SubscriptionStatus;
  paymentStatus?: PaymentStatus;
  paidUntil?: Timestamp | null;
  paymentReference?: string | null;
  lastServerCheckAt?: Timestamp | null;
  profilePhoto?: string;
  alternateMobile?: string;
  dateOfBirth?: string;
  aadhaarNumber?: string;
  farmerId?: string;
  pinHash?: string;
  pinSalt?: string;
  pinSetAt?: string;
  bankDetails?: BankDetails;
  familyMembers?: FamilyMember[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
  status: 'active' | 'inactive' | 'suspended';
}
