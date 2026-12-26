package com.facility_service.facility_service.Services;

import com.facility_service.facility_service.Model.CourtEntity;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public class Courtspecification {

    // Filter courts by venueId, ownerId, categoryId, isActive, search, and court name
    public static Specification<CourtEntity> filter(
            Integer venueId,
            Integer ownerId,
            Integer categoryId,
            Boolean isActive,
            String search,
            String courtname) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // 1. Filter by venue ID (courts.venue_id)
            if (venueId != null) {
                predicates.add(cb.equal(root.get("venueId"), venueId));
            }

            // 2. Filter by venue owner ID (INNER JOIN Venues.owner_id; ManyToOne so no row duplication)
            if (ownerId != null) {
                predicates.add(cb.equal(root.join("venue", JoinType.INNER).get("owner_id"), ownerId));
            }

            // 3. Filter by sports category ID (courts.category_id -> categories.id)
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("categoryId"), categoryId));
            }

            // 4. Filter by active / inactive status (courts.is_active)
            if (isActive != null) {
                predicates.add(cb.equal(root.get("isActive"), isActive));
            }

            // 5. Filter by court name (partial, case-insensitive match)
            if (courtname != null && !courtname.trim().isEmpty()) {
                predicates.add(cb.like(
                        cb.lower(root.get("courtName")),
                        "%" + courtname.trim().toLowerCase() + "%"
                ));
            }

            // 6. Keyword search across court name and description
            if (search != null && !search.trim().isEmpty()) {
                String keyword = "%" + search.trim().toLowerCase() + "%";
                Predicate nameMatch = cb.like(cb.lower(root.get("courtName")), keyword);
                Predicate descMatch = cb.like(cb.lower(cb.coalesce(root.get("description"), "")), keyword);
                predicates.add(cb.or(nameMatch, descMatch));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    // Overload without categoryId for callers not filtering by sport
    public static Specification<CourtEntity> filter(
            Integer venueId,
            Integer ownerId,
            Boolean isActive,
            String search,
            String courtname) {
        return filter(venueId, ownerId, null, isActive, search, courtname);
    }

    // Overload without ownerId for backward compatibility
    public static Specification<CourtEntity> filter(
            Integer venueId,
            Boolean isActive,
            String search,
            String courtname) {
        return filter(venueId, null, null, isActive, search, courtname);
    }
}
