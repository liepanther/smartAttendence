package com.oots.attendance.model;

import java.io.Serializable;
import java.util.Objects;

/**
 * Model class representing a Student in the Smart Attendance System.
 * Demonstrates: Encapsulation, Immutability, and Data Integrity.
 */
public class Student implements Serializable {
    private static final long serialVersionUID = 1L;

    private final String rollNumber;
    private final String fullName;
    private final String email;

    public Student(String rollNumber, String fullName, String email) {
        if (rollNumber == null || rollNumber.trim().isEmpty()) {
            throw new IllegalArgumentException("Roll number cannot be null or blank");
        }
        this.rollNumber = rollNumber.trim().toUpperCase();
        this.fullName = fullName != null ? fullName.trim() : "Unknown";
        this.email = email != null ? email.trim() : "";
    }

    public String getRollNumber() {
        return rollNumber;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Student)) return false;
        Student student = (Student) o;
        return rollNumber.equalsIgnoreCase(student.rollNumber);
    }

    @Override
    public int hashCode() {
        return Objects.hash(rollNumber.toUpperCase());
    }

    @Override
    public String toString() {
        return String.format("Student[Roll=%s, Name=%s]", rollNumber, fullName);
    }
}
