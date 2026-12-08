package com.facility_service.facility_service.Controller;

import com.facility_service.facility_service.Model.VenueReviewModel;
import com.facility_service.facility_service.Services.VenueReviewService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/reviews")
public class VenueReviewController {

    private final VenueReviewService reviewService;

    public VenueReviewController(VenueReviewService reviewService) {
        this.reviewService = reviewService;
    }

    /**
     * 1. GET ALL REVIEWS + RATING SUMMARY FOR A VENUE (Public)
     * URL: GET /api/reviews/venue/{venueId}
     */
    @GetMapping("/venue/{venueId}")
    public ResponseEntity<Map<String, Object>> getReviewsByVenue(@PathVariable Integer venueId) {
        Map<String, Object> data = reviewService.getVenueReviews(venueId);

        Map<String, Object> response = new HashMap<>();
        response.put("status", 200);
        response.put("message", "Reviews fetched successfully");
        response.put("data", data);
        return ResponseEntity.ok(response);
    }

    /**
     * 1b. GET RATING SUMMARY FOR ALL VENUES (Public — used on Home screen)
     * URL: GET /api/reviews/summary
     */
    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> getAllSummaries() {
        Map<Integer, Map<String, Object>> data = reviewService.getAllVenueRatingSummaries();

        Map<String, Object> response = new HashMap<>();
        response.put("status", 200);
        response.put("message", "Rating summaries fetched successfully");
        response.put("data", data);
        return ResponseEntity.ok(response);
    }

    /**
     * 2. SUBMIT OR UPDATE A REVIEW FOR A VENUE (Authenticated User)
     * URL: POST /api/reviews
     */
    @PostMapping
    public ResponseEntity<Map<String, Object>> submitReview(
            @RequestBody Map<String, Object> body,
            Authentication authentication) {

        Map<String, Object> response = new HashMap<>();
        try {
            Integer venueId = body.get("venueId") != null
                    ? Integer.parseInt(String.valueOf(body.get("venueId")))
                    : Integer.parseInt(String.valueOf(body.get("venue_id")));

            Integer rating = Integer.parseInt(String.valueOf(body.get("rating")));
            String comment = body.get("comment") != null ? String.valueOf(body.get("comment")) : "";
            String userName = body.get("userName") != null
                    ? String.valueOf(body.get("userName"))
                    : (body.get("user_name") != null ? String.valueOf(body.get("user_name")) : "");

            Integer userId = null;
            if (authentication != null && authentication.getName() != null) {
                try {
                    userId = Integer.parseInt(authentication.getName());
                } catch (NumberFormatException ignored) {
                }
            }
            if (userId == null && body.get("userId") != null) {
                userId = Integer.parseInt(String.valueOf(body.get("userId")));
            }
            if (userId == null) {
                userId = 1;
            }

            VenueReviewModel saved = reviewService.submitReview(venueId, userId, userName, rating, comment);
            response.put("status", 200);
            response.put("message", "Review submitted successfully");
            response.put("data", saved);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("status", 400);
            response.put("message", e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }
}
