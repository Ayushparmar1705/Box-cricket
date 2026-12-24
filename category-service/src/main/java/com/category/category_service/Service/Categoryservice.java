package com.category.category_service.Service;

import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.stereotype.Service;

import com.category.category_service.Entity.Categoryentity;
import com.category.category_service.Repositry.Categoryrepositry;
import com.category.category_service.dto.Categoryrequestdto;
import com.category.category_service.exception.DuplicateResourceException;

@Service
public class Categoryservice {
    private final Categoryrepositry rep;

    public Categoryservice(Categoryrepositry rep) {
        this.rep = rep;
    }

    public Categoryentity createCategory(Categoryrequestdto dto) {
        String trimmedName = dto.getCategory_name() != null ? dto.getCategory_name().trim() : "";
        if (trimmedName.isEmpty()) {
            throw new IllegalArgumentException("Category name is required");
        }
        boolean isExists = rep.existsByName(trimmedName);
        if (isExists) {
            throw new DuplicateResourceException("Category already exists");
        }
        Categoryentity entity = new Categoryentity();
        entity.setCategory_name(trimmedName);
        entity.setActive(true);
        return rep.save(entity);
    }

    public List<Categoryentity> viewCategory() {
        return rep.findAll();
    }

    public Categoryentity categoryStatus(int id, String status) {
        if (!"Active".equalsIgnoreCase(status) && !"Inactive".equalsIgnoreCase(status)) {
            throw new IllegalArgumentException("Status must be 'Active' or 'Inactive'");
        }
        Categoryentity result = rep.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Category not found with id: " + id));
        result.setActive("Active".equalsIgnoreCase(status));
        return rep.save(result);
    }

    public Categoryentity getCategoryById(int id) {
        return rep.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Category not found with id: " + id));
    }
}
