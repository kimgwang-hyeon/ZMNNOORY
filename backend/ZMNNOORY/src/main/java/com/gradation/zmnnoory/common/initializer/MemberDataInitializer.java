package com.gradation.zmnnoory.common.initializer;

import com.gradation.zmnnoory.domain.member.entity.Gender;
import com.gradation.zmnnoory.domain.member.entity.Member;
import com.gradation.zmnnoory.domain.member.entity.Role;
import com.gradation.zmnnoory.domain.member.repository.MemberRepository;
import com.gradation.zmnnoory.domain.member.resolver.PasswordResolver;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDate;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Slf4j
@Service
@Profile("local")
@RequiredArgsConstructor
public class MemberDataInitializer implements ApplicationRunner {

    private final static int BULk_INSERT_SIZE = 2000;
    private final static int EXECUTE_COUNT = 6000;

    private final CountDownLatch latch = new CountDownLatch(EXECUTE_COUNT);

    private final MemberRepository memberRepository;
    private final PasswordResolver passwordResolver;
    private final TransactionTemplate transactionTemplate;

    @Override
    public void run(ApplicationArguments args) throws Exception {
        ExecutorService executorService = Executors.newFixedThreadPool(10);
        if (memberRepository.count() > 0) {
            log.info("Member data already exists.");
            return;
        }
        for (int i = 0; i < EXECUTE_COUNT; i++) {
            executorService.submit(() -> {
                insert();
                latch.countDown();
                log.info("MEMBER latch.getCount() = {}", latch.getCount());
            });
        }
        latch.await();
        executorService.shutdown();
    }

    private void insert() {
        transactionTemplate.executeWithoutResult(status -> {
            final String encodedPassword = passwordResolver.encodePassword("123123123");
            final String[] genders = {"MALE", "FEMALE"};

            for (int i = 0; i < BULk_INSERT_SIZE; i++) {
                Member member = Member.builder()
                        .email(UUID.randomUUID() + "@test.com")
                        .password(encodedPassword)
                        .nickname("TestUser" + UUID.randomUUID())
                        .gender(Gender.from(genders[i % 2]))
                        .birthday(LocalDate.of(1990 + (i % 30), (i % 12) + 1, (i % 28) + 1))
                        .optionalConsent(i % 2 == 0)
                        .recommender(null)
                        .role(Role.USER)
                        .profileImageUrl(null)
                        .build();
                memberRepository.save(member);
            }
        });
    }
}