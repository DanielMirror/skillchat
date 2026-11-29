// MODULO (Elio): carga, errores, render de respuestas (Markdown seguro) y boton Copiar.
// Expone el objeto global ChatUI para que chat.js y sessions.js lo usen.
//
// Requiere (cargados en index.html ANTES de este archivo, via CDN):
//   - marked      -> marked.parse(...)
//   - DOMPurify   -> DOMPurify.sanitize(...)
// Si alguna de las dos no esta disponible, se muestra el texto plano (nunca HTML sin sanitizar).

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

    // ---------- Markdown seguro (marked + DOMPurify, sin regex caseras) ----------
    let purifyHookInstalled = false;

    function installPurifyHook() {
        if (purifyHookInstalled || !window.DOMPurify) return;
        // Los enlaces de las respuestas se abren en pestaña nueva y sin acceso a window.opener.
        DOMPurify.addHook("afterSanitizeAttributes", (node) => {
            if (node.tagName === "A") {
                node.setAttribute("target", "_blank");
                node.setAttribute("rel", "noopener noreferrer");
            }
        });
        purifyHookInstalled = true;
    }

    // Convierte Markdown a HTML sanitizado dentro de "target".
    function renderMarkdownInto(target, markdown) {
        if (window.marked && window.DOMPurify) {
            installPurifyHook();
            const html = marked.parse(markdown, { gfm: true, breaks: true });
            target.innerHTML = DOMPurify.sanitize(html);
        } else {
            target.textContent = markdown;   // respaldo seguro: texto plano
        }
    }

    // ---------- Boton Copiar ----------
    function buildCopyButton(container) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn-copy";
        btn.textContent = "Copiar";
        btn.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(container.dataset.rawText || "");
                btn.textContent = "Copiado ✓";
                btn.classList.add("copied");
            } catch (e) {
                btn.textContent = "No se pudo copiar";
            }
            setTimeout(() => {
                btn.textContent = "Copiar";
                btn.classList.remove("copied");
            }, 2000);
        });
        return btn;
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
        const bubble = document.createElement("div");
        bubble.className = "message-bubble message-model";
        bubble.dataset.rawText = text;          // Markdown original, para el boton Copiar

        const content = document.createElement("div");
        content.className = "message-content";
        renderMarkdownInto(content, text);

        bubble.append(content, buildCopyButton(bubble));
        return bubble;
    }

    // Primero se dividen los bloques [EXPLICACION] / [PREGUNTA] / [EVALUACION];
    // despues se parsea a Markdown el contenido interno de cada bloque.
    // (La division usa los marcadores del protocolo con StudyChatMode, no transforma Markdown.)
    function buildStudyMessage(text) {
        const parts = splitStudyBlocks(text);
        if (parts.length === 0) return buildPlainMessage(text);

        const wrapper = document.createElement("div");
        wrapper.className = "study-message";
        wrapper.dataset.rawText = text;

        parts.forEach(({ tag, body }) => {
            const cfg = STUDY_BLOCKS[tag];
            const block = document.createElement("div");
            block.className = "study-block " + cfg.css;

            const label = document.createElement("span");
            label.className = "study-block-label";
            label.textContent = cfg.label;

            const content = document.createElement("div");
            content.className = "message-content";
            renderMarkdownInto(content, body.trim());

            block.append(label, content);
            wrapper.appendChild(block);
        });

        wrapper.appendChild(buildCopyButton(wrapper));
        return wrapper;
    }

    function splitStudyBlocks(text) {
        const regex = /\[(EXPLICACION|PREGUNTA|EVALUACION)\]/g;
        const parts = [];
        let lastIndex = 0, lastTag = null, m;
        while ((m = regex.exec(text)) !== null) {
            if (lastTag) parts.push({ tag: lastTag, body: text.slice(lastIndex, m.index) });
            lastTag = m[0];
            lastIndex = regex.lastIndex;
        }
        if (lastTag) parts.push({ tag: lastTag, body: text.slice(lastIndex) });
        return parts;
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
