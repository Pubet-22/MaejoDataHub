package com.example.demo.repository;

import com.example.demo.entity.DataOwner;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DataOwnerRepository extends JpaRepository<DataOwner, String> {
}