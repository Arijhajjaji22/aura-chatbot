package com.arij.spring_ai;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

@Service
public class JsonPlaceholderService {

    private final WebClient webClient;

    public JsonPlaceholderService(WebClient.Builder webClientBuilder) {
        this.webClient = webClientBuilder
                .baseUrl("https://jsonplaceholder.typicode.com")
                .build();
    }

    public Mono<String> getAllUsers() {
        return webClient.get()
                .uri("/users")
                .retrieve()
                .bodyToMono(String.class)
                .timeout(Duration.ofSeconds(10))
                .onErrorResume(e -> {
                    System.out.println("⚠️ API unreachable, loading from local users.json");
                    return loadLocalUsers();
                });
    }

    private Mono<String> loadLocalUsers() {
        try {
            InputStream is = new ClassPathResource("users.json").getInputStream();
            String json = new String(is.readAllBytes(), StandardCharsets.UTF_8);
            return Mono.just(json);
        } catch (Exception e) {
            System.err.println("❌ Failed to load local users.json: " + e.getMessage());
            return Mono.just("[]");
        }
    }

    // Keep existing methods unchanged
    public String getUserInfo(int userId) {
        try {
            return webClient.get()
                    .uri("/users/{id}", userId)
                    .retrieve()
                    .bodyToMono(String.class)
                    .block(Duration.ofSeconds(30));
        } catch (Exception e) {
            return "Erreur API JSONPlaceholder: " + e.getMessage();
        }
    }

    public String getUserPosts(int userId) {
        try {
            return webClient.get()
                    .uri("/posts?userId={id}", userId)
                    .retrieve()
                    .bodyToMono(String.class)
                    .block(Duration.ofSeconds(30));
        } catch (Exception e) {
            return "Erreur API JSONPlaceholder: " + e.getMessage();
        }
    }
}