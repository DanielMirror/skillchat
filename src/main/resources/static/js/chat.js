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
        const modeSelect = document.getElementById("new-chat-mode-select");

        // Selector de modo del compositor. Solo tiene efecto mientras la vista
        // este en borrador (empty-state visible). Willfrank no toca este select.
        modeSelect?.addEventListener("change", (e) => {
            const emptyState = document.getElementById("chat-empty-state");
            if (emptyState && !emptyState.classList.contains("hidden")) {
                chatModule.setMode(e.target.value);
                ChatUI.updateModeBadge(e.target.value);
            }
        });

        form?.addEventListener("submit", async (e) => {
            e.preventDefault();
            const message = (input ? input.value : "").trim();
            if (!message) return;

            const skillId = AppState.currentSkillId ?? AppState.currentSession?.skillId ?? null;
            const mode = chatModule.getMode();

            // 1. Modo EFIMERAL: envio directo a /api/chat/ephemeral sin sesion persistente.
            if (mode === 'EPHEMERAL') {
                await chatModule.handleSendMessage({ message, sessionId: null, skillId });
                AppUI.setViewMode('ACTIVE');
                if (input) input.value = "";
                return;
            }

            // 2. Modos persistentes (STANDARD / STUDY) sin sesion activa:
            //    creacion perezosa de sesion a partir del primer mensaje.
            if (!AppState.currentSessionId) {
                const sessionsModule = window.sessionsModule;
                if (sessionsModule && typeof sessionsModule.createSessionFromDraft === 'function') {
                    try {
                        const created = await sessionsModule.createSessionFromDraft({
                            firstMessage: message,
                            modeType: mode,
                            skillId: AppState.currentSkillId ?? null
                        });
                        const newSessionId = created?.id ?? created?.sessionId ?? null;
                        if (newSessionId != null) {
                            AppState.currentSessionId = newSessionId;
                            AppUI.setViewMode('ACTIVE');
                            await chatModule.handleSendMessage({ message, sessionId: newSessionId, skillId });
                        } else {
                            ChatUI.showError({ message: 'No se pudo resolver el id de la sesion creada.' });
                        }
                    } catch (err) {
                        ChatUI.showError(err);
                    }
                } else {
                    // Sebastian aun no ha expuesto sessionsModule.createSessionFromDraft.
                    ChatUI.showError({
                        status: 503,
                        message: 'El modulo de sesiones aún no esta disponible. Intenta de nuevo en unos instantes.'
                    });
                }
                if (input) input.value = "";
                return;
            }

            // 3. Sesion ya activa: enviar normalmente al hilo persistente.
            await chatModule.handleSendMessage({ message, sessionId: AppState.currentSessionId, skillId });
            if (input) input.value = "";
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
