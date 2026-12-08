package com.turnosia.ai.tools;

import java.math.BigDecimal;

import org.springframework.ai.tool.annotation.Tool;
import org.springframework.stereotype.Component;

import com.turnosia.domain.ServiceType;
import com.turnosia.service.ServiceCatalogService;

/**
 * list_services: catálogo con precio y duración. Solo lectura.
 */
@Component
public class ListServicesTool {

	private final ServiceCatalogService serviceCatalogService;

	public ListServicesTool(ServiceCatalogService serviceCatalogService) {
		this.serviceCatalogService = serviceCatalogService;
	}

	@Tool(name = "list_services", description = """
			Servicios del salón con id, duración y precio. Úsalo para precios y para
			saber el serviceTypeId de las demás tools.""")
	public String listServices() {
		var services = serviceCatalogService.listActive();
		if (services.isEmpty()) {
			return "No hay servicios activos.";
		}
		StringBuilder lines = new StringBuilder("Servicios:\n");
		for (ServiceType service : services) {
			lines.append("- ")
				.append(service.getName())
				.append(" (id ")
				.append(service.getId())
				.append(", aprox. ")
				.append(durationText(service.getDurationMin()))
				.append(") — ")
				.append(priceText(service.getPrice()))
				.append('\n');
		}
		return lines.toString().stripTrailing();
	}

	private static String priceText(BigDecimal price) {
		return price == null ? "precio por confirmar" : ToolFormat.formatPrice(price);
	}

	private static String durationText(Integer durationMin) {
		if (durationMin == null || durationMin == 0) {
			return "duración por confirmar";
		}
		int hours = durationMin / 60;
		int minutes = durationMin % 60;
		if (hours == 0) {
			return minutes + " min";
		}
		if (minutes == 0) {
			return hours + " h";
		}
		return hours + " h " + minutes + " min";
	}
}
