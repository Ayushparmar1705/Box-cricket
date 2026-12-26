package com.bookingservice.bookingservice.Service;

import com.bookingservice.bookingservice.Model.BookingModel;
import com.bookingservice.bookingservice.Repositry.BookingRepositry;
import com.bookingservice.bookingservice.Repositry.PaymentRepositry;
import lombok.RequiredArgsConstructor;
import org.json.JSONObject;
import org.redisson.api.RLock;
import org.redisson.api.RedissonClient;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;

@Service
@RequiredArgsConstructor
public class BookingService {

    private static final long PENDING_PAYMENT_HOLD_MINUTES = 15;
    private static final HttpClient AUTH_HTTP_CLIENT = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(3))
            .build();

    private final ObjectProvider<RedissonClient> redissonClientProvider;
    private final BookingRepositry bookingRepositry;
    private final PaymentRepositry paymentRepositry;
    private final Map<String, ReentrantLock> localLocks = new ConcurrentHashMap<>();
    private final Map<Integer, String> userNameCache = new ConcurrentHashMap<>();

    @Value("${AUTH_SERVICE_URL:https://backend-auth-service-i2yw.onrender.com}")
    private String authServiceUrl = "https://backend-auth-service-i2yw.onrender.com";

    private String fetchUserNameFromAuthService(Integer userId, String authHeader) {
        if (userId == null || userId <= 0 || authServiceUrl == null || authServiceUrl.isBlank()) {
            return null;
        }
        String cached = userNameCache.get(userId);
        if (cached != null && !cached.isBlank()) {
            return cached;
        }
        if (authHeader == null || authHeader.isBlank()) {
            return null;
        }
        try {
            String base = authServiceUrl.endsWith("/")
                    ? authServiceUrl.substring(0, authServiceUrl.length() - 1)
                    : authServiceUrl;
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(base + "/api/users/" + userId))
                    .timeout(Duration.ofSeconds(3))
                    .header("Accept", "application/json")
                    .header("Authorization", authHeader)
                    .GET()
                    .build();
            HttpResponse<String> resp = AUTH_HTTP_CLIENT.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() >= 200 && resp.statusCode() < 300 && resp.body() != null && !resp.body().isBlank()) {
                JSONObject json = new JSONObject(resp.body());
                String resolved = json.optString("name", json.optString("fullName", "")).trim();
                if (!resolved.isEmpty()) {
                    userNameCache.put(userId, resolved);
                    return resolved;
                }
            }
        } catch (Exception ignored) {
            // Non-blocking fallback so booking flows never fail if auth-service is unreachable
        }
        return null;
    }

    private void populateMissingUserName(BookingModel booking, String authHeader) {
        if (booking == null) {
            return;
        }
        if (booking.getUserName() != null && !booking.getUserName().isBlank()) {
            if (booking.getUserId() != null && booking.getUserId() > 0) {
                userNameCache.putIfAbsent(booking.getUserId(), booking.getUserName().trim());
            }
            return;
        }
        if ("BLOCKED".equalsIgnoreCase(booking.getBookingStatus())) {
            booking.setUserName("Maintenance Block");
            return;
        }
        String resolved = fetchUserNameFromAuthService(booking.getUserId(), authHeader);
        if (resolved != null && !resolved.isBlank()) {
            booking.setUserName(resolved);
        }
    }

    private String resolveDisplayName(BookingModel booking, String authHeader) {
        populateMissingUserName(booking, authHeader);
        if (booking.getUserName() != null && !booking.getUserName().isBlank()) {
            return booking.getUserName().trim();
        }
        return booking.getUserId() != null ? "Player #" + booking.getUserId() : "Player";
    }

    private boolean isExpiredPending(BookingModel booking) {
        if (booking == null) {
            return false;
        }
        String bStatus = booking.getBookingStatus() != null ? booking.getBookingStatus().toUpperCase() : "";
        String pStatus = booking.getPaymentStatus() != null ? booking.getPaymentStatus().toUpperCase() : "PENDING";
        if (!"PENDING".equals(bStatus) || !"PENDING".equals(pStatus)) {
            return false;
        }
        return booking.getCreatedAt() != null
                && booking.getCreatedAt().isBefore(LocalDateTime.now().minusMinutes(PENDING_PAYMENT_HOLD_MINUTES));
    }

    public BookingModel createBooking(BookingModel booking) {
        return createBooking(booking, null);
    }

    public BookingModel createBooking(BookingModel booking, String authHeader) {
        populateMissingUserName(booking, authHeader);
        return saveLockedBooking(booking, false);
    }

    private BookingModel saveLockedBooking(BookingModel booking, boolean allowCustomStatus) {
        if (booking == null) {
            throw new IllegalArgumentException("Booking payload is required");
        }
        if (booking.getCourtId() <= 0) {
            throw new IllegalArgumentException("Valid courtId is required");
        }
        if (booking.getBookingDate() == null) {
            throw new IllegalArgumentException("Booking date is required");
        }
        if (booking.getStartTime() == null) {
            throw new IllegalArgumentException("Start time is required");
        }
        if (booking.getTotal() != null && booking.getTotal().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Booking total cannot be negative");
        }

        int courtId = booking.getCourtId();
        LocalDate bookingDate = booking.getBookingDate();
        LocalTime newStartTime = booking.getStartTime();

        int duration = booking.getDuration() > 0 ? booking.getDuration() : 1;
        if (duration > 24) {
            throw new IllegalArgumentException("Booking duration cannot exceed 24 hours");
        }
        LocalDateTime newStartDt = LocalDateTime.of(bookingDate, newStartTime);
        LocalDateTime newEndDt = newStartDt.plusHours(duration);

        // Lock for this specific court & date (Redisson if Redis is available, otherwise local ReentrantLock)
        String lockKey = "lock:court:" + courtId + ":" + bookingDate;
        RedissonClient redissonClient = redissonClientProvider.getIfAvailable();
        RLock redisLock = (redissonClient != null) ? redissonClient.getLock(lockKey) : null;
        ReentrantLock localLock = (redisLock == null)
                ? localLocks.computeIfAbsent(lockKey, k -> new ReentrantLock())
                : null;

        try {
            boolean isLocked = (redisLock != null)
                    ? redisLock.tryLock(5, 10, TimeUnit.SECONDS)
                    : localLock.tryLock(5, TimeUnit.SECONDS);

            if (!isLocked) {
                throw new RuntimeException("Another booking is in progress for this court. Please try again.");
            }

            // Check existing bookings across adjacent dates to catch overnight (midnight-crossing) overlaps
            List<BookingModel> existingBookings = new ArrayList<>();
            List<BookingModel> sameDayBookings = bookingRepositry.findByCourtIdAndBookingDate(courtId, bookingDate);
            if (sameDayBookings != null) existingBookings.addAll(sameDayBookings);
            List<BookingModel> prevDayBookings = bookingRepositry.findByCourtIdAndBookingDate(courtId, bookingDate.minusDays(1));
            if (prevDayBookings != null) existingBookings.addAll(prevDayBookings);
            if (newEndDt.toLocalDate().isAfter(bookingDate)) {
                List<BookingModel> nextDayBookings = bookingRepositry.findByCourtIdAndBookingDate(courtId, bookingDate.plusDays(1));
                if (nextDayBookings != null) existingBookings.addAll(nextDayBookings);
            }

            for (BookingModel existing : existingBookings) {
                if ("CANCELLED".equalsIgnoreCase(existing.getBookingStatus()) ||
                        "FAILED".equalsIgnoreCase(existing.getBookingStatus())) {
                    continue;
                }

                LocalTime existingStart = existing.getStartTime();
                if (existingStart == null) {
                    continue;
                }
                LocalDate existingDate = existing.getBookingDate() != null ? existing.getBookingDate() : bookingDate;
                int existingDuration = existing.getDuration() > 0 ? existing.getDuration() : 1;
                LocalDateTime existingStartDt = LocalDateTime.of(existingDate, existingStart);
                LocalDateTime existingEndDt = existingStartDt.plusHours(existingDuration);

                boolean isOverlapping = newStartDt.isBefore(existingEndDt) && newEndDt.isAfter(existingStartDt);

                if (isOverlapping) {
                    // Auto-release abandoned PENDING payment holds older than 15 minutes
                    if (isExpiredPending(existing)) {
                        existing.setBookingStatus("CANCELLED");
                        existing.setPaymentStatus("EXPIRED");
                        existing.setCancellationReason("Payment window expired");
                        existing.setCancelledAt(LocalDateTime.now());
                        bookingRepositry.save(existing);
                        continue;
                    }
                    throw new RuntimeException(
                            "This slot is already booked from " + existingStart + " to " + existingEndDt.toLocalTime());
                }
            }

            if (!allowCustomStatus) {
                booking.setBookingStatus("PENDING");
                booking.setPaymentStatus("PENDING");
            } else {
                if (booking.getBookingStatus() == null || booking.getBookingStatus().isBlank()) {
                    booking.setBookingStatus("PENDING");
                }
                if (booking.getPaymentStatus() == null || booking.getPaymentStatus().isBlank()) {
                    booking.setPaymentStatus("PENDING");
                }
            }
            return bookingRepositry.save(booking);

        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new RuntimeException("Booking request was interrupted. Please try again.");
        } finally {
            if (redisLock != null && redisLock.isHeldByCurrentThread()) {
                redisLock.unlock();
            } else if (localLock != null && localLock.isHeldByCurrentThread()) {
                localLock.unlock();
            }
        }
    }

    public List<BookingModel> getAllBookings() {
        return getAllBookings(null);
    }

    public List<BookingModel> getAllBookings(String authHeader) {
        List<BookingModel> bookings = bookingRepositry.findAll();
        if (bookings != null) {
            for (BookingModel b : bookings) {
                populateMissingUserName(b, authHeader);
            }
        }
        return bookings;
    }

    public BookingModel getBookingById(int id) {
        return getBookingById(id, null);
    }

    public BookingModel getBookingById(int id, String authHeader) {
        BookingModel booking = bookingRepositry.findById(id)
                .orElseThrow(() -> new RuntimeException("Booking not found with ID: " + id));
        populateMissingUserName(booking, authHeader);
        return booking;
    }

    public List<BookingModel> getBookingsByCourtAndDate(int courtId, LocalDate bookingDate) {
        List<BookingModel> raw = bookingRepositry.findByCourtIdAndBookingDate(courtId, bookingDate);
        if (raw == null) {
            return List.of();
        }
        List<BookingModel> active = new ArrayList<>();
        for (BookingModel b : raw) {
            if (!isExpiredPending(b)) {
                active.add(b);
            }
        }
        return active;
    }

    /**
     * Owner Walk-In Booking or Maintenance Slot Block.
     * Reuses the same Redisson lock + overlap check so online players cannot double-book.
     *
     * blockType = "MAINTENANCE" -> bookingStatus = "BLOCKED", paymentStatus = "N/A"
     * blockType = "WALK_IN"     -> bookingStatus = "CONFIRMED", paymentStatus = "PAID"
     */
    public BookingModel createOwnerSlotBlock(BookingModel booking, String blockType) {
        return createOwnerSlotBlock(booking, blockType, null);
    }

    public BookingModel createOwnerSlotBlock(BookingModel booking, String blockType, String authHeader) {
        if ("MAINTENANCE".equalsIgnoreCase(blockType)) {
            booking.setBookingStatus("BLOCKED");
            booking.setPaymentStatus("N/A");
            if (booking.getUserName() == null || booking.getUserName().isBlank()) {
                booking.setUserName("Maintenance Block");
            }
            if (booking.getTotal() == null) {
                booking.setTotal(java.math.BigDecimal.ZERO);
            }
        } else {
            booking.setBookingStatus("CONFIRMED");
            booking.setPaymentStatus("PAID");
            if (booking.getUserName() == null || booking.getUserName().isBlank()) {
                if (booking.getCancellationReason() != null && !booking.getCancellationReason().isBlank()) {
                    booking.setUserName(booking.getCancellationReason().trim());
                } else {
                    populateMissingUserName(booking, authHeader);
                }
            }
        }
        return saveLockedBooking(booking, true);
    }

    public List<BookingModel> getBookingsByUserId(int userId) {
        return getBookingsByUserId(userId, null);
    }

    public List<BookingModel> getBookingsByUserId(int userId, String authHeader) {
        List<BookingModel> bookings = bookingRepositry.findByUserId(userId);
        if (bookings != null) {
            for (BookingModel b : bookings) {
                populateMissingUserName(b, authHeader);
            }
        }
        return bookings;
    }

    @Transactional
    public BookingModel cancelBooking(int id, int cancelledBy, String reason) {
        BookingModel booking = getBookingById(id);
        String currentStatus = booking.getBookingStatus() != null
                ? booking.getBookingStatus().toUpperCase()
                : "PENDING";

        if ("CANCELLED".equals(currentStatus)) {
            throw new RuntimeException("Booking #" + id + " is already cancelled.");
        }
        if ("CHECKED_IN".equals(currentStatus)) {
            throw new RuntimeException("Cannot cancel a booking that has already been checked in.");
        }

        // Prevent players from cancelling after the booked slot has already started
        if (!"BLOCKED".equals(currentStatus)
                && booking.getBookingDate() != null
                && booking.getStartTime() != null) {
            LocalDateTime slotStart = LocalDateTime.of(booking.getBookingDate(), booking.getStartTime());
            if (slotStart.isBefore(LocalDateTime.now())) {
                throw new RuntimeException("Cannot cancel a booking after its slot start time has passed.");
            }
        }

        String payStatus = booking.getPaymentStatus() != null
                ? booking.getPaymentStatus().toUpperCase()
                : "PENDING";

        if ("SUCCESS".equals(payStatus) || "PAID".equals(payStatus)) {
            booking.setPaymentStatus("REFUND_INITIATED");
            paymentRepositry.findAllByBookingIdOrderByPaymentIdDesc(id).stream()
                    .findFirst()
                    .ifPresent(payment -> {
                        if ("SUCCESS".equalsIgnoreCase(payment.getPaymentStatus())) {
                            payment.setPaymentStatus("REFUND_INITIATED");
                            paymentRepositry.save(payment);
                        }
                    });
        } else if (!"N/A".equals(payStatus)) {
            booking.setPaymentStatus("CANCELLED");
        }

        booking.setBookingStatus("CANCELLED");
        booking.setCancelledBy(cancelledBy);
        booking.setCancellationReason(
                (reason != null && !reason.isBlank()) ? reason.trim() : "Cancelled by user");
        booking.setCancelledAt(LocalDateTime.now());
        return bookingRepositry.save(booking);
    }

    // Mark a confirmed booking as CHECKED_IN at the turf gate
    @Transactional
    public BookingModel checkInBooking(int id) {
        BookingModel booking = getBookingById(id);
        String status = booking.getBookingStatus() != null ? booking.getBookingStatus().toUpperCase() : "PENDING";
        if (!"CONFIRMED".equals(status)) {
            throw new RuntimeException("Only CONFIRMED bookings can be checked in (current status: " + status + ")");
        }
        booking.setBookingStatus("CHECKED_IN");
        return bookingRepositry.save(booking);
    }

    /**
     * Owner Notifications, Upcoming Matches Today & Per-Venue Payout Summary
     * Simple, beginner-friendly logic using plain loops.
     */
    public Map<String, Object> getOwnerNotificationsAndPayouts(List<Integer> venueIds) {
        return getOwnerNotificationsAndPayouts(venueIds, null);
    }

    public Map<String, Object> getOwnerNotificationsAndPayouts(List<Integer> venueIds, String authHeader) {
        List<BookingModel> bookings;
        if (venueIds != null && !venueIds.isEmpty()) {
            bookings = bookingRepositry.findByVenueIdInOrderByCreatedAtDesc(venueIds);
        } else {
            bookings = bookingRepositry.findAll(Sort.by(Sort.Direction.DESC, "createdAt"));
        }

        LocalDate today = LocalDate.now();
        List<Map<String, Object>> notifications = new ArrayList<>();
        List<BookingModel> upcomingToday = new ArrayList<>();

        // Per-venue payout accumulator
        Map<Integer, Map<String, Object>> venuePayoutMap = new HashMap<>();
        BigDecimal totalGross = BigDecimal.ZERO;

        for (BookingModel b : bookings) {
            String status = b.getBookingStatus() != null ? b.getBookingStatus().toUpperCase() : "PENDING";
            BigDecimal amount = b.getTotal() != null ? b.getTotal() : BigDecimal.ZERO;
            String displayPlayer = resolveDisplayName(b, authHeader);

            // 1. Build notification alert item (latest 15 bookings)
            if (notifications.size() < 15) {
                Map<String, Object> alert = new HashMap<>();
                alert.put("bookingId", b.getId());
                alert.put("venueId", b.getVenueId());
                alert.put("courtId", b.getCourtId());
                alert.put("userId", b.getUserId());
                alert.put("userName", displayPlayer);
                alert.put("status", status);
                alert.put("amount", amount);
                alert.put("bookingDate", b.getBookingDate());
                alert.put("startTime", b.getStartTime());
                alert.put("createdAt", b.getCreatedAt());

                String title;
                if ("CANCELLED".equals(status)) {
                    title = "Booking #" + b.getId() + " (" + displayPlayer + ") was cancelled";
                } else if ("BLOCKED".equals(status)) {
                    title = "Maintenance block set on Court #" + b.getCourtId();
                } else if ("CHECKED_IN".equals(status)) {
                    title = displayPlayer + " checked in for booking #" + b.getId();
                } else if ("CONFIRMED".equals(status)) {
                    title = "Paid & confirmed: " + displayPlayer + " (#" + b.getId() + ", ₹" + amount + ")";
                } else {
                    title = "Awaiting payment: " + displayPlayer + " (#" + b.getId() + ", ₹" + amount + ")";
                }
                alert.put("message", title);
                notifications.add(alert);
            }

            // 2. Upcoming matches today (CONFIRMED or PENDING)
            if (today.equals(b.getBookingDate()) && ("CONFIRMED".equals(status) || "PENDING".equals(status))) {
                upcomingToday.add(b);
            }

            // 3. Payout calculation (only settled CONFIRMED / CHECKED_IN bookings count toward revenue)
            if (("CONFIRMED".equals(status) || "CHECKED_IN".equals(status)) && b.getVenueId() != null) {
                totalGross = totalGross.add(amount);

                int vId = b.getVenueId();
                Map<String, Object> vp = venuePayoutMap.get(vId);
                if (vp == null) {
                    vp = new HashMap<>();
                    vp.put("venueId", vId);
                    vp.put("totalBookings", 0);
                    vp.put("grossAmount", BigDecimal.ZERO);
                    vp.put("lastBookingDate", b.getBookingDate());
                    venuePayoutMap.put(vId, vp);
                }

                vp.put("totalBookings", ((Integer) vp.get("totalBookings")) + 1);
                BigDecimal currentGross = (BigDecimal) vp.get("grossAmount");
                vp.put("grossAmount", currentGross.add(amount));
            }
        }

        // Compute 5% platform fee and net payout per venue
        BigDecimal feeRate = new BigDecimal("0.05");
        List<Map<String, Object>> venuePayouts = new ArrayList<>();
        for (Map<String, Object> vp : venuePayoutMap.values()) {
            BigDecimal gross = (BigDecimal) vp.get("grossAmount");
            BigDecimal fee = gross.multiply(feeRate).setScale(2, RoundingMode.HALF_UP);
            BigDecimal net = gross.subtract(fee).setScale(2, RoundingMode.HALF_UP);
            vp.put("platformFee", fee);
            vp.put("netPayout", net);
            vp.put("settlementStatus", "READY");
            venuePayouts.add(vp);
        }

        BigDecimal totalFee = totalGross.multiply(feeRate).setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalNet = totalGross.subtract(totalFee).setScale(2, RoundingMode.HALF_UP);

        Map<String, Object> payoutSummary = new HashMap<>();
        payoutSummary.put("totalGrossRevenue", totalGross);
        payoutSummary.put("totalPlatformFee", totalFee);
        payoutSummary.put("totalNetPayout", totalNet);
        payoutSummary.put("venuePayouts", venuePayouts);

        Map<String, Object> response = new HashMap<>();
        response.put("notifications", notifications);
        response.put("upcomingToday", upcomingToday);
        response.put("payoutSummary", payoutSummary);
        return response;
    }
}