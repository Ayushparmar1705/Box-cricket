package com.facility_service.facility_service.Services;

import com.facility_service.facility_service.Exception.ResourceNotFoundException;
import com.facility_service.facility_service.Model.VenueReviewModel;
import com.facility_service.facility_service.Repositry.VenueReviewRepository;
import com.facility_service.facility_service.Repositry.Venuerepositry;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * ============================================================
 * Service: VenueReviewService
 *
 * Simple, beginner-friendly service for venue ratings & reviews.
 * ============================================================
 */
@Service
public class VenueReviewService {

    private final VenueReviewRepository reviewRepository;
    private final Venuerepositry venueRepository;

    public VenueReviewService(VenueReviewRepository reviewRepository, Venuerepositry venueRepository) {
        this.reviewRepository = reviewRepository;
        this.venueRepository = venueRepository;
    }

    /**
     * Submit or update a player's review for a venue.
     */
    @Transactional
    public VenueReviewModel submitReview(Integer venueId, Integer userId, String userName, Integer rating, String comment) {
        // Step 1: Check venue exists
        if (!venueRepository.existsById(venueId)) {
            throw new ResourceNotFoundException("Venue not found with id: " + venueId);
        }

        // Step 2: Validate rating is between 1 and 5
        if (rating == null || rating < 1 || rating > 5) {
            throw new IllegalArgumentException("Rating must be between 1 and 5 stars");
        }

        // Step 3: Check if this user already reviewed this venue (update instead of duplicate)
        Optional<VenueReviewModel> existing = reviewRepository.findByVenueIdAndUserId(venueId, userId);

        VenueReviewModel review;
        if (existing.isPresent()) {
            review = existing.get();
            review.setRating(rating);
            review.setComment(comment != null ? comment.trim() : "");
            if (userName != null && !userName.isBlank()) {
                review.setUserName(userName.trim());
            }
        } else {
            review = new VenueReviewModel();
            review.setVenueId(venueId);
            review.setUserId(userId);
            review.setUserName(userName != null && !userName.isBlank() ? userName.trim() : "Player #" + userId);
            review.setRating(rating);
            review.setComment(comment != null ? comment.trim() : "");
        }

        return reviewRepository.save(review);
    }

    /**
     * Get all reviews + average rating + total count for a venue.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> getVenueReviews(Integer venueId) {
        List<VenueReviewModel> reviews = reviewRepository.findByVenueIdOrderByCreatedAtDesc(venueId);
        Double avg = reviewRepository.getAverageRatingByVenueId(venueId);
        long total = reviewRepository.countByVenueId(venueId);

        // Round average to 1 decimal place (e.g. 4.5)
        double roundedAvg = avg != null ? Math.round(avg * 10.0) / 10.0 : 0.0;

        Map<String, Object> result = new HashMap<>();
        result.put("venueId", venueId);
        result.put("averageRating", roundedAvg);
        result.put("totalReviews", total);
        result.put("reviews", reviews);
        return result;
    }

    /**
     * Get rating summary (averageRating + totalReviews) for all venues in one query.
     */
    @Transactional(readOnly = true)
    public Map<Integer, Map<String, Object>> getAllVenueRatingSummaries() {
        List<Object[]> rows = reviewRepository.getAllVenueRatingSummaries();
        Map<Integer, Map<String, Object>> summaryMap = new HashMap<>();

        for (Object[] row : rows) {
            Integer vId = ((Number) row[0]).intValue();
            double avg = row[1] != null ? ((Number) row[1]).doubleValue() : 0.0;
            long count = row[2] != null ? ((Number) row[2]).longValue() : 0L;
            double roundedAvg = Math.round(avg * 10.0) / 10.0;

            Map<String, Object> info = new HashMap<>();
            info.put("averageRating", roundedAvg);
            info.put("totalReviews", count);
            summaryMap.put(vId, info);
        }

        return summaryMap;
    }
}
