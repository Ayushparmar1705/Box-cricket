package com.bookingservice.bookingservice.Controller;

import com.bookingservice.bookingservice.Service.PaymentService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class PaymentController {

    private final PaymentService paymentService;

    // 1. Create Razorpay Order
    @PostMapping("/create-order")
    public ResponseEntity<?> createOrder(@RequestBody Map<String, Object> request) {
        try {
            Object bookingIdRaw = request.get("bookingId");
            if (bookingIdRaw == null) {
                throw new IllegalArgumentException("bookingId is required");
            }
            int bookingId = Integer.parseInt(bookingIdRaw.toString().trim());

            Object amountRaw = request.get("amount");
            BigDecimal amount = (amountRaw != null && !amountRaw.toString().isBlank())
                    ? new BigDecimal(amountRaw.toString().trim())
                    : BigDecimal.ZERO;

            Map<String, Object> response = paymentService.createOrder(bookingId, amount);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            String message = (e.getMessage() != null && !e.getMessage().isBlank())
                    ? e.getMessage()
                    : "Failed to create Razorpay order";
            return ResponseEntity.badRequest().body(Map.of(
                    "error", message,
                    "message", message));
        }
    }

    // 2. Verify Razorpay Payment Signature
    @PostMapping("/verify")
    public ResponseEntity<?> verifyPayment(@RequestBody Map<String, String> request) {
        try {
            String razorpayOrderId = request.get("razorpay_order_id");
            String razorpayPaymentId = request.get("razorpay_payment_id");
            String razorpaySignature = request.get("razorpay_signature");

            boolean isSuccess = paymentService.verifyPayment(razorpayOrderId, razorpayPaymentId, razorpaySignature);

            if (isSuccess) {
                return ResponseEntity.ok(Map.of(
                        "status", "SUCCESS",
                        "message", "Payment verified and booking confirmed successfully!"));
            } else {
                return ResponseEntity.badRequest().body(Map.of(
                        "status", "FAILED",
                        "message", "Invalid payment signature"));
            }
        } catch (Exception e) {
            String message = (e.getMessage() != null && !e.getMessage().isBlank())
                    ? e.getMessage()
                    : "Failed to verify Razorpay payment";
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "FAILED",
                    "error", message,
                    "message", message));
        }
    }

    private static String escapeJs(String input) {
        if (input == null) {
            return "";
        }
        return input
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("'", "\\'")
                .replace("<", "\\u003C")
                .replace(">", "\\u003E")
                .replace("\n", "")
                .replace("\r", "")
                .replace("\u2028", "\\u2028")
                .replace("\u2029", "\\u2029");
    }

    private static String escapeHtml(String input) {
        if (input == null) {
            return "";
        }
        return input
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }

    private static String sanitizeRedirectUrlRaw(String input) {
        if (input == null) {
            return "";
        }
        String trimmed = input.trim();
        String lower = trimmed.toLowerCase();
        boolean allowedScheme = lower.startsWith("http://")
                || lower.startsWith("https://")
                || lower.startsWith("mobileapp://")
                || lower.startsWith("boxcricket://")
                || lower.startsWith("exp://")
                || lower.startsWith("exp+mobileapp://")
                || trimmed.startsWith("/");
        return allowedScheme ? trimmed : "";
    }

    private static String normalizeIndianPhone(String input) {
        if (input == null) {
            return "";
        }
        String digits = input.replaceAll("\\D", "");
        if (digits.length() > 10 && digits.startsWith("91")) {
            return digits.substring(digits.length() - 10);
        }
        return digits;
    }

    private static String firstHeaderToken(String headerValue) {
        if (headerValue == null || headerValue.isBlank()) {
            return "";
        }
        int commaIdx = headerValue.indexOf(',');
        return (commaIdx >= 0 ? headerValue.substring(0, commaIdx) : headerValue).trim();
    }

    private static String buildPublicBaseUrl(HttpServletRequest request) {
        if (request == null) {
            return "";
        }
        String proto = firstHeaderToken(request.getHeader("X-Forwarded-Proto"));
        if (proto.isBlank()) {
            proto = request.getScheme();
        }
        String host = firstHeaderToken(request.getHeader("X-Forwarded-Host"));
        if (!host.isBlank()) {
            return proto + "://" + host;
        }
        String serverName = request.getServerName();
        int port = request.getServerPort();
        boolean isDefaultPort = ("http".equalsIgnoreCase(proto) && port == 80)
                || ("https".equalsIgnoreCase(proto) && port == 443)
                || port <= 0;
        return proto + "://" + serverName + (isDefaultPort ? "" : ":" + port);
    }

    private static String appendQueryParam(String baseUrl, String key, String value) {
        if (baseUrl == null || baseUrl.isBlank() || value == null || value.isBlank()) {
            return baseUrl == null ? "" : baseUrl;
        }
        String separator = baseUrl.contains("?") ? "&" : "?";
        return baseUrl + separator
                + URLEncoder.encode(key, StandardCharsets.UTF_8)
                + "="
                + URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private static String buildCallbackUrl(String publicBaseUrl, int bookingId, String rawRedirectUrl) {
        String callbackUrl = (publicBaseUrl == null || publicBaseUrl.isBlank() ? "" : publicBaseUrl)
                + "/api/payments/callback";
        if (bookingId > 0) {
            callbackUrl = appendQueryParam(callbackUrl, "bookingId", String.valueOf(bookingId));
        }
        if (rawRedirectUrl != null && !rawRedirectUrl.isBlank()) {
            callbackUrl = appendQueryParam(callbackUrl, "redirectUrl", rawRedirectUrl);
        }
        return callbackUrl;
    }

    private static Integer parseBookingId(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            int parsed = Integer.parseInt(raw.trim());
            return parsed > 0 ? parsed : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    // 3. Official Razorpay Checkout Screen for Mobile & Web
    @GetMapping(value = "/checkout", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> getCheckoutPage(
            HttpServletRequest request,
            @RequestParam int bookingId,
            @RequestParam String orderId,
            @RequestParam long amount,
            @RequestParam String keyId,
            @RequestParam(required = false, defaultValue = "") String redirectUrl,
            @RequestParam(required = false, defaultValue = "") String venueName,
            @RequestParam(required = false, defaultValue = "") String name,
            @RequestParam(required = false, defaultValue = "") String email,
            @RequestParam(required = false, defaultValue = "") String contact) {

        long amountInRupees = Math.round(amount / 100.0);
        String rawRedirect = sanitizeRedirectUrlRaw(redirectUrl);
        String publicBaseUrl = buildPublicBaseUrl(request);
        String callbackUrl = buildCallbackUrl(publicBaseUrl, bookingId, rawRedirect);
        String merchantName = (venueName != null && !venueName.isBlank()) ? venueName.trim() : "Box Cricket Turf";
        String cleanContact = normalizeIndianPhone(contact);

        String safeCallbackJs = escapeJs(callbackUrl);
        String safeKeyIdJs = escapeJs(keyId);
        String safeOrderIdJs = escapeJs(orderId);
        String safeMerchantJs = escapeJs(merchantName);
        String safeNameJs = escapeJs(name != null ? name.trim() : "");
        String safeEmailJs = escapeJs(email != null ? email.trim() : "");
        String safeContactJs = escapeJs(cleanContact);

        // Uses callback_url + redirect: true + webview_intent: true (mutually exclusive with handler per Razorpay docs)
        String html = """
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
                    <title>Razorpay Checkout</title>
                    <script src="https://checkout.razorpay.com/v1/checkout.js" onerror="window.__rzpLoadFailed=true;"></script>
                    <style>
                        body {
                            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                            display: flex;
                            justify-content: center;
                            align-items: center;
                            min-height: 100vh;
                            margin: 0;
                            padding: 16px;
                            box-sizing: border-box;
                            background: #F3F4F6;
                        }
                        .box {
                            background: #FFFFFF;
                            border-radius: 16px;
                            padding: 28px 24px;
                            box-shadow: 0 10px 25px rgba(0,0,0,0.08);
                            text-align: center;
                            max-width: 340px;
                            width: 100%%;
                        }
                        .title { font-size: 20px; font-weight: 700; color: #183D30; margin-bottom: 6px; }
                        .sub { color: #6B7280; font-size: 14px; margin: 0 0 16px; line-height: 1.4; }
                        .amount { font-size: 30px; font-weight: 800; color: #10B981; margin: 12px 0 22px; }
                        .pay-btn {
                            background: #183D30;
                            color: #FFFFFF;
                            border: none;
                            padding: 14px 20px;
                            border-radius: 10px;
                            font-size: 16px;
                            font-weight: 700;
                            width: 100%%;
                            cursor: pointer;
                        }
                        .pay-btn:disabled { opacity: 0.6; }
                    </style>
                </head>
                <body>
                    <div class="box" id="content">
                        <div class="title">Box Cricket Booking</div>
                        <p class="sub">Booking #BC-%d</p>
                        <div class="amount">&#8377;%d</div>
                        <button class="pay-btn" id="pay-btn" type="button">Pay with Razorpay</button>
                    </div>
                    <script>
                        (function () {
                            var bookingId = %d;
                            var isOpening = false;

                            function postToApp(payload) {
                                if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
                                    window.ReactNativeWebView.postMessage(JSON.stringify(payload));
                                }
                            }

                            function showError(msg) {
                                isOpening = false;
                                var el = document.getElementById('content');
                                el.innerHTML =
                                    '<div class="title" style="color:#DC2626;">Payment Error</div>' +
                                    '<p class="sub"></p>' +
                                    '<button class="pay-btn" type="button" id="retry-btn">Retry Payment</button>';
                                el.querySelector('p').textContent = msg;
                                document.getElementById('retry-btn').addEventListener('click', launchRazorpay);
                                postToApp({ type: 'PAYMENT_FAILED', bookingId: bookingId, message: msg });
                            }

                            function launchRazorpay() {
                                if (isOpening) {
                                    return;
                                }
                                if (window.__rzpLoadFailed || typeof Razorpay === 'undefined') {
                                    showError('Unable to load Razorpay Checkout. Check your internet connection and tap Retry.');
                                    return;
                                }
                                try {
                                    isOpening = true;
                                    var options = {
                                        key: "%s",
                                        amount: %d,
                                        currency: "INR",
                                        name: "%s",
                                        description: "Court Booking #BC-" + bookingId,
                                        order_id: "%s",
                                        callback_url: "%s",
                                        redirect: true,
                                        webview_intent: true,
                                        retry: { enabled: true, max_count: 3 },
                                        prefill: {
                                            name: "%s",
                                            email: "%s",
                                            contact: "%s"
                                        },
                                        modal: {
                                            ondismiss: function () {
                                                isOpening = false;
                                                postToApp({ type: 'PAYMENT_DISMISSED', bookingId: bookingId });
                                            }
                                        },
                                        theme: { color: "#183D30" }
                                    };
                                    var rzp = new Razorpay(options);
                                    rzp.on('payment.failed', function (resp) {
                                        var desc = (resp && resp.error && (resp.error.description || resp.error.reason)) || 'Payment failed in gateway.';
                                        showError(desc);
                                    });
                                    rzp.open();
                                } catch (e) {
                                    showError((e && e.message) ? e.message : 'Could not open Razorpay checkout.');
                                }
                            }

                            window.__retryRazorpay = launchRazorpay;
                            document.getElementById('pay-btn').addEventListener('click', launchRazorpay);
                            window.addEventListener('load', function () {
                                setTimeout(launchRazorpay, 150);
                            });
                        })();
                    </script>
                </body>
                </html>
                """.formatted(
                bookingId,
                amountInRupees,
                bookingId,
                safeKeyIdJs,
                amount,
                safeMerchantJs,
                safeOrderIdJs,
                safeCallbackJs,
                safeNameJs,
                safeEmailJs,
                safeContactJs);

        return ResponseEntity.ok(html);
    }

    // 4. Razorpay Redirect Callback (handles both success verification and failed bank redirects)
    @RequestMapping(value = "/callback", method = {RequestMethod.POST, RequestMethod.GET}, produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> handleRazorpayCallback(
            @RequestParam Map<String, String> params) {
        String orderId = params.get("razorpay_order_id");
        String paymentId = params.get("razorpay_payment_id");
        String signature = params.get("razorpay_signature");
        String redirectUrl = params.getOrDefault("redirectUrl", "");
        Integer bookingId = parseBookingId(params.get("bookingId"));
        String gatewayError = params.getOrDefault("error[description]",
                params.getOrDefault("error[reason]", ""));

        boolean hasVerificationParams = orderId != null && !orderId.isBlank()
                && paymentId != null && !paymentId.isBlank()
                && signature != null && !signature.isBlank();

        boolean isSuccess = false;
        String verificationError = "";
        if (hasVerificationParams) {
            try {
                isSuccess = paymentService.verifyPayment(orderId, paymentId, signature);
                if (!isSuccess) {
                    verificationError = "Invalid payment signature";
                }
            } catch (Exception e) {
                verificationError = (e.getMessage() != null && !e.getMessage().isBlank())
                        ? e.getMessage()
                        : "Payment verification failed";
            }
        }

        String rawRedirect = sanitizeRedirectUrlRaw(redirectUrl);
        String finalSuccessRedirect = (bookingId != null && !rawRedirect.isBlank())
                ? appendQueryParam(rawRedirect, "bookingId", String.valueOf(bookingId))
                : rawRedirect;
        String safeRedirectJs = escapeJs(finalSuccessRedirect);
        String safeRedirectHtml = escapeHtml(finalSuccessRedirect);
        String bookingIdJson = bookingId != null ? String.valueOf(bookingId) : "null";

        if (isSuccess) {
            String actionLink = finalSuccessRedirect.isBlank()
                    ? ""
                    : "<a href=\"" + safeRedirectHtml + "\" style=\"display:inline-block;margin-top:16px;padding:12px 24px;background:#183D30;color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:700;\">Return to App</a>";
            String html = """
                    <!DOCTYPE html>
                    <html>
                    <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
                    <body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;background:#F3F4F6;">
                      <div style="background:#FFFFFF;border-radius:16px;padding:28px 24px;box-shadow:0 10px 25px rgba(0,0,0,0.08);text-align:center;max-width:340px;width:90%%;">
                        <div style="font-size:48px;color:#10B981;margin-bottom:8px;">&#10004;</div>
                        <h2 style="color:#10B981;margin:0 0 8px;">Payment Successful!</h2>
                        <p style="color:#6B7280;font-size:14px;margin:0;">Returning to Box Cricket app...</p>
                        %s
                      </div>
                      <script>
                        (function () {
                          var redirectUrl = "%s";
                          var payload = { type: 'PAYMENT_SUCCESS' };
                          var bookingId = %s;
                          if (bookingId !== null) payload.bookingId = bookingId;
                          if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
                            window.ReactNativeWebView.postMessage(JSON.stringify(payload));
                          } else if (redirectUrl) {
                            window.location.href = redirectUrl;
                          }
                        })();
                      </script>
                    </body>
                    </html>
                    """.formatted(actionLink, safeRedirectJs, bookingIdJson);
            return ResponseEntity.ok(html);
        }

        String failureMessage = !gatewayError.isBlank()
                ? gatewayError
                : (!verificationError.isBlank()
                        ? verificationError
                        : (hasVerificationParams ? "Signature verification failed" : "Payment was not completed."));
        String safeFailureJs = escapeJs(failureMessage);
        String html = """
                <!DOCTYPE html>
                <html>
                <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
                <body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;background:#F3F4F6;">
                  <div style="background:#FFFFFF;border-radius:16px;padding:28px 24px;box-shadow:0 10px 25px rgba(0,0,0,0.08);text-align:center;max-width:340px;width:90%%;">
                    <h2 style="color:#DC2626;margin:0 0 8px;">Payment Failed</h2>
                    <p id="err-msg" style="color:#6B7280;font-size:14px;margin:0;line-height:1.4;"></p>
                  </div>
                  <script>
                    (function () {
                      var msg = "%s";
                      document.getElementById('err-msg').textContent = msg;
                      var payload = { type: 'PAYMENT_FAILED', message: msg };
                      var bookingId = %s;
                      if (bookingId !== null) payload.bookingId = bookingId;
                      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
                        window.ReactNativeWebView.postMessage(JSON.stringify(payload));
                      }
                    })();
                  </script>
                </body>
                </html>
                """.formatted(safeFailureJs, bookingIdJson);
        return ResponseEntity.ok(html);
    }
}
