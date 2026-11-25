package com.skillchat.service;

import com.skillchat.entity.ChatSession;
import com.skillchat.repository.IChatMessageRepository;
import org.springframework.stereotype.Service;

/**
 * Modo Efímero: conversación sin memoria ni persistencia en MySQL.
 * shouldPersist() retorna false, por lo que AbstractChatMode.executeTurn
 * nunca consulta ni guarda registros en IChatMessageRepository.
 */
@Service("ephemeralChatMode")
public class EphemeralChatMode extends AbstractChatMode {

    public EphemeralChatMode(IAiService aiService, IChatMessageRepository messageRepository) {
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

    @Override
    protected boolean shouldPersist() {
        return false;
    }
}
