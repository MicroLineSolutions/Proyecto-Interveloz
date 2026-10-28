package com.interveloz.exception;

/**
 * Thrown when a requested resource (process definition, task, ...) does not
 * exist; {@link GlobalExceptionHandler} maps it to HTTP 404 with the ApiError
 * shape (S4).
 */
public class NotFoundException extends RuntimeException {

    public NotFoundException(String message) {
        super(message);
    }
}
