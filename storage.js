// LocalStorage Manager
const Storage = {
    get(key) {
        try {
            return JSON.parse(localStorage.getItem(`el_learn_${key}`)) || null;
        } catch {
            return null;
        }
    },

    set(key, value) {
        try {
            localStorage.setItem(`el_learn_${key}`, JSON.stringify(value));
            return true;
        } catch {
            return false;
        }
    },

    update(key, updater) {
        const current = this.get(key);
        const newValue = updater(current || {});
        return this.set(key, newValue);
    },

    clear() {
        Object.keys(localStorage).filter(k => k.startsWith('el_learn_')).forEach(k => localStorage.removeItem(k));
    }
};

// Default progress
const DEFAULT_PROGRESS = {
    currentLevel: 'sd1',
    currentStage: 'sd1-1',
    completedStages: [],
    scores: {},
    xp: 0,
    badges: [],
    theme: 'light',
    adminLogin: false
};

function initStorage() {
    if (!Storage.get('progress')) {
        Storage.set('progress', DEFAULT_PROGRESS);
    }
}
