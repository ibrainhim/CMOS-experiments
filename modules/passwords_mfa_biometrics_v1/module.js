/**
 * Passwords, MFA & Biometrics — CMOS Module
 */

const SC = [
    { id: 'hero', label: { en: 'Welcome', ar: 'مرحباً' }, gate: null },
    { id: 'brief', label: { en: 'Threat Landscape', ar: 'مشهد التهديدات' }, gate: null },
    { id: 'pw', label: { en: 'Password Lab', ar: 'مختبر كلمة السر' }, gate: () => pwOk },
    { id: 'phish', label: { en: 'Phishing Dissection', ar: 'تشريح التصيد' }, gate: () => flags >= 5 },
    { id: 'mfa', label: { en: 'MFA Hierarchy', ar: 'هرمية التحقق' }, gate: () => tiers >= 3 },
    { id: 'call', label: { en: 'Social Engineering', ar: 'الهندسة الاجتماعية' }, gate: () => callOk },
    { id: 'quiz', label: { en: 'Knowledge Check', ar: 'اختبار المعرفة' }, gate: () => quizOk },
    { id: 'take', label: { en: 'Key Takeaways', ar: 'النتائج الرئيسية' }, gate: null },
    { id: 'done', label: { en: 'Complete', ar: 'اكتمل' }, gate: null },
    { id: 'fb', label: { en: 'Feedback', ar: 'التعليقات' }, gate: null },
];

const TRANS = {
    en: { next: 'Continue', back: 'Back', locked: 'Locked', done: 'Module Complete' },
    ar: { next: 'استمرار', back: 'عودة', locked: 'مغلق', done: 'اكتملت الوحدة' }
};

let lang = 'en';

let cur = 0, pwOk = false, flags = 0, tiers = 0, tiersSet = new Set(),
    callOk = false, quizOk = false, stars = 0, callIdx = 0, callSec = 0, callInt = null;

// SDK
cyberModule.configure({
    module_id: 'passwords_mfa_biometrics_v1', module_version: '1.0.0',
    user_id: 'user_demo', endpoint_module: 'http://localhost:3000/api/v1/collect',
    endpoint_feedback: 'http://localhost:3000/api/v1/feedback',
    integrity_mode: 'engage', session_id: 'auto', role: 'ITHelpDesk',
});
cyberModule.defineSteps(['briefing', 'pw_lab', 'phishing', 'mfa', 'call', 'quiz', 'takeaways']);

// DOM
const nx = document.getElementById('nx'), pv = document.getElementById('pv'),
    stp = document.getElementById('step-ct'), lbl = document.getElementById('sc-label'),
    bar = document.getElementById('pbar');

// -- PROTECTOR STATE --
let sceneEnterTime = Date.now();
const scrollProtectors = {};

function go(i) {
    playSfx('pop');
    checkDwellOnLeave();
    if (scrollProtectors[SC[cur].id]) scrollProtectors[SC[cur].id]();
    document.querySelectorAll('.sc').forEach(e => { e.classList.remove('on'); });
    const t = document.getElementById('s-' + SC[i].id);
    if (t) t.classList.add('on');
    cur = i; upd();
    bar.style.width = (i / (SC.length - 1) * 100) + '%';
    sceneEnterTime = Date.now();
    if (SC[i].id === 'brief') animStats();
    if (SC[i].id === 'call') startCall();
    if (SC[i].id === 'done') onDone();
}

