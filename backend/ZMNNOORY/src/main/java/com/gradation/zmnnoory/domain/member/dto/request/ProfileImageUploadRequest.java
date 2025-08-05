package com.gradation.zmnnoory.domain.member.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 프로필 이미지 업로드 요청 DTO
 */
@Getter
@NoArgsConstructor
public class ProfileImageUploadRequest {

    @NotBlank(message = "파일명은 필수입니다.")
    private String fileName;

    @NotBlank(message = "컨텐츠 타입은 필수입니다.")
    private String contentType;

    @Builder
    public ProfileImageUploadRequest(String fileName, String contentType) {
        this.fileName = fileName;
        this.contentType = contentType;
    }
}