package com.gradation.zmnnoory.domain.participation.service;

import com.gradation.zmnnoory.common.s3.S3KeyProvider;
import com.gradation.zmnnoory.common.s3.S3MessageResolver;
import com.gradation.zmnnoory.common.s3.S3Uploader;
import com.gradation.zmnnoory.domain.member.dto.request.ProfileImageUpdateRequest;
import com.gradation.zmnnoory.domain.member.dto.response.MemberResponse;
import com.gradation.zmnnoory.domain.member.entity.Member;
import com.gradation.zmnnoory.domain.participation.dto.response.VideoPresignedUrlResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * S3 관련 서비스 클래스
 * S3Uploader를 사용하여 S3 관련 기능을 제공합니다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class S3Service {

    private final S3Uploader s3Uploader;
    private final S3KeyProvider s3KeyProvider;
    private final S3MessageResolver s3MessageResolver;

    public MemberResponse generateProfileImagePreSignedUrl(
            Member member,
            ProfileImageUpdateRequest request
    ) {
        String key = s3KeyProvider.buildKey(member.getId(), "profile", request.getMultipartFile().getOriginalFilename());
        String url = s3Uploader.generatePresignedUrl(key, request.getMultipartFile().getContentType());
        member.updateProfileImageUrl(url);
        log.info("프로필 이미지 Pre-signed URL 생성 완료 - memberId: {}, key: {}, url: {}", member.getId(), key, url);


        return MemberResponse.of(member);
    }

    public VideoPresignedUrlResponse generateVideoPreSignedUrl(
            Long participationId,
            Long userId,
            Long gameId,
            String originalFileName,
            String contentType
    ) {
        String key = s3KeyProvider.buildKey(userId, gameId.toString(), originalFileName);
        String url = s3Uploader.generatePresignedUrl(key, contentType);

        log.info("Pre-signed URL 생성 완료 - participationId: {}, key: {}, url: {}", participationId, key, url);

        return VideoPresignedUrlResponse.of(
                participationId,
                url,
                key,
                s3MessageResolver.getExpirationMessage()
        );
    }
}
