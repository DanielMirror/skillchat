package com.skillchat.exception;

/**
 * Se lanza cuando falla la comunicacion con la API externa (Google Gemini):
 * API Key invalida, cuota agotada, red caida, respuesta malformada, etc.
 * El GlobalExceptionHandler la transforma en HTTP 502.
 *
 * NOTA: GeminiAiService (Daniel) debe lanzar esta excepcion al capturar errores de RestClient.
 */
public class ExternalServiceException extends RuntimeException {

    public ExternalServiceException(String message) {
        super(message);
    }

    public ExternalServiceException(String message, Throwable cause) {
        super(message, cause);
    }
}
