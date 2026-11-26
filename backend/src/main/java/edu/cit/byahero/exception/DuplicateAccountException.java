package edu.cit.byahero.exception;

import java.util.Map;

public class DuplicateAccountException extends RuntimeException {
    public DuplicateAccountException(String message) {
        super(message);
    }
}
