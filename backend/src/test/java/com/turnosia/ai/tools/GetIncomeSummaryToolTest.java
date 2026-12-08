package com.turnosia.ai.tools;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.turnosia.domain.AppointmentStatus;
import com.turnosia.repository.ServiceCount;
import com.turnosia.service.BusinessRuleException;
import com.turnosia.service.StatsPeriod;
import com.turnosia.service.StatsService;
import com.turnosia.service.StatsSummary;

class GetIncomeSummaryToolTest {

	private StatsService statsService;
	private GetIncomeSummaryTool tool;

	@BeforeEach
	void setUp() {
		statsService = mock(StatsService.class);
		tool = new GetIncomeSummaryTool(statsService);
	}

	@Test
	void getIncomeSummary_conRango_usaSummaryYFormatea() {
		when(statsService.summary(LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 8))).thenReturn(resumen());
		String result = tool.getIncomeSummary("2026-12-01", "2026-12-08", null, null);

		assertThat(result)
			.contains("Resumen (2026-12-01 a 2026-12-08)")
			.contains("Ganado: $ 150.000")
			.contains("Por atender: 2")
			.contains("Servicios más pedidos: Mechas (3)");
	}

	@Test
	void getIncomeSummary_conGroupBy_usaSummaryFor() {
		when(statsService.summaryFor(StatsPeriod.WEEK, LocalDate.of(2026, 12, 7))).thenReturn(resumen());
		tool.getIncomeSummary(null, null, "week", "2026-12-07");

		verify(statsService).summaryFor(StatsPeriod.WEEK, LocalDate.of(2026, 12, 7));
	}

	@Test
	void getIncomeSummary_sinDatos_lanzaBusinessRuleException() {
		assertThatThrownBy(() -> tool.getIncomeSummary(null, null, null, null))
			.isInstanceOf(BusinessRuleException.class)
			.hasMessageContaining("from/to, o groupBy");
	}

	@Test
	void getIncomeSummary_groupByInvalido_lanzaBusinessRuleException() {
		assertThatThrownBy(() -> tool.getIncomeSummary(null, null, "año", "2026-12-07"))
			.isInstanceOf(BusinessRuleException.class)
			.hasMessageContaining("Período no válido");
	}

	private static StatsSummary resumen() {
		return new StatsSummary(
				LocalDate.of(2026, 12, 1),
				LocalDate.of(2026, 12, 8),
				Map.of(AppointmentStatus.SCHEDULED, 2L, AppointmentStatus.ATTENDED, 1L),
				new BigDecimal("150000"),
				new BigDecimal("80000"),
				new BigDecimal("0"),
				new BigDecimal("10000"),
				List.of(new ServiceCount("Mechas", 3L)));
	}
}
