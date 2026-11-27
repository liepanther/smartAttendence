package com.oots.attendance;

import com.oots.attendance.model.AttendanceRecord;
import com.oots.attendance.model.AttendanceSession;
import com.oots.attendance.model.SessionToken;
import com.oots.attendance.security.AttendanceSubmission;
import com.oots.attendance.service.AttendanceManager;

/**
 * Main Standalone Verification Suite for OOTS Java PBL Evaluation.
 * Demonstrates: Object-Oriented Principles, Polymorphism, Strategy Pipeline, and Security Proofs.
 */
public class Main {

    public static void main(String[] args) throws InterruptedException {
        System.out.println("======================================================================");
        System.out.println("  OBJECT ORIENTED TECHNOLOGIES & SOFTWARE (OOTS JAVA) - PBL PROJECT");
        System.out.println("  TOPIC: PROXY-PROOF SMART ATTENDANCE SYSTEM (DYNAMIC QR + IP ENCLOSURE)");
        System.out.println("======================================================================");

        AttendanceManager manager = AttendanceManager.getInstance();

        // Register Observer for Live Dashboard Simulation
        manager.addObserver(record -> {
            System.out.printf("  [OBSERVER EVENT] Record: %s | Roll: %-10s | Status: %-8s | Reason: %s%n",
                    record.getRecordId(), record.getRollNumber(), record.getStatus(), record.getReasonCode());
        });

        // 1. Initialize Academic Session
        String hostIp = "192.168.1.15";
        String subnetMask = "255.255.255.0";
        int intervalSeconds = 20;

        System.out.printf("%n[STEP 1] Initializing Lecture Session...%n");
        manager.initializeSession("CS302", "Object Oriented Technologies (Java)", "Mr. Aryan Rana (NIET)", hostIp, subnetMask, intervalSeconds);
        AttendanceSession session = manager.getCurrentSession();
        SessionToken token1 = session.getCurrentToken();

        System.out.printf("  Course:      %s - %s%n", session.getCourseCode(), session.getCourseName());
        System.out.printf("  Host IP:     %s (Enforced Subnet: %s/24)%n", session.getHostIp(), session.getSubnetMask());
        System.out.printf("  QR Validity: %d seconds%n", session.getIntervalSeconds());
        System.out.printf("  Active QR:   Token=%s (Seq #%d)%n", token1.getTokenHash(), token1.getSequenceNumber());

        System.out.println("\n----------------------------------------------------------------------");
        System.out.println("[TEST SUITE] Executing Automated Security Verification Scenarios:");
        System.out.println("----------------------------------------------------------------------");

        // TEST 1: Legitimate In-Class Student Scan
        System.out.println("\n--- SCENARIO 1: Legitimate Student Present in Classroom ---");
        AttendanceSubmission sub1 = new AttendanceSubmission(
                "23BCS101",
                "Aman Gupta",
                token1.getTokenHash(),
                "192.168.1.45", // Same /24 subnet as teacher (192.168.1.x)
                "device_fp_phone_001"
        );
        AttendanceRecord rec1 = manager.processSubmission(sub1);
        printResult("SCENARIO 1", rec1.getStatus() == AttendanceRecord.Status.VERIFIED, rec1);

        // TEST 2: Remote Proxy Attack (Student at home / on cellular 4G/5G data)
        System.out.println("\n--- SCENARIO 2: Remote Student Proxy Attempt (Cellular Data) ---");
        AttendanceSubmission sub2 = new AttendanceSubmission(
                "23BCS102",
                "Vikram Singh",
                token1.getTokenHash(), // Got active token via WhatsApp
                "49.36.142.88", // Remote cellular/public IP (Mismatch with 192.168.1.x)
                "device_fp_phone_002"
        );
        AttendanceRecord rec2 = manager.processSubmission(sub2);
        printResult("SCENARIO 2 (Subnet Mismatch)", rec2.getStatus() == AttendanceRecord.Status.BLOCKED && "IP_SUBNET_MISMATCH".equals(rec2.getReasonCode()), rec2);

        // TEST 3: Expired Token / Delayed Screenshot Sharing (10s/20s/30s Rule)
        System.out.println("\n--- SCENARIO 3: Expired QR Screenshot Attack ---");
        AttendanceSubmission sub3 = new AttendanceSubmission(
                "23BCS103",
                "Neha Patel",
                "old_expired_hash_1234", // Expired QR code token
                "192.168.1.50",
                "device_fp_phone_003"
        );
        AttendanceRecord rec3 = manager.processSubmission(sub3);
        printResult("SCENARIO 3 (Token Expired)", rec3.getStatus() == AttendanceRecord.Status.BLOCKED && "TOKEN_EXPIRED_OR_INVALID".equals(rec3.getReasonCode()), rec3);

        // TEST 4: Single Device Proxy Attempt (1 Student marking for Absent Friend on same phone)
        System.out.println("\n--- SCENARIO 4: Device Proxying for Absent Friend ---");
        AttendanceSubmission sub4 = new AttendanceSubmission(
                "23BCS104",
                "Rohan Verma (Absent Friend)",
                token1.getTokenHash(),
                "192.168.1.45",
                "device_fp_phone_001" // RE-USING device fingerprint from Aman Gupta (23BCS101)
        );
        AttendanceRecord rec4 = manager.processSubmission(sub4);
        printResult("SCENARIO 4 (Device Lock)", rec4.getStatus() == AttendanceRecord.Status.BLOCKED && "DEVICE_ALREADY_USED_FOR_ANOTHER_STUDENT".equals(rec4.getReasonCode()), rec4);

        // TEST 5: Duplicate Roll Number Submission
        System.out.println("\n--- SCENARIO 5: Duplicate Roll Number Re-submission ---");
        AttendanceSubmission sub5 = new AttendanceSubmission(
                "23BCS101", // Already verified in Scenario 1
                "Aman Gupta",
                token1.getTokenHash(),
                "192.168.1.45",
                "device_fp_phone_001"
        );
        AttendanceRecord rec5 = manager.processSubmission(sub5);
        printResult("SCENARIO 5 (Duplicate Roll)", rec5.getStatus() == AttendanceRecord.Status.BLOCKED && "DUPLICATE_ROLL_NUMBER".equals(rec5.getReasonCode()), rec5);

        // 3. Final Summary Ledger Audit
        System.out.println("\n======================================================================");
        System.out.println("  FINAL SESSION ATTENDANCE AUDIT SUMMARY");
        System.out.println("======================================================================");
        System.out.printf("  Total Attempts:   %d%n", session.getRecords().size());
        System.out.printf("  Verified In-Class: %d%n", session.getVerifiedCount());
        System.out.printf("  Blocked Proxies:  %d%n", session.getBlockedCount());
        System.out.println("======================================================================\n");
    }

    private static void printResult(String testName, boolean success, AttendanceRecord rec) {
        if (success) {
            System.out.printf("  >>> %s: [SUCCESSFUL DEFENSE / PASS] Record Status: %s (%s)%n", testName, rec.getStatus(), rec.getReasonCode());
        } else {
            System.out.printf("  >>> %s: [FAILED] Record Status: %s (%s)%n", testName, rec.getStatus(), rec.getReasonCode());
        }
    }
}
