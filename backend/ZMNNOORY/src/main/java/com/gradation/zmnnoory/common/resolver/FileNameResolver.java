package com.gradation.zmnnoory.common.resolver;

import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public class FileNameResolver {

    public String generateUniqueFileName(String originalFileName) {
        String extension = "";
        if (originalFileName != null && originalFileName.contains(".")) {
            extension = originalFileName.substring(originalFileName.lastIndexOf("."));
        }
        return UUID.randomUUID() + extension;
    }
}
