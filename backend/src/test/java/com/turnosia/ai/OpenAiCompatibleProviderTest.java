package com.turnosia.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.messages.SystemMessage;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.prompt.Prompt;

class OpenAiCompatibleProviderTest {

	@Test
	void answer_llamaAlModeloConSistemaYUsuario_yDevuelveElTexto() {
		ChatModel chatModel = mock(ChatModel.class);
		when(chatModel.call(any(Prompt.class)))
			.thenReturn(new ChatResponse(List.of(new Generation(new AssistantMessage("hola, bienvenida")))));
		var provider = new OpenAiCompatibleProvider(chatModel);

		String result = provider.answer("sistema", "usuario");

		assertThat(result).isEqualTo("hola, bienvenida");
		var captor = ArgumentCaptor.forClass(Prompt.class);
		verify(chatModel).call(captor.capture());
		assertThat(captor.getValue().getInstructions()).hasSize(2);
		assertThat(captor.getValue().getInstructions().get(0)).isInstanceOfSatisfying(SystemMessage.class,
				message -> assertThat(message.getText()).isEqualTo("sistema"));
		assertThat(captor.getValue().getInstructions().get(1)).isInstanceOfSatisfying(UserMessage.class,
				message -> assertThat(message.getText()).isEqualTo("usuario"));
	}

	@Test
	void answer_modeloSinResultados_lanzaLlmException() {
		ChatModel chatModel = mock(ChatModel.class);
		when(chatModel.call(any(Prompt.class))).thenReturn(new ChatResponse(List.of()));
		var provider = new OpenAiCompatibleProvider(chatModel);

		assertThatThrownBy(() -> provider.answer("sistema", "usuario"))
			.isInstanceOf(LlmException.class)
			.hasMessageContaining("no devolvió respuesta");
	}
}
