package com.gradation.zmnnoory.common.s3;

import lombok.Getter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * S3 관련 설정 속성을 관리하는 클래스
 */
@Getter
@Component
public class S3Properties {

    @Value("${aws.s3.region}")
    private String region;

    @Value("${aws.s3.base-dir}")
    private String baseDir;

    @Value("${aws.s3.presigned-url-expiration}")
    private Duration presignedUrlExpiration;

    @Value("${aws.access-key}")
    private String accessKey;

    @Value("${aws.secret-key}")
    private String secretKey;

    @Value("${aws.s3.bucket-name}")
    private String bucketName;
}