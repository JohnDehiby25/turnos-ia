package com.turnosia.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.turnosia.domain.AppUser;
import com.turnosia.repository.AppUserRepository;

@ExtendWith(MockitoExtension.class)
class UserManagementServiceTest {

	@Mock
	private AppUserRepository appUserRepository;

	private UserManagementService service;

	private final AppUser admin = new AppUser("admin", "hash", "ADMIN");

	@BeforeEach
	void setUp() {
		service = new UserManagementService(appUserRepository);
	}

	@Test
	void createByAdmin_llamadoPorUsuarioNoAdmin_lanzaAdminRequired() {
		AppUser usuario = new AppUser("empleada", "hash", "USER");

		assertThatThrownBy(() -> service.createByAdmin(usuario, "Ana", "ana@salon.com", "USER"))
			.isInstanceOf(BusinessRuleException.class)
			.hasMessageContaining("Solo un admin");
		verify(appUserRepository, never()).save(any());
	}

	@Test
	void createByAdmin_rolInvalido_lanzaInvalidRole() {
		assertThatThrownBy(() -> service.createByAdmin(admin, "Ana", "ana@salon.com", "DUEÑA"))
			.isInstanceOf(BusinessRuleException.class)
			.hasMessageContaining("ADMIN o USER");
	}

	@Test
	void createByAdmin_correoInvalido_lanzaEmailInvalid() {
		assertThatThrownBy(() -> service.createByAdmin(admin, "Ana", "sin-arroba", "USER"))
			.isInstanceOf(BusinessRuleException.class)
			.hasMessageContaining("correo no es válido");
	}

	@Test
	void createByAdmin_correoDuplicado_lanzaEmailTaken() {
		when(appUserRepository.findByEmail("ana@salon.com")).thenReturn(Optional.of(new AppUser("otra", "x", "USER")));

		assertThatThrownBy(() -> service.createByAdmin(admin, "Ana", "ana@salon.com", "USER"))
			.isInstanceOf(BusinessRuleException.class)
			.hasMessageContaining("hay una cuenta");
	}

	@Test
	void createByAdmin_creaCuentaConUsernameDelCorreo() {
		AppUser created = new AppUser("anaperez", "Ana Pérez", "ana.perez@salon.com", null, "USER");
		when(appUserRepository.save(any(AppUser.class))).thenReturn(created);

		AppUser result = service.createByAdmin(admin, "Ana Pérez", "ana.perez@salon.com", "USER");

		ArgumentCaptor<AppUser> captor = ArgumentCaptor.forClass(AppUser.class);
		verify(appUserRepository).save(captor.capture());
		assertThat(captor.getValue().getUsername()).isEqualTo("anaperez");
		assertThat(captor.getValue().getEmail()).isEqualTo("ana.perez@salon.com");
		assertThat(captor.getValue().getRole()).isEqualTo("USER");
		assertThat(captor.getValue().getPasswordHash()).isNull();
		assertThat(result.getUsername()).isEqualTo("anaperez");
	}

	@Test
	void createByAdmin_usernameRepetido_usaSufijo() {
		when(appUserRepository.findByUsername("ana")).thenReturn(Optional.of(new AppUser("ana", "x", "USER")));
		when(appUserRepository.save(any(AppUser.class))).thenAnswer(invocation -> invocation.getArgument(0));

		service.createByAdmin(admin, "Ana", "ana@salon.com", "USER");

		ArgumentCaptor<AppUser> captor = ArgumentCaptor.forClass(AppUser.class);
		verify(appUserRepository).save(captor.capture());
		assertThat(captor.getValue().getUsername()).isEqualTo("ana-2");
	}

	@Test
	void register_adminNoExiste_lanzaAdminNotFound() {
		when(appUserRepository.findById(99L)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.register("Ana", "ana@salon.com", 99L))
			.isInstanceOf(BusinessRuleException.class)
			.hasMessageContaining("no existe");
	}

	@Test
	void register_adminElegidoNoEsAdmin_lanzaAdminNotFound() {
		when(appUserRepository.findById(5L)).thenReturn(Optional.of(new AppUser("empleada", "x", "USER")));

		assertThatThrownBy(() -> service.register("Ana", "ana@salon.com", 5L))
			.isInstanceOf(BusinessRuleException.class)
			.hasMessageContaining("no existe");
	}

	@Test
	void register_creaUsuarioAsociadoAlAdmin() {
		when(appUserRepository.findById(1L)).thenReturn(Optional.of(admin));
		when(appUserRepository.save(any(AppUser.class))).thenAnswer(invocation -> invocation.getArgument(0));

		service.register("Ana Pérez", "ana@salon.com", 1L);

		ArgumentCaptor<AppUser> captor = ArgumentCaptor.forClass(AppUser.class);
		verify(appUserRepository).save(captor.capture());
		assertThat(captor.getValue().getRole()).isEqualTo("USER");
		assertThat(captor.getValue().getAdmin()).isSameAs(admin);
		assertThat(captor.getValue().getEmail()).isEqualTo("ana@salon.com");
	}

	@Test
	void listFor_admin_devuelveSusUsuarios() {
		service.listFor(admin);

		verify(appUserRepository).findAllByAdminIdOrderByCreatedAtAsc(null);
	}
}
