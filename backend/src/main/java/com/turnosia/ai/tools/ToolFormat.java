package com.turnosia.ai.tools;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.DateTimeException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.FormatStyle;
import java.util.Locale;

import com.turnosia.domain.AppointmentStatus;
import com.turnosia.service.BusinessRuleException;

/**
 * Formato de texto de las tools del bot. La salida es texto plano con datos ya
 * validados por los service; nunca se interpreta como código ni se usa para SQL.
 */
final class ToolFormat {

	static final ZoneId ZONE = ZoneId.of("America/Bogota");

	private static final DateTimeFormatter DATE_TIME = DateTimeFormatter
		.ofLocalizedDateTime(FormatStyle.FULL, FormatStyle.SHORT)
		.withLocale(new Locale("es", "CO"))
		.withZone(ZONE);

	private static final NumberFormat MONEY = NumberFormat.getNumberInstance(new Locale("es", "CO"));

	private ToolFormat() {
	}

	/** Acepta ISO-8601 con zona; si viene sin zona, la interpreta en Bogotá. */
	static Instant parseInstant(String text) {
		try {
			return Instant.parse(text);
		}
		catch (DateTimeException withoutZone) {
			try {
				return LocalDateTime.parse(text).atZone(ZONE).toInstant();
			}
			catch (DateTimeException invalid) {
				throw new BusinessRuleException("TOOL_INVALID_PARAMETER", "Fecha-hora no válida: " + text);
			}
		}
	}

	static LocalDate parseDate(String text) {
		try {
			return LocalDate.parse(text);
		}
		catch (DateTimeException invalid) {
			throw new BusinessRuleException("TOOL_INVALID_PARAMETER", "Fecha no válida (usa AAAA-MM-DD): " + text);
		}
	}

	static LocalTime parseTime(String text) {
		try {
			return LocalTime.parse(text);
		}
		catch (DateTimeException invalid) {
			throw new BusinessRuleException("TOOL_INVALID_PARAMETER", "Hora no válida (usa HH:mm): " + text);
		}
	}

	static AppointmentStatus parseStatus(String text) {
		try {
			return AppointmentStatus.valueOf(text.trim().toUpperCase(Locale.ROOT));
		}
		catch (IllegalArgumentException invalid) {
			throw new BusinessRuleException("TOOL_INVALID_PARAMETER",
					"Estado no válido. Usa SCHEDULED, ATTENDED, CANCELLED o NO_SHOW.");
		}
	}

	static String formatDateTime(Instant instant) {
		return DATE_TIME.format(instant);
	}

	static String formatDate(LocalDate date) {
		return DateTimeFormatter.ofLocalizedDate(FormatStyle.FULL)
			.withLocale(new Locale("es", "CO"))
			.format(date);
	}

	static String formatPrice(BigDecimal amount) {
		return "$ " + MONEY.format(amount);
	}

	static String statusLabel(AppointmentStatus status) {
		return switch (status) {
			case SCHEDULED -> "Por atender";
			case ATTENDED -> "Atendida";
			case CANCELLED -> "Cancelada";
			case NO_SHOW -> "No asistió";
		};
	}
}
