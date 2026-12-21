import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../app/providers/ThemeProvider';
import { useAuthStore } from '../../../shared/hooks/useAuthStore';
import { MEMBERSHIP_CONFIG } from '../../../shared/config/membershipConfig';
import { paymentService } from '../../../shared/services/paymentService';
import { useLocalizedFormat } from '../../../shared/hooks/useLocalizedFormat';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  LogOut,
  RefreshCw,
  Sparkles,
  Lock,
} from 'lucide-react-native';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { fontSizes } from '../../../shared/utils/typography';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getUserFriendlyError } from '../../../shared/utils/errorMessages';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const WAVE_HEIGHT = 160;

export function MembershipPaywallScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { user, signOut, verifyAndActivateMembership, fetchUserProfile } = useAuthStore();
  const { fmtCurrency, toNative } = useLocalizedFormat();

  const [processing, setProcessing] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);

  const amount = MEMBERSHIP_CONFIG.amountInINR;

  const handlePayNow = async () => {
    if (processing) return;
    setProcessing(true);

    try {
      // 1. Initiate membership order
      const order = await paymentService.createMembershipOrder(
        user?.farmerId || user?.uid || 'farmer',
        user?.mobileNumber || ''
      );

      // 2. Process / verify payment
      // In production, Razorpay/UPI gateway opens here and returns paymentId
      const paymentId = `pay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const verification = await paymentService.verifyPayment(order.orderId, paymentId);

      if (!verification.success) {
        Alert.alert(t('error') || 'Payment Failed', verification.error || 'Payment could not be verified.');
        setProcessing(false);
        return;
      }

      // 3. Atomically activate paid membership in Firestore
      const activated = await verifyAndActivateMembership(paymentId);
      if (activated) {
        Alert.alert(
          t('success') || 'Success',
          t('membershipActivatedMsg') || 'Your ₹49 membership is now active! All your farm records are unlocked.'
        );
      } else {
        Alert.alert(t('error') || 'Error', t('membershipActivationFailed') || 'Could not activate membership. Please contact support.');
      }
    } catch (err: any) {
      Alert.alert(t('error') || 'Error', getUserFriendlyError(err, 'Payment processing error'));
    } finally {
      setProcessing(false);
    }
  };

  const handleCheckStatus = async () => {
    if (checkingStatus || !user) return;
    setCheckingStatus(true);
    try {
      const refreshed = await fetchUserProfile(user.uid);
      if (refreshed?.paymentStatus === 'paid' && refreshed?.subscriptionStatus === 'active') {
        Alert.alert(t('success') || 'Active', t('membershipActiveMsg') || 'Your membership is active! Enjoy full access.');
      } else {
        Alert.alert(
          t('status') || 'Payment Status',
          t('paymentPendingOrUnpaid') || 'Payment has not been received yet. Please tap Pay Now to continue.'
        );
      }
    } catch {
      Alert.alert(t('error') || 'Error', t('somethingWentWrong') || 'Could not refresh status');
    } finally {
      setCheckingStatus(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      t('signOut') || 'Sign Out',
      t('confirmSignOut') || 'Are you sure you want to sign out?',
      [
        { text: t('cancel') || 'Cancel', style: 'cancel' },
        { text: t('signOut') || 'Sign Out', style: 'destructive', onPress: signOut },
      ]
    );
  };

  const benefits = [
    t('benefitPlots') || 'Unlimited Plots, Gat Numbers & Soil Details',
    t('benefitCrops') || 'Full Crop Lifecycle & Sowing to Harvest Tracking',
    t('benefitLedger') || 'Money-In & Money-Out Ledger with OCR Bill Scan',
    t('benefitParty') || 'Party Ledger, Udhar & Credit Due Tracking',
    t('benefitReports') || 'Profit & Loss Statement (PDF & CSV Export)',
    t('benefitFarms') || 'Dairy, Poultry, Goat & Livestock Farm Notebooks',
    t('benefitCloud') || '100% Safe, Automatic Cloud Backup & Sync',
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Wave Header */}
      <View style={styles.waveContainer}>
        <Svg width={SCREEN_WIDTH} height={WAVE_HEIGHT} viewBox={`0 0 ${SCREEN_WIDTH} ${WAVE_HEIGHT}`}>
          <Defs>
            <LinearGradient id="paywallWaveGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#D97706" />
              <Stop offset="1" stopColor="#B45309" />
            </LinearGradient>
          </Defs>
          <Path
            d={`M0,0 L${SCREEN_WIDTH},0 L${SCREEN_WIDTH},${WAVE_HEIGHT * 0.75} Q${SCREEN_WIDTH * 0.75},${WAVE_HEIGHT * 1.0} ${SCREEN_WIDTH * 0.5},${WAVE_HEIGHT * 0.85} Q${SCREEN_WIDTH * 0.25},${WAVE_HEIGHT * 0.7} 0,${WAVE_HEIGHT * 0.9} Z`}
            fill="url(#paywallWaveGrad)"
          />
        </Svg>
        <View style={[styles.headerContent, { paddingTop: insets.top + 10 }]}>
          <View style={styles.headerRow}>
            <View style={styles.headerBadge}>
              <Lock size={14} color="#FDE047" />
              <Text style={styles.headerBadgeText}>{t('membershipRequired') || 'Membership Required'}</Text>
            </View>
            <TouchableOpacity onPress={handleSignOut} style={styles.signOutBtn} activeOpacity={0.7}>
              <LogOut size={16} color="#FFFFFF" />
              <Text style={styles.signOutText}>{t('signOut') || 'Sign Out'}</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.headerTitle}>🌾 {t('farmerLedgerMembership') || 'FarmerLedger Membership'}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Trial Expired Alert Banner */}
        <View style={[styles.alertBanner, { backgroundColor: colors.warning + '18', borderColor: colors.warning }]}>
          <AlertCircle size={22} color={colors.warning} style={{ marginTop: 2 }} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={[styles.alertTitle, { color: colors.foreground }]}>
              {t('trialExpiredTitle') || 'Your 10-Day Free Trial Has Ended'}
            </Text>
            <Text style={[styles.alertDesc, { color: colors.mutedFg }]}>
              {t('trialExpiredDesc') || 'Pay the one-time membership fee of ₹49 to continue using your FarmerLedger account.'}
            </Text>
          </View>
        </View>

        {/* Pricing Card */}
        <Card style={styles.pricingCard}>
          <View style={styles.pricingHeader}>
            <View>
              <Text style={[styles.planTitle, { color: colors.foreground }]}>
                {t('completeFarmerPlan') || 'Complete Farmer Access'}
              </Text>
              <Text style={{ color: colors.mutedFg, fontSize: fontSizes.sm, marginTop: 2 }}>
                {t('membershipFee') || 'One-time fee to unlock all farm tools'}
              </Text>
            </View>
            <View style={styles.priceWrap}>
              <Text style={[styles.priceAmount, { color: colors.primary }]}>{fmtCurrency(amount)}</Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {/* Reassurance Banner */}
          <View style={[styles.reassuranceBox, { backgroundColor: colors.primary + '12', borderColor: colors.primary + '30' }]}>
            <ShieldCheck size={20} color={colors.primary} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={[styles.reassuranceTitle, { color: colors.primary }]}>
                {t('dataSafeTitle') || 'Your Data is 100% Safe'}
              </Text>
              <Text style={{ color: colors.mutedFg, fontSize: fontSizes.xs, marginTop: 2 }}>
                {t('dataSafeDesc') || 'All your plots, crops, transactions, and bills are securely saved in the cloud. They will unlock immediately after payment.'}
              </Text>
            </View>
          </View>

          {/* Features List */}
          <Text style={[styles.benefitsHeading, { color: colors.foreground }]}>
            ✨ {t('whatYouGet') || 'Everything Included:'}
          </Text>
          <View style={styles.benefitsList}>
            {benefits.map((b, i) => (
              <View key={i} style={styles.benefitItem}>
                <CheckCircle2 size={16} color={colors.primary} style={{ marginTop: 2 }} />
                <Text style={[styles.benefitText, { color: colors.foreground }]}>{b}</Text>
              </View>
            ))}
          </View>
        </Card>

        {/* Action Buttons */}
        <View style={styles.actionContainer}>
          <TouchableOpacity
            onPress={handlePayNow}
            disabled={processing}
            activeOpacity={0.8}
            style={[
              styles.payButton,
              {
                backgroundColor: colors.primary,
                shadowColor: colors.primary,
                opacity: processing ? 0.7 : 1,
              },
            ]}
          >
            <CreditCard size={20} color="#FFFFFF" />
            <Text style={styles.payButtonText}>
              {processing ? t('processingPayment') || 'Processing Payment...' : `✓ ${t('payNow') || 'Pay'} ${fmtCurrency(amount)} ${t('toContinue') || 'to Continue'}`}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleCheckStatus}
            disabled={checkingStatus}
            activeOpacity={0.7}
            style={[styles.statusBtn, { borderColor: colors.border }]}
          >
            <RefreshCw size={16} color={colors.mutedFg} />
            <Text style={{ color: colors.mutedFg, fontWeight: '600', fontSize: fontSizes.sm, marginLeft: 6 }}>
              {checkingStatus ? t('checkingStatus') || 'Checking...' : t('checkPaymentStatus') || 'Already Paid? Check Status'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Account Details Footer */}
        <View style={styles.accountInfoFooter}>
          <Text style={{ color: colors.mutedFg, fontSize: fontSizes.xs }}>
            {t('registeredMobile') || 'Account Mobile'}: +{toNative('91')} {toNative(user?.mobileNumber || '')}
          </Text>
          {user?.farmerId ? (
            <Text style={{ color: colors.mutedFg, fontSize: fontSizes.xs, marginTop: 2 }}>
              {t('farmerId') || 'Farmer ID'}: {toNative(user.farmerId)}
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  waveContainer: { position: 'relative', width: '100%', height: WAVE_HEIGHT },
  headerContent: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.25)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, gap: 5 },
  headerBadgeText: { color: '#FDE047', fontSize: fontSizes.xs, fontWeight: '700', textTransform: 'uppercase' },
  signOutBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  signOutText: { color: '#FFFFFF', fontSize: fontSizes.xs, fontWeight: '600' },
  headerTitle: { color: '#FFFFFF', fontSize: fontSizes.xl, fontWeight: '800', marginTop: 12 },
  scroll: { padding: 16, paddingBottom: 40 },
  alertBanner: { flexDirection: 'row', padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 16 },
  alertTitle: { fontSize: fontSizes.base, fontWeight: '700' },
  alertDesc: { fontSize: fontSizes.sm, marginTop: 3, lineHeight: 18 },
  pricingCard: { padding: 16, marginBottom: 16 },
  pricingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  planTitle: { fontSize: fontSizes.lg, fontWeight: '800' },
  priceWrap: { alignItems: 'flex-end' },
  priceAmount: { fontSize: fontSizes.xxl, fontWeight: '900' },
  divider: { height: 1, marginVertical: 14 },
  reassuranceBox: { flexDirection: 'row', padding: 12, borderRadius: 10, borderWidth: 1, marginBottom: 16, alignItems: 'center' },
  reassuranceTitle: { fontSize: fontSizes.sm, fontWeight: '700' },
  benefitsHeading: { fontSize: fontSizes.base, fontWeight: '700', marginBottom: 10 },
  benefitsList: { gap: 10 },
  benefitItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  benefitText: { fontSize: fontSizes.sm, flex: 1, lineHeight: 19 },
  actionContainer: { marginTop: 8, gap: 12 },
  payButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, borderRadius: 14, gap: 8, elevation: 4, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
  payButtonText: { color: '#FFFFFF', fontSize: fontSizes.md, fontWeight: '800' },
  statusBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 12, borderWidth: 1 },
  accountInfoFooter: { alignItems: 'center', marginTop: 24 },
});
