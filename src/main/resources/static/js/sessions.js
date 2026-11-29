// MODULO (Sebastian): Sesiones e Historial (/api/sessions) - Fase 2
// Contratos (ver documentacion 5.3):
//  - Usa AppUI.setViewMode('EMPTY' | 'DRAFT' | 'ACTIVE') (definida en app.js por Daniel).
//  - Expone sessionsModule.createSessionFromDraft({ firstMessage, modeType, skillId }) para chat.js.
//  - Lee/escribe AppState.currentSessionId, AppState.currentSession y AppState.sessions.

const SESSIONS_ENDPOINT = "/api/sessions";
const DRAFT_TITLE_MAX_WORDS = 6;
const DRAFT_TITLE_MAX_CHARS = 60;

const sessionsModule = (() => {
    let searchTerm = "";

    /* ---------- Utilidades ---------- */

    // Minusculas y sin acentos: "Algoritmía" coincide con "algoritmia".
    function normalize(text) {
        return (text || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();
    }

    function parseDate(value) {
        if (Array.isArray(value)) {
            const [y, mo, d, h = 0, mi = 0, s = 0] = value;
            return new Date(y, mo - 1, d, h, mi, s);
        }
        return new Date(value);
    }

    // "Hoy", "Ayer", "Hace X dias" o DD/MM/YYYY segun createdAt.
    function formatRelativeDate(value) {
        const date = parseDate(value);
        if (!value || isNaN(date)) return "";

        const startOf = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
        const days = Math.round((startOf(new Date()) - startOf(date)) / 86400000);

        if (days <= 0) return "Hoy";
        if (days === 1) return "Ayer";
        if (days < 7) return `Hace ${days} días`;

        const dd = String(date.getDate()).padStart(2, "0");
        const mm = String(date.getMonth() + 1).padStart(2, "0");
        return `${dd}/${mm}/${date.getFullYear()}`;
    }

    // Titulo automatico: primeras palabras del primer mensaje.
    function buildTitle(firstMessage) {
        const words = (firstMessage || "").trim().split(/\s+/).filter(Boolean);
        let title = words.slice(0, DRAFT_TITLE_MAX_WORDS).join(" ");
        if (title.length > DRAFT_TITLE_MAX_CHARS) {
            title = title.slice(0, DRAFT_TITLE_MAX_CHARS).trim();
        }
        if (words.length > DRAFT_TITLE_MAX_WORDS) title += "…";
        return title || "Nuevo chat";
    }

    /* ---------- Carga y render del historial ---------- */

    async function loadSessions() {
        try {
            AppState.sessions = await apiClient.get(SESSIONS_ENDPOINT);
            renderSessionsList();
        } catch (error) {
            ChatUI.showError(error);
        }
    }

    function renderSessionsList() {
        const list = document.getElementById("sessions-list") || document.getElementById("sidebar-sessions");
        if (!list) return;
        list.replaceChildren();

        const term = normalize(searchTerm);
        const visible = AppState.sessions.filter(s => normalize(s.title).includes(term));

        if (visible.length === 0) {
            const empty = document.createElement("li");
            empty.className = "empty-state";
            empty.textContent = term ? "Sin resultados" : "No hay sesiones activas";
            list.appendChild(empty);
            return;
        }

        visible.forEach(session => {
            const item = document.createElement("li");
            item.className = "session-item";
            if (session.id === AppState.currentSessionId) item.classList.add("active");

            const info = document.createElement("div");
            info.className = "session-item-info";

            const title = document.createElement("span");
            title.className = "session-item-title";
            title.textContent = session.title;

            const meta = document.createElement("small");
            meta.className = "session-item-meta";
            const date = formatRelativeDate(session.createdAt);
            meta.textContent = [session.modeType, date].filter(Boolean).join(" · ");

            info.append(title, meta);

            item.append(info);
            item.addEventListener("click", () => selectSession(session.id));
            list.appendChild(item);
        });
    }

    // AppUI.setViewMode no escribe el titulo ni el badge de Skill de una sesion activa: lo hace este modulo.
    function applySessionHeader(session) {
        const title = document.getElementById("current-session-title");
        const skill = document.getElementById("current-session-skill");
        if (title) title.textContent = session.title;
        if (skill) skill.textContent = "SKILL: " + (session.skillName || "Ninguna");
        document.getElementById("btn-delete-session")?.classList.remove("hidden");
    }

    /* ---------- Nuevo chat: estado borrador (creacion perezosa) ---------- */

    // "Nuevo Chat" NO inserta nada en MySQL: solo pasa a DRAFT.
    // La sesion se crea al enviar el primer mensaje (createSessionFromDraft).
    function startDraft() {
        AppState.currentSessionId = null;
        AppState.currentSession = null;
        chatModule.clearMessages();
        renderSessionsList(); // quita la clase "active" del sidebar
        AppUI.setViewMode("DRAFT");
    }

    // La llama chat.js al enviar el primer mensaje en modo STANDARD o STUDY.
    async function createSessionFromDraft({ firstMessage, modeType = "STANDARD", skillId = null }) {
        const body = {
            title: buildTitle(firstMessage),
            modeType,
            skillId: skillId ?? AppState.currentSkillId ?? null
        };
        const created = await apiClient.post(SESSIONS_ENDPOINT, body);

        AppState.currentSessionId = created.id;
        AppState.currentSession = created;
        applySessionHeader(created);
        await loadSessions();
        return created;
    }

    /* ---------- Seleccionar sesion y cargar historial ---------- */

    async function selectSession(id) {
        try {
            const session = AppState.sessions.find(s => s.id === id)
                || await apiClient.get(`${SESSIONS_ENDPOINT}/${id}`);
            const messages = await apiClient.get(`${SESSIONS_ENDPOINT}/${id}/messages`);

            AppState.currentSessionId = session.id;
            AppState.currentSession = session;

            applySessionHeader(session);
            chatModule.setMode(session.modeType);   // primero el modo...
            chatModule.renderHistory(messages);     // ...luego el historial de MySQL
            renderSessionsList();
            AppUI.setViewMode("ACTIVE");
        } catch (error) {
            ChatUI.showError(error);
        }
    }

    /* ---------- Eliminar sesion ---------- */

    async function deleteSession(session) {
        if (!confirm(`¿Eliminar "${session.title}" y todo su historial?`)) return;

        try {
            await apiClient.delete(`${SESSIONS_ENDPOINT}/${session.id}`);

            if (session.id === AppState.currentSessionId) {
                AppState.currentSessionId = null;
                AppState.currentSession = null;
                chatModule.clearMessages();
                AppUI.setViewMode("EMPTY"); // tambien oculta #btn-delete-session
            }
            await loadSessions();
        } catch (error) {
            ChatUI.showError(error);
        }
    }

    function deleteCurrentSession() {
        if (AppState.currentSession) deleteSession(AppState.currentSession);
    }

    /* ---------- Buscador ---------- */

    function onSearchInput(event) {
        searchTerm = event.target.value;
        renderSessionsList(); // filtra en memoria, sin peticiones HTTP
    }

    /* ---------- Inicializacion ---------- */

    function init() {
        loadSessions();
        document.getElementById("btn-new-chat")?.addEventListener("click", startDraft);
        document.getElementById("session-search-input")?.addEventListener("input", onSearchInput);
        document.getElementById("btn-delete-session")?.addEventListener("click", deleteCurrentSession);
    }

    return { init, loadSessions, selectSession, startDraft, createSessionFromDraft };
})();

// chat.js busca el modulo en window.sessionsModule (un "const" global no crea esa propiedad).
window.sessionsModule = sessionsModule;

// app.js llama a esta funcion al cargar la pagina.
function initSessionsModule() {
    sessionsModule.init();
}
