# VulnScanPro — Complete Project Summary & Viva Guide
### Subject: Fundamentals of Cloud Computing
### Project: Web-Based Vulnerability Scanner

---

## 📌 1. What Is This Project?

**VulnScanPro** is a web-based cybersecurity tool that performs **live vulnerability scanning** on any domain or IP address. It checks for security weaknesses like open ports, missing security headers, DNS misconfigurations, and SSL/TLS certificate issues.

**In simple words:** You enter a website name (like `google.com`), and it tells you what security problems exist on that website.

---

## 📌 2. Why Is This Relevant to Cloud Computing?

In cloud computing, security is based on the **Shared Responsibility Model**:
- **Cloud Provider** (AWS, Azure, Google Cloud) → Secures the physical infrastructure, data centers, and hardware
- **Customer (You)** → Secures the applications, data, configurations, network settings, and access control

**Key Cloud Security Concerns This Tool Addresses:**

| Cloud Risk | How Our Tool Detects It |
|-----------|------------------------|
| Open ports exposing cloud servers | Port Scanner checks if SSH, RDP, databases are open to internet |
| Misconfigured web servers | HTTP Header Analyzer finds missing security headers |
| Expired SSL certificates | SSL/TLS Scanner checks certificate validity |
| Email spoofing on cloud domains | DNS Scanner checks for SPF/DMARC records |
| Weak encryption protocols | SSL Scanner flags outdated TLS versions |

---

## 📌 3. Technology Stack (What We Used)

### Frontend (What the user sees)
| Technology | Purpose |
|-----------|---------|
| **HTML5** | Page structure — sections, forms, buttons |
| **CSS3** | Styling — dark theme, glassmorphism, animations, responsive design |
| **JavaScript (Vanilla)** | UI logic — tab switching, API calls, rendering scan results |
| **Canvas API** | Animated network particle background in the hero section |

### Backend (What runs behind the scenes)
| Technology | Purpose |
|-----------|---------|
| **Node.js** | JavaScript runtime for running server-side code |
| **Express.js** | Web framework for creating API endpoints (routes) |
| **`net` module** | TCP socket connections for port scanning |
| **`dns` module** | Domain name resolution and record lookups |
| **`http`/`https` module** | Fetching HTTP response headers from target websites |
| **`tls` module** | Inspecting SSL/TLS certificates and encryption |
| **`cors` module** | Allows frontend to communicate with backend (Cross-Origin Resource Sharing) |

---

## 📌 4. Project File Structure

```
antigravity/
├── index.html      → Main HTML page (structure & layout)
├── style.css       → All CSS styles (dark theme, responsive design)
├── script.js       → Frontend JavaScript (animations, scanner UI, API calls)
├── server.js       → Backend server (all scanning logic & API endpoints)
├── package.json    → Node.js project config and dependencies
└── node_modules/   → Installed packages (express, cors)
```

---

## 📌 5. How the Application Works (Flow)

```
User enters domain (e.g., google.com)
        ↓
Frontend sends POST request to backend API
        ↓
Backend performs scans using Node.js modules
        ↓
Results sent back as JSON response
        ↓
Frontend renders results in styled panels
```

**Step-by-step:**
1. User types a target domain in the input field
2. User selects scan type (Full / Port / Headers / DNS / SSL)
3. Clicks "Start Scan"
4. JavaScript sends a `fetch()` POST request to `http://localhost:3000/api/scan/{type}`
5. Express.js backend receives the request, extracts the target
6. Backend runs the appropriate scan function using Node.js built-in modules
7. Results are compiled into a JSON object with a risk level (Critical/High/Medium/Low)
8. JSON is sent back to the frontend
9. Frontend JavaScript parses the JSON and renders it into collapsible panels with color-coded results

---

## 📌 6. All Backend Functions Explained

### Function 1: `normalizeTarget(target)`
- **Purpose:** Cleans up the user input
- **What it does:** Takes whatever the user types (like `google.com` or `https://google.com`) and extracts the hostname, port, and protocol
- **Why needed:** Different scan functions need different formats — port scanner needs just the hostname, header scanner needs the full URL

