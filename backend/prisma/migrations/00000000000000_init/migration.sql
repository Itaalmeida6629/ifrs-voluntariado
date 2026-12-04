CREATE TABLE `usuarios` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nome` VARCHAR(100) NOT NULL,
    `email` VARCHAR(100) NOT NULL,
    `senha_hash` VARCHAR(255) NOT NULL,
    `telefone` VARCHAR(20) NULL,
    `role` ENUM('admin', 'voluntario') NOT NULL DEFAULT 'voluntario',
    `criado_em` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `usuarios_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `eventos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `titulo` VARCHAR(150) NOT NULL,
    `descricao` VARCHAR(200) NULL,
    `local` VARCHAR(100) NOT NULL,
    `data_inicio` DATETIME(0) NOT NULL,
    `data_fim` DATETIME(0) NOT NULL,
    `limite_voluntarios` INTEGER NOT NULL DEFAULT 20,
    `status` ENUM('agendado', 'finalizado') NOT NULL DEFAULT 'agendado',
    `criado_em` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `uq_eventos_titulo_data_inicio`(`titulo`, `data_inicio`),
    PRIMARY KEY (`id`),
    CONSTRAINT `chk_eventos_limite_voluntarios` CHECK (`limite_voluntarios` > 0)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `evento_voluntarios` (
    `evento_id` INTEGER NOT NULL,
    `usuario_id` INTEGER NOT NULL,
    `inscrito_em` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    PRIMARY KEY (`evento_id`, `usuario_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `evento_voluntarios`
    ADD CONSTRAINT `fk_evento_voluntarios_evento`
    FOREIGN KEY (`evento_id`) REFERENCES `eventos`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `evento_voluntarios`
    ADD CONSTRAINT `fk_evento_voluntarios_usuario`
    FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;
