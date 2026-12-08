package com.turnosia.ai.tools;

import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;

import com.turnosia.service.ScheduleService;

/**
 * set_day_open: abre o cierra un día (incluidos domingos). Escritura con
 * confirmación previa. Un día sin decisión queda cerrado.
 */
@Component
public class SetDayOpenTool {

	private final ScheduleService scheduleService;

	public SetDayOpenTool(ScheduleService scheduleService) {
		this.scheduleService = scheduleService;
	}

	@Tool(name = "set_day_open", description = """
			Abre o cierra un día del salón (también domingos). La dueña debe confirmar antes de ejecutarla.
			Si open=true, pasa openTime y closeTime (HH:mm, Bogotá). Si open=false, el día queda cerrado.""",
			requiresConfirmation = true)
	public String setDayOpen(
			@ToolParam(description = "Fecha del día (AAAA-MM-DD).") String date,
			@ToolParam(description = "true para abrir, false para cerrar.") boolean open,
			@ToolParam(description = "Hora de apertura HH:mm (solo si open=true).", required = false) String openTime,
			@ToolParam(description = "Hora de cierre HH:mm (solo si open=true).", required = false) String closeTime) {
		var saved = scheduleService.saveOverride(ToolFormat.parseDate(date), open,
				openTime == null ? null : ToolFormat.parseTime(openTime),
				closeTime == null ? null : ToolFormat.parseTime(closeTime),
				null, null, null);
		if (!saved.open()) {
			return "El " + ToolFormat.formatDate(saved.date()) + " queda cerrado.";
		}
		return "El " + ToolFormat.formatDate(saved.date()) + " abre de " + saved.openTime() + " a " + saved.closeTime() + ".";
	}
}
