// MODULO (Elio): indicadores de carga, alertas de error y render del Modo Estudio.
// No depende de otros modulos. Expone el objeto global ChatUI para que chat.js
// (o el modulo de envio de mensajes) lo use.
//
// Uso esperado desde el envio de mensajes:
//   ChatUI.showLoading();
//   try { ...fetch...; ChatUI.appendModelMessage(texto, modo); }
//   catch (e) { ChatUI.showError(e); }
//   finally { ChatUI.hideLoading(); }

const ChatUI = (() => {
    const STUDY_BLOCKS = {
        "[EXPLICACION]": { css: "study-explanation", label: "Explicación" },
        "[PREGUNTA]":    { css: "study-question",    label: "Pregunta de comprobación" },
        "[EVALUACION]":  { css: "study-evaluation",  label: "Evaluación" }
    };

    function messagesContainer() {
        return document.getElementById("chat-messages");
    }

    function scrollToBottom() {
        const c = messagesContainer();
        if (c) c.scrollTop = c.scrollHeight;
    }

    // ---------- Carga ----------
    function showLoading() {
        if (document.getElementById("chat-loading")) return;
        const bubble = document.createElement("div");
        bubble.id = "chat-loading";
        bubble.className = "loading-bubble";
        bubble.innerHTML = "<span></span><span></span><span></span>";
        messagesContainer()?.appendChild(bubble);
        document.getElementById("btn-send-message")?.setAttribute("disabled", "true");
        scrollToBottom();
    }

    function hideLoading() {
        document.getElementById("chat-loading")?.remove();
        document.getElementById("btn-send-message")?.removeAttribute("disabled");
    }

    // ---------- Errores ----------
    function toastContainer() {
        let c = document.getElementById("toast-container");
        if (!c) {
            c = document.createElement("div");
            c.id = "toast-container";
            c.className = "toast-container";
            document.body.appendChild(c);
        }
        return c;
    }

    // Acepta un Error de JS o el JSON ErrorResponse del backend {status, error, message}.
    function showError(err, durationMs = 6000) {
        const info = describeError(err);
        const toast = document.createElement("div");
        toast.className = "toast" + (info.warning ? " toast-warning" : "");
        const title = document.createElement("strong");
        title.className = "toast-title";
        title.textContent = info.title;
        const text = document.createElement("span");
        text.textContent = info.message;     // textContent: evita inyectar HTML
        toast.append(title, text);
        toastContainer().appendChild(toast);
        setTimeout(() => toast.remove(), durationMs);
    }

    function describeError(err) {
        // Error de red (fetch falla antes de recibir respuesta)
        if (err instanceof TypeError) {
            return { title: "Sin conexión", message: "No se pudo conectar con el servidor. Revisa tu red.", warning: true };
        }
        const status = err?.status;
        const message = err?.message || "Ocurrió un error inesperado.";
        switch (status) {
            case 400: return { title: "Solicitud inválida", message, warning: true };
            case 404: return { title: "No encontrado", message, warning: true };
            case 502: return { title: "Error con la IA (API Key o Gemini)", message };
            default:  return { title: "Error", message };
        }
    }

    // ---------- Render de mensajes ----------
    function appendModelMessage(text, modeType) {
        const container = messagesContainer();
        if (!container) return;
        const el = modeType === "STUDY" ? buildStudyMessage(text) : buildPlainMessage(text);
        container.appendChild(el);
        scrollToBottom();
    }

    function buildPlainMessage(text) {
        const div = document.createElement("div");
        div.className = "message-bubble message-model";
        div.textContent = text;
        return div;
    }

    // Divide el texto por los marcadores [EXPLICACION] / [PREGUNTA] / [EVALUACION].
    function buildStudyMessage(text) {
        const wrapper = document.createElement("div");
        wrapper.className = "study-message";
        const regex = /\[(EXPLICACION|PREGUNTA|EVALUACION)\]/g;
        const parts = [];
        let lastIndex = 0, lastTag = null, m;
        while ((m = regex.exec(text)) !== null) {
            if (lastTag) parts.push({ tag: lastTag, body: text.slice(lastIndex, m.index) });
            lastTag = m[0];
            lastIndex = regex.lastIndex;
        }
        if (lastTag) parts.push({ tag: lastTag, body: text.slice(lastIndex) });
        if (parts.length === 0) return buildPlainMessage(text);

        parts.forEach(({ tag, body }) => {
            const cfg = STUDY_BLOCKS[tag];
            const block = document.createElement("div");
            block.className = "study-block " + cfg.css;
            const label = document.createElement("span");
            label.className = "study-block-label";
            label.textContent = cfg.label;
            const content = document.createElement("div");
            content.textContent = body.trim();
            block.append(label, content);
            wrapper.appendChild(block);
        });
        return wrapper;
    }

    // ---------- Badge de modo ----------
    function updateModeBadge(modeType) {
        const badge = document.getElementById("current-session-mode");
        if (!badge) return;
        badge.textContent = "MODO: " + (modeType || "-");
        badge.dataset.mode = modeType || "";
    }

    return { showLoading, hideLoading, showError, appendModelMessage, updateModeBadge };
})();
