# Security Policy

SpaceEggz is operated by **Space Eggz LLC**. The platform's source repositories are hosted under the `WestRocky` GitHub namespace.

## Reporting a Vulnerability Privately

**Do not report security vulnerabilities in public GitHub Issues or pull requests.**

Please report suspected vulnerabilities privately using **GitHub Private Vulnerability Reporting (Security Advisories)**:

- https://github.com/WestRocky/spaceeggz/security/advisories/new

Include reproduction steps, affected route or file path, expected vs. observed behavior, and any proof-of-concept payload (redacting real secrets or tokens).

## Scope

### In Scope
- `spaceeggz.com` static SPA and client-side routing/storage boundaries (`public/`)
- Cloudflare Pages Functions API, authentication, session, and Cloudflare D1 data layer (`functions/`)
- `WestRocky/spaceeggz-grader` external blind-grader verification workflow and attestation bundle checks
- `WestRocky/agentbox-capstone-template` reference eval harness and CI gate scripts

### Out of Scope
- Third-party infrastructure or services outside this repository's control (GitHub, Cloudflare platform infrastructure, Workers AI upstream model hosting)
- Social engineering, phishing, or physical attacks
- Volumetric denial-of-service (DoS/DDoS) or automated credential-stuffing/flooding against production endpoints
- Reports without a reproducible security impact (e.g., theoretical best-practice suggestions or scanner noise)

## Response & Remediation Cadence

- **Initial acknowledgment:** within 3 business days of receiving a private advisory
- **Triage & severity assessment:** within 7 calendar days
- **Remediation & coordinated disclosure:** fixes are prioritized by severity (targeting 14–30 days for critical/high issues and up to 90 days for moderate/low issues), with coordinated public disclosure once a patch is deployed to production
