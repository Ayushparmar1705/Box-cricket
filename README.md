# Box Cricket — Web Frontend (`boxcricket/`)

Multi-role web application (Player, Turf Owner, Super Admin) built with **React 19.2**, **TypeScript 6.0**, **Vite 8.3**, **Tailwind CSS 3.4**, **React Router 7.18**, **Leaflet / MapTiler SDK**, and **Recharts**.

---

## 1. Configuration & Entry Points

| Item | Location | Notes |
| :--- | :--- | :--- |
| **Router** | [src/App.tsx](src/App.tsx) | Public, Player, Owner (`OwnerLayout`), and Admin (`AdminLayout`) routes |
| **API Base URLs** | [src/api/Api.ts](src/api/Api.ts) | Hosted `*.onrender.com` URLs for all services except `staff` (`http://localhost:3039`) |
| **Environment (`.env`)** | `VITE_MAPTILER_API_KEY` | MapTiler key used for venue coordinate picking & map tiles |

---

## 2. Functionality Breakdown

### A. Authentication, Onboarding & Static Pages

| Route(s) | Page | Service / Hook | Functionality |
| :--- | :--- | :--- | :--- |
| `/`, `/login`, `/player-login` | `PlayerLogin.tsx` | `authService.ts`, `useLogin.ts`, `usePlayerAuth.ts` | Player sign-in & JWT storage |
| `/register`, `/player-register` | `PlayerRegister.tsx` | `authService.ts` | Player registration |
| `/owner-register` | `OwnerRegister.tsx` | `ProfileService.ts` (`OwnerrequestApi`) | Owner KYC signup + PAN/Aadhaar upload |
| `/admin-login` | `AdminLogin.tsx` | `authService.ts`, `useLogin.ts` | Super Admin / Admin sign-in |
| `/terms-service`, `/support` | `TermsOfService.tsx`, `SupportPage.tsx` | — | Terms of service & support info |

---

### B. Player Experience

| Route(s) | Page | Services | Functionality |
| :--- | :--- | :--- | :--- |
| `/player-dashboard` | `PlayerDashboard.tsx` | `venueService.ts`, `courtService.ts`, `bookingService.ts` | Venue discovery, court inspection, booking flow |
| `/player-profile`, `/profile` | `PlayerProfile.tsx` | `authService.ts` (`viewProfile`, `updateProfileApi`, `changePasswordApi`) | View/edit profile & change password |

---

### C. Turf Owner Portal (`OwnerLayout.tsx`)

All owner routes render inside [src/Components/Layout/OwnerLayout.tsx](src/Components/Layout/OwnerLayout.tsx).

| Route | Page | Services / Components | Functionality |
| :--- | :--- | :--- | :--- |
| `/owner-dashboard` | `OwnerDashboard.tsx` | `bookingService.ts` (`fetchOwnerSummaryApi`), `recharts` | Revenue, booking KPIs, and notifications |
| `/owner-venues` | `VenueManager.tsx` | `venueService.ts`, `VenueLocationPicker.tsx` | Venue CRUD, photos, MapTiler/Leaflet coordinates |
| `/owner-courts` | `CourtManager.tsx` | `courtService.ts` | Court CRUD (`TURF`, `MAT`, `CONCRETE`) & status toggles |
| `/owner-slots` | `SlotManager.tsx` | `bookingService.ts` | Walk-in/maintenance slot blocks, check-ins, cancellations |
| `/owner-pricing` | `PricingManager.tsx` | `pricingService.ts` | Dynamic `WEEKDAY` / `WEEKEND` / `HOLIDAY` pricing rules |
| `/owner-staff` | `StaffManager.tsx` | `staffService.ts` | Staff assignment (`MANAGER`, `RECEPTIONIST`, `GROUND_STAFF`) & status |
| `/owner-reviews` | `OwnerReviews.tsx` | `venueService.ts` (`fetchVenueReviewsApi`) | Customer ratings & review feed |
| `/owner-payouts` | `OwnerPayouts.tsx` | `bookingService.ts` (`VenuePayoutItem`) | Per-venue payout breakdown |
| `/owner-profile` | `OwnerProfile.tsx` | `authService.ts`, `ProfileService.ts` | Owner profile & KYC verification status |

---

### D. Super Admin Panel (`AdminLayout.tsx`)

All admin routes render inside [src/Components/Layout/AdminLayout.tsx](src/Components/Layout/AdminLayout.tsx).

| Route | Page | Services | Functionality |
| :--- | :--- | :--- | :--- |
| `/admindashboard` | `SuperAdminDashboard.tsx` | — | Platform overview |
| `/owner-requests` | `OwnerRequestManager.tsx` | `ProfileService.ts` | Approve or reject owner KYC requests |
| `/countries`, `/states`, `/cities` | `CountryManager.tsx`, `StateManager.tsx`, `CityManager.tsx` | `countryService.ts`, `stateService.ts`, `cityService.ts` | Geographic master data CRUD & status |
| `/venues`, `/courts` | `VenueManager.tsx`, `CourtManager.tsx` | `venueService.ts`, `courtService.ts` | Platform-wide venue & court moderation |
| `/roles` | `RoleManager.tsx` | `roleService.ts`, `useAuthRoles.ts` | RBAC role & user-role mapping (`SUPERADMIN`, `ADMIN`, `OWNER`, `PLAYER`) |

---

### E. Shared UI Components (`src/Components/Common/`)

| Component | Purpose |
| :--- | :--- |
| `CommonTable.tsx`, `CommonForm.tsx`, `CommonModal.tsx`, `CommonConfirmModal.tsx` | Reusable data tables, forms, dialogs, and delete confirmations |
| `CommonLoadingBar.tsx`, `Navbar.tsx`, `Dropdown.tsx`, `EditButton.tsx`, `DeleteButton.tsx` | Shared navigation, loading bar, and action controls |
| `VenueLocationPicker.tsx` | Interactive Leaflet / MapTiler coordinate picker |

---

## 3. Commands

```powershell
cd boxcricket
npm install
npm run dev       # Vite dev server
npm run build     # tsc -b && vite build
npm run lint      # ESLint
npm run preview   # Preview production build
```
