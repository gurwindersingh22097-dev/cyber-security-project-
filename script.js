/* ===== HERO CANVAS ANIMATION ===== */
(function () {
  const canvas = document.getElementById('heroCanvas');
  const ctx = canvas.getContext('2d');
  let nodes = [], W, H, raf;
  const NODE_COUNT = 70, MAX_DIST = 140;

  function resize() {
    W = canvas.width = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
  }

  function initNodes() {
    nodes = [];
    for (let i = 0; i < NODE_COUNT; i++) {
      nodes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        r: Math.random() * 2.5 + 1,
        pulse: Math.random() * Math.PI * 2
      });
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const t = Date.now() / 1000;

    // Draw connections
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < MAX_DIST) {
          const alpha = (1 - dist / MAX_DIST) * 0.35;
          ctx.beginPath();
          ctx.strokeStyle = `rgba(0,217,255,${alpha})`;
          ctx.lineWidth = 0.8;
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
    }

    // Draw nodes
    nodes.forEach(n => {
      n.pulse += 0.02;
      const glowAlpha = 0.5 + 0.3 * Math.sin(n.pulse);
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0,217,255,${glowAlpha})`;
      ctx.fill();

      // Move
      n.x += n.vx;
      n.y += n.vy;
      if (n.x < 0 || n.x > W) n.vx *= -1;
      if (n.y < 0 || n.y > H) n.vy *= -1;
    });

    raf = requestAnimationFrame(draw);
  }

  window.addEventListener('resize', () => { resize(); initNodes(); });
  resize();
  initNodes();
  draw();
})();

/* ===== NAVBAR SCROLL & HAMBURGER ===== */
(function () {
  const navbar = document.getElementById('navbar');
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('navLinks');
  const links = navLinks.querySelectorAll('.nav-link');

  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
    updateActiveLink();
  });

  hamburger.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    hamburger.setAttribute('aria-expanded', isOpen);
  });

  links.forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      hamburger.setAttribute('aria-expanded', 'false');
    });
  });

  function updateActiveLink() {
    const sections = document.querySelectorAll('section[id]');
    const scrollY = window.scrollY + 100;
    sections.forEach(sec => {
      const top = sec.offsetTop;
      const bottom = top + sec.offsetHeight;
      const id = sec.getAttribute('id');
      const link = navLinks.querySelector(`a[href="#${id}"]`);
      if (link) link.classList.toggle('active', scrollY >= top && scrollY < bottom);
    });
  }
})();

/* ===== COUNTER ANIMATION ===== */
(function () {
  const counters = document.querySelectorAll('.stat-num[data-target]');
  let started = false;

  function startCounters() {
    if (started) return;
    started = true;
    counters.forEach(el => {
      const target = parseInt(el.dataset.target, 10);
      const duration = 1800;
      const start = performance.now();
      function update(now) {
        const t = Math.min((now - start) / duration, 1);
        const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
        el.textContent = Math.floor(ease * target).toLocaleString();
        if (t < 1) requestAnimationFrame(update);
        else el.textContent = target.toLocaleString();
      }
      requestAnimationFrame(update);
    });
  }

  const hero = document.getElementById('hero');
  const obs = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) { startCounters(); obs.disconnect(); }
  }, { threshold: 0.5 });
  obs.observe(hero);
})();

/* ===== SCROLL-IN ANIMATIONS ===== */
(function () {
  const targets = document.querySelectorAll(
    '.feature-card, .timeline-step, .type-card, .tool-card, .benefits-col'
  );

  const obs = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const delay = Array.from(targets).indexOf(el) % 6 * 80;
        setTimeout(() => el.classList.add('visible'), delay);
        obs.unobserve(el);
      }
    });
  }, { threshold: 0.12 });

  targets.forEach(el => obs.observe(el));
})();

/* ===== SMOOTH SECTION BADGE ENTRANCE ===== */
(function () {
  const badges = document.querySelectorAll('.section-badge, .section-title, .section-intro');
  badges.forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(18px)';
    el.style.transition = 'opacity 0.55s ease, transform 0.55s ease';
  });

  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  badges.forEach(el => obs.observe(el));
})();

/* ===== SCANNER TABS ===== */
function selectScanTab(type) {
  const tabs = document.querySelectorAll('.scan-tab');
  tabs.forEach(t => t.classList.remove('active'));
  const target = document.querySelector(`.scan-tab[data-scan="${type}"]`);
  if (target) target.classList.add('active');
}

(function () {
  const tabs = document.querySelectorAll('.scan-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
    });
  });
})();

/* ===== TOOL CARD CLICK → SCANNER ===== */
(function () {
  document.querySelectorAll('.tool-clickable').forEach(card => {
    card.addEventListener('click', () => {
      const scanType = card.dataset.scanType;
      const toolName = card.dataset.toolName;

      // Select the right scan tab
      selectScanTab(scanType);

      // Scroll to scanner section
      document.getElementById('scanner').scrollIntoView({ behavior: 'smooth' });

      // Focus input and set placeholder hint
      setTimeout(() => {
        const input = document.getElementById('scanTarget');
        input.focus();
        input.placeholder = `Enter target for ${toolName} ${scanType} scan (e.g. example.com)`;
      }, 600);
    });
  });
})();

/* ===== SCANNER LOGIC ===== */
let scanning = false;
const API = '';

function getSelectedScanType() {
  const active = document.querySelector('.scan-tab.active');
  return active ? active.dataset.scan : 'full';
}

function setProgress(pct, text) {
  const bar = document.getElementById('progressFill');
  const txt = document.getElementById('progressText');
  bar.style.width = pct + '%';
  if (text) txt.textContent = text;
}

function showEl(id) {
  const el = document.getElementById(id);
  el.style.display = '';
  el.hidden = false;
}
function hideEl(id) {
  const el = document.getElementById(id);
  el.style.display = 'none';
  el.hidden = true;
}

async function runScan() {
  if (scanning) return;
  const target = document.getElementById('scanTarget').value.trim();
  if (!target) { document.getElementById('scanTarget').focus(); return; }

  scanning = true;
  const btn = document.getElementById('btnScan');
  btn.querySelector('.btn-scan-text').hidden = true;
  btn.querySelector('.btn-scan-loader').hidden = false;
  btn.disabled = true;

  hideEl('scanResults'); hideEl('scanError');
  showEl('scanProgress');
  setProgress(10, 'Connecting to target...');

  const scanType = getSelectedScanType();
  const endpoint = `/api/scan/${scanType}`;

  try {
    setProgress(25, `Running ${scanType} scan on ${target}...`);

    const resp = await fetch(API + endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target })
    });

    setProgress(75, 'Processing results...');

    if (!resp.ok) {
      const err = await resp.json();
      throw new Error(err.error || 'Scan failed');
    }

    const data = await resp.json();
    setProgress(100, 'Scan complete!');

    setTimeout(() => {
      hideEl('scanProgress');
      renderResults(scanType, data);
    }, 400);

  } catch (err) {
    hideEl('scanProgress');
    const errorEl = document.getElementById('scanError');
    errorEl.className = 'scan-error';
    errorEl.style.display = 'flex';
    errorEl.innerHTML = `<span class="error-icon">✕</span><p>${err.message || 'Scan failed. Check the target and try again.'}</p>`;
  } finally {
    scanning = false;
    btn.querySelector('.btn-scan-text').hidden = false;
    btn.querySelector('.btn-scan-loader').hidden = true;
    btn.disabled = false;
  }
}

// Allow Enter to trigger scan
document.getElementById('scanTarget').addEventListener('keydown', e => {
  if (e.key === 'Enter') runScan();
});

function renderResults(type, data) {
  // Hide error
  const errorEl = document.getElementById('scanError');
  errorEl.style.display = 'none';
  errorEl.innerHTML = '';
  
  showEl('scanResults');
  const summary = document.getElementById('resultSummary');
  const panels = document.getElementById('resultPanels');

  const risk = (data.riskLevel || data.overallRisk || 'Low').toLowerCase();
  const riskClass = `risk-${risk}`;

  if (type === 'full') renderFullResults(data, summary, panels, risk, riskClass);
  else if (type === 'ports') renderPortResults(data, summary, panels, risk, riskClass);
  else if (type === 'headers') renderHeaderResults(data, summary, panels, risk, riskClass);
  else if (type === 'dns') renderDnsResults(data, summary, panels);
  else if (type === 'ssl') renderSslResults(data, summary, panels, risk, riskClass);
}

function riskBadge(risk) {
  return `<span class="risk-badge risk-${risk.toLowerCase()}">${risk}</span>`;
}

function makePanel(icon, title, bodyHTML, open = true) {
  return `<div class="result-panel">
    <div class="panel-header" onclick="this.nextElementSibling.classList.toggle('collapsed');this.querySelector('.panel-toggle').textContent=this.nextElementSibling.classList.contains('collapsed')?'▸':'▾'">
      <h4><span class="panel-icon">${icon}</span> ${title}</h4>
      <span class="panel-toggle">${open ? '▾' : '▸'}</span>
    </div>
    <div class="panel-body ${open ? '' : 'collapsed'}">${bodyHTML}</div>
  </div>`;
}

function dataRow(key, val, cls = '') {
  return `<div class="data-row"><span class="data-key">${key}</span><span class="data-val ${cls}">${val}</span></div>`;
}

/* ----- PORT RESULTS ----- */
function renderPortResults(data, summary, panels, risk, riskClass) {
  summary.innerHTML = `
    ${riskBadge(data.riskLevel)}
    <div class="summary-stat"><span class="val">${data.openPorts}</span><span class="lbl">Open Ports</span></div>
    <div class="summary-stat"><span class="val">${data.scannedPorts}</span><span class="lbl">Scanned</span></div>
    <span class="summary-target">${data.target} (${data.ip})</span>
  `;

  let portHTML = '<div class="port-grid">';
  data.results.forEach(p => {
    const cls = p.status === 'open' ? 'open' : '';
    portHTML += `<div class="port-item ${cls}">
      <span class="port-dot ${cls}"></span>
      <span>${p.port}/${p.service}</span>
      <span style="margin-left:auto;opacity:0.5">${p.status}</span>
    </div>`;
  });
  portHTML += '</div>';

  panels.innerHTML = makePanel('🔌', `Port Scan Results`, portHTML);
}

/* ----- HEADER RESULTS ----- */
function renderHeaderResults(data, summary, panels, risk, riskClass) {
  summary.innerHTML = `
    ${riskBadge(data.riskLevel)}
    <div class="summary-stat"><span class="val">${data.score}%</span><span class="lbl">Score</span></div>
    <div class="summary-stat"><span class="val">${data.passed}/${data.totalHeaders}</span><span class="lbl">Passed</span></div>
    <span class="summary-target">${data.target}</span>
  `;

  let headerHTML = '';
  data.findings.forEach(f => {
    const cls = f.present ? 'status-pass' : 'status-fail';
    const icon = f.present ? '✓' : '✕';
    headerHTML += dataRow(f.header, `<span class="${cls}">${icon} ${f.present ? f.value || 'Present' : 'Missing'}</span> <span style="opacity:0.5;font-size:0.75rem"> — ${f.severity}</span>`);
  });

  let infoHTML = '';
  if (data.infoDisclosure && data.infoDisclosure.length) {
    data.infoDisclosure.forEach(d => {
      infoHTML += dataRow(d.header, `<code>${d.value}</code> <span style="color:var(--high);font-size:0.75rem">⚠ ${d.risk}</span>`);
    });
  }

  panels.innerHTML = makePanel('🛡️', 'Security Headers', headerHTML)
    + (infoHTML ? makePanel('📢', 'Information Disclosure', infoHTML, false) : '');
}

/* ----- DNS RESULTS ----- */
function renderDnsResults(data, summary, panels) {
  summary.innerHTML = `
    <span class="risk-badge risk-low">DNS Lookup</span>
    <div class="summary-stat"><span class="val">${data.totalRecordTypes}</span><span class="lbl">Record Types</span></div>
    <span class="summary-target">${data.target}</span>
  `;

  let dnsHTML = '';
  const rec = data.records;
  if (rec.A) dnsHTML += dataRow('A', rec.A.map(a => `<code>${a}</code>`).join(' '));
  if (rec.AAAA) dnsHTML += dataRow('AAAA', rec.AAAA.map(a => `<code>${a}</code>`).join(' '));
  if (rec.MX) dnsHTML += dataRow('MX', rec.MX.map(m => `<code>${m.exchange}</code> (pri ${m.priority})`).join('<br>'));
  if (rec.NS) dnsHTML += dataRow('NS', rec.NS.map(n => `<code>${n}</code>`).join(' '));
  if (rec.CNAME) dnsHTML += dataRow('CNAME', `<code>${rec.CNAME}</code>`);
  if (rec.SOA) dnsHTML += dataRow('SOA', `<code>${rec.SOA.nsname}</code> — ${rec.SOA.hostmaster}`);
  if (rec.TXT) dnsHTML += dataRow('TXT', rec.TXT.flat().map(t => `<code style="font-size:0.72rem;display:inline-block;margin:2px 0;max-width:100%;word-break:break-all">${t}</code>`).join('<br>'));
  if (rec.PTR) dnsHTML += dataRow('PTR', rec.PTR.map(p => `<code>${p}</code>`).join(' '));

  let findHTML = '';
  if (data.findings && data.findings.length) {
    data.findings.forEach(f => {
      findHTML += dataRow(f.issue, `<span style="color:var(--${f.severity.toLowerCase()})">${f.severity}</span> — ${f.desc}`);
    });
  }

  panels.innerHTML = makePanel('🌍', 'DNS Records', dnsHTML)
    + (findHTML ? makePanel('⚠️', 'DNS Security Findings', findHTML) : '');
}

/* ----- SSL RESULTS ----- */
function renderSslResults(data, summary, panels, risk, riskClass) {
  const cert = data.certificate;
  summary.innerHTML = `
    ${riskBadge(data.riskLevel)}
    <div class="summary-stat"><span class="val">${cert.daysRemaining}</span><span class="lbl">Days Remaining</span></div>
    <div class="summary-stat"><span class="val">${data.connection.protocol}</span><span class="lbl">TLS Version</span></div>
    <span class="summary-target">${data.target}</span>
  `;

  let certHTML = '';
  if (cert.subject) certHTML += dataRow('Subject', Object.entries(cert.subject).map(([k,v]) => `${k}=<code>${v}</code>`).join(', '));
  if (cert.issuer) certHTML += dataRow('Issuer', Object.entries(cert.issuer).map(([k,v]) => `${k}=<code>${v}</code>`).join(', '));
  certHTML += dataRow('Valid From', cert.validFrom);
  certHTML += dataRow('Valid To', `${cert.validTo} <span style="color:${cert.daysRemaining < 30 ? 'var(--high)' : 'var(--low)'};">(${cert.daysRemaining}d)</span>`);
  certHTML += dataRow('Serial', `<code>${cert.serialNumber || 'N/A'}</code>`);
  if (cert.altNames) certHTML += dataRow('Alt Names', `<code style="font-size:0.72rem;word-break:break-all">${cert.altNames}</code>`);

  let connHTML = '';
  connHTML += dataRow('Trusted', data.connection.authorized ? '<span class="status-pass">✓ Yes</span>' : '<span class="status-fail">✕ No</span>');
  connHTML += dataRow('Protocol', `<code>${data.connection.protocol}</code>`);
  connHTML += dataRow('Cipher', `<code>${data.connection.cipher || 'N/A'}</code>`);

  let findHTML = '';
  if (data.findings && data.findings.length) {
    data.findings.forEach(f => {
      findHTML += dataRow(f.issue, `<span style="color:var(--${f.severity.toLowerCase()})">${f.severity}</span> — ${f.desc}`);
    });
  }

  panels.innerHTML = makePanel('📜', 'Certificate Details', certHTML)
    + makePanel('🔒', 'Connection', connHTML)
    + (findHTML ? makePanel('⚠️', 'Findings', findHTML) : '');
}

/* ----- FULL SCAN RESULTS ----- */
function renderFullResults(data, summary, panels, risk, riskClass) {
  summary.innerHTML = `
    ${riskBadge(data.overallRisk)}
    <div class="summary-stat"><span class="val">${data.ports?.open?.length || 0}</span><span class="lbl">Open Ports</span></div>
    <div class="summary-stat"><span class="val">${data.headers?.score || 'N/A'}${data.headers?.score !== undefined ? '%' : ''}</span><span class="lbl">Header Score</span></div>
    <div class="summary-stat"><span class="val">${data.ssl?.daysRemaining ?? 'N/A'}</span><span class="lbl">SSL Days Left</span></div>
    <span class="summary-target">${data.target}</span>
  `;

  let html = '';

  // Ports panel
  if (data.ports) {
    let portHTML = '<div class="port-grid">';
    (data.ports.open || []).forEach(p => {
      portHTML += `<div class="port-item open"><span class="port-dot open"></span><span>${p.port}/${p.service}</span><span style="margin-left:auto;color:var(--cyan)">open</span></div>`;
    });
    if (!data.ports.open?.length) portHTML += '<p style="color:var(--gray)">No open ports found in quick scan</p>';
    portHTML += '</div>';
    portHTML += `<p style="font-size:0.78rem;color:var(--gray);margin-top:8px">${data.ports.scanned} ports scanned, ${data.ports.closed} closed</p>`;
    html += makePanel('🔌', 'Open Ports', portHTML);
  }

  // Headers panel
  if (data.headers) {
    let hdrHTML = dataRow('Status Code', `<code>${data.headers.statusCode}</code>`);
    hdrHTML += dataRow('Security Score', `<span style="color:${data.headers.score >= 60 ? 'var(--low)' : 'var(--critical)'}">${data.headers.score}%</span>`);
    if (data.headers.missingSecurityHeaders?.length) {
      hdrHTML += `<p style="margin-top:12px;font-size:0.82rem;color:var(--gray);margin-bottom:6px">Missing headers:</p>`;
      data.headers.missingSecurityHeaders.forEach(h => {
        hdrHTML += `<div style="font-size:0.8rem;color:var(--critical);padding:3px 0">✕ ${h}</div>`;
      });
    }
    html += makePanel('🛡️', 'HTTP Security Headers', hdrHTML);
  }

  // DNS panel
  if (data.dns) {
    let dnsHTML = '';
    if (data.dns.A) dnsHTML += dataRow('A Records', data.dns.A.map(a => `<code>${a}</code>`).join(' '));
    if (data.dns.MX) dnsHTML += dataRow('MX Records', data.dns.MX.map(m => `<code>${m.exchange}</code>`).join(', '));
    if (data.dns.NS) dnsHTML += dataRow('NS Records', data.dns.NS.map(n => `<code>${n}</code>`).join(', '));
    html += makePanel('🌍', 'DNS Records', dnsHTML || '<p style="color:var(--gray)">No DNS data retrieved</p>', false);
  }

  // SSL panel
  if (data.ssl) {
    let sslHTML = '';
    sslHTML += dataRow('Trusted', data.ssl.authorized ? '<span class="status-pass">✓ Yes</span>' : '<span class="status-fail">✕ No</span>');
    sslHTML += dataRow('Protocol', `<code>${data.ssl.protocol}</code>`);
    sslHTML += dataRow('Days Remaining', `<span style="color:${data.ssl.daysRemaining > 30 ? 'var(--low)' : 'var(--high)'}">${data.ssl.daysRemaining}</span>`);
    sslHTML += dataRow('Issuer', data.ssl.issuer);
    html += makePanel('🔒', 'SSL/TLS Certificate', sslHTML);
  }

  panels.innerHTML = html;
}
