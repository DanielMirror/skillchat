package com.skillchat.dto;

import java.time.LocalDateTime;
import org.springframework.http.HttpStatus;

/**
 * DTO estandar para las respuestas de error JSON.
 */
public record ErrorResponse(
        LocalDateTime timestamp,
        int status,
        String error,
        String message,
        String path
) {

    public static ErrorResponse of(HttpStatus status, String message, String path) {
        return new ErrorResponse(
                LocalDateTime.now(),
                status.value(),
                status.getReasonPhrase(),
                message,
                path
        );
    }
}
