package com.arij.spring_ai;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/gemini")
public class JsonPlaceholderController {

    private final JsonPlaceholderService service;

    public JsonPlaceholderController(JsonPlaceholderService service) {
        this.service = service;
    }

    @GetMapping("/user/{id}")
    public String getUser(@PathVariable int id) {
        // ici on retourne directement le String, pas besoin de block()
        return service.getUserInfo(id);
    }

    @GetMapping("/user/{id}/posts")
    public String getUserPosts(@PathVariable int id) {
        return service.getUserPosts(id);
    }
}