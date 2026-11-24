package com.skillchat.service;

import com.skillchat.entity.ChatMessage;
import java.util.List;

public interface IAiService {

    /**
     * Envía el contexto del sistema, el historial previo y el mensaje actual al proveedor de IA.
     *
     * @param systemInstruction Instrucción de rol/comportamiento (Skill + reglas del modo). Puede ser null.
     * @param history           Historial cronológico de mensajes previos (vacío en modo efímero).
     * @param userPrompt        Mensaje actual del usuario ya procesado por el modo activo.
     * @param apiKey            Clave dinámica de la API enviada por el cliente en la petición.
     * @return Texto de respuesta generado por el modelo.
     */
    String generateResponse(String systemInstruction, List<ChatMessage> history, String userPrompt, String apiKey);
}