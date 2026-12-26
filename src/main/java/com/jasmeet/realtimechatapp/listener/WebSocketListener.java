package com.jasmeet.realtimechatapp.listener;

import com.jasmeet.realtimechatapp.miscellaneous.MessageType;
import com.jasmeet.realtimechatapp.model.ChatMessage;
import com.jasmeet.realtimechatapp.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class WebSocketListener {
    private final UserService users;
    private final SimpMessagingTemplate broker;
    private final Map<String, Set<String>> sessions = new HashMap<>();

    @EventListener
    public void connected(SessionConnectedEvent event) {
        if (event.getUser() != null) {
            update(event.getUser().getName(),
                    SimpMessageHeaderAccessor.getSessionId(event.getMessage().getHeaders()), true);
        }
    }

    @EventListener
    public void disconnected(SessionDisconnectEvent event) {
        if (event.getUser() != null) update(event.getUser().getName(), event.getSessionId(), false);
    }

    synchronized void update(String name, String id, boolean online) {
        Set<String> active = sessions.get(name);
        if (online) {
            if (active != null) {
                active.add(id);
                return;
            }
            users.setUserOnlineStatus(name, true);
            sessions.put(name, new HashSet<>(Set.of(id)));
        } else {
            if (active == null || !active.remove(id) || !active.isEmpty()) return;
            sessions.remove(name);
            users.setUserOnlineStatus(name, false);
        }
        ChatMessage event = new ChatMessage();
        event.setSender(name);
        event.setMessageType(online ? MessageType.JOIN : MessageType.LEAVE);
        broker.convertAndSend("/topic/public", event);
    }
}
