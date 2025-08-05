package com.gradation.zmnnoory.common.s3;

import com.gradation.zmnnoory.domain.video.exception.VideoUploadFailedException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.PresignedPutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.model.PutObjectPresignRequest;

/**
 * S3 업로드 기능을 제공하는 클래스
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class S3Uploader {

    private final S3Properties s3Properties;
    private final S3Presigner presigner;

    public String generatePresignedUrl(String key, String contentType) {
        try {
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
            return presignedRequest.url().toString();

        } catch (Exception e) {
            log.error("Pre-signed URL 생성 실패 - key: {}, contentType: {}, error: {}", key, contentType, e.getMessage(), e);
            throw new VideoUploadFailedException();
        }
    }
}
