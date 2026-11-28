const chatModule = (() => {
    let currentMode = 'STANDARD'; // 'STANDARD' | 'STUDY' | 'EPHEMERAL'
    let ephemeralHistory = [];    // Estado en memoria exclusivo de Daniel

    const modeHandlers = {
        // === ZONA SEBASTIÁN (Modo Estándar persistente) ===
        STANDARD: async ({ message, sessionId, skillId }) => {
            if (sessionId === null || sessionId === undefined) {
                throw new Error('Selecciona o crea una sesión antes de enviar mensajes.');
            }
            const response = await apiClient.post(`/api/sessions/${sessionId}/messages`, {
                content: message
            });
            return response.content;
        },

        // === ZONA ELIO (Modo Estudio persistente) ===
        STUDY: async ({ message, sessionId, skillId }) => {
            if (sessionId === null || sessionId === undefined) {
                throw new Error('Selecciona o crea una sesión antes de enviar mensajes.');
            }
            // Mismo endpoint que STANDARD: ChatSessionService elige StudyChatMode por el modo de la sesión.
            const response = await apiClient.post(`/api/sessions/${sessionId}/messages`, {
                content: message
            });
            return response.content;
        },

        // === ZONA DANIEL (Modo Efímero en memoria, sin MySQL) ===
        EPHEMERAL: async ({ message, skillId }) => {
            ephemeralHistory.push({ role: 'USER', content: message });
            const response = await apiClient.post('/api/chat/ephemeral', {
                message,
                skillId
            });
            const reply = response.reply || response.content;
            ephemeralHistory.push({ role: 'MODEL', content: reply });
            return reply;
        }
    };

    function setMode(mode) {
        if (!modeHandlers[mode]) return;
        currentMode = mode;
        ChatUI.updateModeBadge(mode);

        if (mode === 'EPHEMERAL') {
            ephemeralHistory = [];
            clearMessages();
        }
    }

    function getMode() {
        return currentMode;
    }

    async function handleSendMessage({ message, sessionId = null, skillId = null }) {
        const cleanMessage = (message || '').trim();
        if (!cleanMessage) return;

        appendUserMessage(cleanMessage);
        ChatUI.showLoading();

        try {
            const handler = modeHandlers[currentMode];
            const aiReply = await handler({ message: cleanMessage, sessionId, skillId });
            ChatUI.appendModelMessage(aiReply, currentMode);
        } catch (error) {
            ChatUI.showError(error);
        } finally {
            ChatUI.hideLoading();
        }
    }

    function appendUserMessage(text) {
        const container = document.getElementById('chat-messages');
        if (!container) return;

        const div = document.createElement('div');
        div.className = 'message-bubble message-user';
        div.textContent = text;
        container.appendChild(div);
        container.scrollTop = container.scrollHeight;
    }

    function clearMessages() {
        const container = document.getElementById('chat-messages');
        if (container) container.innerHTML = '';
    }

    function renderHistory(messages = []) {
        clearMessages();
        messages.forEach(msg => {
            if (msg.role === 'USER') {
                appendUserMessage(msg.content);
            } else {
                ChatUI.appendModelMessage(msg.content, currentMode);
            }
        });
    }

    function initChatModule() {
        const form = document.getElementById("chat-form");
        const input = document.getElementById("chat-input");
        const modeSelect = document.getElementById("session-mode-select");

        form?.addEventListener("submit", (e) => {
            e.preventDefault();
            const message = (input ? input.value : "").trim();
            if (!message) return;

            const sessionId = AppState.currentSessionId;
            // currentSkillId se mantiene en app.js; fallback a la skill de la sesión activa.
            const skillId = AppState.currentSkillId ?? AppState.currentSession?.skillId ?? null;

            chatModule.handleSendMessage({ message, sessionId, skillId });

            if (input) input.value = "";
        });

        modeSelect?.addEventListener("change", (e) => {
            chatModule.setMode(e.target.value);
        });
    }

    return {
        setMode,
        getMode,
        handleSendMessage,
        appendUserMessage,
        clearMessages,
        renderHistory,
        initChatModule
    };
})();