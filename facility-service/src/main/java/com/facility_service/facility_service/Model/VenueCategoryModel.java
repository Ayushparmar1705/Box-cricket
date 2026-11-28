package com.facility_service.facility_service.Model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Table(name = "venue_category")
public class VenueCategoryModel implements java.io.Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private int id;

    @ManyToOne
    @JoinColumn(name = "venue_id")
    @JsonIgnore
    private Venuemodel venue;

    @Column(name = "category_id")
    private int categoryId;

    public VenueCategoryModel(Venuemodel venue, int categoryId) {
        this.venue = venue;
        this.categoryId = categoryId;
    }

    public VenueCategoryModel(int categoryId) {
        this.categoryId = categoryId;
    }
}
