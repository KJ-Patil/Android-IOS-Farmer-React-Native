# FarmerLedger — Remaining Launch & Security Tasks

> **Code Status:** All safe client, local-storage, ledger, export, GPS, OCR, and Android/iOS config security fixes are **completed and verified** (`npx tsc --noEmit` = 0 errors, `npx eslint` = 0 errors).  
> **Live Database Status:** Hardened `firestore.rules` have been deployed to Firebase (`farmer-ledger-4e5be`).

---

## 1. When Connecting WhatsApp / Phone OTP

- [ ] **Remove Temporary Anonymous Fallback (`FINDING-AUTH-01`)**
  - **File:** `src/shared/hooks/useAuthStore.ts`
  - **What to do:** Remove the `signInAnonymously(auth)` fallback inside `verifyOtpWithFirebase` once real WhatsApp / Firebase Phone OTP verification is active, so every login maps to one permanent, verified user UID.

---

## 2. At Google Play Store Launch / Internal Testing Time

- [ ] **1. Connect Real ₹49 Payment (`FINDING-MEM-01`)**
  - **Recommended approach:** **Google Play Billing + RevenueCat** (done at Play Console Internal Testing stage so Google manages the 21-day trial timer & UPI/GPay/PhonePe payments on Google's servers).
  - **Files:** `src/shared/services/paymentService.ts`, `src/features/membership/screens/MembershipPaywallScreen.tsx`, `src/shared/hooks/useAuthStore.ts`

- [ ] **2. Lock Remaining Membership Fields in `firestore.rules` (`FINDING-FS-01`)**
  - **File:** `firestore.rules`
  - **What to do:** Once Play Billing / backend webhook handles activation, add `'membershipType'`, `'subscriptionStatus'`, `'paymentStatus'`, `'paidUntil'`, `'paymentReference'`, and `'status'` to the immutable `affectedKeys().hasAny([...])` list on `allow update`, then run:
    ```powershell
    npx firebase-tools deploy --only firestore:rules
    ```

- [ ] **3. Build Play Store Release with EAS (`FINDING-AND-01`)**
  - **File:** `eas.json` (`production` profile already configured)
  - **What to do:** Run EAS Production Build so Expo generates and stores your private Play Store keystore safely in the cloud (instead of `android/app/build.gradle` `signingConfigs.debug`):
    ```powershell
    npx eas-cli@latest build --platform android --profile production
    ```

- [ ] **4. Add "Delete Account" Button (`FINDING-AUTH-04`)**
  - **Required by:** Google Play Store & Apple App Store guidelines.
  - **Files:** `src/features/settings/screens/SettingsScreen.tsx`, `src/shared/hooks/useAuthStore.ts`, `firestore.rules`
  - **What to do:** Add a Delete Account flow with confirmation that deletes the user's subcollections, `/users/{uid}`, and Firebase Auth user (`deleteUser`).

- [ ] **5. Enable Firebase App Check & Run Online Dependency Checks (`FINDING-DEP-01`)**
  - **What to do:**
    - Enable **Firebase App Check** (Play Integrity for Android, DeviceCheck/App Attest for iOS) and restrict Google Cloud API keys by app package/SHA.
    - From an internet-connected terminal before publishing, run:
      ```powershell
      npm audit
      npx expo-doctor
      ```

---

## 3. Optional Extras (Only If You Enable These Features Later)

- [ ] **Firebase Cloud Storage (`storage.rules` + `FINDING-STG-02`)**
  - Only needed if/when you upload bill photos to Cloud Storage.
  - Enable Storage in Firebase Console (`farmer-ledger-4e5be/storage`) → click **Get Started** → deploy:
    ```powershell
    npx firebase-tools deploy --only storage
    ```
- [ ] **Web Public Hosting Security (`FINDING-WEB-02`)**
  - Only needed if hosting the Web build publicly: add CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and avoid publishing `.map` source maps.
- [ ] **Deep Link Route Validation (`FINDING-AND-03`)**
  - Only needed if adding external `farmerledger://` deep links: configure an explicit React Navigation `linking` allowlist in `src/app/providers/AppProvider.tsx`.

---

## Already Completed & Verified ✅

- Live Firestore rules deployed (`isOwner`, verified email alias, create trial defaults, locked `uid`/`farmerId`/`mobileNumber`/`trialStartAt`/`trialEndAt`/`createdAt`, positive ledger amounts, locked ledger/crop protection).
- Web Sign-Out fixed (`SecureStore` guarded on Web in `useAuthStore.ts`).
- Same-phone `AsyncStorage` cross-account leak fixed (`userStorage.ts`).
- Monotonic server-time check (`lastServerCheckAt` + backwards-clock tamper check in `useAuthStore.ts` & `membershipConfig.ts`).
- Atomic credit settlements (`runTransaction`), idempotent writes (`setDoc`), double-tap locks, and `deletePlot` crop cascade.
- CSV formula injection protection + export temp-file cleanup (`exportService.ts`).
- Crash stack trace hidden in production (`ErrorBoundary.tsx`), fake Nashik GPS fallback removed (`RegisterScreen.tsx`), OCR bounds (`OCRScannerModal.tsx`, `ocrService.ts`).
- Unused `ForgotPasswordScreen` removed (`AuthStack.tsx`), unused `RECORD_AUDIO` removed, `allowBackup="false"` persisted via Expo config plugin (`plugins/withAndroidBackupDisabled.js`), `enableShrinkResourcesInReleaseBuilds=true`.
