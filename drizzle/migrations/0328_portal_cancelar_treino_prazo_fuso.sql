CREATE OR REPLACE FUNCTION public.fn_cancelar_treino_agendamento(p_agendamento_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _aluno_id uuid;
  _ag treino_agendamentos%ROWTYPE;
  _deadline timestamptz;
  _dentro_prazo boolean;
  _credito_estornado boolean;
BEGIN
  _aluno_id := fn_current_aluno_id();

  SELECT * INTO _ag FROM treino_agendamentos
  WHERE id = p_agendamento_id
  AND aluno_id = _aluno_id
  AND status IN ('agendado', 'confirmado');

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'agendamento_invalido');
  END IF;

  _deadline := ((_ag.data + _ag.horario_inicio) AT TIME ZONE 'America/Sao_Paulo') - interval '1 hour';
  _dentro_prazo := now() < _deadline;
  _credito_estornado := _dentro_prazo AND _ag.credito_debitado;

  IF _dentro_prazo AND _ag.credito_debitado AND _ag.ciclo_id IS NOT NULL THEN
    UPDATE ciclos_credito
    SET creditos_usados = GREATEST(0, creditos_usados - 1)
    WHERE id = _ag.ciclo_id;
  END IF;

  UPDATE treino_agendamentos SET
    status = 'cancelado',
    cancelado_em = now(),
    cancelado_por = 'aluno',
    credito_estornado = _credito_estornado
  WHERE id = p_agendamento_id;

  RETURN jsonb_build_object(
    'ok', true,
    'credito_estornado', _credito_estornado,
    'mensagem', CASE
      WHEN _credito_estornado THEN 'Agendamento cancelado e crédito estornado.'
      WHEN NOT _ag.credito_debitado THEN 'Agendamento cancelado.'
      ELSE 'Agendamento cancelado. Crédito não estornado (cancelamento fora do prazo de 1h).'
    END
  );
END;
$function$;