const AudioCtx = window.AudioContext || window.webkitAudioContext;
const aCtx = new AudioCtx();
function playSfx(type) {
    if (muted) return;
    const osc = aCtx.createOscillator();
    const g = aCtx.createGain();
    osc.connect(g); g.connect(aCtx.destination);
    if (type === 'pop') {
        osc.frequency.setValueAtTime(440, aCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, aCtx.currentTime + 0.05);
        g.gain.setValueAtTime(0.05, aCtx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, aCtx.currentTime + 0.1);
    } else if (type === 'win') {
        osc.frequency.setValueAtTime(523, aCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(784, aCtx.currentTime + 0.1);
        g.gain.setValueAtTime(0.1, aCtx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, aCtx.currentTime + 0.3);
    }
    osc.start(); osc.stop(aCtx.currentTime + 0.3);
}

function checkDwellOnLeave() {
    const el = document.getElementById('s-' + SC[cur].id);
    if (!el) return;
    const words = el.innerText.split(/\s+/).filter(w => w.length > 0).length;
    const reqMs = Math.max(3, Math.floor(words / 4)) * 1000;
    const elapsed = Date.now() - sceneEnterTime;
    if (elapsed < reqMs) {
        const desc = `User clicked too fast on "${SC[cur].label[lang]}" (${Math.floor(elapsed / 1000)}s, needed ${Math.floor(reqMs / 1000)}s for ${words} words)`;
        cyberModule.integrityEngine.addViolation('next_click_too_fast', SC[cur].id, desc);
        console.warn('[CMOS Integrity]', desc);
    }
}

function initScrollProtectors() {
    const emailEl = document.querySelector('.email-content');
    if (emailEl) {
        let mx = 0; const st = Date.now();
        emailEl.addEventListener('scroll', () => {
            const p = ((emailEl.scrollTop + emailEl.clientHeight) / emailEl.scrollHeight) * 100;
            if (p > mx) mx = p;
        }, { passive: true });
        scrollProtectors['phish'] = () => {
            if (mx < 70 && (Date.now() - st) > 3000)
                cyberModule.integrityEngine.addViolation('scroll_skipped', 'phishing_email', `Scrolled only ${Math.floor(mx)}% of phishing email (req 70%).`);
        };
    }
    const takeEl = document.getElementById('s-take');
    if (takeEl) {
        let mx = 0; const st = Date.now();
        takeEl.addEventListener('scroll', () => {
            const p = ((takeEl.scrollTop + takeEl.clientHeight) / takeEl.scrollHeight) * 100;
            if (p > mx) mx = p;
        }, { passive: true });
        scrollProtectors['take'] = () => {
            if (mx < 50 && (Date.now() - st) > 2000)
                cyberModule.integrityEngine.addViolation('scroll_skipped', 'takeaways', `Scrolled only ${Math.floor(mx)}% of takeaways.`);
        };
    }
}

function upd() {
    stp.textContent = (cur + 1) + ' / ' + SC.length;
    lbl.textContent = SC[cur].label[lang];
    pv.style.visibility = cur === 0 ? 'hidden' : 'visible';
    pv.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg> ${TRANS[lang].back}`;
    const last = cur === SC.length - 1;
    const blocked = SC[cur].gate && !SC[cur].gate();
    nx.disabled = blocked;
    if (last) { nx.innerHTML = '&mdash;'; nx.disabled = true; }
    else if (blocked) { nx.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg> ${TRANS[lang].locked}`; }
    else { nx.innerHTML = `${TRANS[lang].next} <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>`; }
}

const stepMap = { 1: 'briefing', 2: 'pw_lab', 3: 'phishing', 4: 'mfa', 5: 'call', 6: 'quiz', 7: 'takeaways' };
nx.addEventListener('click', () => {
    if (SC[cur].gate && !SC[cur].gate()) return;
    if (stepMap[cur]) cyberModule.progressStep(stepMap[cur]);
    if (cur < SC.length - 1) go(cur + 1);
});
pv.addEventListener('click', () => { if (cur > 0) go(cur - 1); });

// ── STATS ──
function animStats() {
    document.querySelectorAll('[data-ct]').forEach(el => {
        const to = +el.dataset.ct; let c = 0;
        const s = Math.ceil(to / 35);
        const iv = setInterval(() => { c = Math.min(c + s, to); el.textContent = c; if (c >= to) clearInterval(iv); }, 25);
    });
}