### Function 2: `scanPort(host, port, timeout)`
- **Purpose:** Check if a single port is open or closed on the target
- **What it does:**
  1. Creates a new TCP socket using `net.Socket()`
  2. Tries to connect to the given host and port
  3. If connection succeeds → port is **OPEN** (also tries to read a "banner" — the first message the server sends)
  4. If connection times out or errors → port is **CLOSED**
- **Timeout:** Set to 1.5 seconds — if no response in 1.5s, it assumes the port is closed/filtered
- **Returns:** `{ port: 443, status: 'open', service: 'HTTPS', banner: '...' }`

### Function 3: `fetchHeaders(urlStr)`
- **Purpose:** Fetch HTTP response headers from a website
- **What it does:**
  1. Makes an HTTP/HTTPS GET request to the target URL
  2. Reads the response headers (not the page content)
  3. Returns the status code, headers object, and HTTP version
- **Why important:** Security headers tell the browser how to behave — missing headers = security risks

### Function 4: `checkSSL(hostname, port)`
- **Purpose:** Inspect the SSL/TLS certificate of a website
- **What it does:**
  1. Creates a TLS connection using `tls.connect()`
  2. Once connected, extracts:
     - The peer certificate (subject, issuer, validity dates)
     - Whether the certificate is trusted (signed by a known CA)
     - The TLS protocol version (TLSv1.2, TLSv1.3)
     - The cipher suite being used
  3. Closes the connection
- **Returns:** Certificate details, authorization status, protocol, and cipher info

---

## 📌 7. All API Endpoints Explained

### Endpoint 1: `POST /api/scan/ports`
- **Input:** `{ "target": "google.com" }`
- **What it does:**
  - Resolves the hostname to an IP address
  - Scans 21 common ports (FTP-21, SSH-22, HTTP-80, HTTPS-443, MySQL-3306, RDP-3389, etc.)
  - Scans ports in batches of 10 for performance
- **Risk Assessment:**
  - More than 10 open ports → **Critical**
  - More than 5 → **High**
  - More than 2 → **Medium**
  - 0-2 → **Low**
- **Output:** List of all ports with open/closed status, risk level, target IP

### Endpoint 2: `POST /api/scan/headers`
- **Input:** `{ "target": "google.com" }`
- **What it does:**
  - Fetches HTTP headers from the target
  - Checks for 8 critical security headers:
    1. **Strict-Transport-Security (HSTS)** — Forces HTTPS connections
    2. **Content-Security-Policy (CSP)** — Prevents XSS attacks
    3. **X-Frame-Options** — Prevents clickjacking
    4. **X-Content-Type-Options** — Prevents MIME-type sniffing
    5. **X-XSS-Protection** — Legacy XSS filter
    6. **Referrer-Policy** — Controls referrer information leakage
    7. **Permissions-Policy** — Controls browser feature access (camera, mic)
    8. **X-Permitted-Cross-Domain-Policies** — Controls Flash/PDF cross-domain
  - Also checks for **Information Disclosure** (if Server or X-Powered-By headers expose technology stack)
- **Score Calculation:** `(headers present / total headers) × 100`
- **Output:** Score percentage, pass/fail for each header, risk level

### Endpoint 3: `POST /api/scan/dns`
- **Input:** `{ "target": "google.com" }`
- **What it does:**
  - Performs DNS lookups for multiple record types:
    - **A record** — IPv4 address of the domain
    - **AAAA record** — IPv6 address
    - **MX record** — Mail servers (which servers handle email)
    - **NS record** — Name servers (who manages DNS for this domain)
    - **TXT record** — Text records (contains SPF, DMARC, verification tokens)
    - **CNAME record** — Canonical name (alias)
    - **SOA record** — Start of Authority (primary DNS info)
    - **PTR record** — Reverse DNS lookup (IP → domain name)
  - **Security Analysis:**
    - Checks if **SPF record** exists (prevents email spoofing)
    - Checks if **DMARC record** exists (enforces email authentication)
- **Output:** All DNS records found, security findings, total record types

