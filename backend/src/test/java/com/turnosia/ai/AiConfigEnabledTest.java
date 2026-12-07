package com.turnosia.ai;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;

/**
 * Con LLM_API_KEY y LLM_MODEL definidas, la capa de IA se crea. Sin llamadas de
 * red: solo se construyen los beans.
 */
@SpringBootTest(classes = AiConfig.class, properties = {
		"spring.config.import=",
		"LLM_API_KEY=clave-de-prueba",
		"LLM_MODEL=modelo-de-prueba",
})
class AiConfigEnabledTest {

	@Test
	void config_conLlaveYModelo_creaProviderYServicio(ApplicationContext context) {
		assertThat(context.getBeansOfType(LlmProvider.class)).isNotEmpty();
		assertThat(context.getBeansOfType(AssistantService.class)).isNotEmpty();
	}
}
