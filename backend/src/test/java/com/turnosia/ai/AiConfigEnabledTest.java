package com.turnosia.ai;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.model.ChatModel;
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
 * Con LLM_API_KEY y LLM_MODEL definidas, la capa de IA se crea con las tools del
 * bot conectadas. Sin llamadas de red: solo se construyen los beans.
 */
@SpringBootTest(classes = { AiConfig.class, ListAppointmentsTool.class, GetAvailabilityTool.class,
		CreateAppointmentTool.class, CancelAppointmentTool.class, RescheduleAppointmentTool.class,
		SetAppointmentStatusTool.class, SetDayOpenTool.class, ListServicesTool.class,
		GetIncomeSummaryTool.class }, properties = {
		"spring.config.import=",
		"LLM_API_KEY=clave-de-prueba",
		"LLM_MODEL=modelo-de-prueba",
})
class AiConfigEnabledTest {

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
	void config_conLlaveYModelo_creaProviderServicioYModeloConTools(ApplicationContext context) {
		assertThat(context.getBeansOfType(LlmProvider.class)).isNotEmpty();
		assertThat(context.getBeansOfType(AssistantService.class)).isNotEmpty();
		assertThat(context.getBean(ChatModel.class)).isNotNull();
	}
}
