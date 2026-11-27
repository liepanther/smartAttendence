package com.oots.attendance.security;

import com.oots.attendance.model.AttendanceSession;
import com.oots.attendance.model.VerificationResult;

/**
 * Strategy interface for all proxy-defense security validators.
 * Demonstrates: Interface Segregation and Strategy Pattern (GoF).
 */
public interface ISecurityValidator {
    String getName();
    VerificationResult validate(AttendanceSubmission submission, AttendanceSession session);
}
