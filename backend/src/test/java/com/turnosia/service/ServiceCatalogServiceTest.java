package com.turnosia.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.turnosia.domain.ServiceType;
import com.turnosia.repository.ServiceTypeRepository;

@ExtendWith(MockitoExtension.class)
class ServiceCatalogServiceTest {

	private static final Long SERVICE_ID = 1L;

	@Mock
	private ServiceTypeRepository serviceTypeRepository;

	@InjectMocks
	private ServiceCatalogService serviceCatalogService;

	@Test
	void listActive_returnsActiveServicesFromRepository() {
		ServiceType cepillado = new ServiceType("Cepillado", 45, new BigDecimal("35000.00"));
		when(serviceTypeRepository.findAllByActiveTrueOrderByNameAsc()).thenReturn(List.of(cepillado));

		assertThat(serviceCatalogService.listActive()).containsExactly(cepillado);
	}

	@Test
	void updatePrice_setsNewPrice() {
		ServiceType cepillado = new ServiceType("Cepillado", 45, null);
		when(serviceTypeRepository.findById(SERVICE_ID)).thenReturn(Optional.of(cepillado));

		ServiceType updated = serviceCatalogService.updatePrice(SERVICE_ID, new BigDecimal("40000.00"));

		assertThat(updated.getPrice()).isEqualByComparingTo("40000.00");
	}

	@Test
	void updatePrice_nullMeansPendingConfirmation() {
		ServiceType cepillado = new ServiceType("Cepillado", 45, new BigDecimal("35000.00"));
		when(serviceTypeRepository.findById(SERVICE_ID)).thenReturn(Optional.of(cepillado));

		ServiceType updated = serviceCatalogService.updatePrice(SERVICE_ID, null);

		assertThat(updated.getPrice()).isNull();
	}

	@Test
	void updatePrice_unknownService_throwsServiceNotFound() {
		when(serviceTypeRepository.findById(99L)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> serviceCatalogService.updatePrice(99L, BigDecimal.TEN))
				.isInstanceOfSatisfying(BusinessRuleException.class,
						e -> assertThat(e.getCode()).isEqualTo("SERVICE_NOT_FOUND"));
	}

	@Test
	void create_datosValidos_guardaElServicioActivo() {
		when(serviceTypeRepository.existsByNameIgnoreCase("Keratina")).thenReturn(false);
		when(serviceTypeRepository.save(org.mockito.ArgumentMatchers.any(ServiceType.class)))
			.thenAnswer(invocation -> invocation.getArgument(0));

		ServiceType created = serviceCatalogService.create("Keratina", 120, null);

		assertThat(created.getName()).isEqualTo("Keratina");
		assertThat(created.getDurationMin()).isEqualTo(120);
		assertThat(created.getPrice()).isNull();
		assertThat(created.isActive()).isTrue();
	}

	@Test
	void create_nombreDuplicadoSinDistinguirMayusculas_lanzaServiceNameTaken() {
		when(serviceTypeRepository.existsByNameIgnoreCase("keratina")).thenReturn(true);

		assertThatThrownBy(() -> serviceCatalogService.create(" keratina ", 120, null))
			.isInstanceOfSatisfying(BusinessRuleException.class,
					e -> assertThat(e.getCode()).isEqualTo("SERVICE_NAME_TAKEN"));
	}

	@Test
	void create_sinNombre_lanzaServiceNameRequired() {
		assertThatThrownBy(() -> serviceCatalogService.create("   ", 120, null))
			.isInstanceOfSatisfying(BusinessRuleException.class,
					e -> assertThat(e.getCode()).isEqualTo("SERVICE_NAME_REQUIRED"));
	}

	@Test
	void create_duracionInvalida_lanzaServiceDurationInvalid() {
		assertThatThrownBy(() -> serviceCatalogService.create("Keratina", 0, null))
			.isInstanceOfSatisfying(BusinessRuleException.class,
					e -> assertThat(e.getCode()).isEqualTo("SERVICE_DURATION_INVALID"));
	}

	@Test
	void create_precioNegativo_lanzaServicePriceInvalid() {
		assertThatThrownBy(() -> serviceCatalogService.create("Keratina", 120, new BigDecimal("-1")))
			.isInstanceOfSatisfying(BusinessRuleException.class,
					e -> assertThat(e.getCode()).isEqualTo("SERVICE_PRICE_INVALID"));
	}
}
