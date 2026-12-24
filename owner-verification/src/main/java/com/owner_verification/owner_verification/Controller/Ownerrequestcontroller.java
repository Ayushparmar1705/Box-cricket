package com.owner_verification.owner_verification.Controller;

import com.owner_verification.owner_verification.Dto.Requestdto.OwnerRegistrationRequestDto;
import com.owner_verification.owner_verification.Model.Ownerrequestmodel;
import com.owner_verification.owner_verification.Response.ApiResponse;
import com.owner_verification.owner_verification.Service.Ownerrequestservice;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/owner-request")
public class Ownerrequestcontroller {

    private Ownerrequestservice service;

    public Ownerrequestcontroller(Ownerrequestservice service) {
        this.service = service;
    }

    /**
     * Check if current user has OWNER role (for venue creation pre-check).
     * Only validates token role and logs details, no DB operations.
     */
    @PreAuthorize("hasRole('OWNER')")
    @GetMapping("/check-owner")
    public ResponseEntity<ApiResponse> checkOwnerRole(Authentication authentication) {
        String principal = authentication != null ? authentication.getName() : "Unknown";
        System.out.println("Check OWNER role request received for User ID / Principal: " + principal);
        return ResponseEntity.ok(new ApiResponse(true, "User has OWNER role", principal));
    }

    /**
     * Submit Owner Request with direct File Uploads (multipart/form-data)
     * Uploads Adhar, PAN, and GST files to Cloudinary and saves to DB in one
     * request!
     */
    @PreAuthorize("hasRole('PLAYER')")
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse> createOwnerRequestWithFiles(
            @Valid @ModelAttribute OwnerRegistrationRequestDto dto,
            @RequestParam("adhar_file") MultipartFile adharFile,
            @RequestParam("pan_file") MultipartFile panFile,
            @RequestParam(value = "gst_file", required = false) MultipartFile gstFile,
            Authentication authentication) {

        String principal = authentication != null ? authentication.getName() : null;
        if (principal != null) {
            try {
                dto.setUser_id(Integer.parseInt(principal));
            } catch (NumberFormatException ignored) {
            }
        }
        if (dto.getUser_id() <= 0) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ApiResponse(false, "Authenticated numeric user ID is required", null));
        }

        try {

            ApiResponse response = service.makeOwnerWithFiles(dto, adharFile, panFile, gstFile);
            HttpStatus status = response.isSuccess() ? HttpStatus.CREATED : HttpStatus.BAD_REQUEST;
            return ResponseEntity.status(status).body(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ApiResponse(false, "Error: " + e.getMessage(), null));
        }
    }

    /**
     * Submit Owner Request with JSON body (when document URLs are already uploaded)
     */
    @PreAuthorize("hasRole('PLAYER')")
    @PostMapping(value = "/json", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiResponse> createOwnerRequestWithJson(
            @Valid @RequestBody OwnerRegistrationRequestDto dto,
            Authentication authentication) {
        if (authentication != null && authentication.getName() != null) {
            try {
                dto.setUser_id(Integer.parseInt(authentication.getName()));
            } catch (NumberFormatException ignored) {
            }
        }
        if (dto.getUser_id() <= 0) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ApiResponse(false, "Authenticated numeric user ID is required", null));
        }
        ApiResponse response = service.makeOwner(dto);
        HttpStatus status = response.isSuccess() ? HttpStatus.CREATED : HttpStatus.BAD_REQUEST;
        return ResponseEntity.status(status).body(response);
    }

    private boolean isSuperAdmin(Authentication authentication) {
        if (authentication == null) return false;
        for (GrantedAuthority ga : authentication.getAuthorities()) {
            if ("ROLE_SUPER_ADMIN".equalsIgnoreCase(ga.getAuthority())) {
                return true;
            }
        }
        return false;
    }

    /**
     * Get the logged-in user's owner request status along with uploaded documents
     */
    @GetMapping("/my-request")
    public ResponseEntity<ApiResponse> getMyRequest(
            @RequestParam(required = false) Integer userId,
            Authentication authentication) {

        Integer targetUserId = null;
        if (authentication != null && authentication.getName() != null) {
            try {
                targetUserId = Integer.parseInt(authentication.getName());
            } catch (NumberFormatException ignored) {
            }
        }
        if (isSuperAdmin(authentication) && userId != null && userId > 0) {
            targetUserId = userId;
        }

        if (targetUserId == null || targetUserId <= 0) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ApiResponse(false, "Authenticated user ID is required", null));
        }

        com.owner_verification.owner_verification.Dto.Responsedto.OwnerRegistrationResponseDto dto = service
                .getRequestWithDocumentsByUserId(targetUserId);
        if (dto == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new ApiResponse(false, "No request found for current user", null));
        }
        return ResponseEntity.ok(new ApiResponse(true, "Request fetched successfully", dto));
    }

    /**
     * Get all owner verification requests (for admin review)
     */
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @GetMapping
    public ResponseEntity<ApiResponse> getAllRequests() {
        return ResponseEntity
                .ok(new ApiResponse(true, "All requests fetched successfully", service.getAllOwnerRequests()));
    }

    /**
     * Get specific request by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse> getRequestById(
            @PathVariable int id,
            Authentication authentication) {
        Ownerrequestmodel model = service.getRequestById(id);
        if (model == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new ApiResponse(false, "Request not found", null));
        }
        if (!isSuperAdmin(authentication)) {
            int authUserId = -1;
            if (authentication != null && authentication.getName() != null) {
                try {
                    authUserId = Integer.parseInt(authentication.getName());
                } catch (NumberFormatException ignored) {
                }
            }
            if (authUserId != model.getUser_id()) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new ApiResponse(false, "Access denied", null));
            }
        }
        return ResponseEntity.ok(new ApiResponse(true, "Request found", model));
    }

    /**
     * Approve an owner verification request by ID
     */
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PutMapping("/approve/{id}")
    public ResponseEntity<ApiResponse> approveOwnerRequest(
            @PathVariable int id,
            @RequestParam(required = false, defaultValue = "") String remark,
            @RequestParam(required = false, defaultValue = "0") int approvedBy,
            Authentication authentication,
            HttpServletRequest httpRequest) {

        if (authentication != null && authentication.getName() != null) {
            try {
                approvedBy = Integer.parseInt(authentication.getName());
            } catch (NumberFormatException ignored) {
            }
        }
        String authHeader = httpRequest.getHeader("Authorization");
        ApiResponse response = service.approveRequest(id, remark, approvedBy, authHeader);
        return ResponseEntity.status(response.isSuccess() ? HttpStatus.OK : HttpStatus.BAD_REQUEST).body(response);
    }

    /**
     * Reject an owner verification request by ID
     */
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PutMapping("/reject/{id}")
    public ResponseEntity<ApiResponse> rejectOwnerRequest(
            @PathVariable int id,
            @RequestParam(required = false, defaultValue = "") String remark,
            @RequestParam(required = false, defaultValue = "0") int approvedBy,
            Authentication authentication) {

        if (authentication != null && authentication.getName() != null) {
            try {
                approvedBy = Integer.parseInt(authentication.getName());
            } catch (NumberFormatException ignored) {
            }
        }
        ApiResponse response = service.rejectRequest(id, remark, approvedBy);
        return ResponseEntity.status(response.isSuccess() ? HttpStatus.OK : HttpStatus.BAD_REQUEST).body(response);
    }
}
