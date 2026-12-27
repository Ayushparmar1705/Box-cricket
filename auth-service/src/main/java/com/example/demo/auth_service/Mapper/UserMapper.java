package com.example.demo.auth_service.Mapper;

import com.example.demo.auth_service.Model.User;
import com.example.demo.auth_service.dto.Requestdto.Userrequestdto;
import com.example.demo.auth_service.dto.Responsedto.Userresponsedto;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Component
public class UserMapper {

    private static final List<String> ROLE_PRIORITY = List.of("SUPER_ADMIN", "ADMIN", "OWNER", "STAFF", "PLAYER");

    private String resolveSingleRole(Set<String> roleNames) {
        if (roleNames == null || roleNames.isEmpty()) {
            return "PLAYER";
        }
        return ROLE_PRIORITY.stream()
                .filter(roleNames::contains)
                .findFirst()
                .orElse(roleNames.iterator().next());
    }

    public User toEntity(Userrequestdto dto) {
        if (dto == null) {
            return null;
        }

        String displayName = dto.getDisplayName();
        String phone = dto.getPhone();
        String email = dto.getEmail();
        User user = new User();
        user.setFullName(displayName);
        user.setEmail(email);
        user.setPhone(phone);
        user.setActive(true);
        return user;
    }

    public Userresponsedto toResponseDto(User user, String message) {
        if (user == null) {
            return null;
        }

        Set<String> allRoleNames = (user.getRoles() != null && !user.getRoles().isEmpty())
                ? user.getRoles().stream()
                        .filter(r -> r != null && r.getName() != null)
                        .map(r -> r.getName().name())
                        .collect(Collectors.toSet())
                : Collections.emptySet();

        String singleRole = resolveSingleRole(allRoleNames);

        Userresponsedto response = new Userresponsedto();
        response.setId(user.getId());
        response.setName(user.getFullName());
        response.setEmail(user.getEmail());
        response.setPhone(user.getPhone());
        response.setRoles(Set.of(singleRole));
        response.setPrimaryRole(singleRole);
        response.setActive(user.isActive());
        response.setCreatedAt(user.getCreatedAt());
        response.setMessage(message != null ? message : "Success");
        return response;
    }

    public Userresponsedto toResponseDto(User user) {
        return toResponseDto(user, "Success");
    }
}
