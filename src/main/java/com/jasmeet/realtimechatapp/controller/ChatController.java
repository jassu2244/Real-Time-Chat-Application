package com.jasmeet.realtimechatapp.controller;

import com.jasmeet.realtimechatapp.model.ChatMessage;
import com.jasmeet.realtimechatapp.service.MessageService;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.MessageExceptionHandler;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.annotation.SendToUser;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.Map;

@Controller
@RequiredArgsConstructor
public class ChatController {
    private final MessageService messages;
    private final SimpMessagingTemplate broker;

    public record Draft(String content, String receiver, java.util.UUID clientId) {}

    private ChatMessage persist(Draft draft, Principal user, String receiver) {
        ChatMessage saved = messages.save(user.getName(), receiver, draft.content());
        if (draft.clientId() != null) saved.setClientId(draft.clientId().toString());
        return saved;
    }

    @MessageMapping("/chat.sendMessage")
    @SendTo("/topic/public")
    public ChatMessage sendMessage(Draft draft, Principal user) {
        return persist(draft, user, null);
    }

    @MessageMapping("/chat.sendPrivateMessage")
    public void sendPrivateMessage(Draft draft, Principal user) {
        if (draft.receiver() == null || draft.receiver().isBlank()) {
            throw new IllegalArgumentException("Choose a contact.");
        }
        ChatMessage saved = persist(draft, user, draft.receiver());
        broker.convertAndSendToUser(saved.getSender(), "/queue/private", saved);
        if (!saved.getSender().equals(saved.getReceiver())) {
            broker.convertAndSendToUser(saved.getReceiver(), "/queue/private", saved);
        }
    }

    @MessageExceptionHandler
    @SendToUser(value = "/queue/errors", broadcast = false)
    public Map<String, String> failed(Exception error) {
        return Map.of("message", error instanceof IllegalArgumentException
                ? error.getMessage() : "Could not confirm delivery. Check history before retrying.");
    }
}
