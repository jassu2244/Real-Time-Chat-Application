package com.jasmeet.realtimechatapp.service;

import com.jasmeet.realtimechatapp.miscellaneous.MessageType;
import com.jasmeet.realtimechatapp.model.ChatMessage;
import com.jasmeet.realtimechatapp.repository.ChatMessageRepository;
import com.jasmeet.realtimechatapp.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MessageService {
    private final ChatMessageRepository messages;
    private final UserRepository users;

    @Transactional
    public List<Long> acknowledge(String receiver, String sender, List<Long> ids) {
        if (sender == null || sender.isBlank() || ids == null || ids.isEmpty() || ids.size() > 100
                || ids.stream().anyMatch(id -> id == null || id <= 0)) {
            throw new IllegalArgumentException("Choose a sender and 1 to 100 message IDs.");
        }
        List<Long> matched = messages.unreadIds(receiver, sender, ids);
        if (!matched.isEmpty()) messages.markRead(receiver, matched);
        return matched;
    }

    public ChatMessage save(String sender, String receiver, String content) {
        if (content == null || content.isBlank() || content.length() > 255) {
            throw new IllegalArgumentException("Enter 1 to 255 characters.");
        }
        ChatMessage message = new ChatMessage();
        if (receiver != null) {
            message.setReceiver(users.findByUsername(receiver)
                    .orElseThrow(() -> new IllegalArgumentException("Contact unavailable.")).getUsername());
        }
        message.setMessageType(receiver == null ? MessageType.CHAT : MessageType.PRIVATE_MESSAGE);
        message.setUnread(receiver != null && !sender.equals(message.getReceiver()));
        message.setSender(sender);
        message.setContent(content.strip());
        message.setTimeStamp(LocalDateTime.now());
        return messages.save(message);
    }
}
