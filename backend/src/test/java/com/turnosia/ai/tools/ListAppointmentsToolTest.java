package com.turnosia.ai.tools;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.turnosia.domain.Appointment;
import com.turnosia.domain.AppointmentStatus;
import com.turnosia.domain.Client;
import com.turnosia.domain.ServiceType;
import com.turnosia.service.AppointmentService;
import com.turnosia.service.BusinessRuleException;

class ListAppointmentsToolTest {

	private AppointmentService appointmentService;
	private ListAppointmentsTool tool;

	@BeforeEach
	void setUp() {
		appointmentService = mock(AppointmentService.class);
		tool = new ListAppointmentsTool(appointmentService);
	}

	@Test
	void listAppointments_conFecha_listaLosTurnosFormateados() {
		Appointment cita = cita();
		when(appointmentService.listBetween(LocalDate.of(2026, 12, 8), LocalDate.of(2026, 12, 8), null))
			.thenReturn(List.of(cita));
		String result = tool.listAppointments("2026-12-08", null, null, null);

		assertThat(result)
			.contains("Turnos (1):")
			.contains("Ana Pérez")
			.contains("Mechas")
			.contains("Por atender")
			.contains("$ 150.000");
	}

	@Test
	void listAppointments_sinTurnos_avisa() {
		when(appointmentService.listBetween(LocalDate.of(2026, 12, 8), LocalDate.of(2026, 12, 8), null))
			.thenReturn(List.of());
		assertThat(tool.listAppointments("2026-12-08", null, null, null)).isEqualTo("No hay turnos en ese rango.");
	}

	@Test
	void listAppointments_sinFechaNiRango_lanzaBusinessRuleException() {
		assertThatThrownBy(() -> tool.listAppointments(null, null, null, null))
			.isInstanceOf(BusinessRuleException.class)
			.hasMessageContaining("fecha o un rango");
	}

	@Test
	void listAppointments_estadoInvalido_lanzaBusinessRuleException() {
		assertThatThrownBy(() -> tool.listAppointments("2026-12-08", null, null, "BORRADA"))
			.isInstanceOf(BusinessRuleException.class)
			.hasMessageContaining("Estado no válido");
	}

	@Test
	void listAppointments_conRango_pasaElFiltroAlService() {
		when(appointmentService.listBetween(LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 8),
				AppointmentStatus.SCHEDULED))
			.thenReturn(List.of());
		tool.listAppointments(null, "2026-12-01", "2026-12-08", "SCHEDULED");

		verify(appointmentService).listBetween(LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 8),
				AppointmentStatus.SCHEDULED);
	}

	private static Appointment cita() {
		Appointment appointment = mock(Appointment.class);
		when(appointment.getStartAt()).thenReturn(Instant.parse("2026-12-08T15:00:00Z"));
		Client client = mock(Client.class);
		when(client.getFirstName()).thenReturn("Ana");
		when(client.getLastName()).thenReturn("Pérez");
		ServiceType service = mock(ServiceType.class);
		when(service.getName()).thenReturn("Mechas");
		when(appointment.getClient()).thenReturn(client);
		when(appointment.getServiceType()).thenReturn(service);
		when(appointment.getStatus()).thenReturn(AppointmentStatus.SCHEDULED);
		when(appointment.getPriceCharged()).thenReturn(new BigDecimal("150000"));
		return appointment;
	}
}
