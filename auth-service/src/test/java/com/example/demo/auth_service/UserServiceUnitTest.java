package com.example.demo.auth_service;

import com.example.demo.auth_service.Mapper.UserMapper;
import com.example.demo.auth_service.Model.Role;
import com.example.demo.auth_service.Model.Roles;
import com.example.demo.auth_service.Model.User;
import com.example.demo.auth_service.Repositry.Rolerepositry;
import com.example.demo.auth_service.Repositry.UserRepositry;
import com.example.demo.auth_service.dto.Requestdto.Loginrequestdto;
import com.example.demo.auth_service.dto.Requestdto.Userrequestdto;
import com.example.demo.auth_service.dto.Responsedto.Loginresponsedto;
import com.example.demo.auth_service.dto.Responsedto.Userresponsedto;
import com.example.demo.auth_service.exception.DuplicateResourceException;
import com.example.demo.auth_service.service.JwtService;
import com.example.demo.auth_service.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceUnitTest {

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private UserRepositry userrepo;

    @Mock
    private Rolerepositry rolerepo;

    @Mock
    private JwtService jwtService;

    @Spy
    private UserMapper userMapper = new UserMapper();

    @InjectMocks
    private UserService userService;

    private Roles playerRole;
    private Roles adminRole;

    @BeforeEach
    void setUp() {
        playerRole = new Roles(Role.PLAYER);
        adminRole = new Roles(Role.SUPER_ADMIN);
    }

    @Test
    void createUser_ignoresSuppliedAdminRoleAndForcesPlayerRole() {
        Userrequestdto dto = new Userrequestdto();
        dto.setName("Test Player");
        dto.setEmail("  Player@Example.COM ");
        dto.setPhone("9876543210");
        dto.setPassword("secret123");
        dto.setRoles(Set.of(Role.SUPER_ADMIN, Role.OWNER));

        when(userrepo.existsByEmail("player@example.com")).thenReturn(false);
        when(userrepo.existsByPhone("9876543210")).thenReturn(false);
        when(passwordEncoder.encode("secret123")).thenReturn("hashed");
        when(rolerepo.findByName(Role.PLAYER)).thenReturn(Optional.of(playerRole));
        when(userrepo.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(10);
            return u;
        });

        Userresponsedto res = userService.createUser(dto);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userrepo).save(captor.capture());
        User saved = captor.getValue();

        assertEquals("player@example.com", saved.getEmail());
        assertEquals(Set.of("PLAYER"), res.getRoles());
        verify(rolerepo, never()).findByName(Role.SUPER_ADMIN);
    }

    @Test
    void createUser_duplicateEmailThrowsDuplicateResourceException() {
        Userrequestdto dto = new Userrequestdto("Test", "dup@example.com", "secret123");
        dto.setPhone("9876543210");
        when(userrepo.existsByEmail("dup@example.com")).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> userService.createUser(dto));
    }

    @Test
    void authenticateUser_rejectsInactiveUser() {
        User inactive = new User();
        inactive.setId(2);
        inactive.setEmail("disabled@example.com");
        inactive.setPasswordHash("hash");
        inactive.setActive(false);

        when(userrepo.findByEmail("disabled@example.com")).thenReturn(Optional.of(inactive));

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> userService.authenticateUser(new Loginrequestdto("disabled@example.com", "pass123")));
        assertTrue(ex.getMessage().toLowerCase().contains("deactivated"));
    }

    @Test
    void authenticateUser_prioritizesHighestPrivilegePrimaryRole() {
        User admin = new User();
        admin.setId(1);
        admin.setFullName("Super Admin");
        admin.setEmail("admin@example.com");
        admin.setPasswordHash("hash");
        admin.setActive(true);
        admin.setRoles(Set.of(playerRole, adminRole));

        when(userrepo.findByEmail("admin@example.com")).thenReturn(Optional.of(admin));
        when(passwordEncoder.matches("admin123", "hash")).thenReturn(true);
        when(jwtService.generateToken("admin@example.com", 1, "SUPER_ADMIN")).thenReturn("jwt-token");

        Loginresponsedto res = userService.authenticateUser(new Loginrequestdto("admin@example.com", "admin123"));
        assertEquals("SUPER_ADMIN", res.getRole());
        assertEquals(java.util.List.of("SUPER_ADMIN"), res.getRoles());
        assertEquals("jwt-token", res.getToken());
    }

    @Test
    void changeRole_replacesExistingRoleInsteadOfStackingMultipleRoles() {
        Roles ownerRole = new Roles(Role.OWNER);
        User user = new User();
        user.setId(5);
        user.setRoles(new java.util.HashSet<>(Set.of(playerRole)));

        when(userrepo.findById(Integer.valueOf(5))).thenReturn(Optional.of(user));
        when(rolerepo.findByName(Role.OWNER)).thenReturn(Optional.of(ownerRole));
        when(userrepo.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User updated = userService.changeRole(5, "OWNER");
        assertEquals(1, updated.getRoles().size());
        assertTrue(updated.getRoles().contains(ownerRole));
        assertFalse(updated.getRoles().contains(playerRole));
    }

    @Test
    void userRolesService_enforcesSingleRoleAssignmentAndReplacement() {
        com.example.demo.auth_service.service.Userrolesservice roleService =
                new com.example.demo.auth_service.service.Userrolesservice(rolerepo, userrepo);

        com.example.demo.auth_service.dto.Requestdto.Userrolerequestdto multiDto =
                new com.example.demo.auth_service.dto.Requestdto.Userrolerequestdto();
        multiDto.setRoles(Set.of(Role.PLAYER, Role.OWNER));
        assertThrows(IllegalArgumentException.class, () -> roleService.assignRolesToUser(5, multiDto));

        Roles ownerRole = new Roles(Role.OWNER);
        User user = new User();
        user.setId(5);
        user.setEmail("u@example.com");
        user.setFullName("Owner User");
        user.setRoles(new java.util.HashSet<>(Set.of(playerRole)));

        when(userrepo.findById(Integer.valueOf(5))).thenReturn(Optional.of(user));
        when(rolerepo.findByName(Role.OWNER)).thenReturn(Optional.of(ownerRole));
        when(userrepo.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        var res = roleService.addRoleToUser(5, Role.OWNER);
        assertEquals(Set.of(Role.OWNER), res.getRoles());
    }

    @Test
    void changeRole_rejectsBlankOrInvalidRole() {
        assertThrows(IllegalArgumentException.class, () -> userService.changeRole(1, "   "));

        User user = new User();
        user.setId(1);
        when(userrepo.findById(Integer.valueOf(1))).thenReturn(Optional.of(user));
        assertThrows(IllegalArgumentException.class, () -> userService.changeRole(1, "NON_EXISTENT"));
    }
}
