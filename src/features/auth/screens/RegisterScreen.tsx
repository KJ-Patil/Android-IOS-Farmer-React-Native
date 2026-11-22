import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, KeyboardAvoidingView, Dimensions, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../app/providers/ThemeProvider';
import { useAuthStore } from '../../../shared/hooks/useAuthStore';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { DatePickerInput } from '../../../components/ui/DatePickerInput';
import { SearchableDropdown } from '../../../components/ui/SearchableDropdown';
import * as Location from 'expo-location';
import { SUPPORTED_LANGUAGES } from '../../../shared/locales/i18n';
import { geoService } from '../../../shared/services/geoService';
import { fetchDistrictData, DistrictData } from '../../../shared/services/indiaPostalService';
import { MapPin } from 'lucide-react-native';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { fontSizes } from '../../../shared/utils/typography';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const WAVE_HEIGHT = 180;

export function RegisterScreen({ navigation, route }: any) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { register, requestOtp, verifyOtp, isLoading, error, clearError } = useAuthStore();

  const passedMobile = route?.params?.mobile || '';
  const [step, setStep] = useState(passedMobile ? 3 : 1);
  const [form, setForm] = useState({
    mobileNumber: passedMobile,
    otp: '',
    fullName: '',
    country: 'India',
    village: '',
    taluka: '',
    district: '',
    state: 'Maharashtra',
    pincode: '',
    aadhaarNumber: '',
    dateOfBirth: '',
    alternateMobile: '',
    emailId: '',
    geoLocation: undefined as { lat: number; lng: number } | undefined,
    language: i18n.language as 'en' | 'hi' | 'mr' | 'te' | 'ta' | 'kn' | 'bn' | 'gu' | 'ml' | 'pa' | 'od',
    membershipType: 'free' as 'free' | 'gold',
  });

  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [districtData, setDistrictData] = useState<DistrictData>({ talukas: [], pincodes: [], pincodesByTaluka: {}, villagesByTaluka: {} });
  const [talukaOptions, setTalukaOptions] = useState<string[]>([]);
  const [villageOptions, setVillageOptions] = useState<string[]>([]);
  const [locationLoading, setLocationLoading] = useState(false);
  const [districtLoading, setDistrictLoading] = useState(false);
  const [talukaLoading, setTalukaLoading] = useState(false);
  const [villageLoading, setVillageLoading] = useState(false);

  const updateForm = (key: string, value: any) => setForm((f) => ({ ...f, [key]: value }));

  const adminLabels = useMemo(() => {
    return geoService.getCountryLabels(form.country);
  }, [form.country]);

  const countryLevels = useMemo(() => {
    return geoService.getCountryLevelsCount(form.country);
  }, [form.country]);

  const countryOptions = useMemo(() => {
    return geoService.getCountryNames();
  }, []);

  const stateOptions = useMemo(() => {
    return geoService.getStates(form.country);
  }, [form.country]);

  const districtOptions = useMemo(() => {
    return geoService.getDistricts(form.country, form.state);
  }, [form.country, form.state]);

  const filteredPincodes = useMemo(() => {
    if (form.taluka && districtData.pincodesByTaluka[form.taluka]) {
      return districtData.pincodesByTaluka[form.taluka];
    }
    return districtData.pincodes;
  }, [form.taluka, districtData]);

  const handleCountrySelect = (country: string) => {
    setForm((f) => ({ ...f, country, state: '', district: '', taluka: '', pincode: '', village: '' }));
    setDistrictData({ talukas: [], pincodes: [], pincodesByTaluka: {}, villagesByTaluka: {} });
    setTalukaOptions([]);
    setVillageOptions([]);
  };

  const handleStateSelect = (state: string) => {
    setForm((f) => ({ ...f, state, district: '', taluka: '', pincode: '', village: '' }));
    setDistrictData({ talukas: [], pincodes: [], pincodesByTaluka: {}, villagesByTaluka: {} });
    setTalukaOptions([]);
    setVillageOptions([]);
  };

  const handleDistrictSelect = async (district: string) => {
    setForm((f) => ({ ...f, district, taluka: '', pincode: '', village: '' }));
    setDistrictData({ talukas: [], pincodes: [], pincodesByTaluka: {}, villagesByTaluka: {} });
    setTalukaOptions([]);
    setVillageOptions([]);
    if (!district.trim()) return;

    setDistrictLoading(true);
    setTalukaLoading(true);

    try {
      const [talukas, postalData] = await Promise.all([
        geoService.getTalukas(form.country, form.state, district),
        form.country.toLowerCase() === 'india' ? fetchDistrictData(district) : Promise.resolve(null),
      ]);

      setTalukaOptions(talukas);
      if (postalData) {
        setDistrictData(postalData);
      }
    } catch {
      // Keep empty if failed
    } finally {
      setDistrictLoading(false);
      setTalukaLoading(false);
    }
  };

  const handleTalukaSelect = async (taluka: string) => {
    setForm((f) => ({ ...f, taluka, village: '' }));
    setVillageOptions([]);
    if (!taluka.trim()) return;

    setVillageLoading(true);
    try {
      const villages = await geoService.getVillages(form.country, form.state, form.district, taluka);
      setVillageOptions(villages);
    } catch {
      // Keep empty if failed
    } finally {
      setVillageLoading(false);
    }
  };

  const handleDetectLocation = async () => {
    setLocationLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('locationPermissionDenied'));
        setLocationLoading(false);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});
      const geo = { lat: loc.coords.latitude, lng: loc.coords.longitude };
      updateForm('geoLocation', geo);

      const places = await Location.reverseGeocodeAsync({ latitude: geo.lat, longitude: geo.lng });
      if (places.length > 0) {
        const place = places[0];
        const detectedDistrict = place.district || place.subregion || '';
        const detectedState = place.region || '';
        const detectedPincode = place.postalCode || '';
        const detectedVillage = place.city || place.name || '';

        setForm((f) => ({
          ...f,
          geoLocation: geo,
          district: detectedDistrict || f.district,
          state: detectedState || f.state,
          pincode: detectedPincode || f.pincode,
          village: detectedVillage || f.village,
        }));

        if (detectedDistrict) {
          setDistrictLoading(true);
          const data = await fetchDistrictData(detectedDistrict);
          setDistrictData(data);
          setDistrictLoading(false);
        }
      }
    } catch {
      updateForm('geoLocation', { lat: 20.005, lng: 73.765 });
    }
    setLocationLoading(false);
  };

  const handleNext = async () => {
    clearError();
    setFormError('');
    setFieldErrors({});
    if (step === 1) {
      if (form.mobileNumber.length !== 10) {
        setFieldErrors({ mobileNumber: t('enterValidMobile') || 'Enter a valid 10-digit mobile number' });
        return;
      }
      await requestOtp(form.mobileNumber);
      setStep(2);
    } else if (step === 2) {
      if (form.otp.length !== 6) {
        setFieldErrors({ otp: t('enterValidOtp') || 'Enter a valid 6-digit OTP' });
        return;
      }
      const success = await verifyOtp(form.otp);
      if (success) setStep(3);
    } else if (step === 3) {
      const errors: Record<string, string> = {};
      if (!form.fullName.trim()) errors.fullName = t('required') || 'Required';
      if (!form.village.trim() && !form.district.trim()) errors.location = t('locationRequired') || 'Village or district is required';
      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        return;
      }
      setStep(4);
    } else if (step === 4) {
      await register({
        ...form,
        language: form.language,
        membershipType: form.membershipType,
      });
    }
  };

  const stepTitles = [t('mobileVerification'), t('otpVerification'), t('profileDetails'), t('preferences')];

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Wave Header */}
      <View style={styles.waveContainer}>
        <Svg width={SCREEN_WIDTH} height={WAVE_HEIGHT} viewBox={`0 0 ${SCREEN_WIDTH} ${WAVE_HEIGHT}`}>
          <Defs>
            <LinearGradient id="waveGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#16A34A" />
              <Stop offset="1" stopColor="#15803D" />
            </LinearGradient>
          </Defs>
          <Path
            d={`M0,0 L${SCREEN_WIDTH},0 L${SCREEN_WIDTH},${WAVE_HEIGHT * 0.65} Q${SCREEN_WIDTH * 0.75},${WAVE_HEIGHT * 0.95} ${SCREEN_WIDTH * 0.5},${WAVE_HEIGHT * 0.78} Q${SCREEN_WIDTH * 0.25},${WAVE_HEIGHT * 0.6} 0,${WAVE_HEIGHT * 0.85} Z`}
            fill="url(#waveGrad)"
          />
          <Path
            d={`M0,0 L${SCREEN_WIDTH},0 L${SCREEN_WIDTH},${WAVE_HEIGHT * 0.55} Q${SCREEN_WIDTH * 0.65},${WAVE_HEIGHT * 0.82} ${SCREEN_WIDTH * 0.4},${WAVE_HEIGHT * 0.7} Q${SCREEN_WIDTH * 0.15},${WAVE_HEIGHT * 0.58} 0,${WAVE_HEIGHT * 0.75} Z`}
            fill="#22C55E"
            opacity={0.3}
          />
        </Svg>
        <View style={styles.waveTitleWrap}>
          <Text style={styles.waveTitle}>{t('register')}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={[styles.stepLabel, { color: colors.mutedFg }]}>
          {t('step')} {step}/4 — {stepTitles[step - 1]}
        </Text>

        <View style={[styles.progressBar, { backgroundColor: colors.muted }]}>
          <View style={[styles.progressFill, { width: `${(step / 4) * 100}%`, backgroundColor: colors.primary }]} />
        </View>

        <Card style={{ marginTop: 20 }}>
          {step === 1 && (
            <Input
              label={t('mobileNumber')}
              placeholder={t('enterMobile')}
              value={form.mobileNumber}
              onChangeText={(v) => { updateForm('mobileNumber', v.replace(/[^0-9]/g, '').slice(0, 10)); setFieldErrors({}); }}
              keyboardType="phone-pad"
              maxLength={10}
              error={fieldErrors.mobileNumber}
            />
          )}

          {step === 2 && (
            <Input
              label={t('enterOtp')}
              placeholder="000000"
              value={form.otp}
              onChangeText={(v) => { updateForm('otp', v.replace(/[^0-9]/g, '').slice(0, 6)); setFieldErrors({}); }}
              keyboardType="number-pad"
              maxLength={6}
              error={fieldErrors.otp}
            />
          )}

          {step === 3 && (
            <>
              <Input label={t('fullName')} value={form.fullName} onChangeText={(v) => { updateForm('fullName', v); setFieldErrors((e) => ({ ...e, fullName: '' })); }} error={fieldErrors.fullName} />

              <TouchableOpacity
                onPress={handleDetectLocation}
                disabled={locationLoading}
                activeOpacity={0.7}
                style={[styles.detectBtn, { borderColor: colors.primary, backgroundColor: colors.primary + '10', borderRadius: colors.radius }]}
              >
                <MapPin size={18} color={colors.primary} />
                <Text style={{ color: colors.primary, fontWeight: '600', fontSize: fontSizes.base, marginLeft: 8 }}>
                  {locationLoading ? t('fetchingData') : t('detectLocation')}
                </Text>
              </TouchableOpacity>

              {form.geoLocation && (
                <Text style={{ color: colors.mutedFg, fontSize: fontSizes.sm, marginBottom: 12 }}>
                  {t('locationDetected')} — {form.geoLocation.lat.toFixed(4)}, {form.geoLocation.lng.toFixed(4)}
                </Text>
              )}

              <SearchableDropdown
                label={t('country') || 'Country'}
                placeholder={t('selectCountry') || 'Select Country'}
                value={form.country}
                options={countryOptions}
                onSelect={handleCountrySelect}
              />

              <SearchableDropdown
                label={adminLabels.level1}
                placeholder={adminLabels.selectLevel1}
                value={form.state}
                options={stateOptions}
                onSelect={handleStateSelect}
                disabled={!form.country}
              />

              <SearchableDropdown
                label={adminLabels.level2}
                placeholder={adminLabels.selectLevel2}
                value={form.district}
                options={districtOptions}
                onSelect={handleDistrictSelect}
                loading={districtLoading}
                disabled={!form.state}
                allowCustom
              />

              {countryLevels >= 3 && (
                <SearchableDropdown
                  label={adminLabels.level3}
                  placeholder={adminLabels.selectLevel3}
                  value={form.taluka}
                  options={talukaOptions.length > 0 ? talukaOptions : districtData.talukas}
                  onSelect={handleTalukaSelect}
                  disabled={!form.district}
                  loading={talukaLoading || districtLoading}
                  allowCustom
                />
              )}

              <SearchableDropdown
                label={adminLabels.postalCode}
                placeholder={adminLabels.selectPostalCode}
                value={form.pincode}
                options={filteredPincodes}
                onSelect={(v) => updateForm('pincode', v)}
                disabled={!form.district}
                allowCustom
              />

              {countryLevels >= 4 && (
                <SearchableDropdown
                  label={adminLabels.level4}
                  placeholder={adminLabels.selectLevel4}
                  value={form.village}
                  options={villageOptions}
                  onSelect={(v) => updateForm('village', v)}
                  disabled={!form.taluka}
                  loading={villageLoading}
                  allowCustom
                />
              )}

              {fieldErrors.location ? (
                <Text style={{ color: colors.destructive, fontSize: fontSizes.sm, marginBottom: 8 }}>{fieldErrors.location}</Text>
              ) : null}

              <Input label={t('aadhaarNumber')} value={form.aadhaarNumber} onChangeText={(v) => updateForm('aadhaarNumber', v.replace(/[^0-9]/g, '').slice(0, 12))} keyboardType="number-pad" maxLength={12} placeholder={t('optional')} />
              <DatePickerInput label={t('dateOfBirth')} value={form.dateOfBirth} onChange={(v) => updateForm('dateOfBirth', v)} />
              <Input label={t('alternateMobile')} placeholder={t('optional')} value={form.alternateMobile} onChangeText={(v) => updateForm('alternateMobile', v.replace(/[^0-9]/g, '').slice(0, 10))} keyboardType="phone-pad" maxLength={10} />
              <Input label={t('emailAddress')} placeholder={t('optional')} value={form.emailId} onChangeText={(v) => updateForm('emailId', v)} keyboardType="email-address" autoCapitalize="none" />
            </>
          )}

          {step === 4 && (
            <>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('language')}</Text>
              <View style={styles.languageGrid}>
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <TouchableOpacity
                    key={lang.code}
                    onPress={() => { updateForm('language', lang.code); i18n.changeLanguage(lang.code); }}
                    style={[
                      styles.langBtn,
                      {
                        borderColor: form.language === lang.code ? colors.primary : colors.border,
                        backgroundColor: form.language === lang.code ? colors.primary + '15' : colors.card,
                        borderRadius: colors.radius,
                      },
                    ]}
                  >
                    <Text style={{ color: form.language === lang.code ? colors.primary : colors.foreground, fontWeight: '600' }}>
                      {lang.nativeLabel}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.sectionTitle, { color: colors.foreground, marginTop: 20 }]}>{t('membership')}</Text>
              <View style={styles.optionRow}>
                {(['free', 'gold'] as const).map((tier) => (
                  <TouchableOpacity
                    key={tier}
                    onPress={() => updateForm('membershipType', tier)}
                    style={[
                      styles.optionBtn,
                      {
                        borderColor: form.membershipType === tier ? colors.primary : colors.border,
                        backgroundColor: form.membershipType === tier ? colors.primary + '15' : colors.card,
                        borderRadius: colors.radius,
                      },
                    ]}
                  >
                    <Text style={{ color: form.membershipType === tier ? colors.primary : colors.foreground, fontWeight: '600' }}>
                      {tier === 'free' ? t('free') : t('gold')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {(error || formError) && (
            <Text style={{ color: colors.destructive, marginTop: 12, fontSize: fontSizes.sm }}>{error || formError}</Text>
          )}
        </Card>

        <View style={styles.btnRow}>
          {step > 1 && (
            <Button title={t('back')} onPress={() => setStep(step - 1)} variant="outline" style={{ flex: 1, marginRight: 8 }} />
          )}
          <Button
            title={step === 4 ? t('submit') : t('next')}
            onPress={handleNext}
            loading={isLoading}
            style={{ flex: 1 }}
          />
        </View>

        <View style={styles.footer}>
          <Text style={{ color: colors.mutedFg }}>{t('alreadyHaveAccount')} </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={{ color: colors.primary, fontWeight: '600' }}>{t('login')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  waveContainer: { position: 'relative', width: '100%', height: WAVE_HEIGHT },
  waveTitleWrap: { position: 'absolute', top: 52, left: 24 },
  waveTitle: { color: '#FFFFFF', fontSize: fontSizes.xxl, fontWeight: '800' },
  scroll: { flexGrow: 1, padding: 24, paddingTop: 8 },
  stepLabel: { fontSize: fontSizes.base, fontWeight: '500', marginBottom: 8 },
  progressBar: { height: 4, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2 },
  sectionTitle: { fontSize: fontSizes.md, fontWeight: '600', marginBottom: 12 },
  optionRow: { flexDirection: 'row', gap: 12 },
  optionBtn: { flex: 1, borderWidth: 1.5, padding: 16, alignItems: 'center' },
  languageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  langBtn: { width: '30%', flexGrow: 1, borderWidth: 1.5, paddingVertical: 12, alignItems: 'center' },
  detectBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, paddingVertical: 12, marginBottom: 14 },
  btnRow: { flexDirection: 'row', marginTop: 20 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
});
