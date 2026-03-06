package com.arij.spring_ai;

import org.springframework.stereotype.Service;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class ResponseCacheService {

    private static final int MAX_SIZE    = 200;
    private static final long TTL_MILLIS = 60 * 60 * 1000L; // 1h

    private record CacheEntry(String response, Instant createdAt) {
        boolean isExpired() {
            return Instant.now().toEpochMilli() - createdAt.toEpochMilli() > TTL_MILLIS;
        }
    }

    // LRU Cache — supprime le plus ancien si > 200 entrées
    private final Map<String, CacheEntry> cache = new LinkedHashMap<>(16, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, CacheEntry> eldest) {
            return size() > MAX_SIZE;
        }
    };

    private int hits   = 0;
    private int misses = 0;

    public String buildKey(String message) {
        return message.toLowerCase()
            .replaceAll("[?!.,;:\\-'\"()]", "")
            .replaceAll("\\s+", " ")
            .trim();
    }

    public String get(String message) {
        String key = buildKey(message);
        CacheEntry entry = cache.get(key);
        if (entry == null) { misses++; return null; }
        if (entry.isExpired()) { cache.remove(key); misses++; return null; }
        hits++;
        System.out.println("⚡ Cache HIT [" + hits + "h/" + misses + "m] : " + key.substring(0, Math.min(50, key.length())));
        return entry.response();
    }

    public void put(String message, String response) {
        if (response == null || response.length() < 30) return;
        if (response.startsWith("⚠️") || response.startsWith("❌")) return;
        cache.put(buildKey(message), new CacheEntry(response, Instant.now()));
        System.out.println("💾 Cache STORE : " + buildKey(message).substring(0, Math.min(50, buildKey(message).length())));
    }

    // Ne pas cacher les questions personnelles/contextuelles
    public boolean isCacheable(String message) {
        String lower = message.toLowerCase();
        for (String nc : new String[]{"mon ", "ma ", "mes ", "je ", "tu me", "moi ",
                                      "cette conv", "ce fichier", "cette image",
                                      "tu peux", "peux-tu", "aide-moi"}) {
            if (lower.contains(nc)) return false;
        }
        return true;
    }

    public Map<String, Object> getStats() {
        return Map.of("size", cache.size(), "hits", hits, "misses", misses,
            "ratio", hits + misses > 0 ? Math.round((double) hits / (hits + misses) * 100) + "%" : "0%");
    }

    public void clear() { cache.clear(); hits = misses = 0; System.out.println("🗑️ Cache vidé"); }
}