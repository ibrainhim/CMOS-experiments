const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const LOG_FILE = path.join(__dirname, 'logs', 'cmos_signals.log');

// Ensure log dir exists
if (!fs.existsSync(path.dirname(LOG_FILE))) {
    fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
}

// 🛡️ Middlewares
app.use(cors());

// Support both standard JSON and beacons sent as text/plain
app.use(bodyParser.json({ type: ['application/json', 'text/plain'] }));
app.use(bodyParser.urlencoded({ extended: true }));

// 🔌 Universal CMOS Receiver
app.post('/api/v1/collect', (req, res) => {
    // Robust body extraction
    let payload = req.body;

    // If body-parser failed because of weird beacon headers, try parsing manual string
    if (typeof payload === 'string') {
        try { payload = JSON.parse(payload); } catch (e) { }
    }

    if (!payload || !payload.event) {
        console.warn(`⚠️ [CMOS] Dropped malformed signal:`, req.body);
        return res.status(200).json({ status: 'ignored', reason: 'empty_payload' });
    }

    const timestamp = new Date().toISOString();

    // 1. Log to Console
    console.log(`\n--------------------------------------------`);
    console.log(`📡 [CMOS SIGNAL RECEIVED: ${payload.event.toUpperCase()}]`);
    console.log(`👤 User ID: ${payload.user_id || 'anonymous'}`);
    console.log(`📦 Module: ${payload.module_id || 'unknown'}`);
    console.log(`🎯 Completion: ${payload.percent_complete || 0}%`);
    console.log(`⚖️ Verdict: ${payload.integrity?.verdict || 'NONE'}`);

    if (payload.integrity?.summary) {
        console.log(`📝 Integrity Summary: ${payload.integrity.summary}`);
    }

    if (payload.integrity?.violations?.length > 0) {
        console.log(`⚠️ Violations detected:`);
        payload.integrity.violations.forEach(v => {
            console.log(`   - [${v.type}] in step ${v.step_id}: ${v.description}`);
        });
    }

    // 2. Append to Log File
    const logEntry = JSON.stringify({ timestamp, ...payload }) + '\n';
    try {
        fs.appendFileSync(LOG_FILE, logEntry);
    } catch (err) {
        console.error(`❌ Failed to write to log file: ${err.message}`);
    }

    res.status(200).json({
        status: 'accepted',
        received_at: timestamp,
        token: payload.completion_token || null
    });
});

// 🗣️ Feedback Aggregator
app.post('/api/v1/feedback', (req, res) => {
    let payload = req.body;
    if (typeof payload === 'string') {
        try { payload = JSON.parse(payload); } catch (e) { }
    }

    if (!payload || !payload.rating) {
        return res.status(200).json({ status: 'ignored' });
    }

    const timestamp = new Date().toISOString();

    console.log(`\n🗣️ [CMOS FEEDBACK RECEIVED]`);
    console.log(`📦 Module: ${payload.module_id}`);
    console.log(`⭐ Rating: ${payload.rating}/5`);
    if (payload.comment) console.log(`💭 Comment: ${payload.comment}`);

    const logEntry = JSON.stringify({ timestamp, type: 'feedback', ...payload }) + '\n';
    fs.appendFileSync(LOG_FILE, logEntry);

    res.status(200).json({ status: 'accepted' });
});

// 📊 Status
app.get('/api/v1/status', (req, res) => {
    res.json({ status: 'online', logs_path: LOG_FILE });
});

app.listen(PORT, () => {
    console.log(`🚀 CMOS Backend Aggregator running at http://localhost:${PORT}`);
    console.log(`📡 Endpoint: http://localhost:${PORT}/api/v1/collect`);
    console.log(`📝 All signals logged to ${LOG_FILE}`);
});
