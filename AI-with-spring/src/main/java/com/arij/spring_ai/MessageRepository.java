package com.arij.spring_ai;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

// 1️⃣ Repository interface pour JPA
@Repository
public interface MessageRepository extends JpaRepository<MessageEntity, Long> {
    
    // Récupérer messages par conversation ET user
    List<MessageEntity> findByConversationIdAndUserIdOrderByTimestampAsc(String conversationId, String userId);
    
    // Récupérer toutes les conversations d'un user
    List<MessageEntity> findByUserIdOrderByTimestampAsc(String userId);
    
    // Supprimer conversation d'un user spécifique
    void deleteByConversationIdAndUserId(String conversationId, String userId);
    
    // Vérifier si une conversation appartient à un user
    boolean existsByConversationIdAndUserId(String conversationId, String userId);
}