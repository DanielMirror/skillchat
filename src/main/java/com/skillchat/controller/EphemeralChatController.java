package com.skillchat.controller;

import com.skillchat.dto.EphemeralChatRequest;
import com.skillchat.entity.ChatModeType;
import com.skillchat.entity.ChatSession;
import com.skillchat.entity.Skill;
import com.skillchat.exception.ResourceNotFoundException;
import com.skillchat.repository.ISkillRepository;
import com.skillchat.service.EphemeralChatMode;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Endpoint aislado del Modo Efímero.
 * POST /api/chat/ephemeral — sin persistencia en MySQL.
 */
@RestController
@RequestMapping("/api/chat")
public class EphemeralChatController {

    private final EphemeralChatMode ephemeralChatMode;
    private final ISkillRepository skillRepository;

    public EphemeralChatController(EphemeralChatMode ephemeralChatMode,
                                   ISkillRepository skillRepository) {
        this.ephemeralChatMode = ephemeralChatMode;
        this.skillRepository = skillRepository;
    }

    @PostMapping("/ephemeral")
    public ResponseEntity<Map<String, String>> ephemeral(
            @Valid @RequestBody EphemeralChatRequest request,
            @RequestHeader(value = "X-Gemini-Api-Key", required = false) String apiKey) {

        Skill skill = null;
        if (request.skillId() != null) {
            skill = skillRepository.findById(request.skillId())
                    .orElseThrow(() -> new ResourceNotFoundException("Skill", request.skillId()));
        }

        // Sesión transitoria en memoria: nunca se persiste en IChatSessionRepository.
        ChatSession session = new ChatSession();
        session.setTitle("Sesión efímera");
        session.setModeType(ChatModeType.EPHEMERAL);
        session.setSkill(skill);

        String reply = ephemeralChatMode.executeTurn(session, request.message(), apiKey);

        return ResponseEntity.ok(Map.of("reply", reply));
    }
}
