package com.turnosia.service;

import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.turnosia.domain.AppUser;
import com.turnosia.repository.AppUserRepository;

/**
 * Usuarios del panel: un admin crea cuentas (rol ADMIN o USER); un visitante
 * puede auto-registrarse como USER eligiendo su admin. Las cuentas nuevas no
 * tienen contraseña local: entran con Google (el correo es la llave).
 */
@Service
public class UserManagementService {

	private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

	private final AppUserRepository appUserRepository;

	public UserManagementService(AppUserRepository appUserRepository) {
		this.appUserRepository = appUserRepository;
	}

	@Transactional
	public AppUser createByAdmin(AppUser admin, String displayName, String email, String role) {
		requireAdmin(admin);
		if (!"ADMIN".equals(role) && !"USER".equals(role)) {
			throw new BusinessRuleException("INVALID_ROLE", "El rol debe ser ADMIN o USER");
		}
		AppUser parent = "ADMIN".equals(role) ? null : admin;
		return appUserRepository.save(buildUser(displayName, email, parent, role));
	}

	@Transactional
	public AppUser register(String displayName, String email, Long adminId) {
		AppUser admin = appUserRepository.findById(adminId)
			.orElseThrow(() -> new BusinessRuleException("ADMIN_NOT_FOUND", "El admin elegido no existe"));
		if (!"ADMIN".equals(admin.getRole())) {
			throw new BusinessRuleException("ADMIN_NOT_FOUND", "El admin elegido no existe");
		}
		return appUserRepository.save(buildUser(displayName, email, admin, "USER"));
	}

	@Transactional(readOnly = true)
	public List<AppUser> listFor(AppUser admin) {
		requireAdmin(admin);
		return appUserRepository.findAllByAdminIdOrderByCreatedAtAsc(admin.getId());
	}

	/** Admin disponibles para el registro público (solo nombre visible). */
	@Transactional(readOnly = true)
	public List<AppUser> listAdmins() {
		return appUserRepository.findAllByRoleOrderByCreatedAtAsc("ADMIN");
	}

	private AppUser buildUser(String displayName, String email, AppUser admin, String role) {
		String cleanName = displayName == null ? "" : displayName.trim();
		if (cleanName.isEmpty() || cleanName.length() > 120) {
			throw new BusinessRuleException("DISPLAY_NAME_REQUIRED", "Escribe el nombre (máx. 120 letras)");
		}
		String cleanEmail = email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
		if (!EMAIL.matcher(cleanEmail).matches() || cleanEmail.length() > 254) {
			throw new BusinessRuleException("EMAIL_INVALID", "El correo no es válido");
		}
		if (appUserRepository.findByEmail(cleanEmail).isPresent()) {
			throw new BusinessRuleException("EMAIL_TAKEN", "Ya hay una cuenta con ese correo");
		}
		return new AppUser(uniqueUsername(cleanEmail), cleanName, cleanEmail, admin, role);
	}

	/** Username técnico derivado del correo; con sufijo si ya existe. */
	private String uniqueUsername(String email) {
		String base = email.substring(0, email.indexOf('@')).replaceAll("[^a-z0-9]", "");
		if (base.isEmpty()) {
			base = "usuario";
		}
		String candidate = base;
		int suffix = 2;
		while (appUserRepository.findByUsername(candidate).isPresent()) {
			candidate = base + "-" + suffix;
			suffix++;
		}
		return candidate;
	}

	private static void requireAdmin(AppUser user) {
		if (!"ADMIN".equals(user.getRole())) {
			throw new BusinessRuleException("ADMIN_REQUIRED", "Solo un admin puede hacer esto");
		}
	}
}
