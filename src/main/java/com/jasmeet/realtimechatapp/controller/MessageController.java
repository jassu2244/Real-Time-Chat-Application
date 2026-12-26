package com.jasmeet.realtimechatapp.controller;

import com.jasmeet.realtimechatapp.miscellaneous.MessageType;
import com.jasmeet.realtimechatapp.model.ChatMessage;
import com.jasmeet.realtimechatapp.repository.ChatMessageRepository;
import com.jasmeet.realtimechatapp.service.MessageService;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/messages")
@RequiredArgsConstructor
public class MessageController {
    private final ChatMessageRepository messages;

    private final MessageService service;
    private final SimpMessagingTemplate broker;

    public record ReadRequest(String sender, List<Long> ids) {}
    public record Receipt(String sender, String receiver, List<Long> ids) {}

    @GetMapping("/unread")
    public List<ChatMessageRepository.UnreadCount> unread(Principal user) {
        return messages.unreadCounts(user.getName());
    }

    @PostMapping("/private/read")
    public void read(Principal user, @RequestBody ReadRequest request) {
        String receiver = user.getName();
        var changed = service.acknowledge(receiver, request.sender(), request.ids());
        if (changed.isEmpty()) return;
        var receipt = new Receipt(request.sender(), receiver, changed);
        broker.convertAndSendToUser(receiver, "/queue/receipts", receipt);
        broker.convertAndSendToUser(request.sender(), "/queue/receipts", receipt);
    }

    private Pageable page(Integer limit) {
        if (limit == null) return Pageable.unpaged(Sort.by("timeStamp", "id"));
        if (limit < 1 || limit > 100) throw new IllegalArgumentException("Limit must be 1 to 100.");
        return PageRequest.of(0, limit, Sort.Direction.DESC, "id");
    }

    @GetMapping("/private")
    public List<ChatMessage> getPrivateMessages(Principal user, @RequestParam(required = false) String user1,
            @RequestParam String user2, @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Long before) {
        String me = user.getName();
        String peer = user2;
        if (user1 != null && !me.equals(user1)) {
            if (!me.equals(user2)) throw new IllegalArgumentException("Choose your own conversation.");
            peer = user1;
        }
        return messages.conversation(me, peer, before == null ? Long.MAX_VALUE : before, page(limit));
    }

    @GetMapping({"/public", "/recent"})
    public List<ChatMessage> getPublicMessages(jakarta.servlet.http.HttpServletRequest request,
            @RequestParam(required = false) Integer limit, @RequestParam(required = false) Long before) {
        if (limit == null && request.getRequestURI().endsWith("/recent")) limit = 50;
        return messages.findByMessageTypeAndIdLessThan(MessageType.CHAT,
                before == null ? Long.MAX_VALUE : before, page(limit));
    }
}
