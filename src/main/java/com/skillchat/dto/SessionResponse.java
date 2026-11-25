package com.skillchat.dto;

import com.skillchat.entity.ChatModeType;
import com.skillchat.entity.ChatSession;
import java.time.LocalDateTime;

public record SessionResponse(
        Long id,
        String title,
        ChatModeType modeType,
        Long skillId,
        String skillName,
        LocalDateTime createdAt
) {
    public static SessionResponse from(ChatSession session) {
        return new SessionResponse(
                session.getId(),
                session.getTitle(),
                session.getModeType(),
                session.getSkill() != null ? session.getSkill().getId() : null,
                session.getSkill() != null ? session.getSkill().getName() : null,
                session.getCreatedAt()
        );
    }
}
