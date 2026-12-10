package com.turnosia.dto;

import com.turnosia.domain.AppUser;

/** Opción de admin para el registro público: solo el nombre visible, sin correos. */
public record AdminOptionResponse(Long id, String label) {

	public static AdminOptionResponse from(AppUser admin) {
		String label = admin.getDisplayName() == null || admin.getDisplayName().isBlank()
				? admin.getUsername()
				: admin.getDisplayName();
		return new AdminOptionResponse(admin.getId(), label);
	}
}
