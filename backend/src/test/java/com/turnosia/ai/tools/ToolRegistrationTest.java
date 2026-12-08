package com.turnosia.ai.tools;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.junit.jupiter.api.Test;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.ai.tool.method.MethodToolCallbackProvider;

import com.turnosia.service.AppointmentService;
import com.turnosia.service.AvailabilityService;
import com.turnosia.service.ScheduleService;
import com.turnosia.service.ServiceCatalogService;
import com.turnosia.service.StatsService;

/**
 * Verifica el registro de las tools del bot: nombres exactos y confirmación
 * obligatoria solo en las de escritura.
 */
class ToolRegistrationTest {

	@Test
	void registro_lasNueveHerramientas_tienenNombreExacto() {
		Map<String, ToolCallback> byName = callbacksByTool();

		assertThat(byName.keySet()).containsExactlyInAnyOrder(
				"list_appointments",
				"get_availability",
				"create_appointment",
				"cancel_appointment",
				"reschedule_appointment",
				"set_appointment_status",
				"set_day_open",
				"list_services",
				"get_income_summary");
	}

	@Test
	void registro_herramientasDeEscritura_exigenConfirmacion() {
		Map<String, ToolCallback> byName = callbacksByTool();

		for (String writeTool : new String[] { "create_appointment", "cancel_appointment", "reschedule_appointment",
				"set_appointment_status", "set_day_open" }) {
			assertThat(byName.get(writeTool).getToolMetadata().requiresConfirmation())
				.as("la tool %s debe exigir confirmación", writeTool)
				.isTrue();
		}
	}

	@Test
	void registro_herramientasDeLectura_noExigenConfirmacion() {
		Map<String, ToolCallback> byName = callbacksByTool();

		for (String readTool : new String[] { "list_appointments", "get_availability", "list_services",
				"get_income_summary" }) {
			assertThat(byName.get(readTool).getToolMetadata().requiresConfirmation())
				.as("la tool %s es de solo lectura", readTool)
				.isFalse();
		}
	}

	private static Map<String, ToolCallback> callbacksByTool() {
		var provider = MethodToolCallbackProvider.builder()
			.toolObjects(
					new ListAppointmentsTool(mock(AppointmentService.class)),
					new GetAvailabilityTool(mock(AvailabilityService.class)),
					new CreateAppointmentTool(mock(AppointmentService.class)),
					new CancelAppointmentTool(mock(AppointmentService.class)),
					new RescheduleAppointmentTool(mock(AppointmentService.class)),
					new SetAppointmentStatusTool(mock(AppointmentService.class)),
					new SetDayOpenTool(mock(ScheduleService.class)),
					new ListServicesTool(mock(ServiceCatalogService.class)),
					new GetIncomeSummaryTool(mock(StatsService.class)))
			.build();
		return java.util.stream.Stream.of(provider.getToolCallbacks())
			.collect(Collectors.toMap(callback -> callback.getToolDefinition().name(), Function.identity()));
	}
}
