package com.turnosia.ai;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;

/**
 * Verifica que la capa de IA solo existe cuando hay proveedor configurado.
 * Contexto mínimo (solo AiConfig), sin BD ni red: construir el cliente no llama
 * al proveedor.
 */
@SpringBootTest(
		classes = AiConfig.class,
		// Aísla del .env local para que estos tests no dependan de la máquina.
		properties = "spring.config.import=")
class AiConfigTest {

	@Test
	void config_sinLlaves_noCreaBeansDeIa(ApplicationContext context) {
		assertThat(context.getBeansOfType(LlmProvider.class)).isEmpty();
		assertThat(context.getBeansOfType(AssistantService.class)).isEmpty();
	}
}
