package com.bookingservice.bookingservice;

import com.bookingservice.bookingservice.Controller.PaymentController;
import com.bookingservice.bookingservice.Model.BookingModel;
import com.bookingservice.bookingservice.Repositry.BookingRepositry;
import com.bookingservice.bookingservice.Repositry.PaymentRepositry;
import com.bookingservice.bookingservice.Service.BookingService;
import com.bookingservice.bookingservice.Service.PaymentService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.redisson.api.RedissonClient;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.domain.Sort;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BookingAndPaymentServiceUnitTest {

    @Mock
    private ObjectProvider<RedissonClient> redissonClientProvider;
    @Mock
    private BookingRepositry bookingRepositry;
    @Mock
    private PaymentRepositry paymentRepositry;

    @InjectMocks
    private BookingService bookingService;

    @InjectMocks
    private PaymentService paymentService;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(paymentService, "razorpayKeyId", "rzp_test_dummy");
        ReflectionTestUtils.setField(paymentService, "razorpayKeySecret", "dummy_secret_key");
    }

    @Test
    void createBooking_forcesPendingStatusIgnoringSpoofedConfirmedPayload() {
        BookingModel payload = new BookingModel();
        payload.setUserId(2);
        payload.setVenueId(1);
        payload.setCourtId(1);
        payload.setBookingDate(LocalDate.of(2026, 12, 25));
        payload.setStartTime(LocalTime.of(18, 0));
        payload.setDuration(1);
        payload.setTotal(new BigDecimal("1000"));
        payload.setBookingStatus("CONFIRMED");
        payload.setPaymentStatus("SUCCESS");

        when(redissonClientProvider.getIfAvailable()).thenReturn(null);
        when(bookingRepositry.findByCourtIdAndBookingDate(1, payload.getBookingDate())).thenReturn(List.of());
        when(bookingRepositry.save(any(BookingModel.class))).thenAnswer(inv -> inv.getArgument(0));

        BookingModel saved = bookingService.createBooking(payload);
        assertEquals("PENDING", saved.getBookingStatus());
        assertEquals("PENDING", saved.getPaymentStatus());
    }

    @Test
    void createBooking_detectsMidnightWrapAroundOverlap() {
        LocalDate date = LocalDate.of(2026, 12, 25);

        BookingModel existing = new BookingModel();
        existing.setCourtId(1);
        existing.setBookingDate(date);
        existing.setStartTime(LocalTime.of(23, 0));
        existing.setDuration(2); // 23:00 -> 01:00 next day
        existing.setBookingStatus("CONFIRMED");

        BookingModel overlapping = new BookingModel();
        overlapping.setCourtId(1);
        overlapping.setBookingDate(date);
        overlapping.setStartTime(LocalTime.of(23, 30));
        overlapping.setDuration(1);

        when(redissonClientProvider.getIfAvailable()).thenReturn(null);
        when(bookingRepositry.findByCourtIdAndBookingDate(1, date)).thenReturn(List.of(existing));

        assertThrows(RuntimeException.class, () -> bookingService.createBooking(overlapping));
    }

    @Test
    void checkInBooking_rejectsPendingAndAllowsConfirmed() {
        BookingModel pending = new BookingModel();
        pending.setId(1);
        pending.setBookingStatus("PENDING");
        when(bookingRepositry.findById(1)).thenReturn(Optional.of(pending));

        assertThrows(RuntimeException.class, () -> bookingService.checkInBooking(1));

        BookingModel confirmed = new BookingModel();
        confirmed.setId(2);
        confirmed.setBookingStatus("CONFIRMED");
        when(bookingRepositry.findById(2)).thenReturn(Optional.of(confirmed));
        when(bookingRepositry.save(any())).thenAnswer(inv -> inv.getArgument(0));

        BookingModel checkedIn = bookingService.checkInBooking(2);
        assertEquals("CHECKED_IN", checkedIn.getBookingStatus());
    }

    @Test
    void ownerSummary_countsOnlyConfirmedAndCheckedInInRevenue() {
        BookingModel b1 = new BookingModel();
        b1.setId(1);
        b1.setVenueId(10);
        b1.setCourtId(1);
        b1.setBookingStatus("CONFIRMED");
        b1.setTotal(new BigDecimal("1000"));

        BookingModel b2 = new BookingModel();
        b2.setId(2);
        b2.setVenueId(10);
        b2.setCourtId(1);
        b2.setBookingStatus("PENDING");
        b2.setTotal(new BigDecimal("5000"));

        BookingModel b3 = new BookingModel();
        b3.setId(3);
        b3.setVenueId(10);
        b3.setCourtId(1);
        b3.setBookingStatus("CANCELLED");
        b3.setTotal(new BigDecimal("1200"));

        when(bookingRepositry.findAll(any(Sort.class))).thenReturn(List.of(b1, b2, b3));

        Map<String, Object> summary = bookingService.getOwnerNotificationsAndPayouts(null);
        @SuppressWarnings("unchecked")
        Map<String, Object> payoutSummary = (Map<String, Object>) summary.get("payoutSummary");
        assertEquals(new BigDecimal("1000"), payoutSummary.get("totalGrossRevenue"));
    }

    @Test
    void verifyPayment_rejectsTestSignatureBypassAndMissingBooking() {
        assertFalse(paymentService.verifyPayment("order_1", "pay_1", "test_signature"));
        assertFalse(paymentService.verifyPayment("order_1", "pay_1", "simulated_signature"));
        assertFalse(paymentService.verifyPayment("", "pay_1", "sig"));
    }

    @Test
    void createOrder_rejectsCancelledBooking() {
        BookingModel cancelled = new BookingModel();
        cancelled.setId(55);
        cancelled.setBookingStatus("CANCELLED");
        cancelled.setTotal(new BigDecimal("800"));

        when(bookingRepositry.findById(55)).thenReturn(Optional.of(cancelled));

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> paymentService.createOrder(55, new BigDecimal("800")));
        assertTrue(ex.getMessage().contains("not eligible"));
    }

    @Test
    void handleRazorpayCallback_handlesFailedRedirectGracefullyWithoutMissingParamsError() {
        PaymentController controller = new PaymentController(paymentService);
        var response = controller.handleRazorpayCallback(Map.of(
                "bookingId", "42",
                "error[code]", "BAD_REQUEST_ERROR",
                "error[description]", "Payment was cancelled by bank"
        ));

        assertEquals(200, response.getStatusCode().value());
        assertNotNull(response.getBody());
        assertTrue(response.getBody().contains("PAYMENT_FAILED"));
        assertTrue(response.getBody().contains("Payment was cancelled by bank"));
    }

    @Test
    void getCheckoutPage_rendersValidHtmlWithCallbackRedirectAndEscapesInput() {
        PaymentController controller = new PaymentController(paymentService);
        org.springframework.mock.web.MockHttpServletRequest req =
                new org.springframework.mock.web.MockHttpServletRequest("GET", "/api/payments/checkout");
        req.addHeader("X-Forwarded-Proto", "https");
        req.addHeader("X-Forwarded-Host", "backend-booking-service-m0t4.onrender.com");

        var response = controller.getCheckoutPage(
                req,
                42,
                "order_test_123",
                120000L,
                "rzp_test_key",
                "mobileapp://payment-success",
                "</script><script>alert(1)</script>",
                "Ayush",
                "ayush@example.com",
                "+91 98765 43210");

        assertEquals(200, response.getStatusCode().value());
        String html = response.getBody();
        assertNotNull(html);
        assertTrue(html.contains("</style>"));
        assertTrue(html.contains("<body>"));
        assertTrue(html.contains("rzp_test_key"));
        assertTrue(html.contains("order_test_123"));
        assertTrue(html.contains("https://backend-booking-service-m0t4.onrender.com/api/payments/callback?bookingId=42"));
        assertTrue(html.contains("redirect: true"));
        assertTrue(html.contains("webview_intent: true"));
        assertTrue(html.contains("9876543210"));
        assertFalse(html.contains("\"handler\""));
        assertFalse(html.contains("handler:"));
        assertFalse(html.contains("</script><script>alert(1)"));
    }

    @Test
    void handleRazorpayCallback_returnsPaymentFailedHtmlWhenVerificationThrows() {
        PaymentService mockPaymentService = mock(PaymentService.class);
        when(mockPaymentService.verifyPayment("order_1", "pay_1", "sig_1"))
                .thenThrow(new RuntimeException("Cannot verify payment for an already cancelled booking"));

        PaymentController controller = new PaymentController(mockPaymentService);
        var response = controller.handleRazorpayCallback(Map.of(
                "bookingId", "99",
                "razorpay_order_id", "order_1",
                "razorpay_payment_id", "pay_1",
                "razorpay_signature", "sig_1"
        ));

        assertEquals(200, response.getStatusCode().value());
        assertNotNull(response.getBody());
        assertTrue(response.getBody().contains("PAYMENT_FAILED"));
        assertTrue(response.getBody().contains("Cannot verify payment for an already cancelled booking"));
    }

    @Test
    void handleRazorpayCallback_returnsPaymentSuccessWithBookingIdAndRedirect() {
        PaymentService mockPaymentService = mock(PaymentService.class);
        when(mockPaymentService.verifyPayment("order_ok", "pay_ok", "sig_ok")).thenReturn(true);

        PaymentController controller = new PaymentController(mockPaymentService);
        var response = controller.handleRazorpayCallback(Map.of(
                "bookingId", "77",
                "redirectUrl", "mobileapp://payment-success",
                "razorpay_order_id", "order_ok",
                "razorpay_payment_id", "pay_ok",
                "razorpay_signature", "sig_ok"
        ));

        assertEquals(200, response.getStatusCode().value());
        assertNotNull(response.getBody());
        assertTrue(response.getBody().contains("PAYMENT_SUCCESS"));
        assertTrue(response.getBody().contains("var bookingId = 77;"));
        assertTrue(response.getBody().contains("mobileapp://payment-success?bookingId=77"));
    }

    @Test
    void createOrder_handlesMissingAmountFieldInController() {
        PaymentService mockPaymentService = mock(PaymentService.class);
        when(mockPaymentService.createOrder(12, BigDecimal.ZERO))
                .thenReturn(Map.of("orderId", "order_12", "amount", 100000L, "keyId", "rzp_test_1"));

        PaymentController controller = new PaymentController(mockPaymentService);
        var response = controller.createOrder(Map.of("bookingId", 12));

        assertEquals(200, response.getStatusCode().value());
    }

    @Test
    void createBooking_releasesExpiredPendingHoldAndBlocksFreshPendingHold() {
        LocalDate date = LocalDate.of(2026, 12, 26);

        BookingModel expiredPending = new BookingModel();
        expiredPending.setId(10);
        expiredPending.setCourtId(1);
        expiredPending.setBookingDate(date);
        expiredPending.setStartTime(LocalTime.of(18, 0));
        expiredPending.setDuration(1);
        expiredPending.setBookingStatus("PENDING");
        expiredPending.setPaymentStatus("PENDING");
        expiredPending.setCreatedAt(java.time.LocalDateTime.now().minusMinutes(20));

        BookingModel newBooking = new BookingModel();
        newBooking.setUserId(5);
        newBooking.setVenueId(1);
        newBooking.setCourtId(1);
        newBooking.setBookingDate(date);
        newBooking.setStartTime(LocalTime.of(18, 0));
        newBooking.setDuration(1);
        newBooking.setTotal(new BigDecimal("1000"));

        when(redissonClientProvider.getIfAvailable()).thenReturn(null);
        when(bookingRepositry.findByCourtIdAndBookingDate(1, date)).thenReturn(List.of(expiredPending));
        when(bookingRepositry.save(any(BookingModel.class))).thenAnswer(inv -> inv.getArgument(0));

        BookingModel saved = bookingService.createBooking(newBooking);
        assertEquals("PENDING", saved.getBookingStatus());
        assertEquals("CANCELLED", expiredPending.getBookingStatus());
        assertEquals("EXPIRED", expiredPending.getPaymentStatus());

        BookingModel freshPending = new BookingModel();
        freshPending.setId(11);
        freshPending.setCourtId(1);
        freshPending.setBookingDate(date);
        freshPending.setStartTime(LocalTime.of(19, 0));
        freshPending.setDuration(1);
        freshPending.setBookingStatus("PENDING");
        freshPending.setPaymentStatus("PENDING");
        freshPending.setCreatedAt(java.time.LocalDateTime.now().minusMinutes(2));

        BookingModel conflicting = new BookingModel();
        conflicting.setUserId(6);
        conflicting.setVenueId(1);
        conflicting.setCourtId(1);
        conflicting.setBookingDate(date);
        conflicting.setStartTime(LocalTime.of(19, 0));
        conflicting.setDuration(1);

        when(bookingRepositry.findByCourtIdAndBookingDate(1, date)).thenReturn(List.of(freshPending));
        assertThrows(RuntimeException.class, () -> bookingService.createBooking(conflicting));
    }

    @Test
    void createBooking_blocksNextDaySlotOverlappingOvernightBooking() {
        LocalDate day1 = LocalDate.of(2026, 12, 26);
        LocalDate day2 = day1.plusDays(1);

        BookingModel overnight = new BookingModel();
        overnight.setCourtId(1);
        overnight.setBookingDate(day1);
        overnight.setStartTime(LocalTime.of(23, 0));
        overnight.setDuration(2); // 23:00 Day 1 -> 01:00 Day 2
        overnight.setBookingStatus("CONFIRMED");

        BookingModel nextDaySlot = new BookingModel();
        nextDaySlot.setUserId(3);
        nextDaySlot.setVenueId(1);
        nextDaySlot.setCourtId(1);
        nextDaySlot.setBookingDate(day2);
        nextDaySlot.setStartTime(LocalTime.of(0, 0));
        nextDaySlot.setDuration(1);

        when(redissonClientProvider.getIfAvailable()).thenReturn(null);
        when(bookingRepositry.findByCourtIdAndBookingDate(1, day2)).thenReturn(List.of());
        when(bookingRepositry.findByCourtIdAndBookingDate(1, day1)).thenReturn(List.of(overnight));

        assertThrows(RuntimeException.class, () -> bookingService.createBooking(nextDaySlot));
    }

    @Test
    void ownerSummary_usesRealUserNameInNotificationMessage() {
        BookingModel b = new BookingModel();
        b.setId(77);
        b.setUserId(9);
        b.setUserName("Rahul Sharma");
        b.setVenueId(1);
        b.setCourtId(2);
        b.setBookingStatus("CONFIRMED");
        b.setTotal(new BigDecimal("1200"));

        when(bookingRepositry.findAll(any(Sort.class))).thenReturn(List.of(b));

        Map<String, Object> summary = bookingService.getOwnerNotificationsAndPayouts(null);
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> notifications = (List<Map<String, Object>>) summary.get("notifications");
        assertEquals(1, notifications.size());
        assertEquals("Rahul Sharma", notifications.get(0).get("userName"));
        assertTrue(String.valueOf(notifications.get(0).get("message")).contains("Rahul Sharma"));
    }
}
