// MODULO: Envio y renderizado de mensajes (/api/sessions/{id}/messages)

function initChatModule() {
    document.getElementById("chat-form")?.addEventListener("submit", handleSendMessage);
}

async function loadSessionMessages(sessionId) {
    // TODO: GET /api/sessions/{sessionId}/messages -> renderizar burbujas en #chat-messages
}

async function handleSendMessage(event) {
    event.preventDefault();
    // TODO: POST /api/sessions/{AppState.currentSessionId}/messages y mostrar respuesta de Gemini
}