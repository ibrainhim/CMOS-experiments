/**
 * CMOS UI Visibility & Navigation Logic (SDK-integrated)
 * Manages blocks marked with [data-cmos-block] across all training modules
 */
(function (window) {
    class CMOS_UI {
        constructor() {
            this.blocks = [];
            this.currentIndex = 0;

            // Wait for DOM to ensure all blocks are reachable
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.scan());
            } else {
                this.scan();
            }
        }

        scan() {
            this.blocks = Array.from(document.querySelectorAll('[data-cmos-block]'));
            if (this.blocks.length > 0) {
                this.init();
            }
        }

        init() {
            // Hide all but the first block
            this.blocks.forEach((block, index) => {
                block.style.display = index === 0 ? 'flex' : 'none';
                if (index === 0) block.classList.add('active');
            });
            this.updateProgressBar();
            console.log(`[CMOS UI] Initialized ${this.blocks.length} blocks.`);
        }

        next() {
            if (this.currentIndex < this.blocks.length - 1) {
                this.goToIndex(this.currentIndex + 1);
            }
        }

        back() {
            if (this.currentIndex > 0) {
                this.goToIndex(this.currentIndex - 1);
            }
        }

        goTo(id) {
            const index = this.blocks.findIndex(b => b.id === id);
            if (index !== -1) {
                this.goToIndex(index);
            }
        }

        goToIndex(index) {
            const currentBlock = this.blocks[this.currentIndex];
            const nextBlock = this.blocks[index];

            if (currentBlock) {
                currentBlock.style.display = 'none';
                currentBlock.classList.remove('active');
            }

            if (nextBlock) {
                nextBlock.style.display = 'flex';
                // Trigger reflow for CSS animations
                void nextBlock.offsetWidth;
                nextBlock.classList.add('active');
                this.currentIndex = index;
                this.updateProgressBar();
            }
        }

        updateProgressBar() {
            const bar = document.getElementById('cmos-progress-bar');
            if (bar && this.blocks.length > 1) {
                const percent = (this.currentIndex / (this.blocks.length - 1)) * 100;
                bar.style.width = `${percent}%`;
            }
        }
    }

    // Export to window
    window.ui = new CMOS_UI();
})(window);
