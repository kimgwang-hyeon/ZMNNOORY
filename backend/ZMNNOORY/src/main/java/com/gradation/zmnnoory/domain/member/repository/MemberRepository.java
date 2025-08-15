package com.gradation.zmnnoory.domain.member.repository;

import com.gradation.zmnnoory.domain.member.entity.Member;
import io.lettuce.core.dynamic.annotation.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface MemberRepository extends JpaRepository<Member,Long> {

    Optional<Member> findByEmail(String email);
    Optional<Member> findByNickname(String nickname);

    boolean existsByEmail(String email);
    boolean existsByNickname(String nickname);

    @Query(value = "select m from Member m",
           countQuery = "select count(m) from Member m")
    Page<Member> findAllByPage(Pageable pageable);

    @Query("""
        SELECT m
        FROM Member m
        WHERE EXTRACT(YEAR FROM m.birthday) = :year
        ORDER BY m.nickname ASC
    """)
    Page<Member> findByBirthYear(@Param("year") int year, Pageable pageable);
}
