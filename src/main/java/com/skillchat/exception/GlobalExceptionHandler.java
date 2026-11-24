package com.skillchat.exception;

import com.skillchat.dto.ErrorResponse;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

/**
 * Interceptor global: captura las excepciones de cualquier capa y las convierte
 * en respuestas JSON limpias con codigos HTTP semanticos.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(InvalidRequestException.class)
    public ResponseEntity<ErrorResponse> handleInvalidRequest(InvalidRequestException ex,
                                                              HttpServletRequest request) {
        return build(HttpStatus.BAD_REQUEST, ex.getMessage(), request);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleUnreadableBody(HttpMessageNotReadableException ex,
                                                              HttpServletRequest request) {
        return build(HttpStatus.BAD_REQUEST, "El cuerpo de la solicitud es invalido o esta vacio", request);
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(ResourceNotFoundException ex,
                                                        HttpServletRequest request) {
        return build(HttpStatus.NOT_FOUND, ex.getMessage(), request);
    }

    @ExceptionHandler(ExternalServiceException.class)
    public ResponseEntity<ErrorResponse> handleExternalService(ExternalServiceException ex,
                                                               HttpServletRequest request) {
        log.warn("Fallo en servicio externo: {}", ex.getMessage());
        return build(HttpStatus.BAD_GATEWAY, ex.getMessage(), request);
    }

    /** Respuesta de error (4xx/5xx) devuelta por Gemini a traves de RestClient. */
    @ExceptionHandler(RestClientResponseException.class)
    public ResponseEntity<ErrorResponse> handleGeminiHttpError(RestClientResponseException ex,
                                                               HttpServletRequest request) {
        int code = ex.getStatusCode().value();
        String message = switch (code) {
            case 400, 401, 403 -> "La API Key de Gemini es invalida o no tiene permisos";
            case 429 -> "Se supero la cuota de la API de Gemini. Intenta mas tarde";
            default -> "Error al comunicarse con la API de Gemini (HTTP " + code + ")";
        };
        log.warn("Gemini respondio HTTP {}", code);
        return build(HttpStatus.BAD_GATEWAY, message, request);
    }

    /** Fallos de red (timeout, DNS, conexion rechazada). */
    @ExceptionHandler(RestClientException.class)
    public ResponseEntity<ErrorResponse> handleNetworkError(RestClientException ex,
                                                            HttpServletRequest request) {
        log.warn("Error de red hacia Gemini: {}", ex.getMessage());
        return build(HttpStatus.BAD_GATEWAY, "No se pudo conectar con la API de Gemini", request);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleUnexpected(Exception ex, HttpServletRequest request) {
        log.error("Error inesperado", ex);
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "Error interno del servidor", request);
    }

    private ResponseEntity<ErrorResponse> build(HttpStatus status, String message,
                                                HttpServletRequest request) {
        return ResponseEntity.status(status)
                .body(ErrorResponse.of(status, message, request.getRequestURI()));
    }
}
