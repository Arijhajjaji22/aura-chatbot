package com.arij.spring_ai;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MessageService {

    @Autowired
    private MessageRepository messageRepository;

    @CacheEvict(value = "messages", key = "#conversationId + '_' + #userId")
    public void saveMessage(String role, String content,
                            String conversationId, String userId) {
        messageRepository.save(new MessageEntity(
            role, content, LocalDateTime.now(), conversationId, userId
        ));
    }

    @CacheEvict(value = "messages", key = "#conversationId + '_' + #userId")
    public void saveMessageWithAttachment(String role, String content,
                                          String conversationId, String userId,
                                          String attachmentUrl, String attachmentType) {
        messageRepository.save(new MessageEntity(
            role, content, LocalDateTime.now(),
            conversationId, userId,
            attachmentUrl, attachmentType
        ));
    }

    @Cacheable(value = "messages", key = "#conversationId + '_' + #userId")
    public List<MessageEntity> getMessages(String conversationId, String userId) {
        System.out.println("📦 DB query messages: " + conversationId);
        return messageRepository.findByConversationIdAndUserIdOrderByTimestampAsc(
            conversationId, userId);
    }

    @Transactional
    @CacheEvict(value = "messages", key = "#conversationId + '_' + #userId")
    public void deleteByConversationId(String conversationId, String userId) {
        messageRepository.deleteByConversationIdAndUserId(conversationId, userId);
    }
}