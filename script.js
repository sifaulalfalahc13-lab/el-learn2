// EL LEARN Main Script - Comprehensive Logic

class ELLearn {
    constructor() {
        this.progress = {};
        this.curriculum = {};
        this.currentQuiz = { current: 0, answers: {} };
        this.init();
    }

    async init() {
        initStorage();
        this.progress = Storage.get('progress') || DEFAULT_PROGRESS;
        let currData = Storage.get('curriculum') || {};
        this.curriculum = Object.keys(currData).length ? currData : await fetch('curriculum.json').then(r => r.json()).catch(() => ({}));
        // Auto-save curriculum changes to JSON if admin logged in
        if (this.progress.adminLogin) {
            Storage.set('curriculum', this.curriculum);
        }

        this.applyTheme();
        this.updateUI();
        this.bindEvents();
        this.showPage('dashboard');
    }

    applyTheme() {
        document.body.dataset.theme = this.progress.theme || 'light';
        document.getElementById('darkToggle').textContent = this.progress.theme === 'dark' ? '☀️' : '🌙';
    }

    updateUI() {
        this.updateProgressBar();
        this.updateLevelDisplay();
        this.updateStats();
    }

    updateProgressBar() {
        const levels = this.curriculum.levels || [];
        const totalStages = levels.reduce((sum, level) => sum + (level.stages?.length || 0), 0);
        const completed = this.progress.completedStages.length;
        const percent = totalStages ? (completed / totalStages) * 100 : 0;
        document.getElementById('progressFill').style.width = percent + '%';
        document.getElementById('progressText').textContent = `${completed}/${totalStages} stages selesai (${Math.round(percent)}%)`;
    }

    updateLevelDisplay() {
        const level = this.getCurrentLevel();
        document.getElementById('currentLevel').textContent = level ? `${level.name} - Stage ${this.getCurrentStageIndex()}` : 'Mulai dari SD Kelas 1';
    }

    updateStats() {
        document.getElementById('xp').textContent = this.progress.xp || 0;
        document.getElementById('badges').textContent = (this.progress.badges || []).length;
    }

    getCurrentLevel() {
        return (this.curriculum.levels || []).find(l => l.id === this.progress.currentLevel);
    }

    getCurrentStage() {
        const level = this.getCurrentLevel();
        return (level?.stages || []).find(s => s.id === this.progress.currentStage);
    }

    getCurrentStageIndex() {
        const level = this.getCurrentLevel();
        const stages = level?.stages || [];
        return stages.findIndex(s => s.id === this.progress.currentStage) + 1;
    }

    bindEvents() {
        // Theme toggle
        document.getElementById('darkToggle').onclick = () => this.toggleTheme();

        // Admin button
        document.getElementById('adminBtn').onclick = checkAdminAccess;

        // Navigation
        document.getElementById('startBtn').onclick = () => this.startLearning();
        document.getElementById('backLearn').onclick = () => this.showPage('dashboard');
        document.getElementById('quizReadyBtn').onclick = () => this.startQuiz();
        document.getElementById('backQuiz').onclick = () => this.showLearnPage();
        document.getElementById('submitQuiz').onclick = (e) => {
            e.preventDefault();
            this.submitQuiz();
        };

        // Quiz navigation
        document.getElementById('prevQuiz').onclick = () => this.prevQuestion();
        document.getElementById('nextQuiz').onclick = () => this.nextQuestion();

        // Results
        document.getElementById('repeatBtn').onclick = () => this.repeatMaterial();
        document.getElementById('nextStageBtn').onclick = () => this.nextStage();

        // Modal
        document.getElementById('modalConfirm').onclick = () => this.closeModal(true);
        document.getElementById('modalCancel').onclick = () => this.closeModal(false);
    }

    toggleTheme() {
        this.progress.theme = this.progress.theme === 'dark' ? 'light' : 'dark';
        Storage.set('progress', this.progress);
        this.applyTheme();
    }

    showPage(pageId) {
        // Page transition wrapper
        document.body.classList.add('page-transition');
        setTimeout(() => {
            document.querySelectorAll('.page').forEach(p => {
                p.classList.remove('active', 'fade-in');
                p.style.opacity = '0';
            });
            const targetPage = document.getElementById(pageId);
            targetPage.classList.add('active');
            targetPage.style.opacity = '1';
            targetPage.classList.add('fade-in');
            document.body.classList.remove('page-transition');
        }, 200);
    }


