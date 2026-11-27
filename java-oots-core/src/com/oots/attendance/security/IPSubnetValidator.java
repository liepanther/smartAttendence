package com.oots.attendance.security;

import com.oots.attendance.model.AttendanceSession;
import com.oots.attendance.model.VerificationResult;

/**
 * Validates that the student's IP address belongs to the same local network / WiFi / Hotspot subnet
 * as the teacher's laptop.
 * Demonstrates: Bitwise Operators, Network Math, Polymorphism.
 */
public class IPSubnetValidator extends AbstractSecurityValidator {

    public IPSubnetValidator() {
        super("IP_SUBNET_ENCLOSURE_VALIDATOR");
    }

    @Override
    protected VerificationResult doValidate(AttendanceSubmission submission, AttendanceSession session) {
        String studentIp = normalizeIp(submission.getClientIp());
        String teacherIp = normalizeIp(session.getHostIp());
        String maskStr = session.getSubnetMask();

        // Loopback / localhost test bypass
        if (("127.0.0.1".equals(studentIp) || "localhost".equalsIgnoreCase(studentIp)) &&
            ("127.0.0.1".equals(teacherIp) || "localhost".equalsIgnoreCase(teacherIp))) {
            return VerificationResult.success("Loopback connection verified for local evaluation.");
        }

        if (studentIp.equals(teacherIp)) {
            return VerificationResult.success("Direct match with host IP.");
        }

        try {
            long studentIpNum = ipToLong(studentIp);
            long teacherIpNum = ipToLong(teacherIp);
            long maskNum = ipToLong(maskStr);

            if ((studentIpNum & maskNum) == (teacherIpNum & maskNum)) {
                return VerificationResult.success(String.format("Student IP %s in same classroom subnet (%s)", studentIp, teacherIp));
            } else {
                return VerificationResult.blocked("IP_SUBNET_MISMATCH",
                        String.format("Student IP (%s) does not match teacher classroom network (%s/%s). Cellular/Home proxies blocked.",
                                studentIp, teacherIp, maskStr));
            }
        } catch (Exception e) {
            return VerificationResult.blocked("INVALID_IP_FORMAT", "Failed to parse IP addresses: " + e.getMessage());
        }
    }

    private String normalizeIp(String ip) {
        if (ip == null || ip.isEmpty() || "::1".equals(ip)) return "127.0.0.1";
        if (ip.startsWith("::ffff:")) return ip.substring(7);
        return ip;
    }

    private long ipToLong(String ipAddress) {
        String[] octets = ipAddress.split("\\.");
        if (octets.length != 4) {
            throw new IllegalArgumentException("Invalid IPv4 address: " + ipAddress);
        }
        long result = 0;
        for (int i = 0; i < 4; i++) {
            int octet = Integer.parseInt(octets[i]);
            result = (result << 8) | (octet & 0xFF);
        }
        return result;
    }
}