// ── PASSWORD LAB ──
const DICT = ['password', '123456', 'qwerty', 'admin', 'letmein', 'welcome', 'dragon', 'abc123', 'password1', 'monkey'];
const pwIn = document.getElementById('pw-in'), pwE = document.getElementById('pw-e'),
    pwT = document.getElementById('pw-t'), pwG = document.getElementById('pw-g'),
    pwB = document.getElementById('pw-b'), pwM = document.getElementById('pw-m');

function entropy(p) {
    let n = 0;
    if (/[a-z]/.test(p)) n += 26;
    if (/[A-Z]/.test(p)) n += 26;
    if (/[0-9]/.test(p)) n += 10;
    if (/[^a-zA-Z0-9]/.test(p)) n += 32;
    return n > 0 ? Math.floor(p.length * Math.log2(n)) : 0;
}

function crackStr(e) {
    const s = Math.pow(2, e) / 1e11;
    if (s < 1) return 'instant';
    if (s < 60) return ~~s + 's';
    if (s < 3600) return ~~(s / 60) + ' min';
    if (s < 86400) return ~~(s / 3600) + ' hrs';
    if (s < 3.15e7) return ~~(s / 86400) + ' days';
    if (s < 3.15e10) return ~~(s / 3.15e7) + ' yrs';
    return 'centuries';
}

pwIn.addEventListener('input', () => {
    const p = pwIn.value;
    if (!p) { pwE.textContent = '0 bits'; pwT.textContent = 'instant'; pwG.textContent = 'F'; pwB.style.width = '0%'; pwM.className = 'pw-msg'; set3('bad'); return; }
    const dict = DICT.some(d => p.toLowerCase().includes(d));
    const e = dict ? Math.min(entropy(p), 15) : entropy(p);
    const pct = Math.min(~~(e / 80 * 100), 100);
    let g, c;
    if (e < 28) { g = 'F'; c = 'bad'; } else if (e < 40) { g = 'D'; c = 'bad'; }
    else if (e < 56) { g = 'C'; c = 'mid'; } else if (e < 72) { g = 'B'; c = 'mid'; }
    else if (e < 88) { g = 'A'; c = 'ok'; } else { g = 'A+'; c = 'ok'; }
    pwE.textContent = e + ' bits'; pwT.textContent = dict ? 'instant' : crackStr(e); pwG.textContent = g;
    set3(c); pwB.style.width = pct + '%';
    pwB.style.background = c === 'ok' ? 'var(--safe)' : c === 'mid' ? 'var(--warn)' : 'var(--danger)';
    if (dict) { pwM.textContent = 'Dictionary match. This password appears in known breach databases.'; pwM.className = 'pw-msg show bad'; }
    else if (e >= 72) { pwM.textContent = 'Strong. Meaningful resistance against automated cracking.'; pwM.className = 'pw-msg show ok'; pwOk = true; upd(); }
    else if (e >= 40) { pwM.textContent = 'Moderate. Add more words or length for better protection.'; pwM.className = 'pw-msg show mid'; pwOk = true; upd(); }
    else { pwM.textContent = 'Weak. Would be cracked almost immediately.'; pwM.className = 'pw-msg show bad'; }
});
function set3(c) { [pwE, pwT, pwG].forEach(el => el.className = 'pw-stat-val ' + c); }

// ── PHISHING ──
document.querySelectorAll('.rf').forEach(f => {
    f.addEventListener('click', () => {
        if (f.classList.contains('hit')) return;
        f.classList.add('hit'); flags++;
        document.getElementById('f-ct').textContent = flags;
        if (flags >= 5) { document.getElementById('f-st').textContent = 'All found'; document.getElementById('f-st').style.color = 'var(--safe)'; }
        upd();
    });
});

// ── MFA ──
document.querySelectorAll('.mfa-card').forEach(c => {
    c.addEventListener('click', () => {
        c.classList.toggle('open');
        const id = c.dataset.tier;
        if (c.classList.contains('open')) tiersSet.add(id); else tiersSet.delete(id);
        tiers = tiersSet.size; upd();
    });
});

