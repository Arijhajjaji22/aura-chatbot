package com.arij.project.auth;

import com.arij.project.auth.request.ForgotPasswordRequest;
import com.arij.project.auth.request.ResetPasswordRequest;
import com.arij.project.auth.impl.ForgotPasswordService;
import lombok.RequiredArgsConstructor;
import com.arij.project.auth.request.VerifyOtpRequest;

import java.util.HashMap;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class ForgotPasswordController {

    private final ForgotPasswordService service;

    // STEP 1 — Le frontend POST { email }
    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(@RequestBody ForgotPasswordRequest request) {
        service.sendOtp(request.getEmail());
        Map<String, String> response = new HashMap<>();
        response.put("message", "A 6-digit code has been sent to your email.");
        return ResponseEntity.ok(response);
    }

    // STEP 2 — Le frontend POST { email, otp }  ← NOUVEL ENDPOINT
    @PostMapping("/verify-otp")
    public ResponseEntity<Map<String, String>> verifyOtp(@RequestBody VerifyOtpRequest request) {
        service.verifyOtp(request.getEmail(), request.getOtp());
        Map<String, String> response = new HashMap<>();
        response.put("message", "Code verified successfully.");
        return ResponseEntity.ok(response);
    }

    // STEP 3 — Le frontend POST { email, otp, newPassword }
    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(@RequestBody ResetPasswordRequest request) {
        service.resetPassword(request.getEmail(), request.getOtp(), request.getNewPassword());
        Map<String, String> response = new HashMap<>();
        response.put("message", "Password reset successful.");
        return ResponseEntity.ok(response);
    }
}
