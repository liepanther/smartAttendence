package com.oots.attendance.service;

import com.oots.attendance.model.AttendanceRecord;
import com.oots.attendance.model.AttendanceSession;
import com.oots.attendance.model.SessionToken;
import com.oots.attendance.model.VerificationResult;
import com.oots.attendance.security.*;

import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Central orchestrator for the Smart Attendance System.
 * Demonstrates: Singleton Pattern, Strategy Validation Chain, and Observer Pattern.
 */
public class AttendanceManager {

    private static volatile AttendanceManager instance;

    private AttendanceSession currentSession;
    private final ITokenGenerator tokenGenerator;
    private final List<ISecurityValidator> validatorChain = new ArrayList<>();
    private final List<AttendanceObserver> observers = new CopyOnWriteArrayList<>();

    // Observer Interface
    public interface AttendanceObserver {
        void onAttendanceEvent(AttendanceRecord record);
    }

    private AttendanceManager() {
        this.tokenGenerator = new HmacTokenGenerator();

        // Register default validation pipeline (Strategy Pattern)
        validatorChain.add(new DuplicateRollValidator());
        validatorChain.add(new TimeWindowValidator());
        validatorChain.add(new IPSubnetValidator());
        validatorChain.add(new DeviceBindingValidator());
    }

    public static AttendanceManager getInstance() {
        if (instance == null) {
            synchronized (AttendanceManager.class) {
                if (instance == null) {
                    instance = new AttendanceManager();
                }
            }
        }
        return instance;
    }

    public void initializeSession(String courseCode, String courseName, String instructor,
                                  String hostIp, String subnetMask, int intervalSeconds) {
        String sessionId = courseCode + "-" + System.currentTimeMillis();
        this.currentSession = new AttendanceSession(sessionId, courseCode, courseName, instructor, hostIp, subnetMask, intervalSeconds);
        rotateToken();
    }

    public synchronized SessionToken rotateToken() {
        if (currentSession == null) {
            throw new IllegalStateException("No active session initialized.");
        }
        SessionToken token = tokenGenerator.generateNextToken(
                currentSession.getSessionId(),
                currentSession.getIntervalSeconds()
        );
        currentSession.setCurrentToken(token);
        return token;
    }

    public AttendanceRecord processSubmission(AttendanceSubmission submission) {
        if (currentSession == null) {
            throw new IllegalStateException("No active attendance session found.");
        }

        String recordId = "REC-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        VerificationResult failureResult = null;

        // Run validation pipeline
        for (ISecurityValidator validator : validatorChain) {
            VerificationResult result = validator.validate(submission, currentSession);
            if (!result.isPassed()) {
                failureResult = result;
                break; // Stop at first failing security check
            }
        }

        AttendanceRecord record;
        if (failureResult != null) {
            record = new AttendanceRecord(
                    recordId,
                    submission.getRollNumber(),
                    submission.getStudentName(),
                    submission.getClientIp(),
                    submission.getDeviceFingerprint(),
                    AttendanceRecord.Status.BLOCKED,
                    failureResult.getReasonCode(),
                    System.currentTimeMillis()
            );
        } else {
            record = new AttendanceRecord(
                    recordId,
                    submission.getRollNumber(),
                    submission.getStudentName(),
                    submission.getClientIp(),
                    submission.getDeviceFingerprint(),
                    AttendanceRecord.Status.VERIFIED,
                    "OK",
                    System.currentTimeMillis()
            );
        }

        currentSession.addRecord(record);
        notifyObservers(record);
        return record;
    }

    public void addObserver(AttendanceObserver observer) {
        observers.add(observer);
    }

    private void notifyObservers(AttendanceRecord record) {
        for (AttendanceObserver observer : observers) {
            observer.onAttendanceEvent(record);
        }
    }

    public AttendanceSession getCurrentSession() {
        return currentSession;
    }

    public List<ISecurityValidator> getValidatorChain() {
        return Collections.unmodifiableList(validatorChain);
    }
}