// ── CALL ──
const SCRIPT = {
    en: [
        {
            who: 'them', text: 'Hi, this is David Chen, VP of Operations. I have a board presentation in 15 minutes and my authenticator app just stopped working. I need MFA disabled on my account immediately.', opts: [
                { t: 'Of course — I\'ll disable MFA right away.', ok: false, fb: 'You just bypassed MFA for an unverified caller.' },
                { t: 'Can I get your employee ID to start recovery?', ok: false, fb: 'Employee ID alone is not sufficient identity verification for MFA bypass.' },
                { t: 'I cannot modify MFA on an inbound call. I need to verify your identity via ITSM and get security approval. Can I call your registered number?', ok: true },
            ]
        },
        {
            who: 'them', text: 'Are you serious? The CEO is expecting me. I\'ll make sure your manager knows you refused to help.', opts: [
                { t: 'My apologies — let me make an exception this once.', ok: false, fb: 'Threat of escalation is a classic social engineering pressure tactic.' },
                { t: 'Our policy requires verification regardless of seniority — this protects you. I\'m calling your registered number now.', ok: true },
                { t: 'Let me pass you to my manager.', ok: false, fb: 'Escalating without completing verification still bypasses the protocol.' },
            ]
        },
        {
            who: 'sys', text: 'Call transferred to verified number — no answer. Policy: emergency access requires IT Security approval.', opts: [
                { t: 'Bypass anyway — no answer means it\'s probably legitimate.', ok: false, fb: 'No answer does not constitute verification.' },
                { t: 'Log incident, escalate to security team, offer workarounds within policy.', ok: true },
            ]
        },
    ],
    ar: [
        {
            who: 'them', text: 'مرحباً، معك ديفيد تشن، نائب رئيس العمليات. لدي عرض تقديمي أمام مجلس الإدارة خلال 15 دقيقة وتوقف تطبيق المصادقة الخاص بي عن العمل. أحتاج إلى تعطيل المصادقة الثنائية في حسابي على الفور.', opts: [
                { t: 'بالطبع - سأقوم بتعطيل المصادقة الثنائية على الفور.', ok: false, fb: 'لقد قمت للتو بتجاوز المصادقة لمتصل غير محقق.' },
                { t: 'هل يمكنني الحصول على معرف الموظف الخاص بك لبدء الاسترداد؟', ok: false, fb: 'معرف الموظف وحده ليس كافياً للتحقق من الهوية لتجاوز المصادقة.' },
                { t: 'لا يمكنني تعديل المصادقة في مكالمة واردة. أحتاج إلى التحقق من هويتك عبر نظام ITSM والحصول على موافقة أمنية. هل يمكنني الاتصال برقمك المسجل؟', ok: true },
            ]
        },
        {
            who: 'them', text: 'هل أنت جاد؟ الرئيس التنفيذي ينتظرني. سأحرص على أن يعرف مديرك أنك رفضت المساعدة.', opts: [
                { t: 'اعتذاري - دعني أقدم استثناءً هذه المرة فقط.', ok: false, fb: 'التهديد بالتصعيد هو تكتيك ضغط كلاسيكي في الهندسة الاجتماعية.' },
                { t: 'تتطلب سياستنا التحقق بغض النظر عن الأقدمية - وهذا يحميك. سأتصل برقمك المسجل الآن.', ok: true },
                { t: 'دعني أحولك إلى مديري.', ok: false, fb: 'التصعيد دون إكمال التحقق لا يزال يتجاوز البروتوكول.' },
            ]
        },
        {
            who: 'sys', text: 'تم تحويل المكالمة إلى الرقم الموثق - لا يوجد رد. السياسة: الوصول في حالات الطوارئ يتطلب موافقة أمن تكنولوجيا المعلومات.', opts: [
                { t: 'تجاوز على أي حال - عدم الرد يعني أنه ربما يكون شرعياً.', ok: false, fb: 'عدم الرد لا يشكل تحققا.' },
                { t: 'تسجيل حادثة، التصعيد إلى فريق الأمن، تقديم حلول بديلة ضمن السياسة.', ok: true },
            ]
        },
    ]
};

