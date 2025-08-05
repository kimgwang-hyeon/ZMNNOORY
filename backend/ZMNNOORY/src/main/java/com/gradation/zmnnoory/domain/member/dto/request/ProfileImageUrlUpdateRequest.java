package com.gradation.zmnnoory.domain.member.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 프로필 이미지 URL 업데이트 요청 DTO
 */
@Getter
@NoArgsConstructor
public class ProfileImageUrlUpdateRequest {

    @NotBlank(message = "이미지 키는 필수입니다.")
    private String imageKey;

    @Builder
    public ProfileImageUrlUpdateRequest(String imageKey) {
        this.imageKey = imageKey;
    }
}