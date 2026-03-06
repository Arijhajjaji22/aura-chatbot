package com.arij.spring_ai;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.JsonNode;

@RestController
@RequestMapping("/gemini")
public class OpenRouterController {

    private final OpenRouterService service;
    private final MessageService messageService;
    private final ConversationService conversationService;
    private final FileStorageService fileStorageService;

    public OpenRouterController(OpenRouterService service, MessageService messageService,
            ConversationService conversationService, FileStorageService fileStorageService) {
        this.service = service;
        this.messageService = messageService;
        this.conversationService = conversationService;
        this.fileStorageService = fileStorageService;
    }

    @PostMapping("/auto")
    public String autoChat(
        @RequestBody String question,
        @RequestParam String conversationId,
          @RequestParam(defaultValue = "French") String lang, 
        @RequestHeader("Authorization") String authHeader
    ) {
        String userId = extractUserId(authHeader);
        return service.autoChat(question, conversationId, userId);
    }

    @GetMapping("/conversations")
    public List<ConversationEntity> getConversations(
        @RequestHeader("Authorization") String authHeader
    ) {
        String userId = extractUserId(authHeader);
        return conversationService.getUserConversations(userId);
    }

    @GetMapping("/messages/{conversationId}")
    public List<MessageEntity> getMessages(
        @PathVariable String conversationId,
        @RequestHeader("Authorization") String authHeader
    ) {
        String userId = extractUserId(authHeader);
        return messageService.getMessages(conversationId, userId);
    }

    @DeleteMapping("/conversations/{conversationId}")
    public ResponseEntity<Void> deleteConversation(
        @PathVariable String conversationId,
        @RequestHeader("Authorization") String authHeader
    ) {
        String userId = extractUserId(authHeader);
        conversationService.deleteConversation(conversationId, userId);
        messageService.deleteByConversationId(conversationId, userId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/chat")
    public String chat(
        @RequestBody String question,
        @RequestParam String conversationId,
        @RequestHeader("Authorization") String authHeader
    ) {
        String userId = extractUserId(authHeader);
        return service.chat(question, conversationId, userId);
    }

    @PostMapping("/rag/pdf")
    public String chatPdf(
        @RequestBody String question,
        @RequestParam String conversationId,
        @RequestHeader("Authorization") String authHeader
    ) {
        String userId = extractUserId(authHeader);
        return service.chatAvecPdf(question, conversationId, userId);
    }

    @PostMapping("/rag/api")
    public String chatApi(
        @RequestBody String question,
        @RequestParam String conversationId,
        @RequestHeader("Authorization") String authHeader
    ) {
        String userId = extractUserId(authHeader);
        return service.chatAvecApi(question, conversationId, userId);
    }

    @DeleteMapping("/messages/{conversationId}")
    public ResponseEntity<Void> deleteMessages(
        @PathVariable String conversationId,
        @RequestHeader("Authorization") String authHeader
    ) {
        String userId = extractUserId(authHeader);
        messageService.deleteByConversationId(conversationId, userId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/title")
    public String generateTitle(@RequestBody String message) {
        return service.generateTitle(message);
    }

    // ✅ FIX — uploadPdf sauvegarde maintenant le message en DB
    @PostMapping(value = "/upload-pdf", consumes = "multipart/form-data")
    public ResponseEntity<String> uploadPdf(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "question", required = false, defaultValue = "") String question,
            @RequestParam(value = "conversationId", required = false) String conversationId,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        try {
            // 1. Sauvegarde le fichier sur disque
            String pdfUrl = fileStorageService.saveFile(file, "pdf");
            System.out.println("📎 PDF URL : " + pdfUrl);

            // 2. Indexe dans VectorStore
            service.loadPdfFromUpload(file);

            // 3. ✅ NOUVEAU — sauvegarde le message user en DB avec attachmentUrl
            if (conversationId != null && !conversationId.isBlank() && authHeader != null) {
                String userId = extractUserId(authHeader);
                String content = question.trim(); // texte de la question (peut être vide)
                conversationService.getOrCreate(conversationId, userId, 
                    content.isEmpty() ? file.getOriginalFilename() : content);
                messageService.saveMessageWithAttachment(
                    "user",
                    content,           // ← texte brut sans HTML, Angular reconstruit l'affichage
                    conversationId,
                    userId,
                    pdfUrl,            // ← URL stockée en DB
                    "pdf"              // ← type stocké en DB
                );
            }

            return ResponseEntity.ok(pdfUrl);

        } catch (Exception e) {
            System.err.println("❌ uploadPdf error: " + e.getMessage());
            return ResponseEntity.status(500).body("Erreur : " + e.getMessage());
        }
    }

    // ✅ analyzeImage — déjà correct, sauvegarde bien en DB
    @PostMapping(value = "/analyze-image", consumes = "multipart/form-data")
    public ResponseEntity<String> analyzeImage(
            @RequestParam("file") MultipartFile file,
            @RequestParam("question") String question,
            @RequestParam("conversationId") String conversationId,
            @RequestHeader("Authorization") String authHeader) {
        try {
            String userId = extractUserId(authHeader);

            // 1. Sauvegarde le fichier
            String imageUrl = fileStorageService.saveFile(file, "image");

            // 2. Sauvegarde message user avec attachmentUrl en DB
            String userContent = question == null ? "" : question.trim();
            messageService.saveMessageWithAttachment(
                "user", userContent, conversationId, userId,
                imageUrl, "image"
            );

            // 3. Analyse IA
            String response = service.analyzeImageFromMessage(file, question, conversationId, userId);
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            System.err.println("❌ analyzeImage error: " + e.getMessage());
            return ResponseEntity.status(500).body("Erreur : " + e.getMessage());
        }
    }

    @GetMapping("/debug/path")
    public String debugPath() {
        String dir = System.getProperty("user.dir");
        java.io.File f = new java.io.File(dir + "/uploads/images");
        String[] files = f.list();
        return "workingDir=" + dir
            + " | uploadsExists=" + f.exists()
            + " | files=" + java.util.Arrays.toString(files);
    }

    private String extractUserId(String authHeader) {
        try {
            String token = authHeader.replace("Bearer ", "").trim();
            String[] parts = token.split("\\.");
            byte[] decodedBytes = java.util.Base64.getUrlDecoder().decode(parts[1]);
            String payload = new String(decodedBytes);
            ObjectMapper mapper = new ObjectMapper();
            JsonNode json = mapper.readTree(payload);
            return json.get("sub").asText();
        } catch (Exception e) {
            throw new RuntimeException("Invalid JWT token");
        }
    }
}