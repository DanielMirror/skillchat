package com.skillchat.exception;

/**
 * Se lanza cuando no existe un registro en MySQL (sesion, skill, etc.).
 * El GlobalExceptionHandler la transforma en HTTP 404.
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }

    public ResourceNotFoundException(String resource, Long id) {
        super(resource + " con id " + id + " no encontrado");
    }
}
