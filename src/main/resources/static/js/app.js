const API_BASE = "/api";

const AppState = {
    currentSessionId: null,
    currentSkillId: null,
    sessions: [],
    skills: []
};

// Control global de modales
document.addEventListener("DOMContentLoaded", () => {
    const apiKeyInput = document.getElementById("api-key-input");

    // Sincronizar API Key con apiClient al iniciar y en cada cambio de input
    if (apiKeyInput) {
        apiKeyInput.value = apiClient.getApiKey() || "";

        apiKeyInput.addEventListener("input", () => {
            apiClient.setApiKey(apiKeyInput.value);
        });
    }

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
    if (typeof chatModule === "object" && chatModule && typeof chatModule.initChatModule === "function") {
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", () => chatModule.initChatModule());
        } else {
            chatModule.initChatModule();
        }
    }
});