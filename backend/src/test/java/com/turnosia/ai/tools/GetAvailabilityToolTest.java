package com.turnosia.ai.tools;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.ZonedDateTime;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.turnosia.service.AvailabilityService;
import com.turnosia.service.FreeSlot;

class GetAvailabilityToolTest {

	private AvailabilityService availabilityService;
	private GetAvailabilityTool tool;

	@BeforeEach
	void setUp() {
		availabilityService = mock(AvailabilityService.class);
		tool = new GetAvailabilityTool(availabilityService);
	}

	@Test
	void getAvailability_conHuecos_losAgrupaPorDia() {
		when(availabilityService.freeSlotsForService(LocalDate.of(2026, 12, 8), LocalDate.of(2026, 12, 9), 1L))
			.thenReturn(List.of(
					new FreeSlot(
							ZonedDateTime.of(2026, 12, 8, 9, 0, 0, 0, ToolFormat.ZONE),
							ZonedDateTime.of(2026, 12, 8, 10, 0, 0, 0, ToolFormat.ZONE)),
					new FreeSlot(
							ZonedDateTime.of(2026, 12, 8, 10, 0, 0, 0, ToolFormat.ZONE),
							ZonedDateTime.of(2026, 12, 8, 11, 0, 0, 0, ToolFormat.ZONE))));
		String result = tool.getAvailability("2026-12-08", "2026-12-09", 1L);

		assertThat(result).contains("8 de diciembre de 2026:").contains("- de").contains("9:00");
	}

	@Test
	void getAvailability_sinHuecos_avisa() {
		when(availabilityService.freeSlotsForService(LocalDate.of(2026, 12, 8), LocalDate.of(2026, 12, 9), 1L))
			.thenReturn(List.of());
		String result = tool.getAvailability("2026-12-08", "2026-12-09", 1L);

		assertThat(result).contains("No hay huecos libres");
	}

	@Test
	void getAvailability_delegaLasFechasAlService() {
		when(availabilityService.freeSlotsForService(LocalDate.of(2026, 12, 8), LocalDate.of(2026, 12, 9), 1L))
			.thenReturn(List.of());
		tool.getAvailability("2026-12-08", "2026-12-09", 1L);

		verify(availabilityService).freeSlotsForService(LocalDate.of(2026, 12, 8), LocalDate.of(2026, 12, 9), 1L);
	}
}
