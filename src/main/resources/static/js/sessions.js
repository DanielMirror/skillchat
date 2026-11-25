// MODULO (Sebastian): Gestion de Sesiones e Historial (/api/sessions)
// Usa apiClient (GET/POST/DELETE) y delega el render de mensajes en chatModule (chat.js).

const SESSIONS_ENDPOINT = "/api/sessions";

function initSessionsModule() {
    loadSessions();
    document.getElementById("form-new-session")?.addEventListener("submit", handleCreateSession);
    document.getElementById("btn-delete-session")?.addEventListener("click", handleDeleteCurrentSession);
}

/* ---------- Carga y render de la barra lateral ---------- */

async function loadSessions() {
    try {
        AppState.sessions = await apiClient.get(SESSIONS_ENDPOINT);
        renderSessionsList();
    } catch (error) {
        ChatUI.showError(error);
    }
}

function renderSessionsList() {
    const list = document.getElementById("sessions-list");
    if (!list) return;
    list.replaceChildren();

    if (AppState.sessions.length === 0) {
        const empty = document.createElement("li");
        empty.className = "empty-state";
        empty.textContent = "No hay sesiones activas";
        list.appendChild(empty);
        return;
    }

    AppState.sessions.forEach(session => {
        const item = document.createElement("li");
        item.className = "session-item";
        if (session.id === AppState.currentSessionId) item.classList.add("active");

        const title = document.createElement("span");
        title.className = "session-item-title";
        title.textContent = session.title;

        const meta = document.createElement("small");
        meta.className = "session-item-meta";
        meta.textContent = session.modeType + (session.skillName ? " · " + session.skillName : "");

        item.append(title, meta);
        item.addEventListener("click", () => selectSession(session.id));
        list.appendChild(item);
    });
}

/* ---------- Crear sesion ---------- */

async function handleCreateSession(event) {
    event.preventDefault();

    const title = document.getElementById("session-title-input").value.trim();
    const modeType = document.getElementById("session-mode-select").value;
    const skillValue = document.getElementById("session-skill-select").value;
    const skillId = skillValue ? Number(skillValue) : null;

    if (!title) {
        ChatUI.showError({ status: 400, message: "El título de la sesión es obligatorio." });
        return;
    }

    try {
        if (modeType === "EPHEMERAL") {
            // Modo efimero: no se guarda en MySQL, la sesion vive solo en el navegador.
            const skill = AppState.skills.find(s => s.id === skillId);
            activateSession({
                id: null,
                title,
                modeType,
                skillId,
                skillName: skill ? skill.name : null
            });
        } else {
            const created = await apiClient.post(SESSIONS_ENDPOINT, { title, modeType, skillId });
            await loadSessions();
            await selectSession(created.id);
        }
        document.getElementById("form-new-session").reset();
        document.getElementById("modal-new-session").classList.add("hidden");
    } catch (error) {
        ChatUI.showError(error);
    }
}

/* ---------- Seleccionar sesion y cargar historial ---------- */

async function selectSession(id) {
    try {
        const session = AppState.sessions.find(s => s.id === id) || await apiClient.get(`${SESSIONS_ENDPOINT}/${id}`);
        const messages = await apiClient.get(`${SESSIONS_ENDPOINT}/${id}/messages`);

        activateSession(session);       // primero el modo (limpia/ajusta la vista)...
        chatModule.renderHistory(messages); // ...luego el historial de MySQL
    } catch (error) {
        ChatUI.showError(error);
    }
}

// Deja la UI lista para chatear con la sesion indicada (persistente o efimera).
function activateSession(session) {
    AppState.currentSessionId = session.id;     // null en modo efimero
    AppState.currentSession = session;
    chatModule.setMode(session.modeType);
    if (session.modeType !== "EPHEMERAL") chatModule.clearMessages();

    document.getElementById("current-session-title").textContent = session.title;
    document.getElementById("current-session-skill").textContent =
        "SKILL: " + (session.skillName || "Ninguna");
    document.getElementById("btn-delete-session").classList.toggle("hidden", session.id === null);

    document.getElementById("chat-input").disabled = false;
    document.getElementById("btn-send-message").disabled = false;
    renderSessionsList();
}

/* ---------- Eliminar sesion ---------- */

async function handleDeleteCurrentSession() {
    const id = AppState.currentSessionId;
    if (id === null) return;
    if (!confirm("¿Eliminar esta sesión y todo su historial?")) return;

    try {
        await apiClient.delete(`${SESSIONS_ENDPOINT}/${id}`);
        resetChatView();
        await loadSessions();
    } catch (error) {
        ChatUI.showError(error);
    }
}

function resetChatView() {
    AppState.currentSessionId = null;
    AppState.currentSession = null;
    chatModule.clearMessages();
    ChatUI.updateModeBadge(null);

    document.getElementById("current-session-title").textContent = "Selecciona o crea una sesion";
    document.getElementById("current-session-skill").textContent = "SKILL: Ninguna";
    document.getElementById("btn-delete-session").classList.add("hidden");
    document.getElementById("chat-input").disabled = true;
    document.getElementById("btn-send-message").disabled = true;
}
