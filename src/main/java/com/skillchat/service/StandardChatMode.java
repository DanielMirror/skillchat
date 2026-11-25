package com.skillchat.service;

import com.skillchat.entity.ChatSession;
import com.skillchat.repository.IChatMessageRepository;
import org.springframework.stereotype.Component;

/**
 * Modo Estándar: conversación completa. Persiste mensajes en MySQL, envía el
 * historial previo a Gemini y aplica la Skill de la sesión (si existe).
 * Usa los valores por defecto de AbstractChatMode (shouldPersist() = true).
 */
@Component
public class StandardChatMode extends AbstractChatMode {

    public StandardChatMode(IAiService aiService, IChatMessageRepository messageRepository) {
        super(aiService, messageRepository);
    }

    @Override
    protected String prepareSystemInstruction(ChatSession session) {
        return resolveBaseSkillInstruction(session);
    }

    @Override
    protected String prepareUserPrompt(String rawUserMessage, ChatSession session) {
        return rawUserMessage;
    }
}
