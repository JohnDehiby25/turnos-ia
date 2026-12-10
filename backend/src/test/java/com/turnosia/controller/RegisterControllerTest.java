package com.turnosia.controller;

import static org.mockito.Mockito.when;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.turnosia.domain.AppUser;
import com.turnosia.service.UserManagementService;

@WebMvcTest(RegisterController.class)
class RegisterControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private UserManagementService userManagementService;

	@Test
	void admins_publico_devuelveSoloNombreVisible() throws Exception {
		when(userManagementService.listAdmins()).thenReturn(List.of(
				new AppUser("admin", "La Dueña", null, null, "ADMIN")));

		mockMvc.perform(get("/api/register/admins"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$[0].label").value("La Dueña"));
	}

	@Test
	void register_solicitudValida_returns201() throws Exception {
		when(userManagementService.register("Ana Pérez", "ana@salon.com", 1L))
			.thenReturn(new AppUser("anaperez", "Ana Pérez", "ana@salon.com",
					new AppUser("admin", "hash", "ADMIN"), "USER"));

		mockMvc.perform(post("/api/register/users")
				.contentType(APPLICATION_JSON)
				.content("""
						{"displayName":"Ana Pérez","email":"ana@salon.com","adminId":1}
						"""))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.role").value("USER"))
			.andExpect(jsonPath("$.email").value("ana@salon.com"));
	}

	@Test
	void register_sinAdminId_returns400() throws Exception {
		mockMvc.perform(post("/api/register/users")
				.contentType(APPLICATION_JSON)
				.content("""
						{"displayName":"Ana","email":"ana@salon.com"}
						"""))
			.andExpect(status().isBadRequest());
	}

	@Test
	void register_correoInvalido_returns400() throws Exception {
		mockMvc.perform(post("/api/register/users")
				.contentType(APPLICATION_JSON)
				.content("""
						{"displayName":"Ana","email":"no","adminId":1}
						"""))
			.andExpect(status().isBadRequest());
	}
}
