package com.example.demo.auth_service.Controller;

import com.example.demo.auth_service.Model.User;
import com.example.demo.auth_service.dto.Requestdto.Loginrequestdto;
import com.example.demo.auth_service.dto.Requestdto.Userrequestdto;
import com.example.demo.auth_service.dto.Responsedto.Loginresponsedto;
import com.example.demo.auth_service.dto.Responsedto.Userresponsedto;
import com.example.demo.auth_service.service.UserService;
import com.example.demo.auth_service.exception.DuplicateResourceException;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    @Autowired
    private UserService userservice;

    // ─── 1. Create User / Register ─────────────────────────────────────────────
    @PostMapping("/create")
    public ResponseEntity<?> createUser(@Valid @RequestBody Userrequestdto data) {
        Userresponsedto createdUser = userservice.createUser(data);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdUser);
    }

    // ─── 2. Login User ────────────────────────────────────────────────────────
    @PostMapping("/login")
    public ResponseEntity<?> loginUser(@Valid @RequestBody Loginrequestdto data) {
        try {
            System.out.println("Login function called in User controller file");
            Loginresponsedto loginResponse = userservice.authenticateUser(data);
            return ResponseEntity.ok(loginResponse);
        } catch (RuntimeException e) {
            Map<String, String> map = new HashMap<>();
            map.put("status", "401");
            map.put("message", e.getMessage());
            return ResponseEntity.status(401).body(map);
        }
    }

    // ─── 3. Get Logged-in User Profile ─────────────────────────────────────────
    @GetMapping("/profile")
    public ResponseEntity<?> getUserProfile(Authentication authentication) {
        try {
            if (authentication != null && authentication.getName() != null) {
                String principal = authentication.getName();
                Userresponsedto user = userservice.getUserProfileByPrincipal(principal);
                return ResponseEntity.ok(user);
            }
            Map<String, String> err = new HashMap<>();
            err.put("status", "401");
            err.put("message", "User is not authenticated");
            return ResponseEntity.status(401).body(err);
        } catch (RuntimeException e) {
            Map<String, String> err = new HashMap<>();
            err.put("status", "404");
            err.put("message", e.getMessage());
            return ResponseEntity.status(404).body(err);
        }
    }

    // ─── 4. Get User Profile By Path ID ───────────────────────────────────────
    @GetMapping("/profile/{id}")
    public ResponseEntity<?> getUserProfileById(@PathVariable int id) {
        try {
            Userresponsedto user = userservice.getUserResponseById(id);
            return ResponseEntity.ok(user);
        } catch (RuntimeException e) {
            Map<String, String> err = new HashMap<>();
            err.put("status", "404");
            err.put("message", e.getMessage());
            return ResponseEntity.status(404).body(err);
        }
    }

    // ─── 5. Get User By ID ────────────────────────────────────────────────────
    @GetMapping("/{id}")
    public ResponseEntity<?> getUserById(@PathVariable int id) {
        try {
            Userresponsedto user = userservice.getUserResponseById(id);
            return ResponseEntity.ok(user);
        } catch (RuntimeException e) {
            Map<String, String> err = new HashMap<>();
            err.put("status", "404");
            err.put("message", e.getMessage());
            return ResponseEntity.status(404).body(err);
        }
    }

    // ─── 4. Change Role ────────────────────────────────────────────────────────
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PutMapping("/{id}/role")
    public ResponseEntity<?> changeRole(@PathVariable int id, @RequestBody Map<String, String> body) {
        try {
            String role = body != null ? body.get("role") : null;
            User user = userservice.changeRole(id, role);
            Map<String, Object> map = new HashMap<>();
            map.put("status", "200");
            map.put("message", "Role updated successfully");
            map.put("userId", user.getId());
            return ResponseEntity.ok(map);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("status", "400", "message", e.getMessage()));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("status", "404", "message", e.getMessage()));
        }
    }

    // ─── 6. Update Logged-in User Profile ──────────────────────────────────────
    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(@RequestBody Map<String, String> body, Authentication authentication) {
        try {
            if (authentication == null || authentication.getName() == null) {
                return ResponseEntity.status(401).body(Map.of("status", "401", "message", "User is not authenticated"));
            }
            String name = body.getOrDefault("name", body.get("fullName"));
            String phone = body.get("phone");
            Userresponsedto updated = userservice.updateProfile(authentication.getName(), name, phone);
            return ResponseEntity.ok(updated);
        } catch (DuplicateResourceException e) {
            throw e;
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("status", "400", "message", e.getMessage()));
        }
    }

    // ─── 7. Change Password ────────────────────────────────────────────────────
    @PutMapping("/change-password")
    public ResponseEntity<?> changePassword(@RequestBody Map<String, String> body, Authentication authentication) {
        try {
            if (authentication == null || authentication.getName() == null) {
                return ResponseEntity.status(401).body(Map.of("status", "401", "message", "User is not authenticated"));
            }
            userservice.changePassword(
                    authentication.getName(),
                    body.get("currentPassword"),
                    body.get("newPassword"));
            return ResponseEntity.ok(Map.of("status", "200", "message", "Password updated successfully"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("status", "400", "message", e.getMessage()));
        }
    }
}