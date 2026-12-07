package com.turnosia.ai;

import java.util.List;

import org.springframework.ai.chat.messages.SystemMessage;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.prompt.Prompt;

/**
 * Adaptador para cualquier API compatible con OpenAI (OpenAI, Groq, OpenRouter,
 * Ollama…): la URL base, la clave y el modelo se configuran por variables de
 * entorno (ver AiConfig).
 */
public class OpenAiCompatibleProvider implements LlmProvider {

	private final ChatModel chatModel;

	public OpenAiCompatibleProvider(ChatModel chatModel) {
		this.chatModel = chatModel;
	}

	@Override
	public String answer(String systemPrompt, String userMessage) {
		var prompt = new Prompt(List.of(new SystemMessage(systemPrompt), new UserMessage(userMessage)));
		ChatResponse response = chatModel.call(prompt);
		Generation result = response.getResult();
		if (result == null || result.getOutput() == null) {
			throw new LlmException("El modelo no devolvió respuesta");
		}
		return result.getOutput().getText();
	}
}
