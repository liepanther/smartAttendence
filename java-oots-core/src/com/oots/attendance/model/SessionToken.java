package com.oots.attendance.model;

import java.io.Serializable;

/**
 * Encapsulates the dynamic rotating cryptographic token generated for the QR code.
 * Valid for 10s, 20s, or 30s intervals to prevent screenshot/proxy sharing.
 */
public class SessionToken implements Serializable {
    private static final long serialVersionUID = 1L;

    private final String tokenHash;
    private final long sequenceNumber;
    private final long issuedAtEpochMs;
    private final long expiresAtEpochMs;
    private final int validityDurationSeconds;

    public SessionToken(String tokenHash, long sequenceNumber, long issuedAtEpochMs, int validityDurationSeconds) {
        this.tokenHash = tokenHash;
        this.sequenceNumber = sequenceNumber;
        this.issuedAtEpochMs = issuedAtEpochMs;
        this.validityDurationSeconds = validityDurationSeconds;
        this.expiresAtEpochMs = issuedAtEpochMs + (validityDurationSeconds * 1000L);
    }

    public String getTokenHash() {
        return tokenHash;
    }

    public long getSequenceNumber() {
        return sequenceNumber;
    }

    public long getIssuedAtEpochMs() {
        return issuedAtEpochMs;
    }

    public long getExpiresAtEpochMs() {
        return expiresAtEpochMs;
    }

    public int getValidityDurationSeconds() {
        return validityDurationSeconds;
    }

    public boolean isExpired() {
        return System.currentTimeMillis() > expiresAtEpochMs;
    }

    public long getRemainingSeconds() {
        long diff = expiresAtEpochMs - System.currentTimeMillis();
        return diff > 0 ? (diff / 1000) : 0;
    }

    @Override
    public String toString() {
        return String.format("SessionToken[Hash=%s, Seq=%d, Valid=%ds, Expired=%b]",
                tokenHash, sequenceNumber, validityDurationSeconds, isExpired());
    }
}
