package com.skillchat.service;

import com.skillchat.dto.ChatMessageRequest;
import com.skillchat.dto.ChatMessageResponse;
import com.skillchat.dto.CreateSessionRequest;
import com.skillchat.dto.SessionResponse;
import com.skillchat.entity.ChatModeType;
import com.skillchat.entity.ChatSession;
import com.skillchat.entity.MessageRole;
import com.skillchat.entity.Skill;
import com.skillchat.exception.InvalidRequestException;
import com.skillchat.exception.ResourceNotFoundException;
import com.skillchat.repository.IChatMessageRepository;
import com.skillchat.repository.IChatSessionRepository;
import com.skillchat.repository.ISkillRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class ChatSessionService {

    private final IChatSessionRepository sessionRepository;
    private final IChatMessageRepository messageRepository;
    private final ISkillRepository skillRepository;

    // Spring inyecta todos los beans que extienden AbstractChatMode: nombre del bean -> instancia.
    private final Map<String, AbstractChatMode> chatModes;

    public ChatSessionService(IChatSessionRepository sessionRepository,
                              IChatMessageRepository messageRepository,
                              ISkillRepository skillRepository,
                              Map<String, AbstractChatMode> chatModes) {
        this.sessionRepository = sessionRepository;
        this.messageRepository = messageRepository;
        this.skillRepository = skillRepository;
        this.chatModes = chatModes;
    }

    @Transactional(readOnly = true)
    public List<SessionResponse> findAll() {
        return sessionRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(SessionResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public SessionResponse findById(Long id) {
        return SessionResponse.from(getSessionOrThrow(id));
    }

    @Transactional
    public SessionResponse create(CreateSessionRequest request) {
        if (request.title() == null || request.title().isBlank()) {
            throw new InvalidRequestException("El título de la sesión es obligatorio.");
        }
        if (request.modeType() == null) {
            throw new InvalidRequestException("El modo de chat es obligatorio.");
        }
        if (request.modeType() == ChatModeType.EPHEMERAL) {
            throw new InvalidRequestException("El modo EPHEMERAL no se guarda en MySQL; no se crea sesión en el servidor.");
        }

        Skill skill = null;
        if (request.skillId() != null) {
            skill = skillRepository.findById(request.skillId())
                    .orElseThrow(() -> new ResourceNotFoundException("Skill no encontrada con id: " + request.skillId()));
        }

        ChatSession session = new ChatSession(request.title().trim(), request.modeType(), skill);
        return SessionResponse.from(sessionRepository.save(session));
    }

    @Transactional(readOnly = true)
    public List<ChatMessageResponse> getMessages(Long sessionId) {
        getSessionOrThrow(sessionId); // lanza 404 si no existe
        return messageRepository.findBySessionIdOrderByCreatedAtAsc(sessionId).stream()
                .map(ChatMessageResponse::from)
                .toList();
    }

    /**
     * Procesa un turno de chat. @Transactional: si Gemini falla (API Key inválida, red, etc.)
     * se revierte también el mensaje del usuario y no quedan turnos huérfanos en MySQL.
     */
    @Transactional
    public ChatMessageResponse sendMessage(Long sessionId, ChatMessageRequest request, String apiKey) {
        ChatSession session = getSessionOrThrow(sessionId);
        AbstractChatMode mode = resolveMode(session.getModeType());
        String reply = mode.executeTurn(session, request.content(), apiKey);
        return new ChatMessageResponse(MessageRole.MODEL, reply, LocalDateTime.now());
    }

    @Transactional
    public void delete(Long id) {
        sessionRepository.delete(getSessionOrThrow(id)); // cascade borra sus mensajes
    }

    /** Polimorfismo: elige la subclase de AbstractChatMode según el modo de la sesión. */
    private AbstractChatMode resolveMode(ChatModeType type) {
        String beanName = switch (type) {
            case STANDARD -> "standardChatMode";
            case STUDY -> "studyChatMode";
            case EPHEMERAL -> "ephemeralChatMode";
        };
        AbstractChatMode mode = chatModes.get(beanName);
        if (mode == null) {
            throw new InvalidRequestException("El modo " + type + " aún no está disponible en el servidor.");
        }
        return mode;
    }

    private ChatSession getSessionOrThrow(Long id) {
        return sessionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sesión no encontrada con id: " + id));
    }
}
