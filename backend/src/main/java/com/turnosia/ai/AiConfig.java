package com.turnosia.ai;

import java.util.List;

import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.model.tool.ToolCallingManager;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.ai.openai.OpenAiChatOptions;
import org.springframework.ai.tool.method.MethodToolCallbackProvider;
import org.springframework.ai.tool.resolution.StaticToolCallbackResolver;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.util.StringUtils;

import com.turnosia.ai.tools.CancelAppointmentTool;
import com.turnosia.ai.tools.CreateAppointmentTool;
import com.turnosia.ai.tools.GetAvailabilityTool;
import com.turnosia.ai.tools.GetIncomeSummaryTool;
import com.turnosia.ai.tools.ListAppointmentsTool;
import com.turnosia.ai.tools.ListServicesTool;
import com.turnosia.ai.tools.RescheduleAppointmentTool;
import com.turnosia.ai.tools.SetAppointmentStatusTool;
import com.turnosia.ai.tools.SetDayOpenTool;

/**
 * Crea la capa de IA solo si hay proveedor configurado (LLM_API_KEY y LLM_MODEL).
 * Sin esas variables la app arranca normal, sin beans de IA.
 *
 * <p>Variables (en {@code .env} o del entorno):
 * <ul>
 * <li>{@code LLM_API_KEY} — clave del proveedor (obligatoria)</li>
 * <li>{@code LLM_MODEL} — nombre del modelo, p. ej. {@code llama-3.3-70b-versatile} (Groq)
 * o {@code openai/gpt-4o-mini} (OpenRouter) (obligatoria)</li>
 * <li>{@code LLM_BASE_URL} — opcional; solo para endpoints compatibles con OpenAI
 * (Groq: {@code https://api.groq.com/openai/v1}, Ollama local:
 * {@code http://localhost:11434/v1}). Sin valor se usa la de OpenAI.</li>
 * </ul>
 */
@Configuration
public class AiConfig {

	private static final String LLM_ENABLED = "'${LLM_API_KEY:}' != '' and '${LLM_MODEL:}' != ''";

	@Bean
	ToolCallingManager toolCallingManager(
			ListAppointmentsTool listAppointments,
			GetAvailabilityTool availability,
			CreateAppointmentTool create,
			CancelAppointmentTool cancel,
			RescheduleAppointmentTool reschedule,
			SetAppointmentStatusTool setStatus,
			SetDayOpenTool setDayOpen,
			ListServicesTool listServices,
			GetIncomeSummaryTool incomeSummary) {
		var callbacks = MethodToolCallbackProvider.builder()
			.toolObjects(listAppointments, availability, create, cancel, reschedule, setStatus, setDayOpen,
					listServices, incomeSummary)
			.build()
			.getToolCallbacks();
		return ToolCallingManager.builder()
			.toolCallbackResolver(new StaticToolCallbackResolver(List.of(callbacks)))
			.build();
	}

	@Bean
	@ConditionalOnExpression(LLM_ENABLED)
	ChatModel chatModel(
			@Value("${LLM_API_KEY}") String apiKey,
			@Value("${LLM_BASE_URL:}") String baseUrl,
			@Value("${LLM_MODEL}") String model,
			ToolCallingManager toolCallingManager) {
		var options = OpenAiChatOptions.builder()
			.apiKey(apiKey)
			.model(model)
			// Bot predecible: respuestas estables, sin creatividad.
			.temperature(0.3);
		if (StringUtils.hasText(baseUrl)) {
			options = options.baseUrl(baseUrl);
		}
		return OpenAiChatModel.builder()
			.options(options.build())
			.toolCallingManager(toolCallingManager)
			.build();
	}

	@Bean
	@ConditionalOnExpression(LLM_ENABLED)
	OpenAiCompatibleProvider llmProvider(ChatModel chatModel) {
		return new OpenAiCompatibleProvider(chatModel);
	}

	@Bean
	@ConditionalOnExpression(LLM_ENABLED)
	AssistantService assistantService(LlmProvider provider) {
		return new AssistantService(provider);
	}
}
