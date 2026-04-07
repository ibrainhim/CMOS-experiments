/**
 * CMOS Module Implementation: Social Engineering
 */
(function () {
    const cyberModule = window.cyberModule;
    const ui = window.ui;

    // 1. Initial State
    cyberModule.configure({
        module_id: "social_engineering_v1",
        module_version: "1.0.0",
        endpoint_module: "http://localhost:3000/api/v1/collect",
        endpoint_feedback: "http://localhost:3000/api/v1/feedback",
        user_id: "user_khalil_789"
    });

    // 2. Define Progression Steps
    cyberModule.defineSteps(["social_intro", "scam_detected", "module_final"]);

    // 3. Attach Protectors
    cyberModule.protectNextClick("#btn-intro", {
        step_id: "social_intro",
        content: "#intro-text",
        on_fail: () => {
            const g = document.getElementById('glitch');
            if (g) {
                g.style.opacity = 0.4;
                setTimeout(() => g.style.opacity = 0, 80);
                setTimeout(() => g.style.opacity = 0.2, 160);
                setTimeout(() => g.style.opacity = 0, 240);
            }
        }
    });

    // 4. Interaction Handlers
    document.getElementById('btn-intro').addEventListener('click', () => {
        cyberModule.progressStep("social_intro");
        ui.goToIndex(1);
    });

    document.getElementById('btn-click-risk').addEventListener('click', () => {
        alert("🚨 VIOLATION LOGGED: Malicious Link Clicked");
        cyberModule.integrityEngine.addViolation('scam_clicked', 'scam_detected', 'User clicked the simulated phishing URL in a live scan.');
    });

    document.getElementById('btn-deny').addEventListener('click', () => {
        cyberModule.progressStep("scam_detected");
        ui.goToIndex(2);
    });

    document.getElementById('btn-final').addEventListener('click', () => {
        cyberModule.progressStep("module_final");
        cyberModule.completeModule();
        alert("Threat intelligence record submitted.");
    });
})();