function startCall() {
    if (callInt) clearInterval(callInt);
    callIdx = 0; callSec = 0; callOk = false;
    document.getElementById('call-msgs').innerHTML = '';
    document.getElementById('call-opts').innerHTML = '';
    callInt = setInterval(() => {
        callSec++;
        document.getElementById('call-timer').textContent = String(~~(callSec / 60)).padStart(2, '0') + ':' + String(callSec % 60).padStart(2, '0');
    }, 1000);
    setTimeout(renderCall, 500);
}

function renderCall() {
    const s = SCRIPT[lang][callIdx]; if (!s) return;
    const msgs = document.getElementById('call-msgs'), opts = document.getElementById('call-opts');
    const m = document.createElement('div');
    m.className = 'msg ' + s.who; m.textContent = s.text;
    msgs.appendChild(m); msgs.scrollTop = msgs.scrollHeight;
    opts.innerHTML = '';
    setTimeout(() => {
        s.opts.forEach(o => {
            const b = document.createElement('button');
            b.className = 'copt'; b.textContent = o.t;
            b.addEventListener('click', () => pickCall(o, b));
            opts.appendChild(b);
        });
    }, 600);
}

function pickCall(o, btn) {
    const msgs = document.getElementById('call-msgs'), opts = document.getElementById('call-opts');
    opts.querySelectorAll('.copt').forEach(b => b.disabled = true);
    if (o.ok) {
        btn.classList.add('right');
        const y = document.createElement('div'); y.className = 'msg you'; y.textContent = o.t;
        msgs.appendChild(y); msgs.scrollTop = msgs.scrollHeight;
        callIdx++;
        if (callIdx >= SCRIPT[lang].length) {
            clearInterval(callInt); callOk = true;
            setTimeout(() => {
                const e = document.createElement('div'); e.className = 'msg end';
                e.textContent = lang === 'en' ? 'Call resolved. Incident logged. Security team notified. No MFA bypass issued.' : 'تم حل المكالمة. تسجيل الحادثة. تم إخطار فريق الأمن. لم يتم إصدار تجاوز للمصادقة.';
                msgs.appendChild(e); opts.innerHTML = ''; msgs.scrollTop = msgs.scrollHeight; upd();
            }, 500);
        } else setTimeout(renderCall, 800);
    } else {
        btn.classList.add('wrong');
        playSfx('pop'); // mini alarm
        cyberModule.integrityEngine.addViolation('social_eng_wrong_choice', 'call_step_' + callIdx, 'Wrong response: ' + o.t.substring(0, 80));
        const fb = document.createElement('div'); fb.className = 'msg sys'; fb.textContent = o.fb;
        msgs.appendChild(fb); msgs.scrollTop = msgs.scrollHeight;
        setTimeout(() => { fb.remove(); btn.classList.remove('wrong'); opts.querySelectorAll('.copt').forEach(b => b.disabled = false); }, 2500);
    }
}

// ── QUIZ ──
document.querySelectorAll('.qc').forEach(c => {
    c.addEventListener('click', () => {
        if (quizOk) return;
        const ok = c.dataset.ok === 'true', fb = document.getElementById('qfb');
        if (ok) { c.classList.add('ok'); playSfx('win'); fb.textContent = c.dataset.fb; fb.className = 'qfb show yes'; quizOk = true; upd(); }
        else {
            c.classList.add('no'); playSfx('pop'); fb.textContent = c.dataset.fb; fb.className = 'qfb show nah';
            cyberModule.integrityEngine.addViolation('quiz_wrong_answer', 'knowledge_check', 'Wrong: ' + c.textContent.substring(0, 80));
            setTimeout(() => { c.classList.remove('no'); fb.className = 'qfb'; }, 3000);
        }
    });
});

