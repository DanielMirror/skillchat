package com.skillchat.dto;

import com.skillchat.entity.ChatMessage;
import com.skillchat.entity.MessageRole;
import java.time.LocalDateTime;

public record ChatMessageResponse(
        MessageRole role,
        String content,
        LocalDateTime createdAt
) {
    public static ChatMessageResponse from(ChatMessage message) {
        return new ChatMessageResponse(message.getRole(), message.getContent(), message.getCreatedAt());
    }
}
