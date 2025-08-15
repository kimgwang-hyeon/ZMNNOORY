package com.gradation.zmnnoory.domain.member.controller;

import com.gradation.zmnnoory.common.dto.BaseResponse;
import com.gradation.zmnnoory.domain.member.annotation.AdminOnly;
import com.gradation.zmnnoory.domain.member.annotation.LoginMember;
import com.gradation.zmnnoory.domain.member.dto.MemberUpdateRequest;
import com.gradation.zmnnoory.domain.member.dto.request.LoginRequest;
import com.gradation.zmnnoory.domain.member.dto.request.PasswordUpdateRequest;
import com.gradation.zmnnoory.domain.member.dto.request.SignUpRequest;
import com.gradation.zmnnoory.domain.member.dto.response.MemberResponse;
import com.gradation.zmnnoory.domain.member.dto.response.MeResponse;
import com.gradation.zmnnoory.domain.member.entity.Member;
import com.gradation.zmnnoory.domain.member.service.MemberService;
import com.gradation.zmnnoory.domain.member.service.MemberProfileImageService;
import com.gradation.zmnnoory.domain.participation.dto.response.PresignedUrlResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 모든 응답은 common.handler.ApiResponseHandler 에서 후처리됨
 */
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/members")
@Tag(name = "사용자 API", description = "사용자 관련 API")
public class MemberController {

    private final MemberService memberService;
    private final MemberProfileImageService memberProfileImageService;

    @Operation(summary = "닉네임 중복 체크", description = "주어진 닉네임이 사용 가능한지 확인합니다.")
    @GetMapping("/check-nickname")
    public BaseResponse<Boolean> checkNickname(
            @RequestParam("nickname") String nickname
    ) {
        boolean available = memberService.isNicknameAvailable(nickname);
        return BaseResponse.<Boolean>builder()
                .status(HttpStatus.OK)
                .data(available)
                .build();
    }

    @Operation(summary = "이메일 중복 체크", description = "주어진 이메일이 사용 가능한지 확인합니다.")
    @GetMapping("/check-email")
    public BaseResponse<Boolean> checkEmail(
            @RequestParam("email") String email
    ) {
        boolean available = memberService.isEmailAvailable(email);
        return BaseResponse.<Boolean>builder()
                .status(HttpStatus.OK)
                .data(available)
                .build();
    }

    @PostMapping("/sign-up")
    @Operation(
            summary = "회원가입",
            description = """
                    새로운 사용자를 등록합니다.
                    - 요청 본문에 이메일, 비밀번호, 닉네임 등이 포함됩니다.
                    - 중복된 이메일일 경우 409 Conflict 에러가 발생할 수 있습니다.
                    """
    )
    public BaseResponse<MemberResponse> signUp(
            @RequestBody @Validated SignUpRequest signUpRequest
    ) {
        return BaseResponse.<MemberResponse>builder()
                .status(HttpStatus.CREATED)
                .data(memberService.createMember(signUpRequest))
                .build();
    }

    @Operation(
            summary = "단일 사용자 조회",
            description = """
                    특정 ID를 가진 사용자의 정보를 조회합니다.
                    - `memberId` 경로 파라미터를 기준으로 조회합니다.
                    - 존재하지 않을 경우 404 Not Found 오류가 발생할 수 있습니다.
                    """
    )
    @GetMapping("/{memberId}")
    public BaseResponse<MemberResponse> getMember(
            @PathVariable("memberId") Long memberId
    ) {
        return BaseResponse.<MemberResponse>builder()
                .status(HttpStatus.OK)
                .data(memberService.findById(memberId))
                .build();
    }

    @Operation(
            summary = "내 정보 조회",
            description = """
                    내 정보를 조회합니다.
                    - 로그인이 필요합니다.
                    """
    )
    @GetMapping("/me")
    @Transactional(readOnly = true)
    public BaseResponse<MeResponse> me(
            @LoginMember Member me
    ) {
        return BaseResponse.<MeResponse>builder()
                .status(HttpStatus.OK)
                .data(MeResponse.of(me))
                .build();
    }

    @Operation(
            summary = "전체 사용자 목록 조회 (페이지네이션)",
            description = """
                    시스템에 등록된 모든 사용자의 정보를 페이지네이션 형태로 반환합니다.
                    - page, size, sort 파라미터를 지원합니다. 예: /api/members/all?page=0&size=20&sort=nickname,asc
//                    - 관리자 권한이 있어야만 가능합니다.
//                    - 권한은 운영팀에 문의하세요.
                    """
    )
//    @AdminOnly
    @GetMapping("/all")
    public BaseResponse<Page<MemberResponse>> getMembers(Pageable pageable) {
        return BaseResponse.<Page<MemberResponse>>builder()
                .status(HttpStatus.OK)
                .data(memberService.findAll(pageable))
                .build();
    }

    @GetMapping("/all/birth")
    public BaseResponse<Slice<MemberResponse>> getMembersSlice(
            @RequestParam int year,
            Pageable pageable
    ) {
        return BaseResponse.<Slice<MemberResponse>>builder()
                .status(HttpStatus.OK)
                .data(memberService.findAllByBirthYear(year, pageable))
                .build();
    }

