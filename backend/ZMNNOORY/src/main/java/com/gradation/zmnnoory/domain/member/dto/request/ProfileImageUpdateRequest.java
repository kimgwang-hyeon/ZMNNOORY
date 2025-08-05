package com.gradation.zmnnoory.domain.member.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.springframework.web.multipart.MultipartFile;

/**
 * 프로필 이미지 업데이트 요청 DTO
 */
@Getter
@NoArgsConstructor
public class ProfileImageUpdateRequest {

    @NotBlank(message = "이미지 키는 필수입니다.")
    private MultipartFile multipartFile;

    @Builder
    public ProfileImageUpdateRequest(MultipartFile multipartFile) {
        this.multipartFile = multipartFile;
    }
}