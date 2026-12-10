package com.turnosia.dto;

import com.turnosia.domain.AppUser;

public record UserInfoResponse(Long id, String username, String displayName, String email, String role) {

	public static UserInfoResponse from(AppUser user) {
		return new UserInfoResponse(user.getId(), user.getUsername(), user.getDisplayName(), user.getEmail(),
				user.getRole());
	}
}
