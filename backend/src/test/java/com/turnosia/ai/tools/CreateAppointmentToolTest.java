package com.turnosia.ai.tools;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.turnosia.domain.Appointment;
import com.turnosia.domain.Client;
import com.turnosia.domain.ServiceType;
import com.turnosia.service.AppointmentService;

class CreateAppointmentToolTest {

	private AppointmentService appointmentService;
	private CreateAppointmentTool tool;

	@BeforeEach
	void setUp() {
		appointmentService = mock(AppointmentService.class);
		tool = new CreateAppointmentTool(appointmentService);
	}

	@Test
	void createAppointment_delegaAlService_conLaHoraEnBogota() {
		Appointment cita = cita();
		when(appointmentService.create("Ana", "Pérez", null, 1L, Instant.parse("2026-12-08T20:00:00Z"), null,
				new BigDecimal("150000")))
			.thenReturn(cita);
		String result = tool.createAppointment("Ana", "Pérez", "", 1L, "2026-12-08T15:00:00", new BigDecimal("150000"));

		verify(appointmentService).create("Ana", "Pérez", null, 1L, Instant.parse("2026-12-08T20:00:00Z"), null,
				new BigDecimal("150000"));
		assertThat(result).startsWith("Cita guardada:").contains("Ana Pérez").contains("$ 150.000");
	}

	@Test
	void createAppointment_telefonoVacio_sePasaComoNull() {
		Appointment cita = cita();
		when(appointmentService.create("Ana", "Pérez", null, 1L, Instant.parse("2026-12-08T20:00:00Z"), null, null))
			.thenReturn(cita);
		tool.createAppointment("Ana", "Pérez", "   ", 1L, "2026-12-08T15:00:00", null);

		verify(appointmentService).create("Ana", "Pérez", null, 1L, Instant.parse("2026-12-08T20:00:00Z"), null, null);
	}

	private static Appointment cita() {
		Appointment appointment = mock(Appointment.class);
		when(appointment.getStartAt()).thenReturn(Instant.parse("2026-12-08T20:00:00Z"));
		Client client = mock(Client.class);
		when(client.getFirstName()).thenReturn("Ana");
		when(client.getLastName()).thenReturn("Pérez");
		ServiceType service = mock(ServiceType.class);
		when(service.getName()).thenReturn("Mechas");
		when(appointment.getClient()).thenReturn(client);
		when(appointment.getServiceType()).thenReturn(service);
		when(appointment.getPriceCharged()).thenReturn(new BigDecimal("150000"));
		return appointment;
	}
}
