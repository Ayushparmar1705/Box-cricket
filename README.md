# Backend Microservices (`backend/`)

Spring Boot 4.1.x microservices + Redis orchestrated via [docker-compose.yml](docker-compose.yml), organized **by functional domain**.

> **Important:** Ignore `backend/Locationservice/` (stale `target/` directory only). Active code is in [location-service/](location-service/).

---

## 1. Service Matrix

| Domain | Service | Host → Container Port | Java | Key Tech |
| :--- | :--- | :---: | :---: | :--- |
| Auth & RBAC | [auth-service/](auth-service/) | `3030 → 8080` | 17 | Spring Security, JPA, PostgreSQL, JWT |
| Owner KYC | [owner-verification/](owner-verification/) | `3031 → 8081` | 25 | Cloudinary, calls `AUTH_SERVICE_URL` |
| Locations | [location-service/](location-service/) | `3035 → 8085` | 17 | Spring Web, JPA, PostgreSQL |
| Categories | [category-service/](category-service/) | `3036 → 8086` | 25 | Spring Web, JPA, PostgreSQL |
| Bookings & Payments | [bookingservice/](bookingservice/) | `3038 → 3038` | 25 | Redisson (Redis + local fallback), Razorpay |
| Staff | [staff-service/](staff-service/) | `3039 → 8089` | 25 | Spring Security, JPA, JJWT |
| Venues, Courts, Pricing, Reviews | [facility-service/](facility-service/) | `3040 → 8090` | 25 | Cloudinary, Redis, Security, JJWT |
| Cache / Distributed Lock | `redis` (`redis:7-alpine`) | `6379 → 6379` | — | AOF persistence (`redis_data`) |

---

## 2. Functionality Documentation

### A. Authentication, Profiles & Roles (`auth-service/`)
Handles user signup, JWT login, profile management, password updates, and RBAC role assignments (`SUPERADMIN`, `ADMIN`, `OWNER`, `PLAYER`).

| Layer | Files |
| :--- | :--- |
| Controllers | `UserController.java`, `Userrolecontroller.java` |
| Services | `UserService.java`, `Userrolesservice.java`, `JwtService.java` |
| Models & Config | `Userrolesmodel.java`, `SecurityConfig.java` |

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/users/create` | Register user account |
| `POST` | `/api/users/login` | Authenticate & issue JWT |
| `GET` | `/api/users/profile`, `/api/users/profile/{id}`, `/api/users/{id}` | Fetch current or target user profile |
| `PUT` | `/api/users/profile`, `/api/users/change-password`, `/api/users/{id}/role` | Update profile, password, or primary role |
| `GET` / `POST` | `/api/roles` | List or create roles |
| `GET` / `PUT` / `POST` / `DELETE` | `/api/users/{userId}/roles`, `/roles/add`, `/roles/{roleName}` | Manage user-to-role mappings |

---

### B. Owner Verification & KYC (`owner-verification/`)
Handles turf owner applications (Aadhaar, PAN, optional GST uploaded to Cloudinary) and Super Admin approval/rejection (syncs `OWNER` role via `AUTH_SERVICE_URL`).

| Layer | Files |
| :--- | :--- |
| Controller | `Ownerrequestcontroller.java` (`Documentstoragecontroller.java` is commented out) |
| Services | `Ownerrequestservice.java`, `Documentstorageservice.java` |
| Models & Config | `Ownerrequestmodel.java`, `Ownerdocumentsmodel.java`, `CloudinaryConfig.java`, `SecurityConfig.java` |

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/owner-request/check-owner` | Verify `OWNER` role before venue creation |
| `POST` | `/api/owner-request` | Submit KYC (`multipart/form-data`: `adhar_file`, `pan_file`, `gst_file`) |
| `POST` | `/api/owner-request/json` | Submit owner request as JSON |
| `GET` | `/api/owner-request/my-request`, `/`, `/{id}` | View current user request or admin queue |
| `PUT` | `/api/owner-request/approve/{id}`, `/reject/{id}` | Approve or reject owner KYC |

---

### C. Location Hierarchy (`location-service/`)
Manages Country, State, and City master records for venue registration and filtering.

| Layer | Files |
| :--- | :--- |
| Controllers | `Countrycontroller.java`, `Statecontroller.java`, `Citycontroller.java` |
| Services | `Countryservice.java`, `Stateservice.java`, `Cityservice.java` |
| Models & Config | `Countrymodel.java`, `Statemodel.java`, `Citymodel.java`, `SecurityConfig.java` |

| Method | Endpoint Base (`/api/country`, `/api/state`, `/api/city`) | Purpose |
| :--- | :--- | :--- |
| `POST` | `/` | Create location record |
| `GET` | `/`, `/status` | List all or filter by status |
| `PUT` | `/`, `/update` | Update location record |

---

### D. Sports Categories (`category-service/`)
Manages sports categories (e.g., Box Cricket, Football) and active/inactive state.

