from sqlalchemy.orm import selectinload
from app import db
from app.models.questao import Questao, OpcaoQuestao
from app.models.disciplina import Disciplina
from app.models.usuario import Usuario
from app.utils import paginate_response

VALID_TIPOS_QUESTAO = {'aberta', 'multipla_escolha'}
VALID_DIFICULDADES = {'facil', 'media', 'dificil'}

class QuestionService:
    @staticmethod
    def _serialize_questao(q):
        data = {
            "id": q.id,
            "tipo": q.tipo,
            "dificuldade": q.dificuldade,
            "descricao": q.descricao,
            "disciplina_id": q.disciplina_id,
            "autor_id": q.autor_id,
        }
        if q.tipo == 'multipla_escolha':
            data["qtd_opcoes"] = len(q.opcoes)
            data["opcoes"] = [
                {"id": op.id, "texto": op.texto, "correta": op.correta}
                for op in q.opcoes
            ]
        return data

    @staticmethod
    def create(data, current_user_id):
        user = db.session.get(Usuario, int(current_user_id))
        if not user or user.tipo != 'autor':
            return {"error": "Apenas usuários com perfil autor podem cadastrar questões"}, 403

        if not isinstance(data, dict):
            return {"error": "Dados inválidos"}, 400

        tipo = data.get('tipo')
        dificuldade = data.get('dificuldade')
        descricao = data.get('descricao')
        disciplina_id = data.get('disciplina_id')

        if tipo not in VALID_TIPOS_QUESTAO:
            return {"error": "tipo deve ser 'aberta' ou 'multipla_escolha'"}, 400
        if dificuldade not in VALID_DIFICULDADES:
            return {"error": "dificuldade deve ser 'facil', 'media' ou 'dificil'"}, 400
        if not isinstance(descricao, str) or not descricao.strip():
            return {"error": "descricao é obrigatória"}, 400
        if not isinstance(disciplina_id, int):
            return {"error": "disciplina_id inválido"}, 400

        disciplina = db.session.get(Disciplina, disciplina_id)
        if not disciplina:
            return {"error": "Disciplina não encontrada"}, 404
        
        if disciplina not in user.disciplinas:
            return {"error": "Autor não está associado a esta disciplina"}, 403

        nova_questao = Questao(
            tipo=tipo,
            dificuldade=dificuldade,
            descricao=descricao.strip(),
            disciplina_id=disciplina_id,
            autor_id=user.id
        )

        if tipo == 'multipla_escolha':
            opcoes_data = data.get('opcoes')
            if not isinstance(opcoes_data, list) or len(opcoes_data) < 2:
                return {"error": "Questão de múltipla escolha deve conter pelo menos 2 opções"}, 400

            qtd_opcoes = data.get('qtd_opcoes')
            if qtd_opcoes is not None:
                if not isinstance(qtd_opcoes, int) or isinstance(qtd_opcoes, bool) or qtd_opcoes != len(opcoes_data):
                    return {"error": "qtd_opcoes deve corresponder à quantidade de opções informadas"}, 400

            corretas = 0
            for op in opcoes_data:
                if not isinstance(op, dict):
                    return {"error": "Estrutura de opção inválida"}, 400
                texto = op.get('texto')
                correta = bool(op.get('correta', False))
                if not isinstance(texto, str) or not texto.strip():
                    return {"error": "Texto da opção não pode ser vazio"}, 400
                if correta:
                    corretas += 1

                nova_opcao = OpcaoQuestao(texto=texto.strip(), correta=correta)
                nova_questao.opcoes.append(nova_opcao)

            if corretas != 1:
                return {"error": "A questão de múltipla escolha deve ter exatamente 1 opção correta"}, 400

        db.session.add(nova_questao)
        db.session.commit()
        return {"message": "Questão criada com sucesso", "id": nova_questao.id}, 201

    @staticmethod
    def get_by_id(question_id, current_user_id):
        q = db.session.get(
            Questao,
            question_id,
            options=[
                selectinload(Questao.opcoes),
                selectinload(Questao.disciplina),
            ],
        )
        if not q:
            return {"error": "Questão não encontrada"}, 404

        user = db.session.get(Usuario, int(current_user_id))
        if not user or (user.tipo != 'admin' and q.disciplina not in user.disciplinas):
            return {"error": "Acesso negado: usuário não associado à disciplina"}, 403

        return QuestionService._serialize_questao(q), 200

    @staticmethod
    def _apply_filters(query, filters=None):
        filters = filters or {}
        tipo = (filters.get('tipo') or '').strip()
        dificuldade = (filters.get('dificuldade') or '').strip()
        search = (filters.get('search') or '').strip()

        if tipo:
            if tipo not in VALID_TIPOS_QUESTAO:
                return None, ({"error": "tipo deve ser 'aberta' ou 'multipla_escolha'"}, 400)
            query = query.filter_by(tipo=tipo)

        if dificuldade:
            if dificuldade not in VALID_DIFICULDADES:
                return None, ({"error": "dificuldade deve ser 'facil', 'media' ou 'dificil'"}, 400)
            query = query.filter_by(dificuldade=dificuldade)

        if search:
            query = query.filter(Questao.descricao.ilike(f"%{search}%"))

        return query, None

    @staticmethod
    def list_questions(current_user_id, page, size, filters=None):
        filters = filters or {}
        user = db.session.get(Usuario, int(current_user_id))
        disciplina_id = filters.get('disciplina_id')

        query = Questao.query.options(selectinload(Questao.opcoes))

        if disciplina_id is not None:
            disciplina = db.session.get(Disciplina, disciplina_id)
            if not disciplina:
                return {"error": "Disciplina não encontrada"}, 404
            if user.tipo != 'admin' and disciplina not in user.disciplinas:
                return {"error": "Acesso negado: usuário não associado à disciplina"}, 403
            query = query.filter_by(disciplina_id=disciplina_id)
        elif user.tipo != 'admin':
            allowed_ids = [d.id for d in user.disciplinas]
            if not allowed_ids:
                return {
                    "items": [],
                    "total": 0,
                    "page": page,
                    "size": size,
                    "pages": 0,
                }, 200
            query = query.filter(Questao.disciplina_id.in_(allowed_ids))

        query, error = QuestionService._apply_filters(query, filters)
        if error:
            return error

        paginated = query.order_by(Questao.id).paginate(page=page, per_page=size, error_out=False)
        return paginate_response(paginated, QuestionService._serialize_questao), 200

    @staticmethod
    def get_by_discipline(disciplina_id, current_user_id, page, size, filters=None):
        user = db.session.get(Usuario, int(current_user_id))
        disciplina = db.session.get(Disciplina, disciplina_id)
        if not disciplina:
            return {"error": "Disciplina não encontrada"}, 404

        if user.tipo != 'admin' and disciplina not in user.disciplinas:
            return {"error": "Acesso negado: usuário não associado à disciplina"}, 403

        query = Questao.query.options(selectinload(Questao.opcoes)).filter_by(disciplina_id=disciplina_id)
        query, error = QuestionService._apply_filters(query, filters)
        if error:
            return error

        paginated = query.order_by(Questao.id).paginate(page=page, per_page=size, error_out=False)
        return paginate_response(paginated, QuestionService._serialize_questao), 200

    @staticmethod
    def update(question_id, data, current_user_id):
        q = db.session.get(Questao, question_id)
        if not q:
            return {"error": "Questão não encontrada"}, 404

        user = db.session.get(Usuario, int(current_user_id))
        if user.tipo != 'admin' and q.autor_id != user.id:
            return {"error": "Apenas o autor ou admin podem alterar a questão"}, 403

        if not isinstance(data, dict):
            return {"error": "Dados inválidos"}, 400

        em_uso = len(q.avaliacoes_associadas) > 0

        if 'disciplina_id' in data:
            disciplina_id = data['disciplina_id']
            if not isinstance(disciplina_id, int):
                return {"error": "disciplina_id inválido"}, 400
            if em_uso and disciplina_id != q.disciplina_id:
                return {"error": "Não é possível alterar a disciplina de uma questão já utilizada em avaliações"}, 400
            disciplina = db.session.get(Disciplina, disciplina_id)
            if not disciplina:
                return {"error": "Disciplina não encontrada"}, 404
            if user.tipo != 'admin' and disciplina not in user.disciplinas:
                return {"error": "Autor não está associado a esta disciplina"}, 403
            q.disciplina_id = disciplina_id

        if 'descricao' in data:
            desc = data['descricao']
            if not isinstance(desc, str) or not desc.strip():
                return {"error": "descricao inválida"}, 400
            q.descricao = desc.strip()

        if 'dificuldade' in data:
            dif = data['dificuldade']
            if dif not in VALID_DIFICULDADES:
                return {"error": "dificuldade inválida"}, 400
            q.dificuldade = dif

        if 'tipo' in data:
            novo_tipo = data['tipo']
            if novo_tipo not in VALID_TIPOS_QUESTAO:
                return {"error": "tipo deve ser 'aberta' ou 'multipla_escolha'"}, 400
            if em_uso and novo_tipo != q.tipo:
                return {"error": "Não é possível alterar o tipo de uma questão já utilizada em avaliações"}, 400
            q.tipo = novo_tipo

        if q.tipo == 'aberta':
            q.opcoes.clear()
        elif q.tipo == 'multipla_escolha':
            if 'opcoes' not in data:
                if len(q.opcoes) < 2:
                    return {"error": "Questão de múltipla escolha deve conter pelo menos 2 opções"}, 400
            else:
                opcoes_data = data.get('opcoes')
                if not isinstance(opcoes_data, list) or len(opcoes_data) < 2:
                    return {"error": "Questão de múltipla escolha deve conter pelo menos 2 opções"}, 400

                qtd_opcoes = data.get('qtd_opcoes')
                if qtd_opcoes is not None:
                    if not isinstance(qtd_opcoes, int) or isinstance(qtd_opcoes, bool) or qtd_opcoes != len(opcoes_data):
                        return {"error": "qtd_opcoes deve corresponder à quantidade de opções informadas"}, 400

                novas_opcoes = []
                corretas = 0
                for op in opcoes_data:
                    if not isinstance(op, dict):
                        return {"error": "Estrutura de opção inválida"}, 400
                    texto = op.get('texto')
                    correta = bool(op.get('correta', False))
                    if not isinstance(texto, str) or not texto.strip():
                        return {"error": "Texto da opção não pode ser vazio"}, 400
                    if correta:
                        corretas += 1
                    novas_opcoes.append(OpcaoQuestao(texto=texto.strip(), correta=correta))

                if corretas != 1:
                    return {"error": "A questão de múltipla escolha deve ter exatamente 1 opção correta"}, 400

                q.opcoes.clear()
                q.opcoes.extend(novas_opcoes)

        db.session.commit()
        return {"message": "Questão atualizada com sucesso"}, 200

    @staticmethod
    def delete(question_id, current_user_id):
        q = db.session.get(Questao, question_id)
        if not q:
            return {"error": "Questão não encontrada"}, 404

        user = db.session.get(Usuario, int(current_user_id))
        if user.tipo != 'admin' and q.autor_id != user.id:
            return {"error": "Apenas o autor ou admin podem remover a questão"}, 403
        
        if len(q.avaliacoes_associadas) > 0:
            return {"error": "Não é possível apagar questão utilizada em avaliações"}, 400

        db.session.delete(q)
        db.session.commit()
        return None, 204