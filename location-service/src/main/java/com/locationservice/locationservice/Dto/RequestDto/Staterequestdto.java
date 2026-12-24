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
public class Staterequestdto {

    @Positive(message = "Valid country id is required")
    private int country;

    @NotBlank(message = "State name is required")
    private String state_name;

    @NotBlank(message = "State code is required")
    private String state_code;

}
