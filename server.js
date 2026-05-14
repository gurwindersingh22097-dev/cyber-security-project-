const express = require('express');
const cors = require('cors');
const net = require('net');
const dns = require('dns');
const https = require('https');
const http = require('http');
const tls = require('tls');
const { URL } = require('url');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// ========================================
// UTILITY HELPERS
// ========================================

function normalizeTarget(target) {
  let t = target.trim();
  if (!t.startsWith('http://') && !t.startsWith('https://')) {
    t = 'https://' + t;
  }
  try {
    const u = new URL(t);
    return { hostname: u.hostname, port: u.port, protocol: u.protocol, raw: target.trim(), url: t };
  } catch {
    return { hostname: target.trim(), port: null, protocol: null, raw: target.trim(), url: t };
  }
}

const COMMON_PORTS = {
  21: 'FTP', 22: 'SSH', 23: 'Telnet', 25: 'SMTP', 53: 'DNS',
  80: 'HTTP', 110: 'POP3', 143: 'IMAP', 443: 'HTTPS', 445: 'SMB',
  993: 'IMAPS', 995: 'POP3S', 1433: 'MSSQL', 3306: 'MySQL',
  3389: 'RDP', 5432: 'PostgreSQL', 5900: 'VNC', 6379: 'Redis',
  8080: 'HTTP-Alt', 8443: 'HTTPS-Alt', 27017: 'MongoDB'
};

// ========================================
// 1. PORT SCANNER
// ========================================
function scanPort(host, port, timeout = 1500) {
  return new Promise(resolve => {
    const socket = new net.Socket();
    let result = { port, status: 'closed', service: COMMON_PORTS[port] || 'Unknown' };

    socket.setTimeout(timeout);
    socket.on('connect', () => {
      result.status = 'open';
      // Try to grab banner
      socket.once('data', (data) => {
        result.banner = data.toString('utf8', 0, 200).trim();
      });
      setTimeout(() => { socket.destroy(); resolve(result); }, 300);
    });
    socket.on('timeout', () => { socket.destroy(); resolve(result); });
    socket.on('error', () => { socket.destroy(); resolve(result); });
    socket.connect(port, host);
  });
}

