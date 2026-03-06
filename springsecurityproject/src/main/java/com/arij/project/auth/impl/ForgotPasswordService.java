package com.arij.project.auth.impl;

import com.arij.project.user.PasswordResetToken;
import com.arij.project.user.PasswordResetTokenRepository;
import com.arij.project.user.User;
import com.arij.project.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;


@Service
@RequiredArgsConstructor
public class ForgotPasswordService {

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JavaMailSender mailSender;

    // STEP 1 — Génère un OTP à 6 chiffres et l'envoie par email
    public void sendOtp(String email) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Supprime l'ancien token s'il existe
        tokenRepository.findByUser(user).ifPresent(tokenRepository::delete);

        // Génère un code à 6 chiffres
        String otp = String.format("%06d", new java.util.Random().nextInt(999999));

        PasswordResetToken resetToken = PasswordResetToken.builder()
                .otp(otp)
                .user(user)
                .expiryDate(LocalDateTime.now().plusMinutes(10)) // 10 min comme le countdown
                .build();
        tokenRepository.save(resetToken);

        // Envoie l'OTP par email (pas un lien)
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(email);
        message.setSubject("Your Aura verification code");
        message.setText("Your 6-digit verification code is: " + otp +
                "\n\nThis code expires in 10 minutes.\nDo not share it with anyone.");
        mailSender.send(message);
    }

    // STEP 2 — Vérifie l'OTP sans encore réinitialiser le mot de passe
    public void verifyOtp(String email, String otp) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        PasswordResetToken resetToken = tokenRepository.findByUser(user)
                .orElseThrow(() -> new RuntimeException("No code found for this email"));

        if (resetToken.getExpiryDate().isBefore(LocalDateTime.now())) {
            tokenRepository.delete(resetToken);
            throw new RuntimeException("Code expired. Please request a new one.");
        }

        if (!resetToken.getOtp().equals(otp)) {
            throw new RuntimeException("Invalid code. Please try again.");
        }
        // On ne supprime pas le token ici — il sera utilisé à l'étape 3
    }

    // STEP 3 — Réinitialise le mot de passe après vérification OTP
    public void resetPassword(String email, String otp, String newPassword) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        PasswordResetToken resetToken = tokenRepository.findByUser(user)
                .orElseThrow(() -> new RuntimeException("No code found for this email"));

        if (resetToken.getExpiryDate().isBefore(LocalDateTime.now())) {
            tokenRepository.delete(resetToken);
            throw new RuntimeException("Code expired. Please restart the process.");
        }

        if (!resetToken.getOtp().equals(otp)) {
            throw new RuntimeException("Invalid code.");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        tokenRepository.delete(resetToken); // nettoyage
    }
}