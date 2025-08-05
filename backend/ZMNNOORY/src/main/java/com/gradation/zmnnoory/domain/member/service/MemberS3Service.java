package com.gradation.zmnnoory.domain.member.service;

import com.gradation.zmnnoory.common.s3.S3Properties;
import com.gradation.zmnnoory.common.s3.S3Uploader;
import com.gradation.zmnnoory.domain.member.dto.response.MemberResponse;
import com.gradation.zmnnoory.domain.member.dto.response.ProfileImageUrlResponse;
import com.gradation.zmnnoory.domain.member.entity.Member;
import com.gradation.zmnnoory.domain.member.exception.MemberNotFoundException;
import com.gradation.zmnnoory.domain.member.repository.MemberRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 회원 프로필 이미지 관련 S3 서비스
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MemberS3Service {

    private final S3Uploader s3Uploader;
    private final MemberRepository memberRepository;
    private final S3Properties s3Properties;

    /**
     * 프로필 이미지 업로드를 위한 Pre-signed URL을 생성합니다.
     */
    public ProfileImageUrlResponse generateProfileImagePreSignedUrl(
            Long memberId,
            String originalFileName,
            String contentType
    ) {
        // 회원 존재 여부 확인
        memberRepository.findById(memberId)
                .orElseThrow(() -> new MemberNotFoundException("회원을 찾을 수 없습니다."));

        return s3Uploader.generateProfileImagePreSignedUrl(
                memberId,
                originalFileName,
                contentType
        );
    }

    /**
     * 회원의 프로필 이미지 URL을 업데이트합니다.
     */
    @Transactional
    public MemberResponse updateProfileImageUrl(Long memberId, String imageKey) {
        Member member = memberRepository.findById(memberId)
                .orElseThrow(() -> new MemberNotFoundException("회원을 찾을 수 없습니다."));

        // S3 버킷 URL 형식으로 이미지 URL 생성
        String imageUrl = String.format("https://%s.s3.%s.amazonaws.com/%s",
                s3Properties.getBucketName(), s3Properties.getRegion(), imageKey);

        member.updateProfileImageUrl(imageUrl);
        
        log.info("회원 프로필 이미지 URL 업데이트 완료 - memberId: {}, imageUrl: {}", memberId, imageUrl);
        
        return MemberResponse.of(member);
    }
}