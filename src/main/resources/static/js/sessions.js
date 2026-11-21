// MODULO: Gestion de Sesiones e Historial (/api/sessions)

function initSessionsModule() {
    loadSessions();
    document.getElementById("form-new-session")?.addEventListener("submit", handleCreateSession);
    document.getElementById("btn-delete-session")?.addEventListener("click", handleDeleteCurrentSession);
}

async function loadSessions() {
    // TODO: GET /api/sessions -> llenar AppState.sessions y #sessions-list
}

async function handleCreateSession(event) {
    event.preventDefault();
    // TODO: POST /api/sessions y activar la nueva sesion
}

async function handleDeleteCurrentSession() {
    // TODO: DELETE /api/sessions/{id} y limpiar pantalla
}