package com.oots.attendance.security;

import com.oots.attendance.model.AttendanceSession;
import com.oots.attendance.model.VerificationResult;

/**
 * Abstract Base Class providing template validation structure and logging.
 * Demonstrates: Abstract Classes, Template Method Pattern, and Code Reusability.
 */
public abstract class AbstractSecurityValidator implements ISecurityValidator {
    private final String validatorName;
    private boolean enabled = true;

    protected AbstractSecurityValidator(String validatorName) {
        this.validatorName = validatorName;
    }

    @Override
    public String getName() {
        return validatorName;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }

    @Override
    public VerificationResult validate(AttendanceSubmission submission, AttendanceSession session) {
        if (!enabled) {
            return VerificationResult.success(validatorName + " is disabled - bypassed");
        }
        return doValidate(submission, session);
    }

    /**
     * Concrete subclasses implement the specific security algorithm.
     */
    protected abstract VerificationResult doValidate(AttendanceSubmission submission, AttendanceSession session);
}
