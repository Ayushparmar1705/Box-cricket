package com.category.category_service;

import com.category.category_service.Entity.Categoryentity;
import com.category.category_service.Repositry.Categoryrepositry;
import com.category.category_service.Service.Categoryservice;
import com.category.category_service.dto.Categoryrequestdto;
import com.category.category_service.exception.DuplicateResourceException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CategoryserviceUnitTest {

    @Mock
    private Categoryrepositry rep;

    @InjectMocks
    private Categoryservice service;

    @Test
    void createCategory_trimsNameAndSetsActiveTrue() {
        Categoryrequestdto dto = Categoryrequestdto.builder()
                .category_name("  Box Cricket  ")
                .build();

        when(rep.existsByName("Box Cricket")).thenReturn(false);
        when(rep.save(any(Categoryentity.class))).thenAnswer(inv -> inv.getArgument(0));

        Categoryentity saved = service.createCategory(dto);
        assertEquals("Box Cricket", saved.getCategory_name());
        assertTrue(saved.isActive());
    }

    @Test
    void createCategory_duplicateThrowsException() {
        Categoryrequestdto dto = Categoryrequestdto.builder()
                .category_name("Box Cricket")
                .build();
        when(rep.existsByName("Box Cricket")).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> service.createCategory(dto));
    }

    @Test
    void viewCategory_returnsEmptyListNotNullWhenEmpty() {
        when(rep.findAll()).thenReturn(List.of());
        List<Categoryentity> res = service.viewCategory();
        assertNotNull(res);
        assertTrue(res.isEmpty());
    }

    @Test
    void categoryStatus_rejectsInvalidStatusAndMissingId() {
        assertThrows(IllegalArgumentException.class, () -> service.categoryStatus(1, "UNKNOWN"));

        when(rep.findById(99)).thenReturn(Optional.empty());
        assertThrows(NoSuchElementException.class, () -> service.categoryStatus(99, "Active"));
    }
}
