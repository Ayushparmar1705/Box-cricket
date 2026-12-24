package staff_service.staff_service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import staff_service.staff_service.model.Designation;
import staff_service.staff_service.model.StaffEntity;
import staff_service.staff_service.repository.StaffRepository;
import staff_service.staff_service.service.StaffService;

import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StaffServiceUnitTest {

    @Mock
    private StaffRepository staffRepository;

    @InjectMocks
    private StaffService staffService;

    @Test
    void createStaff_rejectsInvalidUserOrOwnerId() {
        StaffEntity invalidUser = StaffEntity.builder()
                .userId(0)
                .ownerId(10)
                .designation(Designation.MANAGER)
                .build();
        assertThrows(IllegalArgumentException.class, () -> staffService.createStaff(invalidUser));

        StaffEntity invalidOwner = StaffEntity.builder()
                .userId(5)
                .ownerId(-1)
                .designation(Designation.RECEPTIONIST)
                .build();
        assertThrows(IllegalArgumentException.class, () -> staffService.createStaff(invalidOwner));
    }

    @Test
    void changeStatus_togglesActiveAndThrowsNotFoundOnMissingUuid() {
        UUID id = UUID.randomUUID();
        StaffEntity existing = StaffEntity.builder()
                .id(id)
                .userId(5)
                .ownerId(10)
                .designation(Designation.GROUND_STAFF)
                .isActive(true)
                .build();

        when(staffRepository.findById(id)).thenReturn(Optional.of(existing));
        when(staffRepository.save(any(StaffEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        StaffEntity updated = staffService.changeStatus(id, false);
        assertFalse(updated.isActive());

        UUID missing = UUID.randomUUID();
        when(staffRepository.findById(missing)).thenReturn(Optional.empty());
        assertThrows(NoSuchElementException.class, () -> staffService.changeStatus(missing, true));
    }
}
