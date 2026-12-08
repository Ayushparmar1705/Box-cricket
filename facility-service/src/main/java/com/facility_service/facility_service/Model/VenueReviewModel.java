package com.facility_service.facility_service.Model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * ============================================================
 * Model: VenueReviewModel
 * Table: venue_reviews
 *
 * Stores player ratings (1 to 5 stars) and review comments
 * for each venue.
 * ============================================================
 */
@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "venue_reviews")
public class VenueReviewModel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "venue_id", nullable = false)
    private Integer venueId;

    @Column(name = "user_id", nullable = false)
    private Integer userId;

    @Column(name = "user_name", length = 100)
    private String userName;

    @Column(name = "rating", nullable = false)
    private Integer rating; // 1 to 5 stars

    @Column(name = "comment", columnDefinition = "TEXT")
    private String comment;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
