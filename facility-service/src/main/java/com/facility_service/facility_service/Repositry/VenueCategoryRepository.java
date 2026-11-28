package com.facility_service.facility_service.Repositry;

import com.facility_service.facility_service.Model.VenueCategoryModel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VenueCategoryRepository extends JpaRepository<VenueCategoryModel, Integer> {
    List<VenueCategoryModel> findByCategoryId(int categoryId);
}
