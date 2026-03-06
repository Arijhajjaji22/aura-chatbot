package com.arij.gateway;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jws;
import io.jsonwebtoken.Jwts;
import org.springframework.cloud.gateway.filter.GatewayFilter;
import org.springframework.cloud.gateway.filter.factory.AbstractGatewayFilterFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;
import org.springframework.http.HttpMethod;

import java.security.PublicKey;

@Component
public class JwtAuthFilter extends AbstractGatewayFilterFactory<JwtAuthFilter.Config> {

    private final PublicKey publicKey;

    public JwtAuthFilter() throws Exception {
        super(Config.class);
        // ✅ Charge la clé publique depuis resources
        this.publicKey = KeyUtils.loadPublicKey("/keys/public_Key.pem");
    }

   @Override
public GatewayFilter apply(Config config) {
    return (exchange, chain) -> {

        // ✅ Laisser passer les preflight OPTIONS sans vérification JWT
        if (exchange.getRequest().getMethod() == HttpMethod.OPTIONS) {
            return chain.filter(exchange);
        }

        // ✅ Laisser passer les routes auth sans JWT
        String path = exchange.getRequest().getURI().getPath();
        if (path.startsWith("/api/v1/auth/")) {
            return chain.filter(exchange);
        }

        String authHeader = exchange.getRequest()
                .getHeaders()
                .getFirst(HttpHeaders.AUTHORIZATION);

         System.out.println("=== AUTH HEADER DEBUG ===");
        System.out.println("Raw header: '" + authHeader + "'");
        if (authHeader != null) {
            String token = authHeader.startsWith("Bearer ") ? authHeader.substring(7) : "NO_BEARER";
            System.out.println("Token length: " + token.length());
            System.out.println("Token preview: '" + (token.length() > 30 ? token.substring(0, 30) : token) + "'");
        }

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return onError(exchange, HttpStatus.UNAUTHORIZED);
        }

        String token = authHeader.substring(7);

        try {
            Jws<Claims> jws = Jwts.parserBuilder()
                    .setSigningKey(this.publicKey)
                    .build()
                    .parseClaimsJws(token);

            String email = jws.getBody().getSubject();

            exchange = exchange.mutate()
                    .request(exchange.getRequest().mutate()
                            .header("X-User-Email", email)
                            .build())
                    .build();

        } catch (Exception e) {
            System.err.println("JWT validation failed: " + e.getMessage());
    e.printStackTrace();
            return onError(exchange, HttpStatus.UNAUTHORIZED);
        }

        return chain.filter(exchange);
    };
}
    private Mono<Void> onError(ServerWebExchange exchange, HttpStatus status) {
        exchange.getResponse().setStatusCode(status);
        return exchange.getResponse().setComplete();
    }

    public static class Config {}
}