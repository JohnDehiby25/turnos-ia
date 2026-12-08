package com.turnosia.ai;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.ai.model.tool.ToolCallingManager;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import com.turnosia.ai.tools.CancelAppointmentTool;
import com.turnosia.ai.tools.CreateAppointmentTool;
import com.turnosia.ai.tools.GetAvailabilityTool;
import com.turnosia.ai.tools.GetIncomeSummaryTool;
import com.turnosia.ai.tools.ListAppointmentsTool;
import com.turnosia.ai.tools.ListServicesTool;
import com.turnosia.ai.tools.RescheduleAppointmentTool;
import com.turnosia.ai.tools.SetAppointmentStatusTool;
import com.turnosia.ai.tools.SetDayOpenTool;
import com.turnosia.service.AppointmentService;
import com.turnosia.service.AvailabilityService;
import com.turnosia.service.ScheduleService;
import com.turnosia.service.ServiceCatalogService;
import com.turnosia.service.StatsService;

/**
 * Verifica que la capa de IA solo existe cuando hay proveedor configurado.
 * Contexto mínimo (AiConfig + tools, servicios mockeados), sin BD ni red:
 * construir el cliente no llama al proveedor.
 */
@SpringBootTest(
		classes = { AiConfig.class, ListAppointmentsTool.class, GetAvailabilityTool.class,
				CreateAppointmentTool.class, CancelAppointmentTool.class, RescheduleAppointmentTool.class,
				SetAppointmentStatusTool.class, SetDayOpenTool.class, ListServicesTool.class,
				GetIncomeSummaryTool.class },
		// Aísla del .env local para que estos tests no dependan de la máquina.
		properties = "spring.config.import=")
class AiConfigTest {

	@MockitoBean
	private AppointmentService appointmentService;

	@MockitoBean
	private AvailabilityService availabilityService;

	@MockitoBean
	private ScheduleService scheduleService;

	@MockitoBean
	private ServiceCatalogService serviceCatalogService;

	@MockitoBean
	private StatsService statsService;

	@Test
	void config_sinLlaves_noCreaBeansDeIa(ApplicationContext context) {
		assertThat(context.getBeansOfType(LlmProvider.class)).isEmpty();
		assertThat(context.getBeansOfType(AssistantService.class)).isEmpty();
		// Las tools del bot existen igual: son solo adaptadores de los service.
		assertThat(context.getBean(ToolCallingManager.class)).isNotNull();
	}
}
