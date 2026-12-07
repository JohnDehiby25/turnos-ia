package com.turnosia.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class AssistantServiceTest {

	private LlmProvider provider;
	private AssistantService service;

	@BeforeEach
	void setUp() {
		provider = mock(LlmProvider.class);
		service = new AssistantService(provider);
	}

	@Test
	void answer_mensajeDeLaPersona_pasaPromptDelSistemaYElMensaje() {
		when(provider.answer(anyString(), anyString())).thenReturn("respuesta");

		service.answer("¿cuánto vale un cepillado?");

		verify(provider).answer(contains("salón de belleza"), eq("¿cuánto vale un cepillado?"));
	}

	@Test
	void answer_proveedorResponde_devuelveElTexto() {
		when(provider.answer(anyString(), anyString())).thenReturn("El cepillado vale $ 35.000.");

		String result = service.answer("precios");

		assertThat(result).isEqualTo("El cepillado vale $ 35.000.");
	}

	@Test
	void answer_proveedorFallaConRuntime_loEnvuelveEnLlmException() {
		when(provider.answer(anyString(), anyString())).thenThrow(new IllegalStateException("timeout"));

		assertThatThrownBy(() -> service.answer("hola"))
			.isInstanceOf(LlmException.class)
			.hasMessageContaining("no está disponible");
	}

	@Test
	void answer_proveedorFallaConLlmException_laPropagaSinEnvolver() {
		var expected = new LlmException("El modelo no devolvió respuesta");
		when(provider.answer(anyString(), anyString())).thenThrow(expected);

		assertThatThrownBy(() -> service.answer("hola")).isSameAs(expected);
	}
}
