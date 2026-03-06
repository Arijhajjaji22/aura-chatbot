package com.arij.spring_ai;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MessageService {

    @Autowired
    private MessageRepository messageRepository;

    // ✅ Sauvegarde simple (texte)
    public void saveMessage(String role, String content,
                            String conversationId, String userId) {
        messageRepository.save(new MessageEntity(
            role, content, LocalDateTime.now(), conversationId, userId
        ));
    }

    // ✅ Sauvegarde avec fichier attaché
    public void saveMessageWithAttachment(String role, String content,
                                          String conversationId, String userId,
                                          String attachmentUrl, String attachmentType) {
        messageRepository.save(new MessageEntity(
            role, content, LocalDateTime.now(),
            conversationId, userId,
            attachmentUrl, attachmentType
        ));
    }

    public List<MessageEntity> getMessages(String conversationId, String userId) {
        return messageRepository.findByConversationIdAndUserIdOrderByTimestampAsc(
            conversationId, userId);
    }

    @Transactional
    public void deleteByConversationId(String conversationId, String userId) {
        messageRepository.deleteByConversationIdAndUserId(conversationId, userId);
    }
}