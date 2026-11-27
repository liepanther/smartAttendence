package com.oots.attendance.security;

import com.oots.attendance.model.AttendanceRecord;
import com.oots.attendance.model.AttendanceSession;
import com.oots.attendance.model.VerificationResult;

import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Validates that a student roll number cannot be marked twice in the same session.
 */
public class DuplicateRollValidator extends AbstractSecurityValidator {

    private final Set<String> markedRolls = ConcurrentHashMap.newKeySet();

    public DuplicateRollValidator() {
        super("DUPLICATE_ROLL_PREVENTION_VALIDATOR");
    }

    @Override
    protected VerificationResult doValidate(AttendanceSubmission submission, AttendanceSession session) {
        String roll = submission.getRollNumber();

        if (markedRolls.contains(roll)) {
            return VerificationResult.blocked("DUPLICATE_ROLL_NUMBER",
                    String.format("Roll number %s has already been recorded in this lecture session.", roll));
        }

        markedRolls.add(roll);
        return VerificationResult.success("Roll number deduplication check passed.");
    }

    public void clearRegistry() {
        markedRolls.clear();
    }
}
