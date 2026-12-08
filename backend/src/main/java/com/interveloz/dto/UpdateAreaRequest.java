package com.interveloz.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateAreaRequest(
    @NotBlank @Size(max = 100) String name,
    @Size(max = 255) String description,
    Boolean enabled
) {}