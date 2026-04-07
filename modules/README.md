# CMOS Experimentation Modules (Refactored)

This directory contains high-fidelity, specimen-compliant training modules.

## 🏗️ Technical Structure
Following the CMOS v3.3 specification, each module is decoupled into four distinct layers:

1.  **`module.html`**: The semantic structure and content blocks (marked with `data-cmos-block`).
2.  **`module.css`**: The design system and visual fidelity (Glassmorphism, Terminal, etc.).
3.  **`module.js`**: CMOS-specific implementation (config, defineSteps, protectors).
4.  **`ui.js`** (Shared): Generic navigation and visibility management logic located in `../common/ui.js`.

## 🍱 Available Modules
1.  **Phishing Awareness** (`phishing_awareness_v1`): Core module with modern indigo design.
2.  **Password Security** (`password_security_v1`): Premium glassmorphism with interaction tracking.
3.  **Social Engineering** (`social_engineering_v1`): Professional terminal-style threat simulation with glitch effects.

## 💡 SDK Integration
All modules use the **Bundled SDK** (`../../sdk/sdk.bundle.js`) to ensure compatibility with the `file://` protocol, allowing them to be opened directly as standalone HTML pages.

---
*Derived from CMOS Spec v3.3*
