package com.turnosia.ai.tools;

import java.math.BigDecimal;

import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;

import com.turnosia.domain.Appointment;
import com.turnosia.service.AppointmentService;

/**
 * create_appointment: crea una cita. Escritura: exige confirmación de la dueña
 * antes de ejecutarse. Toda entrada la valida el service.
 */
@Component
public class CreateAppointmentTool {

	private final AppointmentService appointmentService;

	public CreateAppointmentTool(AppointmentService appointmentService) {
		this.appointmentService = appointmentService;
	}

	@Tool(name = "create_appointment", description = """
			Crea una cita nueva (la dueña debe confirmar antes de ejecutarla).
			El precio debe venir de list_services; si el servicio no tiene precio fijo,
			pregunta antes el precio de la cita.""", requiresConfirmation = true)
	public String createAppointment(
			@ToolParam(description = "Nombre de la clienta.") String firstName,
			@ToolParam(description = "Apellido de la clienta.") String lastName,
			@ToolParam(description = "Teléfono (opcional).", required = false) String phone,
			@ToolParam(description = "Id del servicio (míralo en list_services).") Long serviceTypeId,
			@ToolParam(description = "Fecha y hora de inicio, ISO-8601, p. ej. 2026-12-08T15:00:00-05:00.") String startAt,
			@ToolParam(description = "Precio de la cita en pesos (opcional; si no viene se usa el del servicio).",
					required = false) BigDecimal price) {
		String cleanPhone = phone == null || phone.isBlank() ? null : phone.trim();
		Appointment created = appointmentService.create(firstName, lastName, cleanPhone, serviceTypeId,
				ToolFormat.parseInstant(startAt), null, price);
		return "Cita guardada: " + summarize(created);
	}

	private static String summarize(Appointment appointment) {
		return ToolFormat.formatDateTime(appointment.getStartAt())
				+ " — " + appointment.getClient().getFirstName() + " " + appointment.getClient().getLastName()
				+ " — " + appointment.getServiceType().getName()
				+ " — " + ToolFormat.formatPrice(appointment.getPriceCharged());
	}
}
