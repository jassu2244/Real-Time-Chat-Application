package com.jasmeet.realtimechatapp.listener;

import com.jasmeet.realtimechatapp.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import static org.mockito.Mockito.*;

class WebSocketListenerTest {
    @Test
    void presenceTracksDistinctTabs() {
        var users = mock(UserService.class);
        var listener = new WebSocketListener(users, mock(SimpMessagingTemplate.class));
        listener.update("Sam", "first", true);
        listener.update("Sam", "first", true);
        listener.update("Sam", "second", true);
        listener.update("Sam", "first", false);
        listener.update("Sam", "first", false);
        verify(users).setUserOnlineStatus("Sam", true);
        verify(users, never()).setUserOnlineStatus("Sam", false);
        listener.update("Sam", "second", false);
        listener.update("Sam", "second", false);
        verify(users).setUserOnlineStatus("Sam", false);
    }
}
