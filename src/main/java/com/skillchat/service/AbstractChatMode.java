package com.skillchat.service;

import com.skillchat.entity.ChatMessage;
import com.skillchat.entity.ChatSession;
import com.skillchat.entity.MessageRole; // Si tu enum está dentro de ChatMessage, usa ChatMessage.Role
import com.skillchat.repository.IChatMessageRepository;

import java.util.Collections;
import java.util.List;

public abstract class AbstractChatMode {

    protected final IAiService aiService;
    protected final IChatMessageRepository messageRepository;

    protected AbstractChatMode(IAiService aiService, IChatMessageRepository messageRepository) {
        this.aiService = aiService;
        this.messageRepository = messageRepository;
    }

    /**
     * Template Method: orquesta el ciclo completo de un turno de conversación.
     * No debe ser sobrescrito por las subclases.
     */
    public final String executeTurn(ChatSession session, String rawUserMessage, String apiKey) {
        String systemInstruction = prepareSystemInstruction(session);
        String processedPrompt = prepareUserPrompt(rawUserMessage, session);

        List<ChatMessage> history = shouldPersist() && session.getId() != null
                ? messageRepository.findBySessionIdOrderByCreatedAtAsc(session.getId())
                : Collections.emptyList();

        if (shouldPersist()) {
            saveMessage(session, MessageRole.USER, rawUserMessage);
        }

        String rawAiResponse = aiService.generateResponse(systemInstruction, history, processedPrompt, apiKey);
        String finalResponse = postProcessResponse(rawAiResponse, session);

        if (shouldPersist()) {
            saveMessage(session, MessageRole.MODEL, finalResponse);
        }

        return finalResponse;
    }

    /**
     * Define la instrucción del sistema que guiará el comportamiento del modelo en este modo.
     */
    protected abstract String prepareSystemInstruction(ChatSession session);

    /**
     * Transforma o enriquece el mensaje del usuario antes de enviarlo al modelo.
     */
    protected abstract String prepareUserPrompt(String rawUserMessage, ChatSession session);

    /**
     * Hook sobrescribible: indica si la conversación debe persistirse en MySQL y cargar historial.
     * Por defecto es true (Modo Estándar y Modo Estudio). EphemeralChatMode lo sobrescribe a false.
     */
    protected boolean shouldPersist() {
        return true;
    }

    /**
     * Hook sobrescribible: permite formatear o añadir metadatos a la respuesta antes de guardarla y devolverla.
     */
    protected String postProcessResponse(String rawResponse, ChatSession session) {
        return rawResponse;
    }

    /**
     * Utilidad compartida para extraer de forma segura la instrucción de la Skill vinculada a la sesión.
     */
    protected String resolveBaseSkillInstruction(ChatSession session) {
        if (session != null && session.getSkill() != null && session.getSkill().getSystemInstruction() != null) {
            return session.getSkill().getSystemInstruction().trim();
        }
        return "";
    }

    private void saveMessage(ChatSession session, MessageRole role, String content) {
        ChatMessage message = new ChatMessage();
        message.setSession(session);
        message.setRole(role);
        message.setContent(content);
        messageRepository.save(message);
    }
}