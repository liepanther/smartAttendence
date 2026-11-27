package com.oots.attendance.model;

import java.io.Serializable;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

/**
 * Immutable audit record of an attendance marking attempt.
 */
public class AttendanceRecord implements Serializable {
    private static final long serialVersionUID = 1L;

    public enum Status {
        VERIFIED,
        BLOCKED
    }

    private final String recordId;
    private final String rollNumber;
    private final String studentName;
    private final String clientIp;
    private final String deviceFingerprint;
    private final Status status;
    private final String reasonCode;
    private final long timestampEpochMs;

    public AttendanceRecord(String recordId, String rollNumber, String studentName,
                            String clientIp, String deviceFingerprint,
                            Status status, String reasonCode, long timestampEpochMs) {
        this.recordId = recordId;
        this.rollNumber = rollNumber;
        this.studentName = studentName;
        this.clientIp = clientIp;
        this.deviceFingerprint = deviceFingerprint;
        this.status = status;
        this.reasonCode = reasonCode;
        this.timestampEpochMs = timestampEpochMs;
    }

    public String getRecordId() { return recordId; }
    public String getRollNumber() { return rollNumber; }
    public String getStudentName() { return studentName; }
    public String getClientIp() { return clientIp; }
    public String getDeviceFingerprint() { return deviceFingerprint; }
    public Status getStatus() { return status; }
    public String getReasonCode() { return reasonCode; }
    public long getTimestampEpochMs() { return timestampEpochMs; }

    public String getFormattedTimestamp() {
        return DateTimeFormatter.ofPattern("HH:mm:ss")
                .withZone(ZoneId.systemDefault())
                .format(Instant.ofEpochMilli(timestampEpochMs));
    }

    @Override
    public String toString() {
        return String.format("[%s] Record#%s Roll: %s Status: %s (%s) IP: %s",
                getFormattedTimestamp(), recordId, rollNumber, status, reasonCode, clientIp);
    }
}
