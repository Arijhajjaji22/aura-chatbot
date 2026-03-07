package com.arij.spring_ai;

import jakarta.persistence.*;

import java.io.Serializable;
import java.time.LocalDateTime;

@Entity
public class MessageEntity implements Serializable {
     private static final long serialVersionUID = 1L;
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(columnDefinition = "TEXT")
    private String role;

    @Column(columnDefinition = "TEXT")
    private String content;

    private LocalDateTime timestamp;

    @Column(nullable = false)
    private String userId;

    private String conversationId;

    // ✅ NOUVEAU — stockage fichiers
    @Column(nullable = true)
    private String attachmentUrl;   // ex: /uploads/images/abc123.jpg

    @Column(nullable = true)
    private String attachmentType;  // "image" | "pdf" | null

    public MessageEntity() {}

    public MessageEntity(String role, String content, LocalDateTime timestamp,
                         String conversationId, String userId) {
        this.role = role;
        this.content = content;
        this.timestamp = timestamp;
        this.conversationId = conversationId;
        this.userId = userId;
    }

    public MessageEntity(String role, String content, LocalDateTime timestamp,
                         String conversationId, String userId,
                         String attachmentUrl, String attachmentType) {
        this.role = role;
        this.content = content;
        this.timestamp = timestamp;
        this.conversationId = conversationId;
        this.userId = userId;
        this.attachmentUrl = attachmentUrl;
        this.attachmentType = attachmentType;
    }

    // Getters & Setters
    public Long getId()                      { return id; }
    public String getRole()                  { return role; }
    public String getContent()               { return content; }
    public LocalDateTime getTimestamp()      { return timestamp; }
    public String getConversationId()        { return conversationId; }
    public void setConversationId(String c)  { this.conversationId = c; }
    public String getUserId()                { return userId; }
    public void setUserId(String u)          { this.userId = u; }
    public String getAttachmentUrl()         { return attachmentUrl; }
    public void setAttachmentUrl(String u)   { this.attachmentUrl = u; }
    public String getAttachmentType()        { return attachmentType; }
    public void setAttachmentType(String t)  { this.attachmentType = t; }
}