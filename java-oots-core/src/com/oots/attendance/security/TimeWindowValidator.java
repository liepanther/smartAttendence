package com.oots.attendance.security;

import com.oots.attendance.model.AttendanceSession;
import com.oots.attendance.model.SessionToken;
import com.oots.attendance.model.VerificationResult;

/**
 * Validates dynamic token lifetime (10s, 20s, 30s).
 * Rejects expired screenshots or replayed tokens.
 */
public class TimeWindowValidator extends AbstractSecurityValidator {

    public TimeWindowValidator() {
        super("TIME_BOUNDED_TOKEN_VALIDATOR");
    }

    @Override
    protected VerificationResult doValidate(AttendanceSubmission submission, AttendanceSession session) {
        SessionToken currentToken = session.getCurrentToken();

        if (currentToken == null) {
            return VerificationResult.blocked("NO_ACTIVE_TOKEN", "Session has no active dynamic QR token generated.");
        }

        // Token match check
        if (!currentToken.getTokenHash().equals(submission.getToken())) {
            return VerificationResult.blocked("TOKEN_EXPIRED_OR_INVALID",
                    "The scanned QR token is expired or invalid. Please scan the current live QR code on screen.");
        }

        // Lifetime expiry check (e.g. within 10, 20, or 30 seconds)
        if (currentToken.isExpired()) {
            return VerificationResult.blocked("TOKEN_LIFETIME_EXCEEDED",
                    String.format("QR code lifetime (%ds) expired before submission arrived.",
                            currentToken.getValidityDurationSeconds()));
        }

        return VerificationResult.success(String.format("Token valid (Seq #%d, %ds remaining)",
                currentToken.getSequenceNumber(), currentToken.getRemainingSeconds()));
    }
}
