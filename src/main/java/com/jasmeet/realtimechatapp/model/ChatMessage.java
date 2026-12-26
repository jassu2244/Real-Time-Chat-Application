package com.jasmeet.realtimechatapp.model;

import com.jasmeet.realtimechatapp.miscellaneous.MessageType;
import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

@Entity
@Data
@Table(name = "chat_messages", indexes = {
        @jakarta.persistence.Index(name = "idx_chat_type_id", columnList = "messageType,id"),
        @Index(name = "idx_chat_inbox", columnList = "receiver,unread,sender"),
        @jakarta.persistence.Index(name = "idx_chat_pair_id", columnList = "sender,receiver,id")
})
public class ChatMessage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @jakarta.persistence.Transient
    private String clientId;

    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean unread;

    private String content;

    private String sender;

    private String receiver;

    private String color;

    @Column(nullable = false)
    private LocalDateTime timeStamp;

    @Enumerated(EnumType.STRING)
    private MessageType messageType;
}
