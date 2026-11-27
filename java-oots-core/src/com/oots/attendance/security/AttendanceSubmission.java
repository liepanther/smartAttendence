package com.oots.attendance.security;

/**
 * Data Transfer Object (DTO) for student attendance request.
 */
public class AttendanceSubmission {
    private final String rollNumber;
    private final String studentName;
    private final String token;
    private final String clientIp;
    private final String deviceFingerprint;
    private final long timestampEpochMs;

    public AttendanceSubmission(String rollNumber, String studentName, String token,
                                String clientIp, String deviceFingerprint) {
        this.rollNumber = rollNumber != null ? rollNumber.trim().toUpperCase() : "";
        this.studentName = studentName != null ? studentName.trim() : "";
        this.token = token != null ? token.trim() : "";
        this.clientIp = clientIp != null ? clientIp.trim() : "127.0.0.1";
        this.deviceFingerprint = deviceFingerprint != null ? deviceFingerprint.trim() : "none";
        this.timestampEpochMs = System.currentTimeMillis();
    }

    public String getRollNumber() { return rollNumber; }
    public String getStudentName() { return studentName; }
    public String getToken() { return token; }
    public String getClientIp() { return clientIp; }
    public String getDeviceFingerprint() { return deviceFingerprint; }
    public long getTimestampEpochMs() { return timestampEpochMs; }
}
