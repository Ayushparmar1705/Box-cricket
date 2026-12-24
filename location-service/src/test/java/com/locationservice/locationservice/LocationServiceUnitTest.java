package com.locationservice.locationservice;

import com.locationservice.locationservice.Dto.RequestDto.Cityrequestdto;
import com.locationservice.locationservice.Dto.RequestDto.Countryrequestdto;
import com.locationservice.locationservice.Dto.RequestDto.Staterequestdto;
import com.locationservice.locationservice.Dto.ResponseDto.ApiResponse;
import com.locationservice.locationservice.Exception.DuplicateResourceException;
import com.locationservice.locationservice.Mapper.CityMapper;
import com.locationservice.locationservice.Mapper.CountryMapper;
import com.locationservice.locationservice.Mapper.StateMapper;
import com.locationservice.locationservice.Model.Statemodel;
import com.locationservice.locationservice.Repositry.Cityrepositry;
import com.locationservice.locationservice.Repositry.Countryrepositry;
import com.locationservice.locationservice.Repositry.Staterepositry;
import com.locationservice.locationservice.Service.Cityservice;
import com.locationservice.locationservice.Service.Countryservice;
import com.locationservice.locationservice.Service.Stateservice;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.NoSuchElementException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LocationServiceUnitTest {

    @Mock
    private Countryrepositry countryRep;
    @Mock
    private CountryMapper countryMapper;
    @InjectMocks
    private Countryservice countryService;

    @Mock
    private Staterepositry stateRep;
    @Mock
    private StateMapper stateMapper;
    @InjectMocks
    private Stateservice stateService;

    @Mock
    private Cityrepositry cityRep;
    @Mock
    private CityMapper cityMapper;
    @InjectMocks
    private Cityservice cityService;

    @Test
    void createCountry_duplicateThrowsConflictException() {
        Countryrequestdto dto = new Countryrequestdto();
        dto.setCountry_name("India");
        dto.setCountry_code("IN");
        when(countryRep.existsByCountry_name("India")).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> countryService.create(dto));
    }

    @Test
    void changeStatus_missingCountryThrowsNoSuchElement() {
        when(countryRep.findById(999)).thenReturn(Optional.empty());
        assertThrows(NoSuchElementException.class, () -> countryService.changeStatus(999));
    }

    @Test
    void stateChangeStatus_returnsStateMessageWithoutCountryTypo() {
        Statemodel state = new Statemodel();
        state.setId(1);
        state.setState_name("Gujarat");
        state.set_active(true);

        when(stateRep.findById(1)).thenReturn(Optional.of(state));
        when(stateRep.save(any())).thenAnswer(inv -> inv.getArgument(0));

        ApiResponse<String> res = stateService.changeStatus(1);
        assertEquals("State deactivated successfully", res.getMessage());
        assertFalse(state.is_active());
    }

    @Test
    void updateCity_missingCityThrowsNoSuchElementInsteadOfSuccess() {
        when(cityRep.findById(404)).thenReturn(Optional.empty());
        Cityrequestdto dto = new Cityrequestdto(1, "Surat", "SRT");
        assertThrows(NoSuchElementException.class, () -> cityService.updateCity(dto, 404));
    }

    @Test
    void createState_missingCountryThrowsRuntimeException() {
        Staterequestdto dto = new Staterequestdto(99, "Gujarat", "GJ");
        when(stateRep.existsByState_name("Gujarat")).thenReturn(false);
        when(countryRep.findById(99)).thenReturn(Optional.empty());
        assertThrows(RuntimeException.class, () -> stateService.create(dto));
    }
}
