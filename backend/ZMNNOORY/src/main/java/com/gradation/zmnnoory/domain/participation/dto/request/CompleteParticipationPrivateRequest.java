package com.gradation.zmnnoory.domain.participation.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CompleteParticipationPrivateRequest(
        @NotBlank(message = "이메일은 필수입니다.")
        String email,

        @NotBlank(message = "게임 제목은 필수입니다.")
        String gameTitle
) {
}