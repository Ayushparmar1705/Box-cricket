package com.locationservice.locationservice.Dto.RequestDto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Staterequestdto {

    /** Optional in India-only mode; defaults to India (IN) when <= 0. */
    private int country;

    @NotBlank(message = "State name is required")
    private String state_name;

    @NotBlank(message = "State code is required")
    private String state_code;

}
