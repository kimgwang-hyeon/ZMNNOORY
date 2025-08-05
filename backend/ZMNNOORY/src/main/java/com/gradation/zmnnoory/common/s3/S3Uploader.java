package com.gradation.zmnnoory.common.s3;

import com.gradation.zmnnoory.domain.member.dto.response.ProfileImageUrlResponse;
import com.gradation.zmnnoory.domain.participation.dto.response.PresignedUrlResponse;
import com.gradation.zmnnoory.domain.video.exception.VideoUploadFailedException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.PresignedPutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.model.PutObjectPresignRequest;

import java.util.UUID;

/**
 * S3 업로드 관련 기능을 제공하는 클래스
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class S3Uploader {

    private final S3Properties s3Properties;
    private final S3Presigner presigner;
    
    /**
     * 원본 파일명을 기반으로 고유한 파일명을 생성합니다.
     */
    private String generateUniqueFileName(String originalFileName) {
        String extension = "";
        if (originalFileName != null && originalFileName.contains(".")) {
            extension = originalFileName.substring(originalFileName.lastIndexOf("."));
        }
        return UUID.randomUUID().toString() + extension;
    }
    
    /**
     * 프로필 이미지 업로드를 위한 Pre-signed URL을 생성합니다.
     * 경로 형식: zmnnoory/userId/profile/image.png
     */
    public ProfileImageUrlResponse generateProfileImagePreSignedUrl(
            Long memberId,
            String originalFileName,
            String contentType
    ) {
        try {
            String uuidFileName = generateUniqueFileName(originalFileName);
            String key = String.format("%s/%d/profile/%s", s3Properties.getBaseDir(), memberId, uuidFileName);

            PutObjectRequest putObjectRequest = PutObjectRequest.builder()
                    .bucket(s3Properties.getBucketName())
                    .key(key)
                    .contentType(contentType)
                    .build();

            PutObjectPresignRequest presignRequest = PutObjectPresignRequest.builder()
                    .signatureDuration(s3Properties.getPresignedUrlExpiration())
                    .putObjectRequest(putObjectRequest)
                    .build();

            PresignedPutObjectRequest presignedRequest = presigner.presignPutObject(presignRequest);

            log.info("프로필 이미지 Pre-signed URL 생성 완료 - memberId: {}, key: {}, url: {}",
                    memberId, key, presignedRequest.url());

            return ProfileImageUrlResponse.of(
                    memberId,
                    presignedRequest.url().toString(),
                    key,
                    "프로필 이미지 업로드를 위한 Pre-signed URL이 생성되었습니다. 15분 내에 업로드를 완료해주세요."
            );

        } catch (Exception e) {
            log.error("프로필 이미지 Pre-signed URL 생성 실패: {}", e.getMessage(), e);
            throw new VideoUploadFailedException();
        }
    }

    /**
     * S3에 파일 업로드를 위한 Pre-signed URL을 생성합니다.
     */
    public PresignedUrlResponse generatePreSignedUrl(
            Long participationId,
            Long userId,
            Long gameId,
            String originalFileName,
            String contentType
    ) {
        try {
            String uuidFileName = generateUniqueFileName(originalFileName);
            String key = String.format("%s/%d/%d/%s", s3Properties.getBaseDir(), userId, gameId, uuidFileName);

            PutObjectRequest putObjectRequest = PutObjectRequest.builder()
                    .bucket(s3Properties.getBucketName())
                    .key(key)
                    .contentType(contentType)
                    .build();

            PutObjectPresignRequest presignRequest = PutObjectPresignRequest.builder()
                    .signatureDuration(s3Properties.getPresignedUrlExpiration())
                    .putObjectRequest(putObjectRequest)
                    .build();

            PresignedPutObjectRequest presignedRequest = presigner.presignPutObject(presignRequest);

            log.info("Pre-signed URL 생성 완료 - participationId: {}, key: {}, url: {}",
                    participationId, key, presignedRequest.url());

            return PresignedUrlResponse.of(
                    participationId,
                    presignedRequest.url().toString(),
                    key,
                    "Pre-signed URL이 생성되었습니다. 15분 내에 업로드를 완료해주세요."
            );

        } catch (Exception e) {
            log.error("Pre-signed URL 생성 실패: {}", e.getMessage(), e);
            throw new VideoUploadFailedException();
        }
    }
}