/**
 * CMOS Module Implementation: Password Security
 */
(function () {
    const cyberModule = window.cyberModule;
    const ui = window.ui;

    // 1. Initial State
    cyberModule.configure({
        module_id: "password_security_v1",
        module_version: "1.0.0",
        endpoint_module: "http://localhost:3000/api/v1/collect",
        endpoint_feedback: "http://localhost:3000/api/v1/feedback",
        user_id: "user_khalil_789"
    });

    // 2. Define Progression Steps
    cyberModule.defineSteps(["pass_read", "mfa_understand", "certified"]);

    // 3. Attach Protectors
    cyberModule.protectNextClick("#btn-intro", {
        step_id: "pass_read",
        content: "#intro-text",
        on_fail: (msg) => {
            const w = document.getElementById('warning');
            if (w) {
                w.innerText = msg;
                w.style.opacity = 1;
                setTimeout(() => w.style.opacity = 0, 3000);
            }
        }
    });

    // 4. Interaction Handlers
    document.getElementById('btn-intro').addEventListener('click', () => {
        cyberModule.progressStep("pass_read");
        ui.goToIndex(1);
    });

    const clickedNodes = new Set();
    document.querySelectorAll('.node').forEach(node => {
        node.addEventListener('click', () => {
            node.classList.add('selected');
            clickedNodes.add(node.id);
            if (clickedNodes.size === 3) {
                cyberModule.progressStep("mfa_understand");
            }
        });
    });

    document.getElementById('btn-mfa').addEventListener('click', () => {
        if (clickedNodes.size < 3) {
            alert("🔒 Access requirements: Explore all MFA methods first.");
            return;
        }
        ui.goToIndex(2);
    });

    document.getElementById('btn-finish').addEventListener('click', () => {
        cyberModule.progressStep("certified");
        cyberModule.completeModule();
        alert("Compliance record sealed.");
    });

    // Visual: Password meter
    document.getElementById('p-input').addEventListener('input', (e) => {
        const v = e.target.value;
        const fill = document.getElementById('indicator-fill');
        if (v.length < 4) { fill.style.width = '30%'; fill.style.background = '#ef4444'; }
        else if (v.length < 9) { fill.style.width = '65%'; fill.style.background = '#f59e0b'; }
        else { fill.style.width = '100%'; fill.style.background = '#10b981'; }
    });
})();