    async startLearning() {
        const stage = this.getCurrentStage();
        if (!stage) {
            this.showModal('Belum ada materi', 'Silakan tambah materi via admin panel.');
            return;
        }

        document.getElementById('learnTitle').innerHTML = stage.title;
        document.getElementById('learnContent').innerHTML = this.renderTheory(stage.theory);
        this.showPage('learn');
    }

    renderTheory(theory) {
        if (!theory) return '<p>Materi dalam pengembangan...</p>';
        return `${theory.content.replace(/\\n/g, '<br>')}<div class="examples">${theory.examples?.map(e => `<div class="example"><strong>Contoh:</strong> ${e.question}<br><strong>Jawaban:</strong> ${e.solution}</div>`).join('') || ''}</div>`;
    }

    showLearnPage() {
        this.startLearning();
    }

    startQuiz() {
        const stage = this.getCurrentStage();
        if (!stage?.questions?.length && !stage.questions) {
            this.showModal('Belum ada soal', 'Tambah soal via admin panel.');
            return;
        }
        this.currentQuiz = { current: 0, answers: {}, questions: stage.questions };
        this.renderQuizQuestion();
        this.showPage('quiz');
    }

    renderQuizQuestion() {
        const q = this.currentQuiz.questions[this.currentQuiz.current];
        const container = document.getElementById('quizQuestions');
        container.innerHTML = `
            <div class="quiz-question">
                <h3>${q.q}</h3>
                <div class="quiz-options">
                    ${q.options.map((opt, i) => `
                        <div class="option">
                            <input type="radio" id="opt${i}" name="answer" value="${i}">
                            <label for="opt${i}">${opt}</label>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
        document.getElementById('quizProgress').textContent = `${this.currentQuiz.current + 1}/${this.currentQuiz.questions.length}`;
        document.getElementById('quizTitle').textContent = this.getCurrentStage().title;
        
        // Navigation
        const prevBtn = document.getElementById('prevQuiz');
        const nextBtn = document.getElementById('nextQuiz');
        const submitBtn = document.getElementById('submitQuiz');
        prevBtn.style.display = this.currentQuiz.current === 0 ? 'none' : 'block';
        nextBtn.style.display = this.currentQuiz.current === this.currentQuiz.questions.length - 1 ? 'none' : 'block';
        submitBtn.style.display = this.currentQuiz.current === this.currentQuiz.questions.length - 1 ? 'block' : 'none';
    }

    prevQuestion() {
        this.currentQuiz.current = Math.max(0, this.currentQuiz.current - 1);
        this.renderQuizQuestion();
    }

    nextQuestion() {
        this.currentQuiz.current = Math.min(this.currentQuiz.questions.length - 1, this.currentQuiz.current + 1);
        this.renderQuizQuestion();
    }

    submitQuiz() {
        const selected = document.querySelector('input[name="answer"]:checked');
        if (!selected && this.currentQuiz.current !== this.currentQuiz.questions.length - 1) return;
        
        const answer = parseInt(selected?.value || -1);
        this.currentQuiz.answers[this.currentQuiz.current] = answer;
        
        if (this.currentQuiz.current === this.currentQuiz.questions.length - 1) {
            this.processQuizResults();
        } else {
            this.nextQuestion();
        }
    }

    processQuizResults() {
        let score = 0;
        const details = [];
        
        this.currentQuiz.questions.forEach((q, i) => {
            const userAns = this.currentQuiz.answers[i];
            const correct = q.correct;
            const correctOpt = q.options[correct];
            if (userAns === correct) score++;
            
            details.push({
                question: q.q,
                yourAnswer: userAns !== undefined ? q.options[userAns] : 'Tidak dijawab',
                correctAnswer: correctOpt,
                isCorrect: userAns === correct
            });
        });

        const percent = (score / this.currentQuiz.questions.length) * 100;
        const stageId = this.progress.currentStage;
        Storage.update('progress', p => {
            p.scores[stageId] = percent;
            p.xp += Math.round(percent * 10);
            if (percent >= 85) {
                p.completedStages.push(stageId);
            }
            return p;
        });

        this.showResults(percent, details);
    }

