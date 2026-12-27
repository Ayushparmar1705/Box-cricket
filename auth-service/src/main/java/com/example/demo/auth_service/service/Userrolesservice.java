package com.example.demo.auth_service.service;

import com.example.demo.auth_service.Model.Role;
import com.example.demo.auth_service.Model.Roles;
import com.example.demo.auth_service.Model.User;
import com.example.demo.auth_service.Repositry.Rolerepositry;
import com.example.demo.auth_service.Repositry.UserRepositry;
import com.example.demo.auth_service.dto.Requestdto.Rolerequestdto;
import com.example.demo.auth_service.dto.Requestdto.Userrolerequestdto;
import com.example.demo.auth_service.dto.Responsedto.Roleresponsedto;
import com.example.demo.auth_service.dto.Responsedto.Userroleresponsedto;
import com.example.demo.auth_service.exception.DuplicateResourceException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class Userrolesservice {

    private final Rolerepositry roleRepository;
    private final UserRepositry userRepository;

    @Autowired
    public Userrolesservice(Rolerepositry roleRepository, UserRepositry userRepository) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
    }

    // ─── 1. Create a new master Role ─────────────────────────────────────────
    @Transactional
    public Roleresponsedto createRole(Rolerequestdto dto) {
        if (roleRepository.existsByName(dto.getName())) {
            throw new DuplicateResourceException("Role '" + dto.getName() + "' already exists");
        }

        Roles role = new Roles();
        role.setName(dto.getName());
        role.setDescription(dto.getDescription());

        Roles savedRole = roleRepository.save(role);
        return new Roleresponsedto(savedRole.getId(), savedRole.getName(), savedRole.getDescription(), savedRole.getCreatedAt());
    }

    // ─── 2. View all available Roles ────────────────────────────────────────
    public List<Roleresponsedto> getAllRoles() {
        return roleRepository.findAll().stream()
                .map(r -> new Roleresponsedto(r.getId(), r.getName(), r.getDescription(), r.getCreatedAt()))
                .collect(Collectors.toList());
    }

    // ─── 3. Assign / Replace the single role for a user ─────────────────────
    @Transactional
    public Userroleresponsedto assignRolesToUser(Integer userId, Userrolerequestdto dto) {
        if (dto.getRoles() == null || dto.getRoles().isEmpty()) {
            throw new IllegalArgumentException("Exactly one role must be specified");
        }
        if (dto.getRoles().size() > 1) {
            throw new IllegalArgumentException("Multi-role is disabled: assign only one role per user");
        }

        Role roleEnum = dto.getRoles().iterator().next();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));

        Roles roleEntity = roleRepository.findByName(roleEnum)
                .orElseGet(() -> roleRepository.save(new Roles(roleEnum, roleEnum.name() + " role")));

        Set<Roles> singleRoleSet = new HashSet<>();
        singleRoleSet.add(roleEntity);
        user.setRoles(singleRoleSet);
        User updatedUser = userRepository.save(user);

        return new Userroleresponsedto(
                updatedUser.getId(),
                updatedUser.getEmail(),
                updatedUser.getFullName(),
                Set.of(roleEnum),
                "Role updated successfully"
        );
    }

    // ─── 4. Set / Replace a user's single role (kept endpoint for compatibility) ─
    @Transactional
    public Userroleresponsedto addRoleToUser(Integer userId, Role roleEnum) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));

        Roles roleEntity = roleRepository.findByName(roleEnum)
                .orElseGet(() -> roleRepository.save(new Roles(roleEnum, roleEnum.name() + " role")));

        Set<Roles> singleRoleSet = new HashSet<>();
        singleRoleSet.add(roleEntity);
        user.setRoles(singleRoleSet);
        User updatedUser = userRepository.save(user);

        return new Userroleresponsedto(
                updatedUser.getId(),
                updatedUser.getEmail(),
                updatedUser.getFullName(),
                Set.of(roleEnum),
                "Role set to '" + roleEnum + "' successfully"
        );
    }

    // ─── 5. Remove a role from user (reverts to PLAYER to preserve single role) ─
    @Transactional
    public Userroleresponsedto removeRoleFromUser(Integer userId, Role roleEnum) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));

        Roles fallbackPlayer = roleRepository.findByName(Role.PLAYER)
                .orElseGet(() -> roleRepository.save(new Roles(Role.PLAYER, "PLAYER role")));
        Set<Roles> singleRoleSet = new HashSet<>();
        singleRoleSet.add(fallbackPlayer);
        user.setRoles(singleRoleSet);
        User updatedUser = userRepository.save(user);

        return new Userroleresponsedto(
                updatedUser.getId(),
                updatedUser.getEmail(),
                updatedUser.getFullName(),
                Set.of(Role.PLAYER),
                "Role '" + roleEnum + "' removed; reverted to PLAYER"
        );
    }

    // ─── 6. View the single role assigned to a user ─────────────────────────
    public Userroleresponsedto getUserRoles(Integer userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));

        Set<Role> assignedRoleEnums = user.getRoles().stream()
                .map(Roles::getName)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        List<Role> priority = List.of(Role.SUPER_ADMIN, Role.OWNER, Role.STAFF, Role.PLAYER);
        Role singleRole = priority.stream()
                .filter(assignedRoleEnums::contains)
                .findFirst()
                .orElse(assignedRoleEnums.isEmpty() ? Role.PLAYER : assignedRoleEnums.iterator().next());

        return new Userroleresponsedto(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                Set.of(singleRole),
                "User role retrieved successfully"
        );
    }
}
