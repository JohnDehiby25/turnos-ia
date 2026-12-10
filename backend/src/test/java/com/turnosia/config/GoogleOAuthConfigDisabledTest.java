package com.turnosia.config;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;

/**
 * El registro de Google solo existe con GOOGLE_CLIENT_ID/SECRET definidos.
 */
@SpringBootTest(classes = GoogleOAuthConfig.class, properties = "spring.config.import=")
class GoogleOAuthConfigDisabledTest {

	@Test
	void config_sinVariablesDeGoogle_noCreaRepositorio(ApplicationContext context) {
		assertThat(context.getBeansOfType(ClientRegistrationRepository.class)).isEmpty();
	}
}
