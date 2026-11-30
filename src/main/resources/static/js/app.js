const API_BASE = "/api";

const AppState = {
    currentSessionId: null,
    currentSession: null,
    currentSkillId: null,
    sessions: [],
    skills: []
};

// Controlador de estados visuales (puente para Sebastian, Elio y Willfrank).
// Expuesto globalmente como window.AppUI para no depender del orden de carga de modulos.
window.AppUI = {
    setViewMode(mode) {
        const emptyState = document.getElementById("chat-empty-state");
        const messages = document.getElementById("chat-messages");
        const modeSelect = document.getElementById("new-chat-mode-select");
        const closeBtn = document.getElementById("btn-close-chat");
        const chatInput = document.getElementById("chat-input");
        const sendBtn = document.getElementById("btn-send-message");

        if (mode === "EMPTY" || mode === "DRAFT") {
            // Resetear header al salir de una sesion activa o entrar en borrador
            const titleEl = document.getElementById("current-session-title");
            const skillEl = document.getElementById("current-session-skill");
            const deleteBtn = document.getElementById("btn-delete-session");
            if (titleEl) titleEl.textContent = "Selecciona o crea una sesion";
            if (skillEl) skillEl.textContent = "SKILL: Ninguna";
            if (deleteBtn) deleteBtn.classList.add("hidden");
            // Reset explícito de la skill activa (nunca "" segun contrato del equipo)
            AppState.currentSkillId = null;
        }

        if (mode === "EMPTY") {
            emptyState?.classList.remove("hidden");
            messages?.classList.add("hidden");
            modeSelect?.classList.add("hidden");
            closeBtn?.classList.add("hidden");
            chatInput?.setAttribute("disabled", "true");
            sendBtn?.setAttribute("disabled", "true");
        } else if (mode === "DRAFT") {
            emptyState?.classList.remove("hidden");
            messages?.classList.add("hidden");
            modeSelect?.classList.remove("hidden");
            modeSelect.value = "STANDARD";
            if (typeof chatModule === "object" && chatModule && typeof chatModule.setMode === "function") {
                chatModule.setMode("STANDARD");
            }
            closeBtn?.classList.remove("hidden");
            chatInput?.removeAttribute("disabled");
            sendBtn?.removeAttribute("disabled");
        } else if (mode === "ACTIVE") {
            emptyState?.classList.add("hidden");
            messages?.classList.remove("hidden");
            modeSelect?.classList.add("hidden");
            closeBtn?.classList.remove("hidden");
            chatInput?.removeAttribute("disabled");
            sendBtn?.removeAttribute("disabled");
        }
    }
};

document.addEventListener("DOMContentLoaded", () => {
    // --- Sincronizacion de API Key con apiClient (input reubicado al pie del sidebar) ---
    const apiKeyInput = document.getElementById("api-key-input");
    if (apiKeyInput) {
        apiKeyInput.value = apiClient.getApiKey() || "";
        apiKeyInput.addEventListener("input", () => {
            apiClient.setApiKey(apiKeyInput.value);
        });
    }

    // --- Toggle colapsado de la barra lateral ---
    const sidebar = document.getElementById("app-sidebar");
    const btnToggleSidebar = document.getElementById("btn-toggle-sidebar");
    if (btnToggleSidebar && sidebar) {
        btnToggleSidebar.addEventListener("click", () => {
            sidebar.classList.toggle("sidebar-collapsed");
        });
    }

    // --- Boton "Nuevo chat" -> estado borrador ---
    const btnNewChat = document.getElementById("btn-new-chat");
    if (btnNewChat) {
        btnNewChat.addEventListener("click", () => {
            AppUI.setViewMode("DRAFT");
        });
    }

    // --- Boton cerrar conversacion activa ---
    const btnCloseChat = document.getElementById("btn-close-chat");
    if (btnCloseChat) {
        btnCloseChat.addEventListener("click", () => {
            AppState.currentSessionId = null;
            AppState.currentSession = null;
            document.getElementById("chat-messages")?.replaceChildren();
            document.querySelectorAll("#sidebar-sessions .session-item.active").forEach((item) => {
                item.classList.remove("active");
            });
            AppUI.setViewMode("EMPTY");
        });
    }

    // --- Al seleccionar una sesion del historial, mostrar el area de mensajes ---
    // sessions.js se encarga de activar la sesión y cargar el historial; aqui solo
    // nos aseguramos de que la vista pase a ACTIVE para que #chat-messages sea visible.
    // Se llama directamente sin esperar currentSessionId porque sessions.js lo setea
    // de forma asincrona y el primer click fallaba si se comprobaba antes de tiempo.
    const sidebarSessions = document.getElementById("sidebar-sessions");
    if (sidebarSessions) {
        sidebarSessions.addEventListener("click", (e) => {
            const item = e.target.closest(".session-item");
            if (!item) return;
            AppUI.setViewMode("ACTIVE");
        });
    }

    // --- Modales (comportamiento existente, sin cambios) ---
    document.getElementById("btn-open-new-session")?.addEventListener("click", () => {
        document.getElementById("modal-new-session").classList.remove("hidden");
    });

    document.getElementById("btn-open-skills-modal")?.addEventListener("click", () => {
        document.getElementById("modal-skills").classList.remove("hidden");
    });

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const modalId = btn.getAttribute("data-close-modal");
            document.getElementById(modalId)?.classList.add("hidden");
        });
    });

    // --- Inicializacion de modulos propios de cada integrante ---
    if (typeof initSkillsModule === "function") initSkillsModule();
    if (typeof initSessionsModule === "function") initSessionsModule();
    if (typeof chatModule === "object" && chatModule && typeof chatModule.initChatModule === "function") {
        chatModule.initChatModule();
    }

    // --- Estado inicial: pantalla de bienvenida, o ACTIVE si ya hay sesion ---
    if (AppState.currentSessionId) {
        AppUI.setViewMode("ACTIVE");
    } else {
        AppUI.setViewMode("EMPTY");
    }
});
