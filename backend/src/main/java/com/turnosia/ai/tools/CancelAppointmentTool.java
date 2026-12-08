package com.turnosia.ai.tools;

import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;

import com.turnosia.domain.Appointment;
import com.turnosia.service.AppointmentService;

/**
 * cancel_appointment: cancela una cita por id. Escritura con confirmación previa.
 */
@Component
public class CancelAppointmentTool {

	private final AppointmentService appointmentService;

	public CancelAppointmentTool(AppointmentService appointmentService) {
		this.appointmentService = appointmentService;
	}

	@Tool(name = "cancel_appointment", description = """
			Cancela una cita por su id (la dueña debe confirmar antes de ejecutarla).
			Las citas no se borran: quedan como canceladas.""", requiresConfirmation = true)
	public String cancelAppointment(
			@ToolParam(description = "Id de la cita (sale de list_appointments).") Long id) {
		Appointment cancelled = appointmentService.cancel(id);
		return "Cita cancelada: " + ToolFormat.formatDateTime(cancelled.getStartAt())
				+ " — " + cancelled.getClient().getFirstName() + " " + cancelled.getClient().getLastName();
	}
}
