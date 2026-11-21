package com.skillchat.entity;

public enum MessageRole {
    USER("user"),
    MODEL("model");

    private final String geminiRole;

    MessageRole(String geminiRole) {
        this.geminiRole = geminiRole;
    }

    public String getGeminiRole() {
        return geminiRole;
    }
}