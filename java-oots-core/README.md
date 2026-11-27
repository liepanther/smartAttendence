# Smart Attendance System (Proxy-Proof Dynamic QR & Network Lock)
## Object Oriented Technologies & Software (OOTS Java) PBL Project
### Comprehensive Academic Practical Viva Defense Guide (50 Marks)

---

### 1. Executive Summary & Problem Formulation
In modern universities, physical lecture attendance has significant proxy loopholes:
1. **Screenshot / Messaging Relay:** An in-class student photographs the dynamic QR code and relays it via WhatsApp/Telegram to remote peers.
2. **Device Sharing / Incognito Tab Switching:** A present student marks attendance, clears cookies/cache, and re-submits for absent friends on the same physical phone.
3. **Network Mismatch:** Students submit attendance from home broadband or cellular 4G/5G networks.

Our proposed **Proxy-Proof Smart Attendance System** implements a **Multilayered Defense Architecture**:
- **Layer 1: Ephemeral Dynamic Token (10s, 20s, 30s TTL):** Cryptographic HMAC-SHA256 tokens invalidate before forwarded screenshots can be loaded.
- **Layer 2: Local Subnet Enclosure (/24 Masking):** Bitwise matching against the teacher's classroom Wi-Fi or mobile hotspot.
- **Layer 3: Mandatory Student Account Authentication:** Unauthenticated submissions return `401 STUDENT_LOGIN_REQUIRED`.
- **Layer 4: Hardware Device Fingerprint Binding:** A physical phone/browser is locked to 1 student per lecture session.
- **Layer 5: Session De-duplication:** Roll numbers cannot be marked multiple times in the same lecture.

---

### 2. Mathematical Modeling & 75% Regulation Formulas

#### A. Overall Attendance Percentage & Leave Exemption Formula
Standard Attendance:
$$P = \frac{A}{N} \times 100\%$$
*(where $A = \text{classes attended}$, $N = \text{total lectures conducted}$)*

**Approved Leave / Sanctioned On-Duty (OD) Exemption:**
In academic institutions, sanctioned medical leaves and approved OD (e.g. Smart India Hackathon, university sports representation) must **not** penalize the student.
Let $L$ be the count of approved excused leaves:
$$N_{\text{effective}} = \max(0, N - L)$$
$$P_{\text{exempted}} = \begin{cases} \frac{A}{N_{\text{effective}}} \times 100\% & \text{if } N_{\text{effective}} > 0 \\ 100\% & \text{if } N_{\text{effective}} = 0 \end{cases}$$
*When a lecture is conducted while a student is on approved leave, both $N$ and $L$ increment by 1, leaving $N_{\text{effective}}$ and $P_{\text{exempted}}$ unchanged.*

#### B. Consecutive Lectures Needed to Reach 75% (Shortage Resolution)
Let $x$ be the number of consecutive future lectures the student must attend:
$$\frac{A + x}{N + x} \ge 0.75 \implies A + x \ge 0.75 \cdot N + 0.75 \cdot x$$
$$0.25 \cdot x \ge 0.75 \cdot N - A \implies x \ge \left\lceil \frac{0.75 \cdot N - A}{0.25} \right\rceil$$

#### C. Safe Bunk Margin (Lectures a student can miss without dropping below 75%)
Let $y$ be the number of future lectures missed:
$$\frac{A}{N + y} \ge 0.75 \implies A \ge 0.75 \cdot N + 0.75 \cdot y$$
$$0.75 \cdot y \le A - 0.75 \cdot N \implies y \le \left\lfloor \frac{A - 0.75 \cdot N}{0.75} \right\rfloor$$

#### D. 4-Tier University Attendance Classification
| Academic Tier | Attendance Range | Exam Clearance Status | Action Required |
| :--- | :--- | :--- | :--- |
| **Tier 1: Distinction** | $\ge 85.0\%$ | Cleared with Honors | Eligible for Internal Assessment Grace Marks |
| **Tier 2: Safe / Regular** | $75.0\% - 84.9\%$ | Cleared for Exam | Regular clearance without penalties |
| **Tier 3: Warning Tier** | $65.0\% - 74.9\%$ | Conditional Clearance | Mandatory counseling; requires medical/OD justification |
| **Tier 4: Critical Detention** | $< 65.0\%$ | Strictly Detained | Ineligible for Semester Practical/Theory Exams |

---

### 3. Object-Oriented Principles (OOTS Java Curriculum)

| OOP Concept | Project Implementation |
| :--- | :--- |
| **Encapsulation** | `Student`, `SessionToken`, `AttendanceRecord` encapsulate private state, providing controlled public accessors and defensive copies. |
| **Inheritance** | `AbstractSecurityValidator` acts as base class for `IPSubnetValidator`, `TimeWindowValidator`, `DeviceBindingValidator`, `DuplicateRollValidator`. |
| **Polymorphism** | `ISecurityValidator` enables polymorphic validation invocation at runtime (`validator.validate(submission, session)`). |
| **Interface Segregation** | Specialized interfaces `ISecurityValidator`, `ITokenGenerator`, `AttendanceObserver`. |
| **Exception Handling** | Custom checked exception hierarchy rooted in `AttendanceSecurityException`. |

---

### 4. Gang of Four (GoF) Design Patterns Implemented

1. **Strategy Pattern:**
   `ISecurityValidator` interface defines a pluggable validation strategy. The engine evaluates `TimeWindowValidator`, `IPSubnetValidator`, and `DeviceBindingValidator` without tight coupling.
2. **Factory Pattern:**
   `HmacTokenGenerator` generates dynamic, time-bound cryptographic nonces with configurable TTL (10s, 20s, 30s).
3. **Singleton Pattern:**
   `AttendanceManager.getInstance()` provides synchronized, thread-safe access to session state.
4. **Observer Pattern:**
   Server-Sent Events (SSE) pipe attendance audit logs to the faculty dashboard instantaneously.

---

### 5. Practical Viva Q&A (50 Marks Checklist)

**Q1: How does the system prevent a student from taking a screenshot of the QR code and sending it to a friend?**
> **Answer:** Ephemeral Dynamic QR tokens rotate strictly every 10s, 20s, or 30s. Even if a screenshot is sent via WhatsApp, the token has already expired on the server by the time the remote student opens and scans it.

**Q2: What if the friend at home receives the token within 5 seconds?**
> **Answer:** The second defense layer is **Classroom Subnet Masking**. The student must be connected to the teacher's classroom Wi-Fi or hotspot (`/24` subnet). Remote students connecting via cellular data (4G/5G) or home Wi-Fi have public external IP addresses and are blocked with `IP_SUBNET_MISMATCH`.

**Q3: Can a student in class open multiple browser windows or log out and mark attendance for absent friends?**
> **Answer:** No. **Layer 3** requires logging in to their registered student account, and **Layer 4** binds the physical device's hardware fingerprint. If a device attempts to submit for a second roll number, it is blocked with `DEVICE_ALREADY_USED_FOR_ANOTHER_STUDENT`.

**Q4: How does the system handle students with legitimate medical leaves or university on-duty (OD)?**
> **Answer:** Students submit digital leave requests with category, date, and reasons from their portal. Faculty can review the request with 1-click **Approve (+ Mark Present)** or **Reject**, automatically reconciling their academic attendance and updating the 75% detention watchlists.
