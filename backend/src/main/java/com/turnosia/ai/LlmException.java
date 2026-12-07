package com.turnosia.ai;

/**
 * El proveedor de IA no está disponible o no devolvió respuesta. Se distingue de
 * las reglas de negocio para poder mapearla aparte cuando exista el endpoint de chat.
 */
public class LlmException extends RuntimeException {

	public LlmException(String message) {
		super(message);
	}

	public LlmException(String message, Throwable cause) {
		super(message, cause);
	}
}