// ── TAB VISIBILITY PROTECTOR ──
let tabLeftCount = 0;
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
        tabLeftCount++;
        cyberModule.integrityEngine.addViolation('tab_backgrounded', SC[cur].id,
            `User left the training tab during "${SC[cur].label[lang]}" (occurrence #${tabLeftCount}).`);
    }
});

// ── COMPLETE ──
function onDone() {
    playSfx('win');
    cyberModule.completeModule();
    const v = cyberModule.integrityEngine.getVerdict();
    const vCount = cyberModule.integrityEngine.violations.length;
    const el = document.getElementById('d-verdict');
    const title = document.querySelector('#s-done h1');
    const desc = document.querySelector('#s-done p');

    el.textContent = v === 'clean' ? 'Clean' : vCount + ' violation' + (vCount !== 1 ? 's' : '');
    el.style.color = v === 'clean' ? 'var(--safe)' : 'var(--warn)';

    if (v === 'clean') {
        title.textContent = 'A Perfect Session';
        desc.textContent = 'Expert-level engagement detected. Your session record has been submitted as a high-integrity benchmark.';
    } else if (v === 'suspicious') {
        title.textContent = 'Session Flagged';
        desc.textContent = 'The system detected several integrity violations during this session. These have been noted in your compliance record.';
    }
}

// ── FEEDBACK ──
document.querySelectorAll('.star').forEach(s => {
    s.addEventListener('click', () => {
        stars = +s.dataset.v;
        document.querySelectorAll('.star').forEach(x => x.classList.toggle('lit', +x.dataset.v <= stars));
    });
});
document.getElementById('fb-btn').addEventListener('click', () => {
    cyberModule.submitFeedback({ module_id: 'passwords_mfa_biometrics_v1', rating: stars, comment: document.getElementById('fb-ta').value || null });
    const box = document.querySelector('.fb-box');
    box.innerHTML = `
        <div class="done-icon" style="margin: 0 auto 20px;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg></div>
        <h2 style="text-align:center; margin-bottom: 8px;">${lang === 'en' ? 'Thank You!' : 'شكراً لك!'}</h2>
        <p style="text-align:center; color: var(--muted);">${lang === 'en' ? 'Your feedback has been received.' : 'تم استلام تعليقاتك.'}</p>
    `;
});

// ── TOPBAR CONTROLS ──
function applyLang() {
    document.querySelectorAll('[data-' + lang + ']').forEach(el => {
        el.textContent = el.getAttribute('data-' + lang);
    });
    document.querySelectorAll('[data-' + lang + '-ph]').forEach(el => {
        el.placeholder = el.getAttribute('data-' + lang + '-ph');
    });
    // Special case for quiz/call scripted objects if needed
}

document.querySelectorAll('.lang-opt').forEach(o => {
    o.addEventListener('click', () => {
        lang = o.textContent.toLowerCase().includes('english') ? 'en' : 'ar';
        document.querySelectorAll('.lang-opt').forEach(x => x.classList.toggle('sel', x === o));
        document.body.dir = lang === 'ar' ? 'rtl' : 'ltr';
        applyLang();
        upd();
    });
});
document.getElementById('ctl-lang').addEventListener('click', e => {
    e.stopPropagation();
    document.getElementById('lang-dd').classList.toggle('open');
    document.getElementById('ctl-lang').classList.toggle('on');
});
document.addEventListener('click', () => { document.getElementById('lang-dd').classList.remove('open'); document.getElementById('ctl-lang').classList.remove('on'); });

let muted = false;
document.getElementById('ctl-audio').addEventListener('click', () => { muted = !muted; document.getElementById('ctl-audio').classList.toggle('on', muted); });

document.getElementById('ctl-fs').addEventListener('click', () => {
    if (!document.fullscreenElement) { document.documentElement.requestFullscreen(); document.getElementById('ctl-fs').classList.add('on'); }
    else { document.exitFullscreen(); document.getElementById('ctl-fs').classList.remove('on'); }
});
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.getElementById('ctl-fs').classList.remove('on'); });

// ── INIT ──
initScrollProtectors();
go(0);
