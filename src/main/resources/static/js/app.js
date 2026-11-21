const API_BASE = "/api";

const AppState = {
    currentSessionId: null,
    sessions: [],
    skills: []
};

// Control global de modales
document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("btn-open-new-session")?.addEventListener("click", () => {
        document.getElementById("modal-new-session").classList.remove("hidden");
    });

    document.getElementById("btn-open-skills-modal")?.addEventListener("click", () => {
        document.getElementById("modal-skills").classList.remove("hidden");
    });

    document.querySelectorAll("[data-close-modal]").forEach(btn => {
        btn.addEventListener("click", () => {
            const modalId = btn.getAttribute("data-close-modal");
            document.getElementById(modalId)?.classList.add("hidden");
        });
    });

    // Inicializacion de modulos
    if (typeof initSkillsModule === "function") initSkillsModule();
    if (typeof initSessionsModule === "function") initSessionsModule();
    if (typeof initChatModule === "function") initChatModule();
});