    showResults(percent, details) {
        document.getElementById('resultsTitle').textContent = this.getCurrentStage().title;
        const scoreEl = document.getElementById('resultsScore');
        scoreEl.textContent = `${Math.round(percent)}%`;
        scoreEl.className = percent >= 85 ? 'score-pass bounce-in' : 'score-fail shake';
        scoreEl.innerHTML += ` (${Math.round(percent / 10)}/10 benar)`;

        const detailsHtml = details.map(d => `
            <div class="result-item ${d.isCorrect ? 'correct pulse' : 'shake'}">
                <strong>${d.question}</strong><br>
                Jawabanmu: <span class="${d.isCorrect ? 'success-text' : 'error-text'}">${d.yourAnswer}</span>
            </div>
        `).join('');

        document.getElementById('resultsDetails').innerHTML = detailsHtml;
        document.getElementById('nextStageBtn').style.display = percent >= 85 ? 'block' : 'none';
        this.showPage('results');
        
        // Motivasi animation
        if (percent >= 85) {
            this.showConfetti();
            setTimeout(() => this.showMotivation(' Mantap! Lanjut stage berikutnya! 🎉'), 1000);
        } else {
            setTimeout(() => this.showMotivation(' Semangat ulang lagi ya! 💪'), 1000);
        }
    }


    showConfetti() {
        // Simple confetti animation
        for (let i = 0; i < 50; i++) {
            const confetti = document.createElement('div');
            confetti.style.cssText = `
                position: fixed; left: ${Math.random()*100}vw; top: -10px; 
                width: 10px; height: 10px; background: ${['#ff6b6b','#4ecdc4','#45b7d1','#f9ca24','#f0932b'][Math.floor(Math.random()*5)]};
                animation: confetti-fall 3s linear infinite; z-index: 10000;
            `;
            document.body.appendChild(confetti);
            setTimeout(() => confetti.remove(), 3000);
        }
    }

    showMotivation(message) {
        const modal = document.getElementById('modal');
        document.getElementById('modalTitle').textContent = 'Selamat!';
        document.getElementById('modalText').textContent = message;
        modal.classList.remove('hidden');
        modal.style.animation = 'bounceIn 0.5s';
        document.getElementById('modalConfirm').onclick = () => modal.classList.add('hidden');
    }


    repeatMaterial() {
        this.showLearnPage();
    }

    nextStage() {
        // Advance stage/level
        const level = this.getCurrentLevel();
        const stageIndex = this.getCurrentStageIndex();
        const nextStage = level.stages[stageIndex];
        if (nextStage) {
            this.progress.currentStage = nextStage.id;
        } else {
            // Next level
            this.progress.currentLevel = this.getNextLevelId();
            this.progress.currentStage = this.curriculum.levels.find(l => l.id === this.progress.currentLevel)?.stages[0]?.id || 'sd1-1';
        }
        Storage.set('progress', this.progress);
        this.updateUI();
        this.showPage('dashboard');
    }

    getNextLevelId() {
        const levels = ['sd1','sd2','sd3','sd4','sd5','sd6','smp7','smp8','smp9','sma10','sma11','sma12'];
        const currentIdx = levels.indexOf(this.progress.currentLevel);
        return levels[Math.min(currentIdx + 1, levels.length - 1)];
    }

    showModal(title, text, onConfirm) {
        document.getElementById('modalTitle').textContent = title;
        document.getElementById('modalText').textContent = text;
        document.getElementById('modal').classList.remove('hidden');
        document.getElementById('modalConfirm').onclick = () => {
            this.closeModal();
            if (onConfirm) onConfirm();
        };
    }

    closeModal(confirmed) {
        document.getElementById('modal').classList.add('hidden');
    }
}

// Admin Functions
function checkAdminAccess() {
    const pass = prompt('Password Admin:');
if (pass === 'Faul110906') { // Plaintext for Windows compatibility
        Storage.update('progress', p => ({...p, adminLogin: true}));
        window.location.href = 'admin.html';
    } else {
        alert('Password salah!');
    }
}

// Global prevent double click
let isProcessing = false;
document.addEventListener('click', (e) => {
    if (isProcessing) e.preventDefault();
});

// Init app
document.addEventListener('DOMContentLoaded', () => {
    window.app = new ELLearn();
});

// Prevent reload during quiz
window.addEventListener('beforeunload', (e) => {
    if (document.getElementById('quiz').classList.contains('active')) {
        e.preventDefault();
        e.returnValue = 'Ujian sedang berlangsung. Yakin ingin keluar?';
    }
});
