package com.turnosia.ai.tools;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import org.junit.jupiter.api.Test;

import com.turnosia.domain.AppointmentStatus;
import com.turnosia.service.BusinessRuleException;

class ToolFormatTest {

	@Test
	void parseInstant_conZona_laAcepta() {
		assertThat(ToolFormat.parseInstant("2026-12-08T15:00:00Z")).isEqualTo(Instant.parse("2026-12-08T15:00:00Z"));
	}

	@Test
	void parseInstant_sinZona_laInterpretaEnBogota() {
		// 15:00 en Bogotá = 20:00 UTC (desfase fijo -05:00).
		assertThat(ToolFormat.parseInstant("2026-12-08T15:00:00")).isEqualTo(Instant.parse("2026-12-08T20:00:00Z"));
	}

	@Test
	void parseInstant_textoInvalido_lanzaBusinessRuleException() {
		assertThatThrownBy(() -> ToolFormat.parseInstant("mañana a las tres"))
			.isInstanceOf(BusinessRuleException.class)
			.hasMessageContaining("Fecha-hora no válida");
	}

	@Test
	void parseDate_textoInvalido_lanzaBusinessRuleException() {
		assertThatThrownBy(() -> ToolFormat.parseDate("08/12/2026"))
			.isInstanceOf(BusinessRuleException.class)
			.hasMessageContaining("Fecha no válida");
	}

	@Test
	void parseStatus_valorInvalido_lanzaBusinessRuleException() {
		assertThatThrownBy(() -> ToolFormat.parseStatus("borrada"))
			.isInstanceOf(BusinessRuleException.class)
			.hasMessageContaining("Estado no válido");
	}

	@Test
	void parseStatus_minusculas_oEspacios_losNormaliza() {
		assertThat(ToolFormat.parseStatus(" attended ")).isEqualTo(AppointmentStatus.ATTENDED);
	}

	@Test
	void formatPrice_formateaEnPesosColombianos() {
		assertThat(ToolFormat.formatPrice(new BigDecimal("150000"))).isEqualTo("$ 150.000");
	}

	@Test
	void formatDate_daFechaCompletaEnEspanol() {
		assertThat(ToolFormat.formatDate(LocalDate.of(2026, 12, 8))).contains("8 de diciembre de 2026");
	}

	@Test
	void formatDateTime_incluyeHoraConMeridiano() {
		String formatted = ToolFormat.formatDateTime(Instant.parse("2026-12-08T15:00:00Z"));
		assertThat(formatted).contains("10:00").contains("a.").contains("8 de diciembre de 2026");
	}
}