    @GetMapping("/all/birth/cache")
    public BaseResponse<Slice<MemberResponse>> getMembersSliceCached(
            @RequestParam int year,
            Pageable pageable
    ) {
        return BaseResponse.<Slice<MemberResponse>>builder()
                .status(HttpStatus.OK)
                .data(memberService.findAllByBirthYearCache(year, pageable))
                .build();
    }

    @Operation(
            summary = "사용자 정보 수정",
            description = """
                    사용자의 닉네임, 생년월일 등의 정보를 수정합니다.
                    - 이메일을 기준으로 사용자를 식별합니다.
                    - 요청 본문에 수정할 닉네임, 생년월일 정보가 포함되어야 합니다.
                    - 존재하지 않는 이메일일 경우 404 오류가 발생할 수 있습니다.
                    """
    )
    @PutMapping("/{email}")
    public BaseResponse<MemberResponse> updateUserInfo(
            @PathVariable String email,
            @RequestBody @Validated MemberUpdateRequest memberUpdateRequest
    ) {
        return BaseResponse.<MemberResponse>builder()
                .status(HttpStatus.OK)
                .message("업데이트 성공")
                .data(memberService.updateMemberInfoWith(email, memberUpdateRequest))
                .build();
    }

    @Operation(
            summary = "사용자 비밀번호 수정",
            description = """
                    사용자의 비밀번호를 수정합니다.
                    - 이메일을 기준으로 사용자를 식별합니다.
                    - 요청 본문에 수정할 닉네임, 생년월일 정보가 포함되어야 합니다.
                    - 존재하지 않는 이메일일 경우 404 오류가 발생할 수 있습니다.
                    """
    )
    @PatchMapping("/password")
    public BaseResponse<MemberResponse> updateUserPassword(
            @LoginMember Member member,
            @RequestBody @Validated PasswordUpdateRequest passwordUpdateRequest
    ) {
        return BaseResponse.<MemberResponse>builder()
                .status(HttpStatus.OK)
                .data(memberService.updateMemberPassword(member, passwordUpdateRequest))
                .build();
    }

    @Operation(
            summary = "사용자 권한 수정",
            description = """
                    사용자의 권한을 변경합니다.
                    - 관리자 유저만 실행할 수 있습니다.
                    - 권한은 운영팀에 문의하세요
                    """
    )
    @AdminOnly
    @PatchMapping("/admin/role-change/{targetId}")
    public BaseResponse<MemberResponse> updateMemberRole(@PathVariable Long targetId) {
        return BaseResponse.<MemberResponse>builder()
                .status(HttpStatus.OK)
                .message(String.format("%d 유저의 권한을 변경하였습니다.", targetId))
                .data(memberService.updateMemberRole(targetId))
                .build();
    }

    @Operation(
            summary = "프로필 이미지 업로드 URL 생성",
            description = """
                    프로필 이미지 업로드를 위한 Pre-signed URL을 생성합니다.
                    - 마이페이지에서 프로필 이미지 업로드/수정 시 사용합니다.
                    - 반환된 URL로 직접 이미지를 업로드할 수 있습니다.
                    - URL은 15분간 유효합니다.
                    """
    )
    @PostMapping("/profile-image/upload-url")
    public BaseResponse<PresignedUrlResponse> generateProfileImageUploadUrl(
            @RequestParam("fileName") String fileName,
            @RequestParam("contentType") String contentType
    ) {
        PresignedUrlResponse response = memberProfileImageService.generatePreSignedUrlForProfile(
                fileName, contentType);
        
        return BaseResponse.<PresignedUrlResponse>builder()
                .status(HttpStatus.OK)
                .data(response)
                .build();
    }

    @Operation(
            summary = "프로필 이미지 URL 업데이트",
            description = """
                    S3에 업로드된 프로필 이미지의 URL을 사용자 정보에 저장합니다.
                    - 로그인이 필요합니다.
                    - S3 업로드 완료 후 이 API를 호출해야 합니다.
                    """
    )
    @PatchMapping("/profile-image")
    public BaseResponse<String> updateProfileImageUrl(
            @LoginMember Member member,
            @RequestParam("key") String key
    ) {
        String publicUrl = memberProfileImageService.getPublicUrl(key);
        memberService.updateProfileImageUrl(member, publicUrl);
        
        return BaseResponse.<String>builder()
                .status(HttpStatus.OK)
                .message("프로필 이미지가 업데이트되었습니다.")
                .data(publicUrl)
                .build();
    }

    @PostMapping("/login")
    @Operation(
            summary = "로그인",
            description = """
                    사용자 로그인을 처리합니다.
                    - 요청 본문에 이메일과 비밀번호가 포함되어야 합니다.
                    - 인증 성공 시 JWT 토큰이 반환됩니다.
                    - 인증 실패 시 401 Unauthorized 에러가 발생합니다.
                    - 실제 로그인 처리는 JwtLoginFilter에서 수행됩니다.
                    """
    )
    public BaseResponse<String> login(
            @RequestBody @Validated LoginRequest loginRequest
    ) {
        // 이 메서드는 실제로 호출되지 않습니다. JwtLoginFilter에서 처리됩니다.
        // Swagger 문서화를 위한 메서드입니다.
        return BaseResponse.<String>builder()
                .status(HttpStatus.ACCEPTED)
                .data("JWT_TOKEN")
                .build();
    }
}
