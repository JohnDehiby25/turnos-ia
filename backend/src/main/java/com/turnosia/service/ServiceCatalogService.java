package com.turnosia.service;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.turnosia.domain.ServiceType;
import com.turnosia.repository.ServiceTypeRepository;

@Service
public class ServiceCatalogService {

	private final ServiceTypeRepository serviceTypeRepository;

	public ServiceCatalogService(ServiceTypeRepository serviceTypeRepository) {
		this.serviceTypeRepository = serviceTypeRepository;
	}

	@Transactional(readOnly = true)
	public List<ServiceType> listActive() {
		return serviceTypeRepository.findAllByActiveTrueOrderByNameAsc();
	}

	/** Cambia el precio vigente del servicio. Las citas ya creadas conservan su precio_charged. */
	@Transactional
	public ServiceType updatePrice(Long serviceTypeId, BigDecimal price) {
		ServiceType service = serviceTypeRepository.findById(serviceTypeId)
				.orElseThrow(() -> new BusinessRuleException("SERVICE_NOT_FOUND", "El servicio no existe"));
		service.changePrice(price);
		return service;
	}

	/** Crea un servicio nuevo. Precio NULL = "por confirmar" (se define por caso). */
	@Transactional
	public ServiceType create(String name, Integer durationMin, BigDecimal price) {
		String cleanName = name == null ? "" : name.trim();
		if (cleanName.isEmpty() || cleanName.length() > 120) {
			throw new BusinessRuleException("SERVICE_NAME_REQUIRED",
					"Escribe el nombre del servicio (máx. 120 letras)");
		}
		if (durationMin == null || durationMin < 1 || durationMin > 1440) {
			throw new BusinessRuleException("SERVICE_DURATION_INVALID",
					"La duración debe estar entre 1 y 1440 minutos");
		}
		if (price != null && price.signum() < 0) {
			throw new BusinessRuleException("SERVICE_PRICE_INVALID", "El precio no puede ser negativo");
		}
		if (serviceTypeRepository.existsByNameIgnoreCase(cleanName)) {
			throw new BusinessRuleException("SERVICE_NAME_TAKEN", "Ya existe un servicio con ese nombre");
		}
		return serviceTypeRepository.save(new ServiceType(cleanName, durationMin, price));
	}
}
