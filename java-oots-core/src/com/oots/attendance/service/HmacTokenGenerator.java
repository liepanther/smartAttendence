package com.oots.attendance.service;

import com.oots.attendance.model.SessionToken;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Generates cryptographic HMAC-SHA256 rotating tokens with configurable TTL (10s, 20s, 30s).
 * Demonstrates: Cryptography, Atomic Thread Safety, and Factory Pattern.
 */
public class HmacTokenGenerator implements ITokenGenerator {

    private final byte[] secretKey = new byte[32];
    private final AtomicLong sequenceCounter = new AtomicLong(0);

    public HmacTokenGenerator() {
        SecureRandom random = new SecureRandom();
        random.nextBytes(secretKey);
    }

    @Override
    public SessionToken generateNextToken(String sessionId, int validityDurationSeconds) {
        long seq = sequenceCounter.incrementAndGet();
        long now = System.currentTimeMillis();

        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            SecretKeySpec keySpec = new SecretKeySpec(secretKey, "HmacSHA256");
            mac.init(keySpec);

            String message = String.format("%s:%d:%d", sessionId, seq, now);
            byte[] hmacBytes = mac.doFinal(message.getBytes(StandardCharsets.UTF_8));

            StringBuilder hex = new StringBuilder();
            for (int i = 0; i < 8; i++) { // First 16 hex chars
                hex.append(String.format("%02x", hmacBytes[i]));
            }

            return new SessionToken(hex.toString(), seq, now, validityDurationSeconds);
        } catch (Exception e) {
            throw new RuntimeException("Failed to calculate HMAC token: " + e.getMessage(), e);
        }
    }
}
