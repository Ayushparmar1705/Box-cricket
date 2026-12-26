# Box Cricket — Mobile App (`mobileapp/`)

Player mobile app built with **Expo SDK 58** (`~58.0.25`), **React Native 0.88.1**, **React 19.3.0**, **Expo Router** (`~58.0.31`), and **TypeScript**.

> **Expo SDK 58 Rules:** Read [AGENTS.md](AGENTS.md) before modifying Expo/RN APIs or adding packages (`npx expo install <pkg>`). Always verify with `npx expo lint` and `npx tsc --noEmit`.

---

## 1. Configuration & Entry Points

| Item | Location | Notes |
| :--- | :--- | :--- |
| **Root Navigator** | [src/app/_layout.tsx](src/app/_layout.tsx) | Expo Router Stack (`headerShown: false`, dark theme `#070E08`) |
| **API Base URLs** | [Api.tsx](Api.tsx) | `LIVE_URL`: `auth_service`, `category_service`, `venue_service`, `booking_service` (Render) |
| **App Manifest** | [app.json](app.json) | Package `com.ayushparmarexpo.mobileapp`, schemes `mobileapp` / `boxcricket`, location permissions |
| **EAS Build Config** | [eas.json](eas.json), [build-apk.ps1](build-apk.ps1) | Android APK build via `npm run build:apk` |
| **Environment (`.env`)** | `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Note: `bookingService.ts` currently integrates with Razorpay endpoints |

---

## 2. Functionality Breakdown

### A. Auth & Session Bootstrap

| Screen / Module | Path | Responsibility |
| :--- | :--- | :--- |
| Bootstrap Redirect | `src/app/index.tsx` | Checks `AsyncStorage` (`token` / `authToken`) on launch and redirects |
| Login / Signup | `src/app/login.tsx`, `src/app/signup.tsx` | User authentication & player registration |
| Auth Service & JWT Utils | `src/services/authService.ts`, `src/utils/auth.ts` | `login`, `signup`, `decodeJwtPayload`, `isTokenExpired`, `validateStoredToken`, `clearAuthData` |

---

### B. Venue Discovery, Categories & Live Maps

| Screen / Component / Service | Path | Responsibility |
| :--- | :--- | :--- |
| Home Discovery | `src/app/home.tsx` | Search venues, filter by sports category, view rating summaries |
| Bottom Navigation | `src/components/BottomNavbar.tsx` | Shared bottom tab navigation |
| Live Venue Map | `src/components/LiveVenueMap.tsx` | `dark` / `satellite` / `streets` map modes, `expo-location` + Haversine distance |
| Cross-Platform Map WebView | `src/components/MapWebView.{tsx,native.tsx,web.tsx}` | Platform-specific WebView map wrapper |
| Venue Service | `src/services/venueService.ts` | `fetchVenues`, `fetchCategory`, `fetchVenue`, `fetchVenueRatingsSummary` |

---

### C. Venue Details, Reviews, Slot Booking & Payments

| Screen / Service | Path | Responsibility |
| :--- | :--- | :--- |
| Venue Details & Checkout | `src/app/Venuedetails.tsx` | Courts, pricing rules, reviews, slot selection, booking & Razorpay payment trigger |
| Payment Success | `src/app/payment-success.tsx` | Booking confirmation & receipt screen |
| Venue & Review APIs | `src/services/venueService.ts` | `fetchDescription`, `venueDescription`, `fetchVenueReviews`, `submitVenueReview` |
| Booking & Payment APIs | `src/services/bookingService.ts` | `getCourtBookings`, `createBooking`, `createPaymentOrder`, `initiateBookingOrder`, `verifyPayment`, `processBookingWithPayment`, `convertTo24HourTime`, `convertDateToBackendFormat` |

---

### D. Bookings History, Profile, Legal & Support

| Screen | Path | Responsibility |
| :--- | :--- | :--- |
| My Bookings | `src/app/bookings.tsx` | View user bookings (`getUserBookings`, `getBookingById`) & cancel (`cancelBooking`) |
| Player Profile | `src/app/profile.tsx` | Player profile info & logout |
| Legal & Support | `src/app/terms-service.tsx`, `src/app/support.tsx` | Terms of service & support screens |

---

## 3. Commands & Builds

```powershell
cd mobileapp
npm install

# Development
npx expo start          # Start Expo dev server
npx expo start --web    # Web target
npx expo run:android    # Local Android build
npx expo run:ios        # Local iOS build

# Verification (Required before finishing tasks)
npx expo lint           # ESLint
npx tsc --noEmit        # TypeScript check
npx expo-doctor         # Diagnose SDK 58 dependency issues

# Android APK via EAS
npm run build:apk       # Executes build-apk.ps1 (typecheck + eas build --profile preview)
```
