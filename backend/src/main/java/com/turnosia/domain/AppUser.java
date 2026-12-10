package com.turnosia.domain;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "app_user")
public class AppUser {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, unique = true, length = 120)
	private String username;

	/** Hash BCrypt; NULL en cuentas que solo entran con Google. */
	@Column(name = "password_hash", length = 100)
	private String passwordHash;

	@Column(nullable = false, length = 20)
	private String role;

	/** Correo único para entrar con Google. Opcional (la dueña puede no tenerlo). */
	@Column(length = 254, unique = true)
	private String email;

	/** Nombre visible de la persona. */
	@Column(name = "display_name", length = 120)
	private String displayName;

	/** Admin al que pertenece el usuario; NULL en los admin. */
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "admin_id")
	private AppUser admin;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	protected AppUser() {
	}

	public AppUser(String username, String passwordHash, String role) {
		this.username = username;
		this.passwordHash = passwordHash;
		this.role = role;
		this.createdAt = Instant.now();
	}

	/** Cuenta nueva sin contraseña local (entra solo con Google). */
	public AppUser(String username, String displayName, String email, AppUser admin, String role) {
		this.username = username;
		this.displayName = displayName;
		this.email = email;
		this.admin = admin;
		this.role = role;
		this.createdAt = Instant.now();
	}

	public Long getId() {
		return id;
	}

	public String getUsername() {
		return username;
	}

	public String getPasswordHash() {
		return passwordHash;
	}

	public String getRole() {
		return role;
	}

	public String getEmail() {
		return email;
	}

	public void setEmail(String email) {
		this.email = email;
	}

	public String getDisplayName() {
		return displayName;
	}

	public AppUser getAdmin() {
		return admin;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public void setPasswordHash(String passwordHash) {
		this.passwordHash = passwordHash;
	}
}
