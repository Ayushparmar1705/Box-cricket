package com.facility_service.facility_service;

import com.facility_service.facility_service.Mapper.CourtMapper;
import com.facility_service.facility_service.Mapper.VenueMapper;
import com.facility_service.facility_service.Model.CourtEntity;
import com.facility_service.facility_service.Model.Dayenum;
import com.facility_service.facility_service.Model.Pricingruleentity;
import com.facility_service.facility_service.Model.Venuemodel;
import com.facility_service.facility_service.Repositry.CourtImageRepository;
import com.facility_service.facility_service.Repositry.CourtRepository;
import com.facility_service.facility_service.Repositry.PricingRuleRepositry;
import com.facility_service.facility_service.Repositry.Venuerepositry;
import com.facility_service.facility_service.Services.CourtService;
import com.facility_service.facility_service.Services.PricingruleService;
import com.facility_service.facility_service.Services.Venueservice;
import com.facility_service.facility_service.dto.Responsedto.Venueresponsedto;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FacilityServiceUnitTest {

    @Mock
    private Venuerepositry venueRepository;
    @Mock
    private VenueMapper venueMapper;
    @Mock
    private CourtRepository courtRepository;
    @Mock
    private CourtMapper courtMapper;
    @InjectMocks
    private Venueservice venueservice;

    @Mock
    private PricingRuleRepositry pricingRepository;
    @InjectMocks
    private PricingruleService pricingruleService;

    @Mock
    private CourtImageRepository courtImageRepository;
    @InjectMocks
    private CourtService courtService;

    @Test
    void getVenueById_doesNotExposeInactiveCourtsWhenNoActiveCourtsExist() {
        Venuemodel venue = new Venuemodel();
        venue.setId(1);
        venue.setName("Boundary Box");

        Venueresponsedto dto = new Venueresponsedto();
        dto.setId(1);
        dto.setName("Boundary Box");

        when(venueRepository.findById(1)).thenReturn(Optional.of(venue));
        when(venueMapper.toResponseDto(venue)).thenReturn(dto);
        when(courtRepository.findByVenueIdAndIsActive(1, true)).thenReturn(List.of());
        when(courtMapper.toResponseDtoList(List.of())).thenReturn(List.of());

        Venueresponsedto result = venueservice.getVenueById(1);
        assertNotNull(result.getCourts());
        assertTrue(result.getCourts().isEmpty());
        verify(courtRepository, never()).findByVenueId(1);
    }

    @Test
    void createPricingRule_rejectsInvertedDateRangeAndNegativePrice() {
        when(courtRepository.existsById(1)).thenReturn(true);

        Pricingruleentity invalidDateRule = Pricingruleentity.builder()
                .courtId(1)
                .dayType(Dayenum.WEEKDAY)
                .price(new BigDecimal("1000"))
                .validFrom(LocalDate.of(2026, 12, 31))
                .validTo(LocalDate.of(2026, 12, 1))
                .build();

        assertThrows(IllegalArgumentException.class,
                () -> pricingruleService.createPricingRule(invalidDateRule));

        Pricingruleentity invalidPriceRule = Pricingruleentity.builder()
                .courtId(1)
                .dayType(Dayenum.WEEKEND)
                .price(new BigDecimal("0"))
                .build();

        assertThrows(IllegalArgumentException.class,
                () -> pricingruleService.createPricingRule(invalidPriceRule));
    }

    @Test
    void updatePricingRule_updatesPriceAndPreservesExistingStatusWhenExplicitlyFalse() {
        Pricingruleentity existing = Pricingruleentity.builder()
                .id(10)
                .courtId(1)
                .dayType(Dayenum.WEEKDAY)
                .price(new BigDecimal("800"))
                .isActive(false)
                .build();

        Pricingruleentity update = new Pricingruleentity();
        update.setPrice(new BigDecimal("950"));
        update.setIsActive(false);

        when(pricingRepository.findById(10)).thenReturn(Optional.of(existing));
        when(pricingRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        Pricingruleentity saved = pricingruleService.updatePricingRule(10, update);
        assertEquals(new BigDecimal("950"), saved.getPrice());
        assertFalse(saved.isActive());
    }

    @Test
    @SuppressWarnings("unchecked")
    void getAllCourts_passesCategoryFilterSpecificationToRepository() {
        CourtEntity c = CourtEntity.builder().id(1).venueId(2).categoryId(5).courtName("Pitch A").build();
        when(courtRepository.findAll(any(Specification.class))).thenReturn(List.of(c));

        List<CourtEntity> result = courtService.findByVenueOwnerUserId(2, 10, 5, true, "Pitch", null);
        assertEquals(1, result.size());
        assertEquals(5, result.get(0).getCategoryId());
        verify(courtRepository).findAll(any(Specification.class));
    }

    @Test
    void getAllCourts_rejectsNonPositiveCategoryId() {
        assertThrows(IllegalArgumentException.class,
                () -> courtService.getAllCourts(null, null, 0, true, null, null));
        assertThrows(IllegalArgumentException.class,
                () -> courtService.getAllCourts(null, null, -3, true, null, null));
        verify(courtRepository, never()).findAll(any(Specification.class));
    }

    @Test
    void courtController_getCourtsByCategory_rejectsInvalidCategoryIdAndScopesOwner() {
        com.facility_service.facility_service.Controller.CourtController controller =
                new com.facility_service.facility_service.Controller.CourtController(courtService);

        var badResp = controller.getCourtsByCategory(0, null, null, null, null, true, null, null, null);
        assertEquals(400, badResp.getStatusCode().value());

        org.springframework.security.core.Authentication ownerAuth =
                new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                        "17",
                        null,
                        List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_OWNER")));

        CourtEntity owned = CourtEntity.builder().id(9).venueId(2).categoryId(4).courtName("Net 1").build();
        when(courtRepository.findAll(any(Specification.class))).thenReturn(List.of(owned));

        var okResp = controller.getCourtsByCategory(4, null, null, 999, null, true, null, null, ownerAuth);
        assertEquals(200, okResp.getStatusCode().value());
        assertEquals(1, okResp.getBody().get("totalItems"));
    }

    @Test
    void venueMapper_persistsAndMapsCountryId() {
        VenueMapper realMapper = new VenueMapper();
        com.facility_service.facility_service.dto.Requestdto.Venuerequestdto req =
                new com.facility_service.facility_service.dto.Requestdto.Venuerequestdto();
        req.setName("Ahmedabad Arena");
        req.setCountry_id(1);
        req.setCity_id("2");

        Venuemodel entity = realMapper.toEntity(req);
        assertEquals(Integer.valueOf(1), entity.getCountryId());

        Venueresponsedto resp = realMapper.toResponseDto(entity);
        assertEquals(Integer.valueOf(1), resp.getCountry());
        assertEquals(Integer.valueOf(1), resp.getCountry_id());

        com.facility_service.facility_service.dto.Requestdto.Updatevenuerequestdto update =
                new com.facility_service.facility_service.dto.Requestdto.Updatevenuerequestdto();
        update.setVenue_id(10);
        update.setCountry_id(1);
        Venuemodel existing = new Venuemodel();
        existing.setId(10);
        when(venueRepository.findById(10)).thenReturn(Optional.of(existing));
        when(venueRepository.save(any(Venuemodel.class))).thenAnswer(inv -> inv.getArgument(0));

        Venuemodel saved = venueservice.update(update);
        assertEquals(Integer.valueOf(1), saved.getCountryId());
    }
}
