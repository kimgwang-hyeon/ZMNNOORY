package com.gradation.zmnnoory.common.util;

import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public class FileNameUniqueUtil {

    public String generateUniqueFileName(String originalFileName) {
        String extension = "";
        if (originalFileName != null && originalFileName.contains(".")) {
            extension = originalFileName.substring(originalFileName.lastIndexOf("."));
        }
        return UUID.randomUUID().toString() + extension;
    }
}
