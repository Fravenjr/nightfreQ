# Security Policy

## Architecture & Data Handling

NightFreq is a purely client-side static web application:
- It has **no backend**, **no database**, and **no user authentication**.
- It makes **no runtime network requests** after the static bundle is loaded.
- Custom user presets are validated on load and stored strictly in browser `localStorage`.

## Reporting a Vulnerability

If you discover a security or privacy issue (for example, in dependencies, build configuration, or local storage parsing), please avoid opening a public issue with exploit details. Instead, contact the repository maintainers privately via GitHub Security Advisories (**Security → Advisories → Report a vulnerability**).
