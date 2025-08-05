package com.gradation.zmnnoory.common.s3;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class S3MessageResolver {

    private final S3Properties s3Properties;

    public String getExpirationMessage() {
        return String.format("Pre-signed URL이 생성되었습니다. %d분 내에 업로드를 완료해주세요.",
                s3Properties.getPresignedUrlExpiration().toMinutes());
    }
}
