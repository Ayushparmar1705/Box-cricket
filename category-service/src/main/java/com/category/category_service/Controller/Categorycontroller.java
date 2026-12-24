package com.category.category_service.Controller;

import java.util.List;
import java.util.NoSuchElementException;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.category.category_service.Entity.Categoryentity;
import com.category.category_service.Response.ApiResponse;
import com.category.category_service.Service.Categoryservice;
import com.category.category_service.dto.Categoryrequestdto;

@RestController
@RequestMapping("/api/category")
public class Categorycontroller {
    private final Categoryservice service;

    public Categorycontroller(Categoryservice service) {
        this.service = service;
    }

    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN') or hasRole('OWNER')")
    public ResponseEntity<ApiResponse> create(@Valid @RequestBody Categoryrequestdto dto) {
        Categoryentity created = service.createCategory(dto);
        ApiResponse response = new ApiResponse("201", "Category created successfully", created);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @PreAuthorize("permitAll() or hasRole('SUPER_ADMIN') or hasRole('PLAYER') or hasRole('OWNER')")
    public ResponseEntity<?> viewCategory() {
        List<Categoryentity> result = service.viewCategory();
        return ResponseEntity.status(HttpStatus.OK).body(result);
    }

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PutMapping("/{status}/{id}")
    public ResponseEntity<?> categoryStatus(@PathVariable int id, @PathVariable String status) {
        try {
            service.categoryStatus(id, status);
            return ResponseEntity.status(HttpStatus.OK).body("Category status updated successfully");
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());
        }
    }
}
