package com.turnosia.config;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;

/**
 * Con GOOGLE_CLIENT_ID/SECRET definidos, el registro de Google existe y apunta
 * al flujo de código con callback {baseUrl}/login/oauth2/code/google.
 */
@SpringBootTest(classes = GoogleOAuthConfig.class, properties = {
		"spring.config.import=",
		"GOOGLE_CLIENT_ID=cliente-de-prueba",
		"GOOGLE_CLIENT_SECRET=secreto-de-prueba",
})
class GoogleOAuthConfigEnabledTest {

	@Test
	void config_conVariablesDeGoogle_creaRegistroGoogle(ApplicationContext context) {
		ClientRegistrationRepository repository = context.getBean(ClientRegistrationRepository.class);
		ClientRegistration registration = repository.findByRegistrationId("google");

		assertThat(registration).isNotNull();
		assertThat(registration.getClientId()).isEqualTo("cliente-de-prueba");
		assertThat(registration.getRedirectUri()).contains("{baseUrl}");
		assertThat(registration.getScopes()).contains("email", "profile");
	}
}
