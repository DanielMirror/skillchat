package com.skillchat.dto;

import jakarta.validation.constraints.NotBlank;

public record ChatMessageRequest(
        @NotBlank(message = "El mensaje no puede estar vacío")
        String content
) { }
