package com.turnosia.ai;

import com.turnosia.ai.prompts.AssistantPrompts;

/**
 * Punto de entrada de la capa de IA. En E3-T1 solo responde texto con el rol del
 * bot; las herramientas llegan en E3-T2. Sin proveedor configurado, este bean no
 * existe (ver AiConfig) y el resto de la app arranca normal.
 */
public class AssistantService {

	private final LlmProvider provider;

	public AssistantService(LlmProvider provider) {
		this.provider = provider;
	}

	public String answer(String userMessage) {
		try {
			return provider.answer(AssistantPrompts.SYSTEM, userMessage);
		}
		catch (LlmException e) {
			throw e;
		}
		catch (RuntimeException e) {
			throw new LlmException("El asistente no está disponible en este momento.", e);
		}
	}
}
