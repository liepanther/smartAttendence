package com.oots.attendance.exception;

/**
 * Custom Exception thrown when an attendance fraud or proxy pattern is detected.
 * Demonstrates: Java Exception Handling, Hierarchy, and Checked Exceptions.
 */
public class AttendanceSecurityException extends Exception {
    private static final long serialVersionUID = 1L;

    private final String reasonCode;

    public AttendanceSecurityException(String reasonCode, String message) {
        super(message);
        this.reasonCode = reasonCode;
    }

    public String getReasonCode() {
        return reasonCode;
    }
}
