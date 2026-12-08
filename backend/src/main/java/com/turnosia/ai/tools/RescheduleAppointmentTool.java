package com.turnosia.ai.tools;

import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;

import com.turnosia.domain.Appointment;
import com.turnosia.service.AppointmentService;

/**
 * reschedule_appointment: mueve una cita. Escritura con confirmación previa.
 */
@Component
public class RescheduleAppointmentTool {

	private final AppointmentService appointmentService;

	public RescheduleAppointmentTool(AppointmentService appointmentService) {
		this.appointmentService = appointmentService;
	}

	@Tool(name = "reschedule_appointment", description = """
			Cambia la hora de una cita por atender (la dueña debe confirmar antes de ejecutarla).
			Solo aplica a citas SCHEDULED.""", requiresConfirmation = true)
	public String rescheduleAppointment(
			@ToolParam(description = "Id de la cita.") Long id,
			@ToolParam(description = "Nueva fecha y hora de inicio, ISO-8601, p. ej. 2026-12-08T16:00:00-05:00.") String startAt) {
		Appointment moved = appointmentService.reschedule(id, ToolFormat.parseInstant(startAt), null);
		return "Cita movida a " + ToolFormat.formatDateTime(moved.getStartAt())
				+ " — " + moved.getClient().getFirstName() + " " + moved.getClient().getLastName();
	}
}
