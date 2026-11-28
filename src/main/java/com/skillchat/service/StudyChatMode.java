package com.skillchat.service;

import com.skillchat.entity.ChatSession;
import com.skillchat.repository.IChatMessageRepository;
import org.springframework.stereotype.Component;

/**
 * Modo Estudio: el asistente actua como tutor evaluador.
 * Explica paso a paso, formula una pregunta de comprobacion y evalua la respuesta del usuario.
 * Persiste en MySQL (shouldPersist() = true por defecto), asi que el avance queda guardado.
 *
 * El nombre del bean ("studyChatMode") es el que busca ChatSessionService.resolveMode(...).
 */
@Component
public class StudyChatMode extends AbstractChatMode {

    // Marcadores que el frontend (chatUI.js) usa para dar estilo a cada bloque.
    // Si se cambian aqui, hay que cambiarlos tambien en chatUI.js.
    public static final String TAG_EXPLANATION = "[EXPLICACION]";
    public static final String TAG_QUESTION = "[PREGUNTA]";
    public static final String TAG_EVALUATION = "[EVALUACION]";

    private static final String TUTOR_RULES = """
            Eres un tutor paciente y evaluador. Sigue SIEMPRE estas reglas:
            1. Explica los conceptos paso a paso, de lo simple a lo complejo.
            2. Despues de explicar, formula UNA pregunta de comprobacion al usuario.
            3. Cuando el usuario responda, evalua su respuesta: indica si es correcta,
               parcialmente correcta o incorrecta, y explica por que.
            4. No des la respuesta a tus propias preguntas antes de que el usuario responda.
            Estructura cada respuesta usando estos marcadores, cada uno al inicio de su propia linea:
            %s para la explicacion,
            %s para la pregunta de comprobacion,
            %s para la evaluacion de la respuesta anterior del usuario.
            Omite el marcador que no aplique en ese turno.
            """.formatted(TAG_EXPLANATION, TAG_QUESTION, TAG_EVALUATION);

    public StudyChatMode(IAiService aiService, IChatMessageRepository messageRepository) {
        super(aiService, messageRepository);
    }

    @Override
    protected String prepareSystemInstruction(ChatSession session) {
        // Combina la Skill de la sesion (si existe) con las reglas de tutoria.
        String skillInstruction = resolveBaseSkillInstruction(session);
        if (skillInstruction.isBlank()) {
            return TUTOR_RULES;
        }
        return skillInstruction + "\n\n" + TUTOR_RULES;
    }

    @Override
    protected String prepareUserPrompt(String rawUserMessage, ChatSession session) {
        return rawUserMessage;
    }

    @Override
    protected String postProcessResponse(String rawResponse, ChatSession session) {
        // Garantiza al menos un marcador para que el frontend pueda dar formato por bloques.
        if (rawResponse == null) {
            return "";
        }
        String text = rawResponse.trim();
        boolean hasTag = text.contains(TAG_EXPLANATION)
                || text.contains(TAG_QUESTION)
                || text.contains(TAG_EVALUATION);
        return hasTag ? text : TAG_EXPLANATION + "\n" + text;
    }

    // shouldPersist() no se sobrescribe: el Modo Estudio guarda el avance en MySQL.
}
