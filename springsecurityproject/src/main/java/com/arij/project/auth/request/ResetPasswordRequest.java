// ResetPasswordRequest.java
package com.arij.project.auth.request;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ResetPasswordRequest {
      private String email;
    private String otp;
    private String newPassword;
}
