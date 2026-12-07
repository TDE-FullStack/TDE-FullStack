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
    def create(data, current_user_id):
        user = db.session.get(Usuario, int(current_user_id))
        if not user or user.tipo != 'autor':
            return {"error": "Apenas utilizadores com perfil autor podem criar avaliações"}, 403

        if not isinstance(data, dict):
            return {"error": "Dados inválidos"}, 400

        curso_id = data.get('curso_id')
        disciplina_id = data.get('disciplina_id')
        semestre = data.get('semestre')
        data_avaliacao_str = data.get('data_avaliacao')
        tipo = data.get('tipo')
        valor = data.get('valor')
        qtd_me = data.get('qtd_multipla_escolha')
        qtd_ab = data.get('qtd_abertas')
        questoes_data = data.get('questoes')

        if not all([curso_id, disciplina_id, semestre, data_avaliacao_str, tipo, questoes_data is not None]):
            return {"error": "Campos obrigatórios em falta"}, 400

        if tipo not in VALID_TIPOS_AVALIACAO:
            return {"error": "Tipo de avaliação inválido"}, 400

        try:
            valor = float(valor)
            qtd_me = int(qtd_me)
            qtd_ab = int(qtd_ab)
            data_avaliacao = datetime.strptime(data_avaliacao_str, '%Y-%m-%d').date()
        except (ValueError, TypeError):
            return {"error": "Formato de valores numéricos ou datas inválido"}, 400

        curso = db.session.get(Curso, curso_id)
        disciplina = db.session.get(Disciplina, disciplina_id)
        if not curso or not disciplina:
            return {"error": "Curso ou disciplina inexistente"}, 404

        if disciplina.curso_id != curso.id:
            return {"error": "A disciplina informada não pertence ao curso indicado"}, 400

        if disciplina not in user.disciplinas:
            return {"error": "Autor não associado à disciplina informada"}, 403

        if not isinstance(questoes_data, list):
            return {"error": "A lista de questões associadas é obrigatória"}, 400

        soma_notas = 0.0
        contagem_me = 0
        contagem_ab = 0
        questoes_para_vincular = []

        for item in questoes_data:
            if not isinstance(item, dict):
                return {"error": "Estrutura de questão associada inválida"}, 400
            q_id = item.get('questao_id')
            v_q = item.get('valor_questao')

            try:
                v_q = float(v_q)
            except (ValueError, TypeError):
                return {"error": "Valor de questão inválido"}, 400

            q = db.session.get(Questao, q_id)
            if not q or q.disciplina_id != disciplina.id:
                return {"error": f"Questão id {q_id} não encontrada ou não pertence a esta disciplina"}, 400

            if q.tipo == 'multipla_escolha':
                contagem_me += 1
            elif q.tipo == 'aberta':
                contagem_ab += 1

            soma_notas += v_q
            questoes_para_vincular.append((q_id, v_q))

        if contagem_me != qtd_me or contagem_ab != qtd_ab:
            return {
                "error": f"Quantidade de questões não confere. Declarado: {qtd_me} ME e {qtd_ab} Abertas. Informado: {contagem_me} ME e {contagem_ab} Abertas."
            }, 400

        if round(soma_notas, 2) != round(valor, 2):
            return {
                "error": f"A soma das notas das questões ({soma_notas}) deve ser igual ao valor total da avaliação ({valor})"
            }, 400

        nova_avaliacao = Avaliacao(
            curso_id=curso_id,
            disciplina_id=disciplina_id,
            autor_id=user.id,
            semestre=str(semestre).strip(),
            data_avaliacao=data_avaliacao,
            tipo=tipo,
            valor=valor,
            qtd_multipla_escolha=qtd_me,
            qtd_abertas=qtd_ab
        )

        for q_id, v_q in questoes_para_vincular:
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
        if user.tipo != 'admin' and av.autor_id != user.id and av.disciplina not in user.disciplinas:
            return {"error": "Acesso negado"}, 403

        return EvaluationService._serialize_avaliacao(av), 200

    @staticmethod
    def update(avaliacao_id, data, current_user_id):
        av = db.session.get(Avaliacao, avaliacao_id)
        if not av:
            return {"error": "Avaliação não encontrada"}, 404

        user = db.session.get(Usuario, int(current_user_id))
        if user.tipo != 'admin' and av.autor_id != user.id:
            return {"error": "Apenas o autor ou admin podem alterar a avaliação"}, 403
        if not isinstance(data, dict):
            return {"error": "Dados inválidos"}, 400

        required = ('curso_id', 'disciplina_id', 'semestre', 'data_avaliacao',
                    'tipo', 'valor', 'qtd_multipla_escolha', 'qtd_abertas', 'questoes')
        if any(field not in data for field in required):
            return {"error": "Campos obrigatórios em falta"}, 400

        curso_id = data['curso_id']
        disciplina_id = data['disciplina_id']
        tipo = data['tipo']
        if tipo not in VALID_TIPOS_AVALIACAO:
            return {"error": "Tipo de avaliação inválido"}, 400
        try:
            valor = float(data['valor'])
            qtd_me = int(data['qtd_multipla_escolha'])
            qtd_ab = int(data['qtd_abertas'])
            data_avaliacao = datetime.strptime(data['data_avaliacao'], '%Y-%m-%d').date()
        except (ValueError, TypeError):
            return {"error": "Formato de valores numéricos ou datas inválido"}, 400

        curso = db.session.get(Curso, curso_id)
        disciplina = db.session.get(Disciplina, disciplina_id)
        if not curso or not disciplina:
            return {"error": "Curso ou disciplina inexistente"}, 404
        if disciplina.curso_id != curso.id:
            return {"error": "A disciplina informada não pertence ao curso indicado"}, 400
        if user.tipo != 'admin' and disciplina not in user.disciplinas:
            return {"error": "Autor não associado à disciplina informada"}, 403

        questoes_data = data['questoes']
        if not isinstance(questoes_data, list):
            return {"error": "A lista de questões associadas é obrigatória"}, 400
        soma_notas = 0.0
        contagem_me = contagem_ab = 0
        questoes_para_vincular = []
        for item in questoes_data:
            if not isinstance(item, dict):
                return {"error": "Estrutura de questão associada inválida"}, 400
            try:
                q_id = item['questao_id']
                v_q = float(item['valor_questao'])
            except (KeyError, ValueError, TypeError):
                return {"error": "Valor de questão inválido"}, 400
            q = db.session.get(Questao, q_id)
            if not q or q.disciplina_id != disciplina.id:
                return {"error": f"Questão id {q_id} não encontrada ou não pertence a esta disciplina"}, 400
            if q.tipo == 'multipla_escolha':
                contagem_me += 1
            elif q.tipo == 'aberta':
                contagem_ab += 1
            soma_notas += v_q
            questoes_para_vincular.append((q_id, v_q))

        if contagem_me != qtd_me or contagem_ab != qtd_ab:
            return {"error": f"Quantidade de questões não confere. Declarado: {qtd_me} ME e {qtd_ab} Abertas. Informado: {contagem_me} ME e {contagem_ab} Abertas."}, 400
        if round(soma_notas, 2) != round(valor, 2):
            return {"error": f"A soma das notas das questões ({soma_notas}) deve ser igual ao valor total da avaliação ({valor})"}, 400

        av.curso_id = curso_id
        av.disciplina_id = disciplina_id
        av.semestre = str(data['semestre']).strip()
        av.data_avaliacao = data_avaliacao
        av.tipo = tipo
        av.valor = valor
        av.qtd_multipla_escolha = qtd_me
        av.qtd_abertas = qtd_ab
        av.questoes.clear()
        av.questoes.extend(AvaliacaoQuestao(questao_id=q_id, valor_questao=v_q)
                           for q_id, v_q in questoes_para_vincular)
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
        if user.tipo != 'admin' and av.autor_id != user.id:
            return {"error": "Apenas o autor ou admin podem remover a avaliação"}, 403

        db.session.delete(av)
        db.session.commit()
        return None, 204