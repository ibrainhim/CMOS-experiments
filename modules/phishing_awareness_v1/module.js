/**
 * CMOS Module Implementation: Phishing Awareness
 */
(function () {
    const cyberModule = window.cyberModule;
    const ui = window.ui;

    // 1. Initial State
    cyberModule.configure({
        module_id: "phishing_awareness_v1",
        module_version: "1.0.0",
        endpoint_module: "http://localhost:3000/api/v1/collect",
        endpoint_feedback: "http://localhost:3000/api/v1/feedback",
        user_id: "user_khalil_789"
    });

    // 2. Define Progression Steps
    cyberModule.defineSteps(["intro_read", "video_watched", "module_done"]);

    // 3. Attach Protectors
    cyberModule.protectNextClick("#btn-intro", {
        step_id: "intro_read",
        content: "#intro-content",
        on_fail: (msg) => {
            const w = document.getElementById('warning-intro');
            if (w) {
                w.innerText = msg;
                w.style.opacity = 1;
                setTimeout(() => w.style.opacity = 0, 3000);
            }
        }
    });

    // 4. Manual Event Handlers
    document.getElementById('btn-intro').addEventListener('click', () => {
        cyberModule.progressStep("intro_read");
        ui.goTo("video-slide");
    });

    document.getElementById('video-mock').addEventListener('click', function () {
        this.innerHTML = "✓ <span style='color:#fff'>Expert Guidance Complete</span>";
        document.getElementById('btn-video').style.display = 'block';
        cyberModule.progressStep("video_watched");
    });

    document.getElementById('btn-video').addEventListener('click', () => {
        ui.goTo("summary");
    });

    document.getElementById('btn-finish').addEventListener('click', () => {
        cyberModule.progressStep("module_done");
        cyberModule.completeModule();
        alert("Compliance record sent to backend aggregator.");
    });
})();
