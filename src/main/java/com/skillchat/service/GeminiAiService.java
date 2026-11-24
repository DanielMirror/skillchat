package com.skillchat.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.skillchat.entity.ChatMessage;
import com.skillchat.entity.MessageRole;
import com.skillchat.exception.ExternalServiceException;
import com.skillchat.exception.InvalidRequestException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.util.ArrayList;
import java.util.List;


@Service
public class GeminiAiService implements IAiService {

    private static final String GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

    private final RestClient restClient;
    private final String modelName;

    public GeminiAiService(
            RestClient.Builder restClientBuilder,
            @Value("${gemini.model:gemini-3.5-flash}") String modelName) {
        this.restClient = restClientBuilder
                .baseUrl(GEMINI_BASE_URL)
                .build();
        this.modelName = modelName;
    }

    @Override
    public String generateResponse(String systemInstruction, List<ChatMessage> history, String userPrompt, String apiKey) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new InvalidRequestException("La API Key de Gemini es obligatoria para procesar el mensaje.");
        }

        GeminiRequest requestBody = buildRequestPayload(systemInstruction, history, userPrompt);

        try {
            JsonNode responseNode = restClient.post()
                    .uri("/{model}:generateContent", modelName)
                    .header("x-goog-api-key", apiKey.trim())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestBody)
                    .retrieve()
                    .body(JsonNode.class);

            return extractTextFromResponse(responseNode);

        } catch (RestClientResponseException ex) {
            int statusCode = ex.getStatusCode().value();
            if (statusCode == 400 || statusCode == 401 || statusCode == 403) {
                throw new ExternalServiceException("La API Key de Gemini fue rechazada o es inválida (HTTP " + statusCode + ").", ex);
            }
            if (statusCode == 429) {
                throw new ExternalServiceException("Se excedió el límite de peticiones de la API de Gemini (HTTP 429).", ex);
            }
            throw new ExternalServiceException("Error en el servicio externo de Gemini (HTTP " + statusCode + ").", ex);

        } catch (ResourceAccessException ex) {
            throw new ExternalServiceException("No se pudo establecer conexión con los servidores de Google Gemini.", ex);

        } catch (ExternalServiceException ex) {
            throw ex;

        } catch (Exception ex) {
            throw new ExternalServiceException("Error inesperado al procesar la respuesta de Gemini.", ex);
        }
    }

    private GeminiRequest buildRequestPayload(String systemInstruction, List<ChatMessage> history, String userPrompt) {
        GeminiContent systemContent = (systemInstruction != null && !systemInstruction.isBlank())
                ? new GeminiContent(null, List.of(new GeminiPart(systemInstruction)))
                : null;

        List<GeminiContent> contents = new ArrayList<>();

        if (history != null) {
            for (ChatMessage msg : history) {
                String role = (msg.getRole() != null)
                        ? msg.getRole().getGeminiRole()
                        : MessageRole.USER.getGeminiRole();

                contents.add(new GeminiContent(role, List.of(new GeminiPart(msg.getContent()))));
            }
        }

        contents.add(new GeminiContent(
                MessageRole.USER.getGeminiRole(),
                List.of(new GeminiPart(userPrompt))
        ));

        return new GeminiRequest(systemContent, contents);
    }

    private record GeminiPart(String text) {}

    @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL)
    private record GeminiContent(String role, List<GeminiPart> parts) {}

    @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL)
    private record GeminiRequest(GeminiContent systemInstruction, List<GeminiContent> contents) {}

    private String extractTextFromResponse(JsonNode root) {
        if (root == null) {
            throw new ExternalServiceException("Gemini devolvió una respuesta vacía.");
        }

        JsonNode textNode = root.path("candidates")
                .path(0)
                .path("content")
                .path("parts")
                .path(0)
                .path("text");

        if (textNode.isMissingNode() || textNode.asText().isBlank()) {
            throw new ExternalServiceException("La respuesta de Gemini no contiene texto válido (posible bloqueo de seguridad).");
        }

        return textNode.asText();
    }
}