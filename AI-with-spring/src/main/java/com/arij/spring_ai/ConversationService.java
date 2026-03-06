package com.arij.spring_ai;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class ConversationService {

    private final ConversationRepository conversationRepository;

    public ConversationService(ConversationRepository conversationRepository) {
        this.conversationRepository = conversationRepository;
    }

    public ConversationEntity getOrCreate(String conversationId, String userId, String firstMessage) {
        return conversationRepository.findById(conversationId)
            .orElseGet(() -> {
                String title = generateTitle(firstMessage);
                return conversationRepository.save(
                    new ConversationEntity(conversationId, userId, title)
                );
            });
    }

    public List<ConversationEntity> getUserConversations(String userId) {
        return conversationRepository.findByUserIdOrderByLastMessageAtDesc(userId);
    }

    public void updateLastMessage(String conversationId) {
        conversationRepository.findById(conversationId).ifPresent(conv -> {
            conv.setLastMessageAt(LocalDateTime.now());
            conversationRepository.save(conv);
        });
    }

    @Transactional
    public void deleteConversation(String conversationId, String userId) {
        if (!conversationRepository.existsByIdAndUserId(conversationId, userId)) {
            throw new RuntimeException("Conversation not found or access denied");
        }
        conversationRepository.deleteByIdAndUserId(conversationId, userId);
    }

    private String generateTitle(String message) {
        if (message == null || message.trim().isEmpty()) return "Nouvelle conversation";
        String[] words = message.trim().replaceAll("[?!.,;:]", "").split("\\s+");
        StringBuilder title = new StringBuilder();
        int count = 0;
        String[] stopWords = {"the","a","an","is","are","what","how","why","who","le","la","les","un","une","de","du","est","que","qui"};
        for (String word : words) {
            if (count >= 4) break;
            boolean isStop = false;
            for (String stop : stopWords) if (stop.equalsIgnoreCase(word)) { isStop = true; break; }
            if (!isStop && word.length() > 2) {
                if (title.length() > 0) title.append(" ");
                title.append(count == 0
                    ? Character.toUpperCase(word.charAt(0)) + word.substring(1).toLowerCase()
                    : word.toLowerCase());
                count++;
            }
        }
        return title.length() > 0 ? title.toString() : message.substring(0, Math.min(30, message.length()));
    }
}