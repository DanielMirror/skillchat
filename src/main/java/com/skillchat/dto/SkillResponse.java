package com.skillchat.dto;

import com.skillchat.entity.Skill;
import java.time.LocalDateTime;

public record SkillResponse(
        Long id,
        String name,
        String systemInstruction,
        LocalDateTime createdAt
) {
    public static SkillResponse from(Skill skill) {
        return new SkillResponse(
                skill.getId(),
                skill.getName(),
                skill.getSystemInstruction(),
                skill.getCreatedAt()
        );
    }
}