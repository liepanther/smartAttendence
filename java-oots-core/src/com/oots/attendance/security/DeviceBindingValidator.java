package com.oots.attendance.security;

import com.oots.attendance.model.AttendanceRecord;
import com.oots.attendance.model.AttendanceSession;
import com.oots.attendance.model.VerificationResult;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Validates that one physical device cannot submit attendance for multiple different students.
 * Prevents a present student from marking on behalf of absent friends.
 */
public class DeviceBindingValidator extends AbstractSecurityValidator {

    // Map: Device Fingerprint -> Registered Roll Number
    private final Map<String, String> deviceToRollMap = new ConcurrentHashMap<>();

    public DeviceBindingValidator() {
        super("DEVICE_FINGERPRINT_BINDING_VALIDATOR");
    }

    @Override
    protected VerificationResult doValidate(AttendanceSubmission submission, AttendanceSession session) {
        String fp = submission.getDeviceFingerprint();
        String roll = submission.getRollNumber();

        if (fp == null || fp.trim().isEmpty() || "none".equalsIgnoreCase(fp)) {
            return VerificationResult.success("No device fingerprint captured - bypassed");
        }

        if (deviceToRollMap.containsKey(fp)) {
            String boundRoll = deviceToRollMap.get(fp);
            if (!boundRoll.equalsIgnoreCase(roll)) {
                return VerificationResult.blocked("DEVICE_ALREADY_USED_FOR_ANOTHER_STUDENT",
                        String.format("Device proxy flagged: This physical phone/laptop has already marked attendance for Roll No: %s", boundRoll));
            }
        }

        // Bind device to roll
        deviceToRollMap.put(fp, roll);
        return VerificationResult.success("Device single-student binding verified.");
    }

    public void clearRegistry() {
        deviceToRollMap.clear();
    }
}
