package com.oots.attendance.model;

/**
 * Encapsulates the outcome of security checks.
 */
public class VerificationResult {
    private final boolean passed;
    private final String reasonCode;
    private final String message;

    private VerificationResult(boolean passed, String reasonCode, String message) {
        this.passed = passed;
        this.reasonCode = reasonCode;
        this.message = message;
    }

    public static VerificationResult success(String message) {
        return new VerificationResult(true, "OK", message);
    }

    public static VerificationResult blocked(String reasonCode, String message) {
        return new VerificationResult(false, reasonCode, message);
    }

    public boolean isPassed() {
        return passed;
    }

    public String getReasonCode() {
        return reasonCode;
    }

    public String getMessage() {
        return message;
    }

    @Override
    public String toString() {
        return passed ? "[PASSED] " + message : "[BLOCKED] " + reasonCode + ": " + message;
    }
}
