package com.skillchat.dto;

import com.skillchat.entity.ChatModeType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateSessionRequest(
        @NotBlank(message = "El título es obligatorio")
        @Size(max = 150, message = "El título no puede pasar de 150 caracteres")
        String title,

        @NotNull(message = "El modo de chat es obligatorio")
        ChatModeType modeType,

        Long skillId
) { }
