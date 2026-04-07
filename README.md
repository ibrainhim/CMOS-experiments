# CMOS (Cyber Module Open Standard) Workspace

This workspace contains the CMOS SDK and experimental modules for cyber training.

## 🏗️ Getting Started

To avoid security restrictions with `file://` URLs and to test the CMOS data collection, run the local development server:

```bash
# 1. Start the CMOS Mock LRS Server
node server.js
```

The server will be available at [http://localhost:3000](http://localhost:3000).

## 📂 Exploring Modules
Once the server is running, you can access the modules here:
- **Phishing Awareness**: [http://localhost:3000/modules/phishing_awareness_v1/module.html](http://localhost:3000/modules/phishing_awareness_v1/module.html)
- **Password Security**: [http://localhost:3000/modules/password_security_v1/module.html](http://localhost:3000/modules/password_security_v1/module.html)
- **Social Engineering**: [http://localhost:3000/modules/social_engineering_v1/module.html](http://localhost:3000/modules/social_engineering_v1/module.html)

## 📡 Signal Logs
When you complete a module or submit feedback, the signals will be logged directly to the terminal running `server.js`.

---
*Derived from CMOS Spec v3.3*
