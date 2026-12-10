package com.turnosia.service;

import java.util.Locale;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.turnosia.config.AppProperties;
import com.turnosia.domain.AppUser;
import com.turnosia.repository.AppUserRepository;

/**
 * Sincroniza la usuaria administradora con las variables de entorno
 * ADMIN_USERNAME, ADMIN_PASSWORD y ADMIN_EMAIL al arrancar. Si la contraseña no
 * está definida, no se toca el hash: la cuenta existente conserva el suyo.
 */
@Service
public class AdminUserService {

	private final AppUserRepository appUserRepository;
	private final PasswordEncoder passwordEncoder;
	private final String username;
	private final String password;
	private final String email;

	public AdminUserService(AppUserRepository appUserRepository, PasswordEncoder passwordEncoder,
			AppProperties properties) {
		this.appUserRepository = appUserRepository;
		this.passwordEncoder = passwordEncoder;
		this.username = properties.admin().username();
		this.password = properties.admin().password();
		this.email = properties.admin().email();
	}

	@Transactional
	public void syncFromEnvironment() {
		if (password == null || password.isBlank()) {
			if (hasEmail()) {
				appUserRepository.findByUsername(username).ifPresent(this::syncEmail);
			}
			return;
		}
		String hash = passwordEncoder.encode(password);
		AppUser admin = appUserRepository.findByUsername(username).orElseGet(() -> {
			AppUser created = new AppUser(username, hash, "ADMIN");
			appUserRepository.save(created);
			return created;
		});
		admin.setPasswordHash(hash);
		syncEmail(admin);
	}

	private boolean hasEmail() {
		return email != null && !email.isBlank();
	}

	private void syncEmail(AppUser admin) {
		if (!hasEmail()) {
			return;
		}
		String cleanEmail = email.trim().toLowerCase(Locale.ROOT);
		if (cleanEmail.equals(admin.getEmail())) {
			return;
		}
		if (appUserRepository.findByEmail(cleanEmail)
			.filter(other -> !other.getUsername().equals(admin.getUsername()))
			.isPresent()) {
			throw new BusinessRuleException("EMAIL_TAKEN", "El correo de ADMIN_EMAIL ya está en uso");
		}
		admin.setEmail(cleanEmail);
	}
}
