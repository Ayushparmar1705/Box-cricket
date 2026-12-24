package com.locationservice.locationservice.Dto.RequestDto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Cityrequestdto {

    @Positive(message = "Valid state id is required")
    private int state;

    @NotBlank(message = "City name is required")
    private String city_name;

    @NotBlank(message = "City code is required")
    private String city_code;

}
