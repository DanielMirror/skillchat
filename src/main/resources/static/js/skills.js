// skills.js - Modulo de Gestion de Skills
// Depende de app.js (se carga antes): API_BASE y AppState.

const SKILLS_ENDPOINT = `${API_BASE}/skills`;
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

/* ---------- Mensajes de estado ---------- */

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

/* ---------- Renderizado ---------- */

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

// Llena el selector del modal "Nueva Sesion" (lo usa sessions.js)
function populateSkillSelect() {
    const select = document.getElementById("session-skill-select");
    if (!select) return;

    const previous = select.value;

    // se conserva solo la primera opcion: "Sin Skill"
    while (select.options.length > 1) select.remove(1);

    AppState.skills.forEach(skill => {
        const option = document.createElement("option");
        option.value = skill.id;
        option.textContent = skill.name;
        select.appendChild(option);
    });

    const stillExists = AppState.skills.some(skill => String(skill.id) === previous);
    select.value = stillExists ? previous : "";
}

/* ---------- Formulario: crear, editar, borrar ---------- */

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

function loadSkillsStylesheet() {
    if (document.querySelector('link[href="/skills.css"]')) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/skills.css";
    document.head.appendChild(link);
}

function initSkillsModule() {
    loadSkillsStylesheet();
    ensureSkillsFeedbackBox();

    document.getElementById("skill-name-input").maxLength = SKILL_NAME_MAX_LENGTH;
    document.getElementById("form-skill").addEventListener("submit", handleSkillSubmit);
    document.getElementById("btn-reset-skill-form").addEventListener("click", resetSkillForm);
    document.getElementById("btn-open-skills-modal")?.addEventListener("click", loadSkills);

    loadSkills();
}