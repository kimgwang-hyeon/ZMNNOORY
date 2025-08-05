package com.gradation.zmnnoory.common.s3;

import com.gradation.zmnnoory.common.resolver.FileNameResolver;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class S3KeyProvider {

    private final FileNameResolver fileNameResolver;
    private final S3Properties s3Properties;

    public String buildKey(Long id, String folder, String originalFileName) {
        String uuidFileName = fileNameResolver.generateUniqueFileName(originalFileName);
        return String.format("%s/%d/%s/%s", s3Properties.getBaseDir(), id, folder, uuidFileName);
    }
}
