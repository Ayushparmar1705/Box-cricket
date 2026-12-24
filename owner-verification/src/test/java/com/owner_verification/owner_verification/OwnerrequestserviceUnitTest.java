package com.owner_verification.owner_verification;

import com.owner_verification.owner_verification.Dto.Requestdto.OwnerRegistrationRequestDto;
import com.owner_verification.owner_verification.Enums.BusinessType;
import com.owner_verification.owner_verification.Enums.VerificationStatus;
import com.owner_verification.owner_verification.Model.Ownerrequestmodel;
import com.owner_verification.owner_verification.Repositry.Ownerdocumentrepositry;
import com.owner_verification.owner_verification.Repositry.Ownerrequestrepositry;
import com.owner_verification.owner_verification.Response.ApiResponse;
import com.owner_verification.owner_verification.Service.Documentstorageservice;
import com.owner_verification.owner_verification.Service.Ownerrequestservice;
import com.owner_verification.owner_verification.Service.UserServiceClient;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OwnerrequestserviceUnitTest {

    @Mock
    private Ownerrequestrepositry rep;

    @Mock
    private Documentstorageservice documentStorageService;

    @Mock
    private Ownerdocumentrepositry docRep;

    @Mock
    private UserServiceClient userServiceClient;

    @InjectMocks
    private Ownerrequestservice service;

    @Test
    void makeOwnerWithFiles_blocksDuplicatePendingRequest() throws Exception {
        Ownerrequestmodel pending = new Ownerrequestmodel();
        pending.setStatus(VerificationStatus.PENDING);

        OwnerRegistrationRequestDto dto = new OwnerRegistrationRequestDto();
        dto.setUser_id(7);
        dto.setBusiness_name("Apex Turf");
        dto.setBusiness_type(BusinessType.SOLO);

        when(rep.findByUserId(7)).thenReturn(Optional.of(pending));

        ApiResponse res = service.makeOwnerWithFiles(dto, null, null, null);
        assertFalse(res.isSuccess());
        assertTrue(res.getMessage().toLowerCase().contains("pending"));
        verify(rep, never()).save(any());
    }

    @Test
    void approveRequest_rejectsAlreadyApprovedRequest() {
        Ownerrequestmodel approved = new Ownerrequestmodel();
        approved.setId(5);
        approved.setUser_id(7);
        approved.setStatus(VerificationStatus.APPROVED);

        when(rep.findById(5)).thenReturn(Optional.of(approved));

        ApiResponse res = service.approveRequest(5, "ok", 1, "Bearer token");
        assertFalse(res.isSuccess());
        verify(userServiceClient, never()).addOwnerRole(anyInt(), any());
    }

    @Test
    void approveRequest_forwardsAuthHeaderAndSetsApprovedAt() {
        Ownerrequestmodel pending = new Ownerrequestmodel();
        pending.setId(5);
        pending.setUser_id(7);
        pending.setStatus(VerificationStatus.PENDING);

        when(rep.findById(5)).thenReturn(Optional.of(pending));
        when(rep.save(any(Ownerrequestmodel.class))).thenAnswer(inv -> inv.getArgument(0));

        ApiResponse res = service.approveRequest(5, "Verified KYC", 1, "Bearer admin-jwt");

        assertTrue(res.isSuccess());
        assertEquals(VerificationStatus.APPROVED, pending.getStatus());
        assertNotNull(pending.getApprovedAt());
        verify(userServiceClient).addOwnerRole(7, "Bearer admin-jwt");
    }

    @Test
    void rejectRequest_rejectsNonPendingRequest() {
        Ownerrequestmodel rejected = new Ownerrequestmodel();
        rejected.setId(9);
        rejected.setStatus(VerificationStatus.REJECTED);

        when(rep.findById(9)).thenReturn(Optional.of(rejected));

        ApiResponse res = service.rejectRequest(9, "Duplicate", 1);
        assertFalse(res.isSuccess());
        verify(rep, never()).save(any());
    }
}
