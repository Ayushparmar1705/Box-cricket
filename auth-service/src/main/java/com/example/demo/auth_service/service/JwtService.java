package com.example.demo.auth_service.service;

import java.nio.charset.StandardCharsets;
import java.util.*;

import javax.crypto.SecretKey;

import org.springframework.stereotype.Service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

@Service
public class JwtService {

        @org.springframework.beans.factory.annotation.Value("${jwt.secret:my-super-secret-key-my-super-secret-key-123456}")
        private String secretKey;

        private SecretKey getSigningKey() {
                return Keys.hmacShaKeyFor(
                                secretKey.getBytes(StandardCharsets.UTF_8));
        }

        private static final List<String> ROLE_PRIORITY = List.of("SUPER_ADMIN", "ADMIN", "OWNER", "STAFF", "PLAYER");

        private String pickSingleRole(Set<String> roles) {
                if (roles == null || roles.isEmpty()) {
                        return "PLAYER";
                }
                for (String preferred : ROLE_PRIORITY) {
                        for (String r : roles) {
                                if (r != null && preferred.equalsIgnoreCase(r.trim())) {
                                        return preferred;
                                }
                        }
                }
                return roles.stream()
                                .filter(r -> r != null && !r.isBlank())
                                .map(r -> r.trim().toUpperCase())
                                .findFirst()
                                .orElse("PLAYER");
        }

        // Generate JWT Token with a single canonical role string
        public String generateToken(String email, int userid, String role) {
                String canonicalRole = (role != null && !role.isBlank())
                                ? role.trim().toUpperCase()
                                : "PLAYER";
                Map<String, Object> claims = new HashMap<>();
                claims.put("userid", userid);
                claims.put("email", email);
                claims.put("role", canonicalRole);

                return Jwts.builder()
                                .claims(claims)
                                .subject(email) // email as subject
                                .issuedAt(new Date())
                                .expiration(
                                                new Date(
                                                                System.currentTimeMillis()
                                                                                + 1000 * 60 * 60))
                                .signWith(getSigningKey())
                                .compact();
        }

        // Overload retained for callers passing a Set — emits only the single highest-priority role
        public String generateToken(String email, int userid, Set<String> role) {
                return generateToken(email, userid, pickSingleRole(role));
        }

        // Extract email from token
        public String extractEmail(String token) {
                Claims claims = Jwts.parser()
                                .verifyWith(getSigningKey())
                                .build()
                                .parseSignedClaims(token)
                                .getPayload();

                return claims.getSubject();
        }

        // Extract roles from token (supports array of roles as well as single string)
        public List<String> extractRoles(String token) {
                Claims claims = Jwts.parser()
                                .verifyWith(getSigningKey())
                                .build()
                                .parseSignedClaims(token)
                                .getPayload();

                Object roleClaim = claims.get("role");
                if (roleClaim == null) {
                        roleClaim = claims.get("roles");
                }

                if (roleClaim instanceof List<?> roleList) {
                        List<String> result = new ArrayList<>();
                        for (Object o : roleList) {
                                result.add(o.toString());
                        }
                        return result;
                } else if (roleClaim instanceof String roleStr) {
                        return List.of(roleStr);
                }
                return Collections.emptyList();
        }

        public String extractRole(String token) {
                List<String> roles = extractRoles(token);
                return roles.isEmpty() ? null : roles.get(0);
        }
}