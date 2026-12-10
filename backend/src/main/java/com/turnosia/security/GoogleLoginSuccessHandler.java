package com.turnosia.security;

import java.io.IOException;
import java.util.Locale;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Component;

import com.turnosia.domain.AppUser;
import com.turnosia.repository.AppUserRepository;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

/**
 * Tras autenticarse con Google, intercambia la sesión de OAuth por la sesión
 * local del usuario: busca la cuenta por correo y entra con su rol. Un correo
 * no registrado no entra (y se limpia la sesión de Google).
 */
@Component
public class GoogleLoginSuccessHandler implements AuthenticationSuccessHandler {

	private final AppUserRepository appUserRepository;
	private final SecurityContextRepository securityContextRepository;

	public GoogleLoginSuccessHandler(AppUserRepository appUserRepository,
			SecurityContextRepository securityContextRepository) {
		this.appUserRepository = appUserRepository;
		this.securityContextRepository = securityContextRepository;
	}

	@Override
	public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
			Authentication authentication) throws IOException {
		String email = emailOf(authentication);
		AppUser user = email == null
				? null
				: appUserRepository.findByEmail(email.toLowerCase(Locale.ROOT)).orElse(null);
		if (user == null) {
			SecurityContextHolder.clearContext();
			HttpSession session = request.getSession(false);
			if (session != null) {
				session.invalidate();
			}
			response.sendRedirect("/login?error=google");
			return;
		}
		UserDetails details = User.withUsername(user.getUsername())
			.password(user.getPasswordHash() == null ? "" : user.getPasswordHash())
			.roles(user.getRole())
			.build();
		UsernamePasswordAuthenticationToken token = UsernamePasswordAuthenticationToken.authenticated(details, null,
				details.getAuthorities());
		SecurityContext context = SecurityContextHolder.createEmptyContext();
		context.setAuthentication(token);
		securityContextRepository.saveContext(context, request, response);
		response.sendRedirect("/");
	}

	private static String emailOf(Authentication authentication) {
		if (authentication instanceof OAuth2AuthenticationToken oauth
				&& oauth.getPrincipal() instanceof OAuth2User oauthUser) {
			Object email = oauthUser.getAttribute("email");
			return email == null ? null : email.toString();
		}
		return null;
	}
}
