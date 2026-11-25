package com.skillchat.controller;

import com.skillchat.dto.ChatMessageRequest;
import com.skillchat.dto.ChatMessageResponse;
import com.skillchat.dto.CreateSessionRequest;
import com.skillchat.dto.SessionResponse;
import com.skillchat.service.ChatSessionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sessions")
public class ChatSessionController {

    private static final String API_KEY_HEADER = "X-Gemini-Api-Key";

    private final ChatSessionService sessionService;

    public ChatSessionController(ChatSessionService sessionService) {
        this.sessionService = sessionService;
    }

    @GetMapping
    public List<SessionResponse> list() {
        return sessionService.findAll();
    }

    @GetMapping("/{id}")
    public SessionResponse get(@PathVariable Long id) {
        return sessionService.findById(id);
    }

    @PostMapping
    public ResponseEntity<SessionResponse> create(@Valid @RequestBody CreateSessionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(sessionService.create(request));
    }

    @GetMapping("/{id}/messages")
    public List<ChatMessageResponse> messages(@PathVariable Long id) {
        return sessionService.getMessages(id);
    }

    // required = false: si falta la clave, el servicio lanza InvalidRequestException (400 limpio)
    // en vez de un error genérico del framework.
    @PostMapping("/{id}/messages")
    public ChatMessageResponse sendMessage(@PathVariable Long id,
                                           @Valid @RequestBody ChatMessageRequest request,
                                           @RequestHeader(value = API_KEY_HEADER, required = false) String apiKey) {
        return sessionService.sendMessage(id, request, apiKey);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        sessionService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
