package com.bookingservice.bookingservice;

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
}
