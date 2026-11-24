package com.skillchat.exception;

/**
 * Se lanza cuando faltan parametros obligatorios o la solicitud es invalida.
 * El GlobalExceptionHandler la transforma en HTTP 400.
 */
public class InvalidRequestException extends RuntimeException {

    public InvalidRequestException(String message) {
        super(message);
    }
}
