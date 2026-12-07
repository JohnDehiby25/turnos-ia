package com.turnosia.ai;

/**
 * Proveedor de LLM: capa de abstracción para poder cambiar de proveedor
 * (OpenAI, Groq, OpenRouter, Ollama…) sin tocar el resto del sistema.
 */
public interface LlmProvider {

	/**
	 * Pide una respuesta al modelo con un prompt del sistema y el mensaje de la
	 * persona. Devuelve el texto generado.
	 */
	String answer(String systemPrompt, String userMessage);
}
