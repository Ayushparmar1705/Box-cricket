package com.locationservice.locationservice.Service;

import com.locationservice.locationservice.Dto.RequestDto.Countryrequestdto;
import com.locationservice.locationservice.Dto.ResponseDto.ApiResponse;
import com.locationservice.locationservice.Dto.ResponseDto.Countryresponsedto;
import com.locationservice.locationservice.Mapper.CountryMapper;
import com.locationservice.locationservice.Model.Countrymodel;
import com.locationservice.locationservice.Repositry.Countryrepositry;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

@Service
public class Countryservice {

    private static final String READ_ONLY_MESSAGE =
            "Country management is read-only. Only viewing India (IN) is allowed.";

    private final Countryrepositry rep;
    private final CountryMapper mapper;

    public Countryservice(Countryrepositry rep, CountryMapper mapper) {
        this.rep = rep;
        this.mapper = mapper;
    }

    private boolean isIndia(Countrymodel country) {
        if (country == null) {
            return false;
        }
        String code = country.getCountry_code() != null ? country.getCountry_code().trim() : "";
        String name = country.getCountry_name() != null ? country.getCountry_name().trim() : "";
        return "IN".equalsIgnoreCase(code) || "INDIA".equalsIgnoreCase(name);
    }

    public ApiResponse<Void> create(Countryrequestdto requestDto) {
        throw new UnsupportedOperationException(READ_ONLY_MESSAGE);
    }

    public ApiResponse<List<Countryresponsedto>> getAllCountries(boolean status, int id) {
        List<Countryresponsedto> dto;

        if (id == 0) {
            List<Countrymodel> responseList = rep.findByIsActive(status);
            dto = responseList.stream()
                    .filter(this::isIndia)
                    .map(mapper::toResponse)
                    .toList();
        } else {
            Optional<Countrymodel> response = rep.findById(id).filter(this::isIndia);
            dto = response
                    .map(mapper::toResponse)
                    .map(List::of)
                    .orElse(List.of());
        }

        return ApiResponse.success("Data Found successfully", dto);
    }

    public ApiResponse<String> changeStatus(int id) {
        throw new UnsupportedOperationException(READ_ONLY_MESSAGE);
    }

    public ApiResponse<Void> updateCountry(Countryrequestdto dto, int id) {
        throw new UnsupportedOperationException(READ_ONLY_MESSAGE);
    }

    public Optional<List<Countrymodel>> filter(boolean status) {
        List<Countrymodel> list = rep.findByIsActive(status);
        if (list == null) {
            return Optional.empty();
        }
        return Optional.of(list.stream().filter(this::isIndia).toList());
    }
}
