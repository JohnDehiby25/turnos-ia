package com.turnosia.ai.tools;

import java.time.LocalDate;
import java.util.List;

import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;

import com.turnosia.domain.Appointment;
import com.turnosia.domain.AppointmentStatus;
import com.turnosia.service.AppointmentService;
import com.turnosia.service.BusinessRuleException;

/**
 * list_appointments: turnos con cliente, hora, servicio, estado y precio.
 * Solo lectura; devuelve texto plano con datos ya validados por el service.
 */
@Component
public class ListAppointmentsTool {

	private final AppointmentService appointmentService;

	public ListAppointmentsTool(AppointmentService appointmentService) {
		this.appointmentService = appointmentService;
	}

	@Tool(name = "list_appointments", description = """
			Turnos del salón con cliente, hora, servicio, estado y precio.
			Indica una fecha (AAAA-MM-DD) para un día, o un rango from/to (AAAA-MM-DD, inclusivo).
			Puedes filtrar por estado: SCHEDULED, ATTENDED, CANCELLED o NO_SHOW.""")
	public String listAppointments(
			@ToolParam(description = "Fecha del día a consultar (AAAA-MM-DD, Bogotá).", required = false) String date,
			@ToolParam(description = "Inicio del rango (AAAA-MM-DD).", required = false) String from,
			@ToolParam(description = "Fin del rango, inclusivo (AAAA-MM-DD).", required = false) String to,
			@ToolParam(description = "Estado para filtrar (opcional).", required = false) String status) {
		LocalDate fromDate;
		LocalDate toDate;
		if (date != null) {
			fromDate = ToolFormat.parseDate(date);
			toDate = fromDate;
		}
		else if (from != null && to != null) {
			fromDate = ToolFormat.parseDate(from);
			toDate = ToolFormat.parseDate(to);
		}
		else {
			throw new BusinessRuleException("TOOL_REQUIRES_DATES", "Indica una fecha o un rango from/to.");
		}
		AppointmentStatus statusFilter = status == null ? null : ToolFormat.parseStatus(status);

		List<Appointment> appointments = appointmentService.listBetween(fromDate, toDate, statusFilter);
		if (appointments.isEmpty()) {
			return "No hay turnos en ese rango.";
		}
		StringBuilder lines = new StringBuilder("Turnos (").append(appointments.size()).append("):\n");
		for (int i = 0; i < appointments.size(); i++) {
			Appointment appointment = appointments.get(i);
			lines.append(i + 1)
				.append(". ")
				.append(ToolFormat.formatDateTime(appointment.getStartAt()))
				.append(" — ")
				.append(appointment.getClient().getFirstName())
				.append(' ')
				.append(appointment.getClient().getLastName())
				.append(" — ")
				.append(appointment.getServiceType().getName())
				.append(" — ")
				.append(ToolFormat.statusLabel(appointment.getStatus()))
				.append(" — ")
				.append(ToolFormat.formatPrice(appointment.getPriceCharged()))
				.append('\n');
		}
		return lines.toString().stripTrailing();
	}
}
