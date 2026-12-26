package com.bookingservice.bookingservice.Service;

import com.bookingservice.bookingservice.Model.BookingModel;
import com.bookingservice.bookingservice.Model.PaymentModel;
import com.bookingservice.bookingservice.Repositry.BookingRepositry;
import com.bookingservice.bookingservice.Repositry.PaymentRepositry;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.Utils;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class PaymentService {

    private final PaymentRepositry paymentRepositry;
    private final BookingRepositry bookingRepositry;

    @Value("${RAZORPAY_API_KEY:}")
    private String razorpayKeyId;

    @Value("${RAZORPAY_API_SECRET:}")
    private String razorpayKeySecret;

    public PaymentService(PaymentRepositry paymentRepositry, BookingRepositry bookingRepositry) {
        this.paymentRepositry = paymentRepositry;
        this.bookingRepositry = bookingRepositry;
    }

    private void ensureRazorpayConfigured() {
        if (razorpayKeyId == null || razorpayKeyId.isBlank()
                || razorpayKeySecret == null || razorpayKeySecret.isBlank()) {
            throw new IllegalStateException("Razorpay API credentials are not configured on the server");
        }
    }

    /**
     * STEP 1: CREATE RAZORPAY ORDER
     * Calls Razorpay API to generate an Order ID.
     */
    public Map<String, Object> createOrder(int bookingId, BigDecimal amount) {
        try {
            ensureRazorpayConfigured();

            BookingModel booking = bookingRepositry.findById(bookingId)
                    .orElseThrow(() -> new IllegalArgumentException("Booking not found with ID: " + bookingId));

            String status = booking.getBookingStatus() != null
                    ? booking.getBookingStatus().toUpperCase()
                    : "PENDING";
            if ("CANCELLED".equals(status) || "CONFIRMED".equals(status) || "CHECKED_IN".equals(status)) {
                throw new IllegalArgumentException("Booking #" + bookingId + " is not eligible for payment (" + status + ")");
            }

            BigDecimal authoritativeAmount = (booking.getTotal() != null && booking.getTotal().compareTo(BigDecimal.ZERO) > 0)
                    ? booking.getTotal()
                    : amount;
            if (authoritativeAmount == null || authoritativeAmount.compareTo(BigDecimal.ZERO) <= 0) {
                throw new IllegalArgumentException("Payment amount must be greater than zero");
            }

            // Initialize Razorpay Client
            RazorpayClient razorpayClient = new RazorpayClient(razorpayKeyId, razorpayKeySecret);

            // Razorpay expects amount in paise (1 INR = 100 paise)
            long amountInPaise = authoritativeAmount.setScale(2, RoundingMode.HALF_UP)
                    .multiply(new BigDecimal(100))
                    .longValue();

            // Prepare Order Request JSON
            JSONObject orderRequest = new JSONObject();
            orderRequest.put("amount", amountInPaise);
            orderRequest.put("currency", "INR");
            orderRequest.put("receipt", "booking_" + bookingId);

            // Call Razorpay API
            Order order = razorpayClient.orders.create(orderRequest);
            String razorpayOrderId = order.get("id");

            // Reuse latest non-SUCCESS payment record for this booking (safe even if legacy duplicates exist)
            List<PaymentModel> existingPayments = paymentRepositry.findAllByBookingIdOrderByPaymentIdDesc(bookingId);
            PaymentModel payment = existingPayments.stream()
                    .filter(existing -> !"SUCCESS".equalsIgnoreCase(existing.getPaymentStatus()))
                    .findFirst()
                    .orElseGet(PaymentModel::new);
            payment.setBookingId(bookingId);
            payment.setRazorpayOrderId(razorpayOrderId);
            payment.setAmount(authoritativeAmount);
            payment.setPaymentGateway("RAZORPAY");
            payment.setPaymentStatus("PENDING");
            paymentRepositry.save(payment);

            // Return details to Mobile App
            Map<String, Object> response = new HashMap<>();
            response.put("orderId", razorpayOrderId);
            response.put("amount", amountInPaise);
            response.put("currency", "INR");
            response.put("keyId", razorpayKeyId);
            response.put("bookingId", bookingId);

            return response;

        } catch (Exception e) {
            throw new RuntimeException("Error creating Razorpay order: " + e.getMessage(), e);
        }
    }

    /**
     * STEP 2: VERIFY PAYMENT SIGNATURE
     * Verifies that the payment returned from Razorpay is genuine and not forged.
     */
    @Transactional
    public boolean verifyPayment(String razorpayOrderId, String razorpayPaymentId, String razorpaySignature) {
        try {
            if (razorpayOrderId == null || razorpayOrderId.isBlank()
                    || razorpayPaymentId == null || razorpayPaymentId.isBlank()
                    || razorpaySignature == null || razorpaySignature.isBlank()) {
                return false;
            }

            ensureRazorpayConfigured();

            // Prepare verification JSON
            JSONObject options = new JSONObject();
            options.put("razorpay_order_id", razorpayOrderId);
            options.put("razorpay_payment_id", razorpayPaymentId);
            options.put("razorpay_signature", razorpaySignature);

            // Verify Signature using Razorpay SDK
            boolean isValid = Utils.verifyPaymentSignature(options, razorpayKeySecret);

            if (!isValid) {
                return false;
            }

            // Look up latest matching payment record safely
            List<PaymentModel> matches = paymentRepositry.findAllByRazorpayOrderIdOrderByPaymentIdDesc(razorpayOrderId);
            PaymentModel payment = matches.stream()
                    .findFirst()
                    .orElseThrow(() -> new RuntimeException("Payment record not found for order: " + razorpayOrderId));

            BookingModel booking = bookingRepositry.findById(payment.getBookingId()).orElse(null);
            if (booking != null && "CANCELLED".equalsIgnoreCase(booking.getBookingStatus())) {
                throw new RuntimeException("Cannot verify payment for an already cancelled booking");
            }

            // Idempotent handling if callback/client retries verification for the same payment
            if ("SUCCESS".equalsIgnoreCase(payment.getPaymentStatus())
                    && razorpayPaymentId.equals(payment.getRazorpayPaymentId())) {
                if (booking != null && !"CONFIRMED".equalsIgnoreCase(booking.getBookingStatus())
                        && !"CHECKED_IN".equalsIgnoreCase(booking.getBookingStatus())) {
                    booking.setBookingStatus("CONFIRMED");
                    booking.setPaymentStatus("SUCCESS");
                    bookingRepositry.save(booking);
                }
                return true;
            }

            payment.setRazorpayPaymentId(razorpayPaymentId);
            payment.setPaymentStatus("SUCCESS");
            payment.setPaidAt(LocalDateTime.now());
            paymentRepositry.save(payment);

            if (booking != null) {
                if (!"CHECKED_IN".equalsIgnoreCase(booking.getBookingStatus())) {
                    booking.setBookingStatus("CONFIRMED");
                }
                booking.setPaymentStatus("SUCCESS");
                bookingRepositry.save(booking);
            }

            return true;

        } catch (Exception e) {
            throw new RuntimeException("Error verifying Razorpay payment: " + e.getMessage(), e);
        }
    }
}