### Endpoint 4: `POST /api/scan/ssl`
- **Input:** `{ "target": "google.com" }`
- **What it does:**
  - Connects to port 443 (HTTPS) and inspects the SSL certificate
  - Checks:
    - **Certificate expiry** — How many days until it expires
    - **Trust chain** — Is it signed by a trusted Certificate Authority?
    - **TLS version** — Is it using modern TLS 1.2/1.3 or deprecated 1.0/1.1?
    - **Cipher strength** — Is it using weak ciphers like RC4?
  - **Findings generated:**
    - Expired certificate → **Critical**
    - Self-signed certificate → **Critical**
    - Expiring within 30 days → **High**
    - Using TLS 1.0 or 1.1 → **High**
    - Weak cipher → **High**
- **Output:** Certificate details, connection info, findings, risk level

### Endpoint 5: `POST /api/scan/full`
- **Input:** `{ "target": "google.com" }`
- **What it does:**
  - Runs **ALL four scans simultaneously** using `Promise.allSettled()`
  - `Promise.allSettled()` ensures that even if one scan fails, the others still return results
  - Compiles all results into a single response
  - Calculates **Overall Risk Score** based on:
    - More than 5 open ports → +2 risk points
    - Header security score below 50% → +2 risk points
    - Untrusted SSL certificate → +3 risk points
    - Total ≥ 4 → Critical, ≥ 2 → High, ≥ 1 → Medium, 0 → Low
- **Output:** Combined results from all scans with overall risk level

### Endpoint 6: `GET /api/health`
- **Purpose:** Simple health check to verify the server is running
- **Output:** `{ "status": "online", "uptime": 123.45, "version": "1.0.0" }`

---

## 📌 8. Frontend Functions Explained

### `runScan()`
- Main function triggered when "Start Scan" button is clicked
- Gets the target from input field
- Shows progress bar with animated fill
- Sends POST request to the correct API endpoint based on selected tab
- On success: renders results using appropriate render function
- On error: shows error message dynamically

### `renderResults(type, data)`
- Routes the API response to the correct rendering function based on scan type

### `renderPortResults()` / `renderHeaderResults()` / `renderDnsResults()` / `renderSslResults()` / `renderFullResults()`
- Each function takes the JSON response and builds HTML panels showing:
  - Risk badge (color-coded: red for Critical, orange for High, yellow for Medium, green for Low)
  - Summary stats (open ports count, header score, days remaining, etc.)
  - Detailed data rows with key-value pairs
  - Collapsible panels for organized viewing

### `selectScanTab(type)`
- Programmatically selects a scan type tab (used when clicking tool cards)

### Tool Card Click Handler
- When a tool card (Nessus, Nmap, etc.) is clicked:
  1. Reads `data-scan-type` attribute from the card
  2. Selects the matching tab in the scanner
  3. Smoothly scrolls to the scanner section
  4. Focuses the input field

---

## 📌 9. Key Concepts for Viva Q&A

### Q: What is a vulnerability scanner?
**A:** An automated cybersecurity tool that inspects systems, networks, or web applications to detect security weaknesses before attackers can exploit them. It checks for open ports, outdated software, misconfigurations, and known vulnerabilities (CVEs).

### Q: What is the Shared Responsibility Model in cloud?
**A:** Cloud providers secure the infrastructure (data centers, hardware, hypervisor), while customers are responsible for securing their applications, data, identity management, network configurations, and OS patches. Our scanner helps customers identify security gaps on their side.

### Q: What protocol does the port scanner use?
**A:** TCP (Transmission Control Protocol). It performs a TCP connect scan by attempting to complete the three-way handshake (SYN → SYN-ACK → ACK). If the handshake completes, the port is open.

### Q: What is HSTS and why is it important?
**A:** HTTP Strict Transport Security. It tells browsers to only connect to the website using HTTPS, never HTTP. Without it, an attacker could perform a downgrade attack, forcing the connection to unencrypted HTTP and intercepting sensitive data.

### Q: What is the difference between TLS 1.2 and TLS 1.3?
**A:** TLS 1.3 is faster (fewer round trips for handshake) and more secure (removed weak algorithms like RSA key exchange, RC4, SHA-1). TLS 1.0 and 1.1 are deprecated and considered insecure.

