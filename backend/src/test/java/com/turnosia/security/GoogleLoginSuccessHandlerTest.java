package com.turnosia.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.context.SecurityContextRepository;

import com.turnosia.domain.AppUser;
import com.turnosia.repository.AppUserRepository;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

class GoogleLoginSuccessHandlerTest {

	private AppUserRepository appUserRepository;
	private SecurityContextRepository securityContextRepository;
	private GoogleLoginSuccessHandler handler;

	private HttpServletRequest request;
	private HttpServletResponse response;

	@BeforeEach
	void setUp() {
		appUserRepository = mock(AppUserRepository.class);
		securityContextRepository = mock(SecurityContextRepository.class);
		handler = new GoogleLoginSuccessHandler(appUserRepository, securityContextRepository);
		request = mock(HttpServletRequest.class);
		response = mock(HttpServletResponse.class);
	}

	@Test
	void onAuthenticationSuccess_correoRegistrado_entraConRolYRedirigeALaRaiz() throws Exception {
		when(appUserRepository.findByEmail("ana@salon.com"))
			.thenReturn(Optional.of(new AppUser("anaperez", "Ana Pérez", "ana@salon.com", null, "USER")));

		handler.onAuthenticationSuccess(request, response, googleAuth("ana@salon.com"));

		ArgumentCaptor<SecurityContext> captor = ArgumentCaptor.forClass(SecurityContext.class);
		verify(securityContextRepository).saveContext(captor.capture(), any(), any());
		Authentication saved = captor.getValue().getAuthentication();
		assertThat(saved.getName()).isEqualTo("anaperez");
		assertThat(saved.getAuthorities()).extracting(authority -> authority.getAuthority())
			.containsExactly("ROLE_USER");
		verify(response).sendRedirect("/");
	}

	@Test
	void onAuthenticationSuccess_correoNoRegistrado_limpiaSesionYRedirigeAlLoginConError() throws Exception {
		when(appUserRepository.findByEmail("nadie@salon.com")).thenReturn(Optional.empty());
		HttpSession session = mock(HttpSession.class);
		when(request.getSession(false)).thenReturn(session);

		handler.onAuthenticationSuccess(request, response, googleAuth("nadie@salon.com"));

		verify(session).invalidate();
		verify(securityContextRepository, never()).saveContext(any(), any(), any());
		verify(response).sendRedirect("/login?error=google");
	}

	@Test
	void onAuthenticationSuccess_sinCorreoEnGoogle_redirigeAlLoginConError() throws Exception {
		OAuth2User user = new DefaultOAuth2User(List.of(), Map.of("name", "Sin Correo"), "name");
		Authentication auth = new OAuth2AuthenticationToken(user, user.getAuthorities(), "google");

		handler.onAuthenticationSuccess(request, response, auth);

		verify(securityContextRepository, never()).saveContext(any(), any(), any());
		verify(response).sendRedirect("/login?error=google");
	}

	@Test
	void onAuthenticationSuccess_correoConMayusculas_loNormaliza() throws Exception {
		when(appUserRepository.findByEmail("ana@salon.com"))
			.thenReturn(Optional.of(new AppUser("anaperez", "Ana Pérez", "ana@salon.com", null, "USER")));

		handler.onAuthenticationSuccess(request, response, googleAuth("ANA@Salon.com"));

		verify(securityContextRepository).saveContext(any(), any(), any());
		verify(response).sendRedirect("/");
	}

	private static Authentication googleAuth(String email) {
		OAuth2User user = new DefaultOAuth2User(List.of(), Map.of("email", email), "email");
		return new OAuth2AuthenticationToken(user, user.getAuthorities(), "google");
	}
}
