// skills.js - Modulo de Skills (Fase 2)
// - CRUD de skills en el modal #modal-skills
// - Selector compacto de skill montado en #skill-selector-slot
//
// Contrato con el resto del equipo:
//   AppState.currentSkillId = id numerico de la skill, o null si no hay skill.
//   Nunca una cadena vacia.
//
// Solo usa ids del contrato del DOM. AppState se toca unicamente dentro de funciones.

const SKILLS_ENDPOINT = "/api/skills";
const SKILL_NAME_MAX_LENGTH = 100;

/* ---------- Comunicacion con el backend ---------- */

async function skillsRequest(path = "", options = {}) {
    const response = await fetch(`${SKILLS_ENDPOINT}${path}`, {
        headers: { "Content-Type": "application/json" },
        ...options
    });

    if (!response.ok) {
        let message = `Error ${response.status}`;
        try {
            const body = await response.json();
            if (body.message) message = body.message;
        } catch (e) {
            // la respuesta no trae JSON, se deja el mensaje por defecto
        }
        throw new Error(message);
    }

    return response.status === 204 ? null : response.json();
}

async function loadSkills() {
    try {
        AppState.skills = await skillsRequest();
        renderSkillsList();
        populateSkillSelect();
    } catch (error) {
        showSkillsFeedback(`No se pudieron cargar las skills: ${error.message}`, true);
    }
}

/* ---------- Mensajes de estado del modal ---------- */

function ensureSkillsFeedbackBox() {
    if (document.getElementById("skills-feedback")) return;
    const form = document.getElementById("form-skill");
    const box = document.createElement("p");
    box.id = "skills-feedback";
    box.className = "skills-feedback hidden";
    form.insertBefore(box, form.querySelector(".modal-actions"));
}

function showSkillsFeedback(message, isError = false) {
    const box = document.getElementById("skills-feedback");
    if (!box) return;
    box.textContent = message;
    box.className = `skills-feedback ${isError ? "error" : "success"}`;
}

function clearSkillsFeedback() {
    const box = document.getElementById("skills-feedback");
    if (!box) return;
    box.textContent = "";
    box.className = "skills-feedback hidden";
}

/* ---------- Lista del modal ---------- */

function renderSkillsList() {
    const list = document.getElementById("skills-list");
    const editingId = document.getElementById("skill-id-input").value;
    list.replaceChildren();

    if (AppState.skills.length === 0) {
        const empty = document.createElement("li");
        empty.className = "empty-state";
        empty.textContent = "Aun no hay skills. Crea la primera.";
        list.appendChild(empty);
        return;
    }

    AppState.skills.forEach(skill => {
        const item = document.createElement("li");
        item.className = "skill-item";
        if (String(skill.id) === editingId) item.classList.add("editing");

        const info = document.createElement("div");
        info.className = "skill-item-info";

        const name = document.createElement("strong");
        name.className = "skill-item-name";
        name.textContent = skill.name;

        const preview = document.createElement("p");
        preview.className = "skill-item-preview";
        preview.textContent = skill.systemInstruction;

        info.append(name, preview);

        const actions = document.createElement("div");
        actions.className = "skill-item-actions";

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "btn btn-secondary btn-sm";
        editBtn.textContent = "Editar";
        editBtn.addEventListener("click", () => startEditingSkill(skill));

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "btn btn-danger btn-sm";
        deleteBtn.textContent = "Borrar";
        deleteBtn.addEventListener("click", () => deleteSkill(skill));

        actions.append(editBtn, deleteBtn);
        item.append(info, actions);
        list.appendChild(item);
    });
}

/* ---------- Selector compacto (#skill-selector-slot) ---------- */

function mountSkillSelector() {
    const slot = document.getElementById("skill-selector-slot");
    if (!slot || document.getElementById("skill-select")) return;

    const wrapper = document.createElement("div");
    wrapper.className = "skill-selector";

    const select = document.createElement("select");
    select.id = "skill-select";
    select.className = "skill-select";
    select.setAttribute("aria-label", "Skill del asistente");
    select.addEventListener("change", handleSkillSelectChange);

    // type="button" es obligatorio: el slot esta dentro de #chat-form
    const manageBtn = document.createElement("button");
    manageBtn.type = "button";
    manageBtn.id = "btn-manage-skills";
    manageBtn.className = "btn btn-secondary skill-manage-btn";
    manageBtn.textContent = "\u2699";
    manageBtn.title = "Gestionar skills";
    manageBtn.setAttribute("aria-label", "Gestionar skills");
    manageBtn.addEventListener("click", openSkillsModal);

    wrapper.append(select, manageBtn);
    slot.appendChild(wrapper);
}

function handleSkillSelectChange(event) {
    const value = event.target.value;
    AppState.currentSkillId = value === "" ? null : Number(value);
}

function populateSkillSelect() {
    const select = document.getElementById("skill-select");
    if (!select) return;

    select.replaceChildren();

    const none = document.createElement("option");
    none.value = "";
    none.textContent = "Sin skill";
    select.appendChild(none);

    AppState.skills.forEach(skill => {
        const option = document.createElement("option");
        option.value = String(skill.id);
        option.textContent = skill.name;
        select.appendChild(option);
    });

    // si la skill elegida se borro, se vuelve a "sin skill"
    if (AppState.currentSkillId !== null
        && !AppState.skills.some(skill => skill.id === AppState.currentSkillId)) {
        AppState.currentSkillId = null;
    }

    refreshSkillSelector();
}

