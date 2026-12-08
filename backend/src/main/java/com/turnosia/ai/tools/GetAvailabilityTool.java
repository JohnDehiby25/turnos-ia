package com.turnosia.ai.tools;

import java.time.LocalDate;
import java.util.List;

import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;

import com.turnosia.service.AvailabilityService;
import com.turnosia.service.FreeSlot;

/**
 * get_availability: huecos libres por servicio en un rango de fechas.
 * Solo lectura; la duración la resuelve el service (nunca la IA).
 */
@Component
public class GetAvailabilityTool {

	private final AvailabilityService availabilityService;

	public GetAvailabilityTool(AvailabilityService availabilityService) {
		this.availabilityService = availabilityService;
	}

	@Tool(name = "get_availability", description = """
			Huecos libres entre dos fechas (AAAA-MM-DD, inclusivas) para un servicio (serviceTypeId,
			míralo en list_services). Devuelve los huecos agrupados por día.""")
	public String getAvailability(
			@ToolParam(description = "Inicio del rango (AAAA-MM-DD).") String from,
			@ToolParam(description = "Fin del rango, inclusivo (AAAA-MM-DD).") String to,
			@ToolParam(description = "Id del servicio.") Long serviceTypeId) {
		LocalDate fromDate = ToolFormat.parseDate(from);
		LocalDate toDate = ToolFormat.parseDate(to);
		List<FreeSlot> slots = availabilityService.freeSlotsForService(fromDate, toDate, serviceTypeId);
		if (slots.isEmpty()) {
			return "No hay huecos libres en ese rango con ese servicio.";
		}
		StringBuilder lines = new StringBuilder();
		LocalDate currentDay = null;
		for (FreeSlot slot : slots) {
			LocalDate day = slot.start().toLocalDate();
			if (!day.equals(currentDay)) {
				currentDay = day;
				if (!lines.isEmpty()) {
					lines.append('\n');
				}
				lines.append(ToolFormat.formatDate(day)).append(":\n");
			}
			lines.append("- de ")
				.append(ToolFormat.formatDateTime(slot.start().toInstant()))
				.append(" a ")
				.append(ToolFormat.formatDateTime(slot.end().toInstant()))
				.append('\n');
		}
		return lines.toString().stripTrailing();
	}
}
