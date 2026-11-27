package com.oots.attendance.service;

import com.oots.attendance.model.SessionToken;

/**
 * Interface for generating dynamic, time-bound cryptographic tokens.
 * Demonstrates: Interface design and Factory Pattern.
 */
public interface ITokenGenerator {
    SessionToken generateNextToken(String sessionId, int validityDurationSeconds);
}
