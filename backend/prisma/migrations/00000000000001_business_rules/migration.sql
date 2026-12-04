CREATE TRIGGER `trg_eventos_antes_inserir`
BEFORE INSERT ON `eventos`
FOR EACH ROW
BEGIN
    IF NEW.data_fim <= NEW.data_inicio THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'A data de termino deve ser posterior ao inicio';
    END IF;
END;

CREATE TRIGGER `trg_eventos_antes_atualizar`
BEFORE UPDATE ON `eventos`
FOR EACH ROW
BEGIN
    IF NEW.data_fim <= NEW.data_inicio THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'A data de termino deve ser posterior ao inicio';
    END IF;
END;

CREATE TRIGGER `trg_evento_voluntarios_antes_inserir`
BEFORE INSERT ON `evento_voluntarios`
FOR EACH ROW
BEGIN
    DECLARE limite INT;
    DECLARE total_inscritos INT;

    SELECT limite_voluntarios
      INTO limite
      FROM eventos
     WHERE id = NEW.evento_id;

    SELECT COUNT(*)
      INTO total_inscritos
      FROM evento_voluntarios
     WHERE evento_id = NEW.evento_id;

    IF total_inscritos >= limite THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'O limite de voluntarios para este evento foi atingido';
    END IF;
END;
