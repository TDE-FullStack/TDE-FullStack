import math
from datetime import datetime
from sqlalchemy.orm import joinedload, selectinload
from app import db
from app.models.avaliacao import Avaliacao, AvaliacaoQuestao
from app.models.curso import Curso
from app.models.disciplina import Disciplina
from app.models.questao import Questao
from app.models.usuario import Usuario

VALID_TIPOS_AVALIACAO = {
    'AV1', 'AV1-SEGUNDA-CHAMADA', 'AV1-ADAPTADA', 'AV1-ADAPTADA-SEGUNDA-CHAMADA',
    'AV2', 'AV2-SEGUNDA-CHAMADA', 'AV2-ADAPTADA', 'AV2-ADAPTADA-SEGUNDA-CHAMADA',
    'FINAL', 'FINAL-SEGUNDA-CHAMADA', 'FINAL-ADAPTADA', 'FINAL-ADAPTADA-SEGUNDA-CHAMADA'
}


class EvaluationService:
    @staticmethod
    def _parse_int(value):
        if isinstance(value, (bool, float)):
            raise ValueError("Valor inteiro inválido")
        return int(value)

    @staticmethod
    def _parse_float(value):
        if isinstance(value, bool):
            raise ValueError("Valor numérico inválido")
        parsed = float(value)
        if not math.isfinite(parsed):
            raise ValueError("Valor numérico não finito")
        return parsed

    @staticmethod
    def _serialize_avaliacao(av):
        return {
            "id": av.id,
            "curso_id": av.curso_id,
            "disciplina_id": av.disciplina_id,
            "autor_id": av.autor_id,
            "docente": av.autor.nome if av.autor else None,
            "semestre": av.semestre,
            "data_avaliacao": av.data_avaliacao.strftime('%Y-%m-%d'),
            "data_elaboracao": av.data_elaboracao.strftime('%Y-%m-%d'),
            "tipo": av.tipo,
            "valor": av.valor,
            "qtd_multipla_escolha": av.qtd_multipla_escolha,
            "qtd_abertas": av.qtd_abertas,
            "questoes": [
                {
                    "questao_id": aq.questao_id,
                    "valor_questao": aq.valor_questao,
                    "tipo": aq.questao.tipo if aq.questao else None,
                    "descricao": aq.questao.descricao if aq.questao else None
                }
                for aq in av.questoes
            ]
        }

    @staticmethod
    def _validate_and_parse_payload(data, user):
        if not isinstance(data, dict):
            return None, ({"error": "Dados inválidos"}, 400)

        required = (
            'curso_id', 'disciplina_id', 'semestre', 'data_avaliacao',
            'tipo', 'valor', 'qtd_multipla_escolha', 'qtd_abertas', 'questoes'
        )
        if any(field not in data or data[field] is None for field in required):
            return None, ({"error": "Campos obrigatórios em falta"}, 400)

        semestre = data['semestre']
        if isinstance(semestre, (dict, list, bool)) or not str(semestre).strip():
            return None, ({"error": "Semestre inválido"}, 400)

        tipo = data['tipo']
        if not isinstance(tipo, str) or tipo not in VALID_TIPOS_AVALIACAO:
            return None, ({"error": "Tipo de avaliação inválido"}, 400)

        try:
            curso_id = EvaluationService._parse_int(data['curso_id'])
            disciplina_id = EvaluationService._parse_int(data['disciplina_id'])
            valor = EvaluationService._parse_float(data['valor'])
            qtd_me = EvaluationService._parse_int(data['qtd_multipla_escolha'])
            qtd_ab = EvaluationService._parse_int(data['qtd_abertas'])
            data_avaliacao = datetime.strptime(data['data_avaliacao'], '%Y-%m-%d').date()
        except (ValueError, TypeError):
            return None, ({"error": "Formato de valores numéricos ou datas inválido"}, 400)

        if valor <= 0:
            return None, ({"error": "O valor total da avaliação deve ser maior que zero"}, 400)

        if qtd_me < 0 or qtd_ab < 0:
            return None, ({"error": "A quantidade de questões não pode ser negativa"}, 400)

        curso = db.session.get(Curso, curso_id)
        disciplina = db.session.get(Disciplina, disciplina_id)
        if not curso or not disciplina:
            return None, ({"error": "Curso ou disciplina inexistente"}, 404)

        if disciplina.curso_id != curso.id:
            return None, ({"error": "A disciplina informada não pertence ao curso indicado"}, 400)

        if user.tipo != 'admin' and disciplina not in user.disciplinas:
            return None, ({"error": "Autor não associado à disciplina informada"}, 403)

        questoes_data = data['questoes']
        if not isinstance(questoes_data, list):
            return None, ({"error": "A lista de questões associadas é obrigatória"}, 400)

        soma_notas = 0.0
        contagem_me = 0
        contagem_ab = 0
        questoes_vistas = set()
        questoes_para_vincular = []

        for item in questoes_data:
            if not isinstance(item, dict):
                return None, ({"error": "Estrutura de questão associada inválida"}, 400)

            try:
                q_id = EvaluationService._parse_int(item['questao_id'])
                v_q = EvaluationService._parse_float(item['valor_questao'])
            except (KeyError, ValueError, TypeError):
                return None, ({"error": "Identificador ou valor de questão inválido"}, 400)

            if v_q <= 0:
                return None, ({"error": "O valor de cada questão deve ser maior que zero"}, 400)

            if q_id in questoes_vistas:
                return None, ({"error": f"Questão id {q_id} duplicada na mesma avaliação"}, 400)
            questoes_vistas.add(q_id)

            q = db.session.get(Questao, q_id)
            if not q or q.disciplina_id != disciplina.id:
                return None, ({"error": f"Questão id {q_id} não encontrada ou não pertence a esta disciplina"}, 400)

            if q.tipo == 'multipla_escolha':
                contagem_me += 1
            elif q.tipo == 'aberta':
                contagem_ab += 1

            soma_notas += v_q
            questoes_para_vincular.append((q_id, v_q))

        if contagem_me != qtd_me or contagem_ab != qtd_ab:
            return None, ({
                "error": f"Quantidade de questões não confere. Declarado: {qtd_me} ME e {qtd_ab} Abertas. Informado: {contagem_me} ME e {contagem_ab} Abertas."
            }, 400)

        if round(soma_notas, 2) != round(valor, 2):
            return None, ({
                "error": f"A soma das notas das questões ({soma_notas}) deve ser igual ao valor total da avaliação ({valor})"
            }, 400)

        return {
            "curso_id": curso_id,
            "disciplina_id": disciplina_id,
            "semestre": str(semestre).strip(),
            "data_avaliacao": data_avaliacao,
            "tipo": tipo,
            "valor": valor,
            "qtd_me": qtd_me,
            "qtd_ab": qtd_ab,
            "questoes_para_vincular": questoes_para_vincular,
        }, None

    @staticmethod
    def create(data, current_user_id):
        user = db.session.get(Usuario, int(current_user_id))
        if not user or user.tipo != 'autor':
            return {"error": "Apenas utilizadores com perfil autor podem criar avaliações"}, 403

        parsed, error_response = EvaluationService._validate_and_parse_payload(data, user)
        if error_response:
            return error_response

        nova_avaliacao = Avaliacao(
            curso_id=parsed["curso_id"],
            disciplina_id=parsed["disciplina_id"],
            autor_id=user.id,
            semestre=parsed["semestre"],
            data_avaliacao=parsed["data_avaliacao"],
            tipo=parsed["tipo"],
            valor=parsed["valor"],
            qtd_multipla_escolha=parsed["qtd_me"],
            qtd_abertas=parsed["qtd_ab"]
        )

        for q_id, v_q in parsed["questoes_para_vincular"]:
            nova_avaliacao.questoes.append(AvaliacaoQuestao(questao_id=q_id, valor_questao=v_q))

        db.session.add(nova_avaliacao)
        db.session.commit()
        return {"message": "Avaliação cadastrada com sucesso", "id": nova_avaliacao.id}, 201

    @staticmethod
    def get_by_id(avaliacao_id, current_user_id):
        av = db.session.get(
            Avaliacao,
            avaliacao_id,
            options=[
                joinedload(Avaliacao.autor),
                selectinload(Avaliacao.questoes).selectinload(AvaliacaoQuestao.questao)
            ],
        )
        if not av:
            return {"error": "Avaliação não encontrada"}, 404

        user = db.session.get(Usuario, int(current_user_id))
        if not user or (user.tipo != 'admin' and av.autor_id != user.id):
            return {"error": "Acesso negado"}, 403

        return EvaluationService._serialize_avaliacao(av), 200

    @staticmethod
    def update(avaliacao_id, data, current_user_id):
        av = db.session.get(Avaliacao, avaliacao_id)
        if not av:
            return {"error": "Avaliação não encontrada"}, 404

        user = db.session.get(Usuario, int(current_user_id))
        if not user or (user.tipo != 'admin' and av.autor_id != user.id):
            return {"error": "Apenas o autor ou admin podem alterar a avaliação"}, 403

        parsed, error_response = EvaluationService._validate_and_parse_payload(data, user)
        if error_response:
            return error_response

        av.curso_id = parsed["curso_id"]
        av.disciplina_id = parsed["disciplina_id"]
        av.semestre = parsed["semestre"]
        av.data_avaliacao = parsed["data_avaliacao"]
        av.tipo = parsed["tipo"]
        av.valor = parsed["valor"]
        av.qtd_multipla_escolha = parsed["qtd_me"]
        av.qtd_abertas = parsed["qtd_ab"]
        av.questoes.clear()
        av.questoes.extend(
            AvaliacaoQuestao(questao_id=q_id, valor_questao=v_q)
            for q_id, v_q in parsed["questoes_para_vincular"]
        )
        db.session.commit()
        return {"message": "Avaliação atualizada com sucesso"}, 200

    @staticmethod
    def get_all(current_user_id, page, size, disciplina_id=None):
        user = db.session.get(Usuario, int(current_user_id))
        query = Avaliacao.query.options(
            joinedload(Avaliacao.autor),
            selectinload(Avaliacao.questoes).selectinload(AvaliacaoQuestao.questao)
        )

        if disciplina_id:
            disciplina = db.session.get(Disciplina, disciplina_id)
            if not disciplina:
                return {"error": "Disciplina não encontrada"}, 404
            query = query.filter_by(disciplina_id=disciplina_id)

        if user.tipo != 'admin':
            query = query.filter_by(autor_id=user.id)

        paginated = query.order_by(Avaliacao.id).paginate(page=page, per_page=size, error_out=False)
        return {
            "items": [EvaluationService._serialize_avaliacao(a) for a in paginated.items],
            "total": paginated.total,
            "page": paginated.page,
            "size": paginated.per_page,
            "pages": paginated.pages,
        }, 200

    @staticmethod
    def delete(avaliacao_id, current_user_id):
        av = db.session.get(Avaliacao, avaliacao_id)
        if not av:
            return {"error": "Avaliação não encontrada"}, 404

        user = db.session.get(Usuario, int(current_user_id))
        if not user or (user.tipo != 'admin' and av.autor_id != user.id):
            return {"error": "Apenas o autor ou admin podem remover a avaliação"}, 403

        db.session.delete(av)
        db.session.commit()
        return None, 204