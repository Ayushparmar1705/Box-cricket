package com.facility_service.facility_service.Repositry;

import com.facility_service.facility_service.Model.VenueReviewModel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface VenueReviewRepository extends JpaRepository<VenueReviewModel, Integer> {

    // Get all reviews for a venue (newest first)
    List<VenueReviewModel> findByVenueIdOrderByCreatedAtDesc(Integer venueId);

    // Find if a user already reviewed this venue (so they can update their review)
    Optional<VenueReviewModel> findByVenueIdAndUserId(Integer venueId, Integer userId);

    // Get average rating for a venue
    @Query("SELECT COALESCE(AVG(r.rating), 0) FROM VenueReviewModel r WHERE r.venueId = :venueId")
    Double getAverageRatingByVenueId(@Param("venueId") Integer venueId);

    // Get total review count for a venue
    long countByVenueId(Integer venueId);

    // Get average rating & review count grouped by venue_id for all venues
    @Query("SELECT r.venueId, AVG(r.rating), COUNT(r) FROM VenueReviewModel r GROUP BY r.venueId")
    List<Object[]> getAllVenueRatingSummaries();
}