### Q: What is SPF and DMARC?
**A:** SPF (Sender Policy Framework) — A DNS TXT record that specifies which mail servers are allowed to send email on behalf of a domain. DMARC (Domain-based Message Authentication, Reporting & Conformance) — Builds on SPF and DKIM to tell receiving servers what to do with emails that fail authentication (reject, quarantine, or accept).

### Q: What is `Promise.allSettled()` and why did you use it?
**A:** It's a JavaScript method that runs multiple promises concurrently and waits for ALL of them to complete, regardless of whether they succeed or fail. We used it in the full scan so that if one scan (e.g., SSL) fails, the other scans (ports, headers, DNS) still return their results.

### Q: What is CORS and why do you need it?
**A:** Cross-Origin Resource Sharing. Browsers block requests from one origin (e.g., `localhost:5500`) to another (e.g., `localhost:3000`) for security. The `cors` middleware in Express adds headers that tell the browser it's safe to allow these cross-origin requests.

### Q: What is banner grabbing?
**A:** After connecting to an open port, the scanner reads the first bytes of data sent by the service running on that port. This data often reveals the software name and version (e.g., "OpenSSH 8.9"). Attackers use this to find known vulnerabilities for specific software versions.

### Q: How does your tool assess risk levels?
**A:** Each scan type has its own risk criteria:
- **Ports:** Based on count of open ports (more open = higher risk)
- **Headers:** Based on percentage of security headers present (lower score = higher risk)
- **SSL:** Based on certificate trust, expiry, and protocol version
- **DNS:** Based on presence of email security records (SPF/DMARC)
- **Full Scan:** Combines findings from all scans into a weighted overall score

### Q: What is the CVE database?
**A:** CVE (Common Vulnerabilities and Exposures) is a publicly available database maintained by MITRE that catalogues known security vulnerabilities. Each vulnerability gets a unique ID (e.g., CVE-2024-1234). Professional scanners like Nessus check discovered software versions against this database.

### Q: Can this tool be used on any website?
**A:** Technically yes, but **legally you must only scan targets you own or have written authorization to test**. Unauthorized scanning is illegal under laws like the Computer Fraud and Abuse Act (CFAA) and India's IT Act Section 66.

---

## 📌 10. How to Run the Project

```bash
# Step 1: Install dependencies (one time)
npm install

# Step 2: Start the server
npm start
# OR
node server.js

# Step 3: Open in browser
# Navigate to http://localhost:3000
```

**Server runs on Port 3000** — serves both the static frontend files and the API endpoints.

---

## 📌 11. Common Ports Scanned & Their Services

| Port | Service | Risk if Open |
|------|---------|-------------|
| 21 | FTP (File Transfer) | Unencrypted file transfers, often has weak auth |
| 22 | SSH (Secure Shell) | Remote access — must be properly secured |
| 23 | Telnet | Unencrypted remote access — very dangerous |
| 25 | SMTP (Email) | Can be abused for spam relay |
| 53 | DNS | DNS amplification attacks |
| 80 | HTTP | Unencrypted web traffic |
| 443 | HTTPS | Encrypted web traffic (expected to be open) |
| 3306 | MySQL | Database exposed to internet — critical risk |
| 3389 | RDP | Remote Desktop — major attack vector |
| 5432 | PostgreSQL | Database exposed to internet |
| 8080 | HTTP-Alt | Often used for development/proxy servers |
| 27017 | MongoDB | NoSQL database — often left unauthenticated |

---

## 📌 12. Security Headers Quick Reference

| Header | Prevents | Severity if Missing |
|--------|----------|-------------------|
| HSTS | HTTP downgrade attacks | High |
| CSP | Cross-Site Scripting (XSS) | High |
| X-Frame-Options | Clickjacking | Medium |
| X-Content-Type-Options | MIME sniffing | Medium |
| Permissions-Policy | Unauthorized feature access | Medium |
| Referrer-Policy | URL leakage | Low |
| X-XSS-Protection | Legacy XSS (browser filter) | Low |

---

**💡 Tip for Viva:** Be ready to demonstrate a live scan. Open `http://localhost:3000`, type a target like `google.com`, select "HTTP Headers" tab, and click scan. Explain each result as it appears — what the header does, why it matters, what risk is created when it's missing.