app.post('/api/scan/ports', async (req, res) => {
  try {
    const { target, ports } = req.body;
    if (!target) return res.status(400).json({ error: 'Target is required' });

    const { hostname } = normalizeTarget(target);
    const portList = ports && ports.length ? ports :
      [21, 22, 23, 25, 53, 80, 110, 143, 443, 445, 993, 995,
       1433, 3306, 3389, 5432, 5900, 6379, 8080, 8443, 27017];

    // Resolve hostname first
    let ip;
    try {
      const addrs = await dns.promises.resolve4(hostname);
      ip = addrs[0];
    } catch {
      ip = hostname;
    }

    const BATCH = 10;
    const results = [];
    for (let i = 0; i < portList.length; i += BATCH) {
      const batch = portList.slice(i, i + BATCH);
      const batchResults = await Promise.all(batch.map(p => scanPort(ip, p)));
      results.push(...batchResults);
    }

    const openPorts = results.filter(r => r.status === 'open');
    let riskLevel = 'Low';
    if (openPorts.length > 10) riskLevel = 'Critical';
    else if (openPorts.length > 5) riskLevel = 'High';
    else if (openPorts.length > 2) riskLevel = 'Medium';

    res.json({
      target: hostname,
      ip,
      scannedPorts: portList.length,
      openPorts: openPorts.length,
      riskLevel,
      results,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========================================
// 2. HTTP SECURITY HEADERS SCANNER
// ========================================
function fetchHeaders(urlStr) {
  return new Promise((resolve, reject) => {
    const lib = urlStr.startsWith('https') ? https : http;
    const req = lib.get(urlStr, { timeout: 8000, rejectUnauthorized: false, headers: { 'User-Agent': 'VulnScanPro/1.0' } }, (resp) => {
      resolve({
        statusCode: resp.statusCode,
        headers: resp.headers,
        httpVersion: resp.httpVersion
      });
      resp.resume();
    });
    req.on('timeout', () => { req.destroy(); reject(new Error('Request timed out')); });
    req.on('error', reject);
  });
}

const SECURITY_HEADERS = [
  { name: 'strict-transport-security', label: 'Strict-Transport-Security (HSTS)', severity: 'High',
    desc: 'Enforces HTTPS connections. Missing allows downgrade attacks.' },
  { name: 'content-security-policy', label: 'Content-Security-Policy (CSP)', severity: 'High',
    desc: 'Prevents XSS and injection attacks. Missing leaves site vulnerable.' },
  { name: 'x-frame-options', label: 'X-Frame-Options', severity: 'Medium',
    desc: 'Prevents clickjacking. Missing allows framing attacks.' },
  { name: 'x-content-type-options', label: 'X-Content-Type-Options', severity: 'Medium',
    desc: 'Prevents MIME-type sniffing. Missing can lead to XSS via file uploads.' },
  { name: 'x-xss-protection', label: 'X-XSS-Protection', severity: 'Low',
    desc: 'Legacy XSS filter. Should be set or handled by CSP.' },
  { name: 'referrer-policy', label: 'Referrer-Policy', severity: 'Low',
    desc: 'Controls referrer information leakage.' },
  { name: 'permissions-policy', label: 'Permissions-Policy', severity: 'Medium',
    desc: 'Controls browser feature access (camera, mic, geolocation).' },
  { name: 'x-permitted-cross-domain-policies', label: 'X-Permitted-Cross-Domain-Policies', severity: 'Low',
    desc: 'Controls Flash/PDF cross-domain requests.' },
];

app.post('/api/scan/headers', async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target is required' });

    const { url } = normalizeTarget(target);
    const { statusCode, headers, httpVersion } = await fetchHeaders(url);

    const findings = SECURITY_HEADERS.map(sh => ({
      header: sh.label,
      present: !!headers[sh.name],
      value: headers[sh.name] || null,
      severity: sh.severity,
      description: sh.desc,
      status: headers[sh.name] ? 'PASS' : 'FAIL'
    }));

    const missing = findings.filter(f => !f.present);
    let riskLevel = 'Low';
    if (missing.filter(f => f.severity === 'High').length >= 2) riskLevel = 'Critical';
    else if (missing.filter(f => f.severity === 'High').length >= 1) riskLevel = 'High';
    else if (missing.length >= 3) riskLevel = 'Medium';

    // Check for server info disclosure
    const infoDisclosure = [];
    if (headers['server']) infoDisclosure.push({ header: 'Server', value: headers['server'], risk: 'Server version exposed' });
    if (headers['x-powered-by']) infoDisclosure.push({ header: 'X-Powered-By', value: headers['x-powered-by'], risk: 'Technology stack exposed' });

    res.json({
      target: url,
      statusCode,
      httpVersion,
      riskLevel,
      score: Math.round(((findings.length - missing.length) / findings.length) * 100),
      totalHeaders: findings.length,
      passed: findings.length - missing.length,
      failed: missing.length,
      findings,
      infoDisclosure,
      serverHeaders: headers,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========================================
// 3. DNS LOOKUP / ENUMERATION
// ========================================
app.post('/api/scan/dns', async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target is required' });

    const { hostname } = normalizeTarget(target);
    const results = {};

    const lookups = [
      { type: 'A', fn: () => dns.promises.resolve4(hostname) },
      { type: 'AAAA', fn: () => dns.promises.resolve6(hostname) },
      { type: 'MX', fn: () => dns.promises.resolveMx(hostname) },
      { type: 'NS', fn: () => dns.promises.resolveNs(hostname) },
      { type: 'TXT', fn: () => dns.promises.resolveTxt(hostname) },
      { type: 'CNAME', fn: () => dns.promises.resolveCname(hostname) },
      { type: 'SOA', fn: () => dns.promises.resolveSoa(hostname) },
    ];

    for (const l of lookups) {
      try { results[l.type] = await l.fn(); }
      catch { results[l.type] = null; }
    }

    // Fallback: if resolve4 failed, try dns.lookup which uses OS resolver
    if (!results.A) {
      try {
        const { address } = await dns.promises.lookup(hostname);
        if (address) results.A = [address];
      } catch { /* ignore */ }
    }

    // Reverse lookup
    try {
      if (results.A && results.A[0]) {
        results.PTR = await dns.promises.reverse(results.A[0]);
      }
    } catch { results.PTR = null; }

    // Security analysis
    const findings = [];
    if (results.TXT) {
      const txts = results.TXT.flat().join(' ');
      if (!txts.includes('v=spf1')) findings.push({ issue: 'No SPF record found', severity: 'Medium', desc: 'Email spoofing risk' });
      if (!txts.includes('v=DMARC')) findings.push({ issue: 'No DMARC record found', severity: 'Medium', desc: 'Email authentication not enforced' });
    }
    if (results.MX && results.MX.length > 0 && !results.TXT) {
      findings.push({ issue: 'MX records without SPF/DKIM', severity: 'High', desc: 'Mail server without email authentication' });
    }

    res.json({
      target: hostname,
      records: results,
      findings,
      totalRecordTypes: Object.keys(results).filter(k => results[k]).length,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========================================
// 4. SSL/TLS CERTIFICATE CHECKER
// ========================================
function checkSSL(hostname, port = 443) {
  return new Promise((resolve, reject) => {
    const socket = tls.connect({ host: hostname, port, rejectUnauthorized: false, timeout: 8000 }, () => {
      const cert = socket.getPeerCertificate();
      const authorized = socket.authorized;
      const protocol = socket.getProtocol();
      const cipher = socket.getCipher();
      socket.end();

      resolve({ cert, authorized, protocol, cipher });
    });
    socket.on('timeout', () => { socket.destroy(); reject(new Error('Connection timed out')); });
    socket.on('error', reject);
  });
}

app.post('/api/scan/ssl', async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target is required' });

    const { hostname } = normalizeTarget(target);
    const { cert, authorized, protocol, cipher } = await checkSSL(hostname);

    const now = new Date();
    const validFrom = new Date(cert.valid_from);
    const validTo = new Date(cert.valid_to);
    const daysRemaining = Math.floor((validTo - now) / (1000 * 60 * 60 * 24));

    const findings = [];
    if (!authorized) findings.push({ issue: 'Certificate not trusted', severity: 'Critical', desc: 'Certificate is self-signed or chain is incomplete' });
    if (daysRemaining < 0) findings.push({ issue: 'Certificate expired', severity: 'Critical', desc: `Expired ${Math.abs(daysRemaining)} days ago` });
    else if (daysRemaining < 30) findings.push({ issue: 'Certificate expiring soon', severity: 'High', desc: `Only ${daysRemaining} days remaining` });
    if (protocol === 'TLSv1' || protocol === 'TLSv1.1') findings.push({ issue: 'Outdated TLS version', severity: 'High', desc: `Using deprecated ${protocol}` });
    if (cipher && cipher.name && cipher.name.includes('RC4')) findings.push({ issue: 'Weak cipher suite', severity: 'High', desc: 'RC4 cipher is known to be weak' });

    let riskLevel = 'Low';
    if (findings.some(f => f.severity === 'Critical')) riskLevel = 'Critical';
    else if (findings.some(f => f.severity === 'High')) riskLevel = 'High';
    else if (findings.length > 0) riskLevel = 'Medium';

    res.json({
      target: hostname,
      riskLevel,
      certificate: {
        subject: cert.subject,
        issuer: cert.issuer,
        validFrom: cert.valid_from,
        validTo: cert.valid_to,
        daysRemaining,
        serialNumber: cert.serialNumber,
        fingerprint: cert.fingerprint256 || cert.fingerprint,
        altNames: cert.subjectaltname,
      },
      connection: { authorized, protocol, cipher: cipher ? cipher.name : null },
      findings,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========================================
// 5. FULL COMBINED SCAN
// ========================================
app.post('/api/scan/full', async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target is required' });

    const { hostname, url } = normalizeTarget(target);
    const scanResults = { target: hostname, timestamp: new Date().toISOString() };

    // Run all scans in parallel where possible
    const quickPorts = [21, 22, 25, 53, 80, 443, 3306, 3389, 8080, 8443];
    const [portResults, headerResults, dnsResults, sslResults] = await Promise.allSettled([
      Promise.all(quickPorts.map(p => scanPort(hostname, p, 2000))),
      fetchHeaders(url).catch(() => null),
      (async () => {
        const rec = {};
        try { rec.A = await dns.promises.resolve4(hostname); } catch { rec.A = null; }
        try { rec.MX = await dns.promises.resolveMx(hostname); } catch { rec.MX = null; }
        try { rec.NS = await dns.promises.resolveNs(hostname); } catch { rec.NS = null; }
        return rec;
      })(),
      checkSSL(hostname).catch(() => null)
    ]);

    // Port results
    if (portResults.status === 'fulfilled') {
      const ports = portResults.value;
      scanResults.ports = { scanned: quickPorts.length, open: ports.filter(p => p.status === 'open'), closed: ports.filter(p => p.status === 'closed').length };
    }

    // Header results
    if (headerResults.status === 'fulfilled' && headerResults.value) {
      const h = headerResults.value.headers;
      const missing = SECURITY_HEADERS.filter(sh => !h[sh.name]).map(sh => sh.label);
      scanResults.headers = { statusCode: headerResults.value.statusCode, missingSecurityHeaders: missing, score: Math.round(((SECURITY_HEADERS.length - missing.length) / SECURITY_HEADERS.length) * 100) };
    }

    // DNS results
    if (dnsResults.status === 'fulfilled') {
      scanResults.dns = dnsResults.value;
    }

    // SSL results
    if (sslResults.status === 'fulfilled' && sslResults.value) {
      const s = sslResults.value;
      const validTo = new Date(s.cert.valid_to);
      scanResults.ssl = { authorized: s.authorized, protocol: s.protocol, daysRemaining: Math.floor((validTo - new Date()) / 86400000), issuer: s.cert.issuer?.O || 'Unknown' };
    }

    // Overall risk
    let totalFindings = 0;
    if (scanResults.ports?.open?.length > 5) totalFindings += 2;
    if (scanResults.headers?.score < 50) totalFindings += 2;
    if (scanResults.ssl && !scanResults.ssl.authorized) totalFindings += 3;
    scanResults.overallRisk = totalFindings >= 4 ? 'Critical' : totalFindings >= 2 ? 'High' : totalFindings >= 1 ? 'Medium' : 'Low';

    res.json(scanResults);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========================================
// HEALTH CHECK
// ========================================
app.get('/api/health', (req, res) => {
  res.json({ status: 'online', uptime: process.uptime(), version: '1.0.0' });
});

// ========================================
// START SERVER
// ========================================
app.listen(PORT, () => {
  console.log(`\n  VulnScanPro Backend running at http://localhost:${PORT}\n`);
});
