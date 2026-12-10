package com.turnosia.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.turnosia.domain.AppUser;
import com.turnosia.dto.CreateUserRequest;
import com.turnosia.dto.UserInfoResponse;
import com.turnosia.repository.AppUserRepository;
import com.turnosia.service.UserManagementService;

import jakarta.validation.Valid;

/**
 * Usuarios del panel (solo ADMIN): listar los del admin actual y crear cuentas.
 */
@RestController
@RequestMapping("/api/users")
public class UserController {

	private final AppUserRepository appUserRepository;
	private final UserManagementService userManagementService;

	public UserController(AppUserRepository appUserRepository, UserManagementService userManagementService) {
		this.appUserRepository = appUserRepository;
		this.userManagementService = userManagementService;
	}

	@GetMapping
	public List<UserInfoResponse> list(@AuthenticationPrincipal UserDetails principal) {
		return userManagementService.listFor(currentAdmin(principal))
			.stream()
			.map(UserInfoResponse::from)
			.toList();
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public UserInfoResponse create(@Valid @RequestBody CreateUserRequest request,
			@AuthenticationPrincipal UserDetails principal) {
		AppUser created = userManagementService.createByAdmin(currentAdmin(principal),
				request.displayName(), request.email(), request.role());
		return UserInfoResponse.from(created);
	}

	private AppUser currentAdmin(UserDetails principal) {
		return appUserRepository.findByUsername(principal.getUsername())
			.orElseThrow(() -> new IllegalStateException("Sesión sin usuario en la BD"));
	}
}
