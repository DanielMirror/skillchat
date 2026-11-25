package com.skillchat.dto;

import jakarta.validation.constraints.NotBlank;

public record EphemeralChatRequest(
        @NotBlank(message = "El mensaje no puede estar vacío")
        String message,

        Long skillId
) { }
