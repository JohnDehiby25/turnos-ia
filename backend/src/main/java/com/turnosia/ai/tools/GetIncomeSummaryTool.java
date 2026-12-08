package com.turnosia.ai.tools;

import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;

import com.turnosia.service.BusinessRuleException;
import com.turnosia.service.StatsPeriod;
import com.turnosia.service.StatsService;
import com.turnosia.service.StatsSummary;

/**
 * get_income_summary: citas por estado y dinero del período. Solo lectura; el
 * dinero lo calcula el backend (SQL + BigDecimal), nunca la IA.
 */
@Component
public class GetIncomeSummaryTool {

	private final StatsService statsService;

	public GetIncomeSummaryTool(StatsService statsService) {
		this.statsService = statsService;
	}

	@Tool(name = "get_income_summary", description = """
			Citas por estado y dinero ganado, por cobrar, no percibido y propinas.
			Usa from/to (AAAA-MM-DD, inclusivo) para un rango, o groupBy (DAY, WEEK, MONTH)
			con una fecha de referencia. El dinero lo calcula el backend.""")
	public String getIncomeSummary(
			@ToolParam(description = "Inicio del rango (AAAA-MM-DD).", required = false) String from,
			@ToolParam(description = "Fin del rango, inclusivo (AAAA-MM-DD).", required = false) String to,
			@ToolParam(description = "DAY, WEEK o MONTH.", required = false) String groupBy,
			@ToolParam(description = "Fecha de referencia (AAAA-MM-DD) para groupBy.", required = false) String date) {
		StatsSummary summary;
		if (from != null && to != null) {
			summary = statsService.summary(ToolFormat.parseDate(from), ToolFormat.parseDate(to));
		}
		else if (groupBy != null && date != null) {
			summary = statsService.summaryFor(parsePeriod(groupBy), ToolFormat.parseDate(date));
		}
		else {
			throw new BusinessRuleException("TOOL_REQUIRES_DATES",
					"Indica from/to, o groupBy (DAY, WEEK, MONTH) con fecha de referencia.");
		}

		StringBuilder lines = new StringBuilder("Resumen (")
			.append(summary.from())
			.append(" a ")
			.append(summary.to())
			.append("):\n")
			.append("- Por atender: ")
			.append(summary.countByStatus().getOrDefault(com.turnosia.domain.AppointmentStatus.SCHEDULED, 0L))
			.append(" · Atendidas: ")
			.append(summary.countByStatus().getOrDefault(com.turnosia.domain.AppointmentStatus.ATTENDED, 0L))
			.append(" · Canceladas: ")
			.append(summary.countByStatus().getOrDefault(com.turnosia.domain.AppointmentStatus.CANCELLED, 0L))
			.append(" · No asistió: ")
			.append(summary.countByStatus().getOrDefault(com.turnosia.domain.AppointmentStatus.NO_SHOW, 0L))
			.append('\n')
			.append("- Ganado: ")
			.append(ToolFormat.formatPrice(summary.earned()))
			.append(" · Por cobrar: ")
			.append(ToolFormat.formatPrice(summary.projected()))
			.append(" · No percibido: ")
			.append(ToolFormat.formatPrice(summary.notCollected()))
			.append(" · Propinas: ")
			.append(ToolFormat.formatPrice(summary.tips()));

		if (!summary.topServices().isEmpty()) {
			lines.append('\n')
				.append("- Servicios más pedidos: ");
			for (int i = 0; i < summary.topServices().size(); i++) {
				var service = summary.topServices().get(i);
				if (i > 0) {
					lines.append(", ");
				}
				lines.append(service.serviceName()).append(" (").append(service.count()).append(')');
			}
		}
		return lines.toString();
	}

	private static StatsPeriod parsePeriod(String text) {
		try {
			return StatsPeriod.valueOf(text.trim().toUpperCase(java.util.Locale.ROOT));
		}
		catch (IllegalArgumentException invalid) {
			throw new BusinessRuleException("TOOL_INVALID_PARAMETER", "Período no válido. Usa DAY, WEEK o MONTH.");
		}
	}
}
