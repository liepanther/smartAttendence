package com.oots.attendance.model;

import java.io.Serializable;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Manages an academic attendance session (e.g. CS302 Lecture).
 */
public class AttendanceSession implements Serializable {
    private static final long serialVersionUID = 1L;

    private final String sessionId;
    private final String courseCode;
    private final String courseName;
    private final String instructorName;
    private final String hostIp;
    private final String subnetMask;
    private final int intervalSeconds;
    private final long createdAtEpochMs;

    private final List<AttendanceRecord> records = Collections.synchronizedList(new ArrayList<>());
    private SessionToken currentToken;

    public AttendanceSession(String sessionId, String courseCode, String courseName,
                             String instructorName, String hostIp, String subnetMask, int intervalSeconds) {
        this.sessionId = sessionId;
        this.courseCode = courseCode;
        this.courseName = courseName;
        this.instructorName = instructorName;
        this.hostIp = hostIp;
        this.subnetMask = subnetMask;
        this.intervalSeconds = intervalSeconds;
        this.createdAtEpochMs = System.currentTimeMillis();
    }

    public String getSessionId() { return sessionId; }
    public String getCourseCode() { return courseCode; }
    public String getCourseName() { return courseName; }
    public String getInstructorName() { return instructorName; }
    public String getHostIp() { return hostIp; }
    public String getSubnetMask() { return subnetMask; }
    public int getIntervalSeconds() { return intervalSeconds; }
    public long getCreatedAtEpochMs() { return createdAtEpochMs; }

    public synchronized SessionToken getCurrentToken() { return currentToken; }
    public synchronized void setCurrentToken(SessionToken currentToken) { this.currentToken = currentToken; }

    public void addRecord(AttendanceRecord record) {
        records.add(record);
    }

    public List<AttendanceRecord> getRecords() {
        return Collections.unmodifiableList(records);
    }

    public long getVerifiedCount() {
        return records.stream().filter(r -> r.getStatus() == AttendanceRecord.Status.VERIFIED).count();
    }

    public long getBlockedCount() {
        return records.stream().filter(r -> r.getStatus() == AttendanceRecord.Status.BLOCKED).count();
    }
}
