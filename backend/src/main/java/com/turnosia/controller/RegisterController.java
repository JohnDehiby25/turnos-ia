package com.turnosia.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.turnosia.domain.AppUser;
import com.turnosia.dto.AdminOptionResponse;
import com.turnosia.dto.RegisterUserRequest;
import com.turnosia.dto.UserInfoResponse;
import com.turnosia.service.UserManagementService;

import jakarta.validation.Valid;

/**
 * Registro público: un visitante elige su admin y crea una cuenta USER que
 * luego usa para entrar con Google. No expone correos ni más datos de admins.
 */
@RestController
@RequestMapping("/api/register")
public class RegisterController {

	private final UserManagementService userManagementService;

	public RegisterController(UserManagementService userManagementService) {
		this.userManagementService = userManagementService;
	}

	@GetMapping("/admins")
	public List<AdminOptionResponse> admins() {
		return userManagementService.listAdmins().stream().map(AdminOptionResponse::from).toList();
	}

	@PostMapping("/users")
	@ResponseStatus(HttpStatus.CREATED)
	public UserInfoResponse register(@Valid @RequestBody RegisterUserRequest request) {
		AppUser created = userManagementService.register(request.displayName(), request.email(), request.adminId());
		return UserInfoResponse.from(created);
	}
}
