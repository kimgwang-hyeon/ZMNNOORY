package com.gradation.zmnnoory.common.util;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * S3 관련 유틸리티 기능을 제공하는 클래스
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class S3Util {

    /**
     * 원본 파일명을 기반으로 고유한 파일명을 생성합니다.
     */
    public String generateUniqueFileName(String originalFileName) {
        String extension = "";
        if (originalFileName != null && originalFileName.contains(".")) {
            extension = originalFileName.substring(originalFileName.lastIndexOf("."));
        }
        return UUID.randomUUID().toString() + extension;
    }
}