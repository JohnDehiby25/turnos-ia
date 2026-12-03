package com.turnosia.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.turnosia.domain.DayOverride;
import com.turnosia.repository.DayOverrideRepository;

@ExtendWith(MockitoExtension.class)
class ScheduleServiceTest {

	private static final LocalDate WEDNESDAY = LocalDate.of(2026, 11, 18);
	private static final LocalDate SUNDAY = LocalDate.of(2026, 11, 22);

	@Mock
	private DayOverrideRepository dayOverrideRepository;

	private ScheduleService scheduleService;

	@BeforeEach
	void setUp() {
		scheduleService = new ScheduleService(dayOverrideRepository);
	}

	@Test
	void scheduleFor_dayWithoutDecision_isClosedByDefault() {
		when(dayOverrideRepository.findById(WEDNESDAY)).thenReturn(Optional.empty());

		DaySchedule schedule = scheduleService.scheduleFor(WEDNESDAY);

		assertThat(schedule.open()).isFalse();
		assertThat(schedule.openTime()).isNull();
	}

	@Test
	void scheduleFor_openOverride_usesOverrideTimes() {
		when(dayOverrideRepository.findById(SUNDAY)).thenReturn(Optional.of(
				new DayOverride(SUNDAY, true, LocalTime.of(9, 0), LocalTime.of(14, 0), null, null, "Domingo confirmado")));

		DaySchedule schedule = scheduleService.scheduleFor(SUNDAY);

		assertThat(schedule.open()).isTrue();
		assertThat(schedule.openTime()).isEqualTo(LocalTime.of(9, 0));
		assertThat(schedule.closeTime()).isEqualTo(LocalTime.of(14, 0));
	}

	@Test
	void scheduleFor_closedOverride_isClosed() {
		when(dayOverrideRepository.findById(WEDNESDAY)).thenReturn(Optional.of(
				new DayOverride(WEDNESDAY, false, null, null, null, null, "Festivo")));

		DaySchedule schedule = scheduleService.scheduleFor(WEDNESDAY);

		assertThat(schedule.open()).isFalse();
	}

	@Test
	void scheduleFor_overrideWithoutLunch_hasNoLunch() {
		when(dayOverrideRepository.findById(WEDNESDAY)).thenReturn(Optional.of(
				new DayOverride(WEDNESDAY, true, LocalTime.of(8, 0), LocalTime.of(18, 0), null, null, "Temporada alta")));

		DaySchedule schedule = scheduleService.scheduleFor(WEDNESDAY);

		assertThat(schedule.open()).isTrue();
		assertThat(schedule.lunchStart()).isNull();
		assertThat(schedule.lunchEnd()).isNull();
	}

	@Test
	void saveOverride_openWithValidTimes_savesOverrideAndReturnsOpenDay() {
		DaySchedule schedule = scheduleService.saveOverride(SUNDAY, true, LocalTime.of(9, 0), LocalTime.of(14, 0),
				null, null, "Domingo confirmado");

		verify(dayOverrideRepository).save(any(DayOverride.class));
		assertThat(schedule.open()).isTrue();
		assertThat(schedule.closeTime()).isEqualTo(LocalTime.of(14, 0));
	}

	@Test
	void saveOverride_closed_savesClosedAndIgnoresTimes() {
		DaySchedule schedule = scheduleService.saveOverride(WEDNESDAY, false, LocalTime.of(9, 0),
				LocalTime.of(14, 0), null, null, "Festivo");

		verify(dayOverrideRepository).save(any(DayOverride.class));
		assertThat(schedule.open()).isFalse();
		assertThat(schedule.openTime()).isNull();
	}

	@Test
	void deleteOverride_removesDecisionSoDayIsClosedAgain() {
		scheduleService.deleteOverride(WEDNESDAY);

		verify(dayOverrideRepository).deleteById(WEDNESDAY);
	}

	@Test
	void saveOverride_openWithoutTimes_throwsTimesRequired() {
		assertThatThrownBy(() -> scheduleService.saveOverride(SUNDAY, true, null, null, null, null, null))
				.isInstanceOfSatisfying(BusinessRuleException.class,
						e -> assertThat(e.getCode()).isEqualTo("SCHEDULE_TIMES_REQUIRED"));
		verify(dayOverrideRepository, never()).save(any(DayOverride.class));
	}

	@Test
	void saveOverride_closeNotAfterOpen_throwsInvalidRange() {
		assertThatThrownBy(() -> scheduleService.saveOverride(SUNDAY, true, LocalTime.of(14, 0),
				LocalTime.of(9, 0), null, null, null))
				.isInstanceOfSatisfying(BusinessRuleException.class,
						e -> assertThat(e.getCode()).isEqualTo("SCHEDULE_INVALID_RANGE"));
	}

	@Test
	void saveOverride_lunchOutsideWorkingHours_throwsLunchInvalid() {
		assertThatThrownBy(() -> scheduleService.saveOverride(SUNDAY, true, LocalTime.of(9, 0),
				LocalTime.of(14, 0), LocalTime.of(13, 0), LocalTime.of(15, 0), null))
				.isInstanceOfSatisfying(BusinessRuleException.class,
						e -> assertThat(e.getCode()).isEqualTo("SCHEDULE_LUNCH_INVALID"));
	}

	@Test
	void saveOverride_lunchWithoutEnd_throwsLunchInvalid() {
		assertThatThrownBy(() -> scheduleService.saveOverride(SUNDAY, true, LocalTime.of(9, 0),
				LocalTime.of(14, 0), LocalTime.of(12, 0), null, null))
				.isInstanceOfSatisfying(BusinessRuleException.class,
						e -> assertThat(e.getCode()).isEqualTo("SCHEDULE_LUNCH_INVALID"));
	}
}
