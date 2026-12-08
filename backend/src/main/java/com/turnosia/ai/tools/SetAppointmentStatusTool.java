package com.turnosia.ai.tools;

import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;

import com.turnosia.domain.Appointment;
import com.turnosia.service.AppointmentService;

/**
 * set_appointment_status: marca una cita como atendida o no asistió.
 * Escritura con confirmación previa. Las transiciones las valida el service.
 */
@Component
public class SetAppointmentStatusTool {

	private final AppointmentService appointmentService;

	public SetAppointmentStatusTool(AppointmentService appointmentService) {
		this.appointmentService = appointmentService;
	}

	@Tool(name = "set_appointment_status", description = """
			Marca una cita como atendida (ATTENDED) o no asistió (NO_SHOW).
			La dueña debe confirmar antes de ejecutarla.""", requiresConfirmation = true)
	public String setAppointmentStatus(
			@ToolParam(description = "Id de la cita.") Long id,
			@ToolParam(description = "Nuevo estado: ATTENDED o NO_SHOW.") String status) {
		Appointment changed = appointmentService.changeStatus(id, ToolFormat.parseStatus(status));
		return "La cita de " + changed.getClient().getFirstName() + " " + changed.getClient().getLastName()
				+ " quedó como " + ToolFormat.statusLabel(changed.getStatus()) + ".";
	}
}