// Estado de la vista, deducido de los ids congelados del contrato:
//  DRAFT  -> #new-chat-mode-select visible
//  EMPTY  -> #chat-empty-state visible y sin borrador
//  ACTIVE -> cualquier otro caso (hay un chat abierto)
function getChatViewState() {
    const modeSelect = document.getElementById("new-chat-mode-select");
    const emptyState = document.getElementById("chat-empty-state");
    if (modeSelect && !modeSelect.classList.contains("hidden")) return "DRAFT";
    if (emptyState && !emptyState.classList.contains("hidden")) return "EMPTY";
    return "ACTIVE";
}

function refreshSkillSelector() {
    const select = document.getElementById("skill-select");
    if (!select) return;

    const view = getChatViewState();
    let skillId = null;
    if (view === "DRAFT") {
        skillId = AppState.currentSkillId;
    } else if (view === "ACTIVE") {
        skillId = AppState.currentSkillId ?? AppState.currentSession?.skillId ?? null;
    }

    const wanted = skillId === null || skillId === undefined ? "" : String(skillId);
    const exists = Array.from(select.options).some(option => option.value === wanted);
    select.value = exists ? wanted : "";
    select.disabled = view !== "DRAFT";
    select.title = view === "DRAFT"
        ? "Skill para este chat"
        : "La skill queda fija al crear el chat";
}

function watchChatViewState() {
    // Nuevo chat: la eleccion de skill empieza limpia
    document.getElementById("btn-new-chat")?.addEventListener("click", () => {
        AppState.currentSkillId = null;
        refreshSkillSelector();
    });

    // Chat guardado del historial: manda la skill de esa sesion, no la del borrador.
    // Con currentSkillId en null, chat.js usa AppState.currentSession.skillId.
    document.getElementById("sidebar-sessions")?.addEventListener("click", (event) => {
        if (event.target.closest(".session-item")) {
            AppState.currentSkillId = null;
        }
    }, true);

    // Reaccionar a los cambios de vista sin tocar app.js
    const observer = new MutationObserver(refreshSkillSelector);
    ["new-chat-mode-select", "chat-empty-state"].forEach(id => {
        const element = document.getElementById(id);
        if (element) observer.observe(element, { attributes: true, attributeFilter: ["class"] });
    });

    // La etiqueta SKILL: del encabezado cambia cuando se abre otra sesion
    const skillBadge = document.getElementById("current-session-skill");
    if (skillBadge) {
        observer.observe(skillBadge, { childList: true, characterData: true, subtree: true });
    }
}

function openSkillsModal() {
    document.getElementById("modal-skills")?.classList.remove("hidden");
    loadSkills();
}

/* ---------- Formulario del modal: crear, editar, borrar ---------- */

function startEditingSkill(skill) {
    document.getElementById("skill-id-input").value = skill.id;
    document.getElementById("skill-name-input").value = skill.name;
    document.getElementById("skill-instruction-input").value = skill.systemInstruction;
    document.getElementById("skill-form-title").textContent = "Editar Skill";
    clearSkillsFeedback();
    renderSkillsList();
}

function resetSkillForm() {
    // el orden importa: primero reset(), luego vaciar el id oculto
    document.getElementById("form-skill").reset();
    document.getElementById("skill-id-input").value = "";
    document.getElementById("skill-form-title").textContent = "Nueva Skill";
    clearSkillsFeedback();
    renderSkillsList();
}

async function handleSkillSubmit(event) {
    event.preventDefault();

    const id = document.getElementById("skill-id-input").value;
    const name = document.getElementById("skill-name-input").value.trim();
    const systemInstruction = document.getElementById("skill-instruction-input").value.trim();

    if (!name || !systemInstruction) {
        showSkillsFeedback("El nombre y la instruccion no pueden estar vacios.", true);
        return;
    }

    const submitBtn = event.target.querySelector('button[type="submit"]');
    submitBtn.disabled = true;

    try {
        const body = JSON.stringify({ name, systemInstruction });
        if (id) {
            await skillsRequest(`/${id}`, { method: "PUT", body });
        } else {
            await skillsRequest("", { method: "POST", body });
        }

        const message = id ? "Skill actualizada." : "Skill creada.";
        resetSkillForm();
        await loadSkills();
        showSkillsFeedback(message);
    } catch (error) {
        showSkillsFeedback(`No se pudo guardar: ${error.message}`, true);
    } finally {
        submitBtn.disabled = false;
    }
}

async function deleteSkill(skill) {
    if (!confirm(`Eliminar la skill "${skill.name}"?`)) return;

    try {
        await skillsRequest(`/${skill.id}`, { method: "DELETE" });

        if (document.getElementById("skill-id-input").value === String(skill.id)) {
            resetSkillForm();
        }
        await loadSkills();
        showSkillsFeedback("Skill eliminada.");
    } catch (error) {
        showSkillsFeedback(
            `No se pudo eliminar (${error.message}). Si hay sesiones que usan esta skill, no se puede borrar.`,
            true
        );
    }
}

/* ---------- Inicializacion (la llama app.js) ---------- */

function initSkillsModule() {
    ensureSkillsFeedbackBox();
    mountSkillSelector();
    watchChatViewState();

    document.getElementById("skill-name-input").maxLength = SKILL_NAME_MAX_LENGTH;
    document.getElementById("form-skill").addEventListener("submit", handleSkillSubmit);
    document.getElementById("btn-reset-skill-form").addEventListener("click", resetSkillForm);
    document.getElementById("btn-open-skills-modal")?.addEventListener("click", loadSkills);

    loadSkills();
}


