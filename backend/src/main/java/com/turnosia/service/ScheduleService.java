package com.turnosia.service;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.turnosia.domain.DayOverride;
import com.turnosia.repository.DayOverrideRepository;

/**
 * El horario no es semanal: cada día depende de la decisión de la dueña.
 * Un día sin decisión está cerrado; un override abierto define apertura, cierre y almuerzo.
 */
@Service
public class ScheduleService {

	private final DayOverrideRepository dayOverrideRepository;

	public ScheduleService(DayOverrideRepository dayOverrideRepository) {
		this.dayOverrideRepository = dayOverrideRepository;
	}

	@Transactional(readOnly = true)
	public DaySchedule scheduleFor(LocalDate date) {
		Optional<DayOverride> override = dayOverrideRepository.findById(date);
		if (override.isPresent()) {
			return fromOverride(date, override.get());
		}
		return DaySchedule.closed(date);
	}

	@Transactional
	public DaySchedule saveOverride(LocalDate date, boolean open, LocalTime openTime, LocalTime closeTime,
			LocalTime lunchStart, LocalTime lunchEnd, String note) {
		if (!open) {
			dayOverrideRepository.save(new DayOverride(date, false, null, null, null, null, note));
			return DaySchedule.closed(date);
		}
		requireValidWindow(openTime, closeTime);
		requireValidLunch(openTime, closeTime, lunchStart, lunchEnd);
		DayOverride override = new DayOverride(date, true, openTime, closeTime, lunchStart, lunchEnd, note);
		dayOverrideRepository.save(override);
		return fromOverride(date, override);
	}

	/** Quita la decisión del día; vuelve a cerrado por defecto. */
	@Transactional
	public void deleteOverride(LocalDate date) {
		dayOverrideRepository.deleteById(date);
	}

	@Transactional(readOnly = true)
	public boolean hasDecision(LocalDate date) {
		return dayOverrideRepository.existsById(date);
	}

	private static void requireValidWindow(LocalTime openTime, LocalTime closeTime) {
		if (openTime == null || closeTime == null) {
			throw new BusinessRuleException("SCHEDULE_TIMES_REQUIRED",
					"Un día abierto necesita hora de apertura y de cierre");
		}
		if (!openTime.isBefore(closeTime)) {
			throw new BusinessRuleException("SCHEDULE_INVALID_RANGE", "La apertura debe ser anterior al cierre");
		}
	}

	private static void requireValidLunch(LocalTime openTime, LocalTime closeTime, LocalTime lunchStart,
			LocalTime lunchEnd) {
		if (lunchStart == null && lunchEnd == null) {
			return;
		}
		if (lunchStart == null || lunchEnd == null || !lunchStart.isBefore(lunchEnd)
				|| lunchStart.isBefore(openTime) || lunchEnd.isAfter(closeTime)) {
			throw new BusinessRuleException("SCHEDULE_LUNCH_INVALID",
					"El almuerzo necesita inicio y fin válidos, dentro del horario del día");
		}
	}

	private static DaySchedule fromOverride(LocalDate date, DayOverride override) {
		if (!override.isOpen()) {
			return DaySchedule.closed(date);
		}
		return new DaySchedule(date, true, override.getOpenTime(), override.getCloseTime(),
				override.getLunchStart(), override.getLunchEnd());
	}
}
