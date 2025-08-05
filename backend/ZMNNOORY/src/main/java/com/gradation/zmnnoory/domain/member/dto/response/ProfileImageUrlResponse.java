package com.gradation.zmnnoory.domain.member.dto.response;

import lombok.Builder;
import lombok.Getter;

/**
 * 프로필 이미지 업로드를 위한 Pre-signed URL 응답 DTO
 */
@Getter
public class ProfileImageUrlResponse {

    private final Long memberId;
    private final String presignedUrl;
    private final String key;
    private final String message;

    @Builder
    private ProfileImageUrlResponse(Long memberId, String presignedUrl, String key, String message) {
        this.memberId = memberId;
        this.presignedUrl = presignedUrl;
        this.key = key;
        this.message = message;
    }

    public static ProfileImageUrlResponse of(
            Long memberId,
            String presignedUrl,
            String key,
            String message
    ) {
        return ProfileImageUrlResponse.builder()
                .memberId(memberId)
                .presignedUrl(presignedUrl)
                .key(key)
                .message(message)
                .build();
    }
}