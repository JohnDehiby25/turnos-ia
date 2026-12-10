package com.turnosia.controller;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.turnosia.repository.AppUserRepository;
import com.turnosia.service.UserManagementService;

/**
 * Validación de la petición (400). El flujo completo con sesión real se cubre en
 * SecurityIntegrationTest (401/403/201).
 */
@WebMvcTest(UserController.class)
class UserControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private AppUserRepository appUserRepository;

	@MockitoBean
	private UserManagementService userManagementService;

	@Test
	void create_correoInvalido_returns400() throws Exception {
		mockMvc.perform(post("/api/users").with(user("admin").roles("ADMIN"))
				.contentType(APPLICATION_JSON)
				.content("""
						{"displayName":"Ana","email":"sin-arroba","role":"USER"}
						"""))
			.andExpect(status().isBadRequest());
	}

	@Test
	void create_sinNombre_returns400() throws Exception {
		mockMvc.perform(post("/api/users").with(user("admin").roles("ADMIN"))
				.contentType(APPLICATION_JSON)
				.content("""
						{"displayName":"","email":"ana@salon.com","role":"USER"}
						"""))
			.andExpect(status().isBadRequest());
	}

	@Test
	void create_sinRol_returns400() throws Exception {
		mockMvc.perform(post("/api/users").with(user("admin").roles("ADMIN"))
				.contentType(APPLICATION_JSON)
				.content("""
						{"displayName":"Ana","email":"ana@salon.com"}
						"""))
			.andExpect(status().isBadRequest());
	}

	@Test
	void create_correoMuyLargo_returns400() throws Exception {
		mockMvc.perform(post("/api/users").with(user("admin").roles("ADMIN"))
				.contentType(APPLICATION_JSON)
				.content("""
						{"displayName":"Ana","email":"%s@salon.com","role":"USER"}
						""".formatted("a".repeat(255))))
			.andExpect(status().isBadRequest());
	}
}
