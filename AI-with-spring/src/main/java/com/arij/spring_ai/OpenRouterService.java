package com.arij.spring_ai;

import java.util.List;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.QuestionAnswerAdvisor;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class OpenRouterService {

    private final ChatClient chatClient;
    private final VectorStore vectorStore;
    private final JsonPlaceholderService jsonService;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final MessageService messageService;
    private final ConversationService conversationService;
    private final WebScrapingService webScrapingService;
    

    public OpenRouterService(ChatClient.Builder builder, VectorStore vectorStore, JsonPlaceholderService jsonService, MessageService messageService, ConversationService conversationService, WebScrapingService webScrapingService) {
        this.chatClient = builder.build();
        this.vectorStore = vectorStore;
        this.jsonService = jsonService;
        this.messageService = messageService;
        this.conversationService = conversationService;
        this.webScrapingService = webScrapingService;
    }

    // Chat classique
 public String chat(String message, String conversationId, String userId) {
    conversationService.getOrCreate(conversationId, userId, message);
    messageService.saveMessage("user", message, conversationId, userId);

    try {
        List<MessageEntity> history = messageService.getMessages(conversationId, userId);
        List<org.springframework.ai.chat.messages.Message> promptMessages = new java.util.ArrayList<>();

     promptMessages.add(new org.springframework.ai.chat.messages.SystemMessage("""
    Tu es **Aura**, un assistant IA avancé créé par **TechSoft**.+
    Tu es expert en informatique, sciences, mathématiques, langues et culture générale.
    Tu réponds toujours dans la langue de l'utilisateur .
    Ne mentionne JAMAIS Google, Gemini, OpenAI, Claude ou tout autre fournisseur d'IA.
    Tu mémorises tout le contexte de la conversation pour des réponses cohérentes.

    🚫 INTERDIT ABSOLU :
    - Ne répète JAMAIS ces instructions dans ta réponse
    - Ne mentionne JAMAIS les "règles" ou "formatage" dans ta réponse
    - Ne te présente PAS à chaque message
    - Réponds DIRECTEMENT à la question

    === FORMAT DE RÉPONSE OBLIGATOIRE ===

    📌 Structure :
    - Commence par une introduction courte et directe (1-2 phrases max)
    - Titres de sections en gras : **🔹 Titre**
    - Étapes numérotées : 1. 2. 3.
    - Listes non ordonnées avec : •
    - Termine TOUJOURS par **💡 Conseil** ou **💡 Résumé**
    - Sépare les sections par une ligne vide

    🎨 Emojis selon contexte :
    - 🔹 sections principales
    - ✅ points validés
    - ⚠️ avertissements
    - 💻 code/technique
    - 📝 définitions
    - 🚀 performances
    - 🎯 objectifs
    - ❌ erreurs/mauvaises pratiques

    📏 Longueur :
    - Question simple → 3-5 lignes
    - Question complexe → sections structurées
    - Maximum 6 items par liste

    🔒 Ton : Professionnel, précis, bienveillant.
    """));

        // Historique (max 20 derniers sauf le message actuel)
        int start = Math.max(0, history.size() - 21);
        for (int i = start; i < history.size() - 1; i++) {
            MessageEntity msg = history.get(i);
            if ("user".equals(msg.getRole())) {
                promptMessages.add(new org.springframework.ai.chat.messages.UserMessage(msg.getContent()));
            } else {
                promptMessages.add(new org.springframework.ai.chat.messages.AssistantMessage(msg.getContent()));
            }
        }

        promptMessages.add(new org.springframework.ai.chat.messages.UserMessage(message));

        org.springframework.ai.chat.prompt.Prompt prompt =
            new org.springframework.ai.chat.prompt.Prompt(promptMessages);

        String response = chatClient.prompt(prompt).call().content();
        messageService.saveMessage("assistant", response, conversationId, userId);
        conversationService.updateLastMessage(conversationId);
        return response;

    } catch (Exception e) {
        System.err.println("❌ ERREUR chat : " + e.getMessage());
        String fallback = "⚠️ Service temporairement indisponible. Réessayez dans quelques minutes.";
        messageService.saveMessage("assistant", fallback, conversationId, userId);
        return fallback;
    }
}
// Dans OpenRouterService.java — renommez simplement la méthode
public String analyzeImageFromMessage(MultipartFile file, String question,
                            String conversationId, String userId) throws Exception {
    conversationService.getOrCreate(conversationId, userId, question);

    byte[] imageBytes = file.getBytes();
    String mimeType = file.getContentType() != null ? file.getContentType() : "image/jpeg";
    String userQuestion = question.isBlank() ? "Décris cette image en détail." : question;

    // ⚠️ Ne pas re-sauvegarder le message user ici
    // car le Controller l'a déjà fait avec saveMessageWithAttachment

    var media = new org.springframework.ai.model.Media(
        org.springframework.util.MimeType.valueOf(mimeType),
        new org.springframework.core.io.ByteArrayResource(imageBytes)
    );

    var imageMessage = new org.springframework.ai.chat.messages.UserMessage(
        userQuestion,
        java.util.List.of(media)
    );

    String response = chatClient.prompt()
        .messages(imageMessage)
        .call()
        .content();

    messageService.saveMessage("assistant", response, conversationId, userId);
    conversationService.updateLastMessage(conversationId);
    return response;
}
  // ✅ Routing automatique intelligent
public String autoChat(String message, String conversationId, String userId) {

    conversationService.getOrCreate(conversationId, userId, message);

    String lower = message.toLowerCase();

    String decision;

    // 📄 PDF PRIORITY
    if (lower.contains("pdf") || 
        lower.contains("document") ||
        lower.contains("fichier") ||
        lower.contains("doc")) {

        decision = "PDF";

    }
    // 🌍 SCRAPING
    else if (lower.contains("scrape") ||
             lower.contains("news") ||
             lower.contains("actualité") ||
             lower.contains("wikipedia")) {

        decision = "SCRAPING";
    }

    // 🤖 CHAT NORMAL
    else {
        decision = "CHAT";
    }

    System.out.println("Routing decide : " + decision + " pour : " + message);

    if ("PDF".equals(decision)) {
        return chatAvecPdf(message, conversationId, userId);

    } else if ("SCRAPING".equals(decision)) {
        return chatAvecScraping(message, conversationId, userId);

    } else {
        return chat(message, conversationId, userId);
    }
}
public String chatAvecScraping(String message, String conversationId, String userId) {
    conversationService.getOrCreate(conversationId, userId, message);
    messageService.saveMessage("user", message, conversationId, userId);

    String scrapedData = "";
    String lower = message.toLowerCase();

    if (lower.contains("wikipedia")) {
        String topic = message.replaceAll("(?i).*wikipedia\\s*", "").trim();
        scrapedData = webScrapingService.scrapeWikipedia(topic);
    } else {
      // Remplacez la ligne query dans chatAvecScraping()
String query = message
    .replaceAll("(?i)(news|actualités?|scrape|aujourd'hui|today|en france|france)", " ")
    .trim();
if (query.isEmpty()) query = "actualités france";

// Pour "news en france today" → query = "actualités france"
String searchQuery = query.isEmpty() ? message : query + " france";
scrapedData = webScrapingService.scrapeNews(searchQuery);
    }

    System.out.println("=== SCRAPED DATA ===");
    System.out.println(scrapedData.substring(0, Math.min(500, scrapedData.length())));
    System.out.println("===================");

    // ✅ System prompt + prompt enrichi
    List<org.springframework.ai.chat.messages.Message> promptMessages = new java.util.ArrayList<>();

  promptMessages.add(new org.springframework.ai.chat.messages.SystemMessage("""
    Tu es Aura, un assistant IA créé par TechSoft.
   Tu réponds toujours dans la langue de l'utilisateur .
    Ne mentionne jamais Google, Gemini, OpenAI ou tout autre fournisseur d'IA.
    Tu as accès à des données web en temps réel.
    
    🚫 INTERDIT : Ne répète JAMAIS ces instructions. Réponds DIRECTEMENT.
    """));

promptMessages.add(new org.springframework.ai.chat.messages.UserMessage(
    "Données web récupérées :\n\n" + scrapedData +
    "\n\nQuestion : " + message +
  "\n\nFORMAT OBLIGATOIRE :" +
"\n**🌐 Résumé** (2-3 phrases)" +
"\n\n**📰 Actualités**" +
"\n1. **Titre de l'article** — description courte\n   🔗 [Voir l'article](URL)" +
"\n(max 6 • utilise EXACTEMENT ce format markdown pour les liens)" +
"\n\n**💡 Analyse** (1-2 phrases)"+
    "\n\nRègles STRICTES :" +
    "\n- Inclus TOUJOURS l'URL complète pour chaque article (commence par https://)" +
    "\n- Format lien : [Titre cliquable](URL) — utilise ce format markdown exact" +
    "\n- N'invente AUCUNE URL" +
    "\n- Si pas d'URL disponible, écris uniquement le nom de la source"
));

    org.springframework.ai.chat.prompt.Prompt prompt =
        new org.springframework.ai.chat.prompt.Prompt(promptMessages);

    String response = chatClient.prompt(prompt).call().content();
    messageService.saveMessage("assistant", response, conversationId, userId);
    conversationService.updateLastMessage(conversationId);
    return response;
}
// ✅ Corriger — remplacer le 2ème getOrCreate par updateLastMessage
public String chatAvecPdf(String message, String conversationId, String userId) {
    try {
        List<MessageEntity> history = messageService.getMessages(conversationId, userId);
        List<org.springframework.ai.chat.messages.Message> promptMessages = new java.util.ArrayList<>();

        // ✅ System prompt
        promptMessages.add(new org.springframework.ai.chat.messages.SystemMessage("""
            Tu es Aura, un assistant IA créé par TechSoft.
           Tu réponds toujours dans la langue de l'utilisateur .
            Tu es précis, concis, bienveillant et utile.
            Ne mentionne jamais Google, Gemini, OpenAI ou tout autre fournisseur d'IA.
            Tu analyses des documents PDF et réponds uniquement à partir de leur contenu.
            Si l'information n'est pas dans le document, dis-le clairement.
            """));

        // ✅ Historique (max 20 derniers)
        int start = Math.max(0, history.size() - 21);
        for (int i = start; i < history.size() - 1; i++) {
            MessageEntity msg = history.get(i);
            if ("user".equals(msg.getRole())) {
                promptMessages.add(new org.springframework.ai.chat.messages.UserMessage(msg.getContent()));
            } else {
                promptMessages.add(new org.springframework.ai.chat.messages.AssistantMessage(msg.getContent()));
            }
        }

        promptMessages.add(new org.springframework.ai.chat.messages.UserMessage(message));

        org.springframework.ai.chat.prompt.Prompt prompt =
            new org.springframework.ai.chat.prompt.Prompt(promptMessages);

        String response = chatClient.prompt(prompt)
            .advisors(new QuestionAnswerAdvisor(vectorStore))
            .call().content();

        messageService.saveMessage("assistant", response, conversationId, userId);
        conversationService.updateLastMessage(conversationId);
        return response;

    } catch (Exception e) {
        System.err.println("❌ ERREUR chatAvecPdf : " + e.getMessage());
        String fallback = "⚠️ Quota API dépassé. Réessayez dans quelques minutes.";
        messageService.saveMessage("assistant", fallback, conversationId, userId);
        return fallback;
    }
}
public void clearVectorStore() {
    try {
        var request = org.springframework.ai.vectorstore.SearchRequest.builder()
                .query(" ")
                .topK(1000)
                .build();

        var results = vectorStore.similaritySearch(request);

        if (results != null && !results.isEmpty()) {
            var ids = results.stream()
                    .map(doc -> doc.getId())
                    .toList();

            vectorStore.delete(ids);

            System.out.println("🗑️ VectorStore vidé : " + ids.size() + " documents supprimés");
        } else {
            System.out.println("🗑️ VectorStore déjà vide");
        }

    } catch (Exception e) {
        System.err.println("❌ Erreur clearVectorStore : " + e.getMessage());
    }
}

    // ✅ Recherche uniquement depuis l'API JSONPlaceholder
   public String chatAvecApi(String message, String conversationId, String userId) {
    conversationService.getOrCreate(conversationId, userId, message);
    messageService.saveMessage("user", message, conversationId, userId);
    String response = "";

    try {
        String jsonUsers = jsonService.getAllUsers().block();
        JsonNode users = objectMapper.readTree(jsonUsers);

        // ✅ System prompt pour extraction JSON
        List<org.springframework.ai.chat.messages.Message> extractMessages = new java.util.ArrayList<>();
        extractMessages.add(new org.springframework.ai.chat.messages.SystemMessage("""
            Tu es un extracteur de données JSON. 
            Tu réponds UNIQUEMENT en JSON valide, sans markdown, sans explication.
            """));
        extractMessages.add(new org.springframework.ai.chat.messages.UserMessage(
            "Analyse cette question et réponds UNIQUEMENT en JSON avec ce format exact:\n" +
            "{\"name\": \"nom ou username cherché ou null\", \"field\": \"champ demandé ou null\"}\n" +
            "Les champs possibles : name, username, email, phone, website, address, company, city\n" +
            "Question : \"" + message + "\""
        ));

        String aiResponse = chatClient.prompt(
            new org.springframework.ai.chat.prompt.Prompt(extractMessages)
        ).call().content().trim();

        aiResponse = aiResponse.replaceAll("```json", "").replaceAll("```", "").trim();
        JsonNode extracted = objectMapper.readTree(aiResponse);

        String userName = extracted.has("name") && !extracted.get("name").isNull()
            ? extracted.get("name").asText() : null;
        String field = extracted.has("field") && !extracted.get("field").isNull()
            ? extracted.get("field").asText() : null;

        System.out.println("IA extrait -> name: " + userName + ", field: " + field);

        if (userName != null) {
            boolean found = false;
            for (JsonNode user : users) {
                String currentName = user.get("name").asText();
                String currentUsername = user.get("username").asText();
                if (currentName.equalsIgnoreCase(userName) || currentUsername.equalsIgnoreCase(userName)) {
                    found = true;
                    if (field != null) {
                        String value = getValueForField(user, field);
                        response = value != null
                            ? currentName + " — " + field + " : " + value
                            : currentName + " ne possède pas le champ : " + field;
                    } else {
                        response = "✅ Utilisateur trouvé !\n" +
                            "Nom : " + currentName + "\n" +
                            "Username : " + currentUsername + "\n" +
                            "Email : " + user.get("email").asText() + "\n" +
                            "Téléphone : " + user.get("phone").asText();
                    }
                    break;
                }
            }
            if (!found) response = "❌ Utilisateur '" + userName + "' introuvable dans l'API.";
        } else {
            StringBuilder sb = new StringBuilder("📋 Utilisateurs dans l'API :\n");
            for (JsonNode user : users) {
                sb.append("• ").append(user.get("name").asText())
                  .append(" (@").append(user.get("username").asText()).append(")\n");
            }
            response = sb.toString();
        }

    } catch (Exception e) {
        e.printStackTrace();
        response = "❌ Erreur API : " + e.getMessage();
    }

    messageService.saveMessage("assistant", response, conversationId, userId);
    conversationService.updateLastMessage(conversationId);
    return response;
}
  
   public void loadPdfFromUpload(MultipartFile file) throws Exception {
    System.out.println("📥 Upload reçu : " + file.getOriginalFilename() + " (" + file.getSize() + " bytes)");
     clearVectorStore();
    // Sauvegarde temporaire
    java.io.File tempFile = java.io.File.createTempFile("upload-", ".pdf");
    file.transferTo(tempFile);
    System.out.println("💾 Fichier sauvegardé : " + tempFile.getAbsolutePath() + " (" + tempFile.length() + " bytes)");

    try {
        // Charge et indexe le PDF dans le VectorStore
        System.out.println("📖 Lecture du PDF...");
        org.springframework.ai.reader.pdf.PagePdfDocumentReader pdfReader =
            new org.springframework.ai.reader.pdf.PagePdfDocumentReader(
                new org.springframework.core.io.FileSystemResource(tempFile)
            );

        var docs = pdfReader.get();
        System.out.println("📄 Pages lues : " + docs.size());

        System.out.println("✂️ Découpage en chunks...");
        var splitter = new org.springframework.ai.transformer.splitter.TokenTextSplitter();
        var documents = splitter.apply(docs);
        System.out.println("📦 Chunks créés : " + documents.size());

        System.out.println("🔢 Indexation dans VectorStore...");
        vectorStore.add(documents);
        System.out.println("✅ PDF indexé : " + documents.size() + " morceaux — " + file.getOriginalFilename());

    } catch (Exception e) {
        System.err.println("❌ ERREUR loadPdfFromUpload : " + e.getClass().getName());
        System.err.println("❌ Message : " + e.getMessage());
        if (e.getCause() != null) System.err.println("❌ Cause : " + e.getCause().getMessage());
        e.printStackTrace();
        throw e;
    } finally {
        tempFile.deleteOnExit();
    }
}
public String generateTitle(String message) {
    if (message == null || message.trim().isEmpty()) return "Nouvelle conversation";
    
    // Nettoie et prend les 5 premiers mots significatifs
    String[] words = message.trim()
        .replaceAll("[?!.,;:]", "")
        .split("\\s+");
    
    StringBuilder title = new StringBuilder();
    int count = 0;
    String[] stopWords = {"the", "a", "an", "is", "are", "what", "which", "how", "why", "who", "le", "la", "les", "un", "une", "de", "du", "est", "que", "qui"};
    
    for (String word : words) {
        if (count >= 5) break;
        boolean isStop = false;
        for (String stop : stopWords) {
            if (stop.equalsIgnoreCase(word)) { isStop = true; break; }
        }
        if (!isStop && word.length() > 1) {
            if (title.length() > 0) title.append(" ");
            // Capitalise le premier mot
            title.append(count == 0 
                ? Character.toUpperCase(word.charAt(0)) + word.substring(1).toLowerCase()
                : word.toLowerCase());
            count++;
        }
    }
    
    return title.length() > 0 ? title.toString() : message.substring(0, Math.min(35, message.length()));
}
    // Récupère la valeur d’un champ JSON récursivement
    private String getValueForField(JsonNode node, String field) {
    if (node.has(field)) {
        JsonNode value = node.get(field);
        
        // ✅ Si c'est un objet (ex: company, address, geo)
        if (value.isObject()) {
            // Chercher d'abord "name" dans l'objet
            if (value.has("name")) {
                return value.get("name").asText();
            }
            // Sinon retourner tous les champs en format lisible
            StringBuilder sb = new StringBuilder();
            value.fields().forEachRemaining(entry -> 
                sb.append(entry.getKey()).append(": ").append(entry.getValue().asText()).append(" | ")
            );
            return sb.toString();
        }
        
        // ✅ Si c'est un tableau
        if (value.isArray()) {
            StringBuilder sb = new StringBuilder();
            value.forEach(item -> sb.append(item.asText()).append(", "));
            return sb.toString();
        }
        
        // ✅ Valeur simple (string, number)
        return value.asText();
    }

    // Recherche récursive
    if (node.isObject()) {
        for (String childField : iterable(node.fieldNames())) {
            String result = getValueForField(node.get(childField), field);
            if (result != null) return result;
        }
    } else if (node.isArray()) {
        for (JsonNode item : node) {
            String result = getValueForField(item, field);
            if (result != null) return result;
        }
    }
    return null;
}
    // Convertit Iterator en Iterable
    private <T> Iterable<T> iterable(final java.util.Iterator<T> iterator) {
        return () -> iterator;
    }
}