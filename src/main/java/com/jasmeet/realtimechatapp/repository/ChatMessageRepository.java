package com.jasmeet.realtimechatapp.repository;

import com.jasmeet.realtimechatapp.miscellaneous.MessageType;
import com.jasmeet.realtimechatapp.model.ChatMessage;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;

import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    interface UnreadCount {
        String getSender();
        long getTotal();
    }

    @Query("""
            select m.sender as sender, count(m) as total from ChatMessage m
            where m.receiver = :receiver and m.unread = true and m.messageType = 'PRIVATE_MESSAGE'
            group by m.sender
            """)
    List<UnreadCount> unreadCounts(String receiver);

    @Query("""
            select m.id from ChatMessage m where m.receiver = :receiver and m.sender = :sender
            and m.messageType = 'PRIVATE_MESSAGE' and m.id in :ids and m.unread = true
            """)
    List<Long> unreadIds(String receiver, String sender, List<Long> ids);

    @Modifying
    @Query("update ChatMessage m set m.unread = false where m.id in :ids and m.receiver = :receiver")
    void markRead(String receiver, List<Long> ids);

    List<ChatMessage> findByMessageTypeAndIdLessThan(MessageType type, long before, Pageable page);

    @Query("""
            select m from ChatMessage m where m.messageType = 'PRIVATE_MESSAGE' and m.id < :before
            and ((m.sender = :me and m.receiver = :peer) or (m.sender = :peer and m.receiver = :me))
            """)
    List<ChatMessage> conversation(String me, String peer, long before, Pageable page);
}