| Layer | Files |
| :--- | :--- |
| Controller | `Categorycontroller.java` |
| Service & Entity | `Categoryservice.java`, `Categoryentity.java`, `SecurityConfig.java` |

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` / `GET` | `/api/category` | Create or list categories |
| `PUT` | `/api/category/{status}/{id}` | Toggle category status |

---

### E. Venues, Courts, Pricing Rules & Reviews (`facility-service/`)
Manages venue inventory, Cloudinary photos, court definitions, dynamic pricing rules, and player reviews/rating summaries.

| Layer | Files |
| :--- | :--- |
| Controllers | `Venuecontroller.java`, `CourtController.java`, `PricingRuleController.java`, `VenueReviewController.java` |
| Services | `Venueservice.java`, `CourtService.java`, `PricingruleService.java`, `VenueReviewService.java`, `CloudinaryService.java` |
| Models & Config | `Venuemodel.java`, `Venueamenitiesmodel.java`, `VenueCategoryModel.java`, `CourtEntity.java`, `CourtImageEntity.java`, `Pricingruleentity.java`, `SlotEntity.java`, `VenueReviewModel.java`, `CloudinaryConfig.java`, `SecurityConfig.java` |

| Feature | Method | Endpoint | Purpose |
| :--- | :--- | :--- | :--- |
| **Venues** | `POST` / `PUT` | `/api/venues`, `/api/venues/update` | Create/update venue (multipart photos) |
| **Venues** | `GET` | `/api/venues`, `/search`, `/{id}`, `/{id}/courts` | List, search, inspect venue & its courts |
| **Courts** | `POST` / `PUT` | `/api/court[s]` (`/create`, `/{id}`, `/update/{id}`, `/status/{id}/{status}`) | Create, update, toggle court status |
| **Courts** | `GET` | `/api/court[s]` (`/view`, `/{id}`, `/venue/{venueId}`, `/owner/{ownerId}`, `/my-courts`) | Query courts by venue or owner |
| **Pricing** | `POST` / `GET` / `PUT` / `DELETE` | `/api/pricing` (`/create`, `/all`, `/{id}`, `/court/{courtId}`, `/update/{id}`, `/delete/{id}`, `/status/{id}`) | Dynamic `WEEKDAY` / `WEEKEND` / `HOLIDAY` rules |
| **Reviews** | `GET` / `POST` | `/api/reviews/venue/{venueId}`, `/api/reviews/summary`, `/api/reviews` | Fetch venue reviews, all summaries, or post review |

---

### F. Slot Bookings, Distributed Locks & Razorpay Payments (`bookingservice/`)
Prevents overlapping slot double-bookings via Redisson (`RedissonConfig.java` falls back to local `ReentrantLock` if Redis is unreachable), manages walk-in/maintenance blocks and check-ins, and handles Razorpay checkout.

| Layer | Files |
| :--- | :--- |
| Controllers | `BookingController.java`, `PaymentController.java` |
| Services | `BookingService.java`, `PaymentService.java` |
| Models & Config | `BookingModel.java`, `PaymentModel.java`, `RedissonConfig.java` |

| Feature | Method | Endpoint | Purpose |
| :--- | :--- | :--- | :--- |
| **Bookings** | `POST` | `/api/bookings`, `/api/bookings/owner-block?type=WALK_IN` | Create player booking or owner block |
| **Bookings** | `GET` | `/api/bookings`, `/{id}`, `/court/{courtId}`, `/user/{userId}`, `/owner-summary` | Query bookings or owner payout summary |
| **Bookings** | `PUT` | `/api/bookings/{id}/cancel`, `/{id}/checkin` | Cancel booking or check in player |
| **Payments** | `POST` | `/api/payments/create-order`, `/api/payments/verify` | Create Razorpay order & verify HMAC signature |
| **Payments** | `GET` | `/api/payments/checkout` | Serve Razorpay HTML checkout screen |

---

### G. Venue Staff Management (`staff-service/`)
Assigns staff (`MANAGER`, `RECEPTIONIST`, `GROUND_STAFF`) to venues and toggles active status.

| Layer | Files |
| :--- | :--- |
| Controller | `StaffController.java` |
| Service & Entity | `StaffService.java`, `StaffEntity.java`, `SecurityConfig.java` |

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/staff`, `/api/staff/create` | Create venue staff member |
| `GET` | `/api/staff`, `/view`, `/{id}`, `/owner/{ownerId}`, `/venue/{venueId}`, `/user/{userId}` | Lookup staff by ID, owner, venue, or user |
| `PUT` | `/api/staff/status/{id}/{status}` | Activate or deactivate staff member |

---

## 3. Running Locally

```powershell
cd backend
docker compose up --build
```

### Environment Variables (Keys Only)
- **PostgreSQL (all services):** `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `SPRING_DATASOURCE_DRIVER_CLASS_NAME`
- **Auth / Cross-Service:** `JWT_SECRET`, `AUTH_SERVICE_URL`
- **Cloudinary (`owner-verification`, `facility-service`):** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- **Razorpay & Redis (`bookingservice`):** `RAZORPAY_API_KEY`, `RAZORPAY_API_SECRET`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_URL`
- **Ports:** `SERVER_PORT`, `PORT`
