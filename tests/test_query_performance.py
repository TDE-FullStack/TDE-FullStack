from datetime import date
from sqlalchemy import event
from app import db
from app.models.avaliacao import Avaliacao, AvaliacaoQuestao
from app.models.curso import Curso
from app.models.disciplina import Disciplina
from app.models.questao import Questao, OpcaoQuestao
from app.models.usuario import Usuario
from tests.helpers import auth


def _count_queries(app, fn):
    queries = []

    def listener(conn, cursor, statement, parameters, context, executemany):
        queries.append(statement)

    with app.app_context():
        event.listen(db.engine, 'before_cursor_execute', listener)
        try:
            response = fn()
        finally:
            event.remove(db.engine, 'before_cursor_execute', listener)
    return response, len(queries)


def test_list_questions_and_evaluations_avoid_n_plus_one(client, app, regular_user, user_token, admin_token):
    with app.app_context():
        curso = Curso(nome='Sistemas', formato_aula='presencial')
        db.session.add(curso)
        db.session.commit()

        disc = Disciplina(nome='Engenharia de Software', carga_horaria=60, turno='Noturno', curso_id=curso.id)
        db.session.add(disc)
        db.session.commit()

        user = db.session.get(Usuario, regular_user.id)
        user.cursos.append(curso)
        user.disciplinas.append(disc)

        questoes = []
        for i in range(10):
            q = Questao(
                tipo='multipla_escolha',
                dificuldade='media',
                descricao=f'Questão {i}',
                disciplina_id=disc.id,
                autor_id=user.id,
            )
            q.opcoes.append(OpcaoQuestao(texto='A', correta=True))
            q.opcoes.append(OpcaoQuestao(texto='B', correta=False))
            db.session.add(q)
            questoes.append(q)
        db.session.commit()

        for i in range(5):
            av = Avaliacao(
                curso_id=curso.id,
                disciplina_id=disc.id,
                autor_id=user.id,
                semestre='2026.2',
                data_avaliacao=date(2026, 12, 10),
                tipo='AV1',
                valor=10.0,
                qtd_multipla_escolha=2,
                qtd_abertas=0,
            )
            av.questoes.append(AvaliacaoQuestao(questao_id=questoes[0].id, valor_questao=5.0))
            av.questoes.append(AvaliacaoQuestao(questao_id=questoes[1].id, valor_questao=5.0))
            db.session.add(av)

        for i in range(8):
            extra = Usuario(nome=f'Docente {i}', email=f'doc{i}@example.com', tipo='autor')
            extra.set_password('123456')
            extra.cursos.append(curso)
            extra.disciplinas.append(disc)
            db.session.add(extra)
        db.session.commit()

        disc_id = disc.id

    res_q, count_q = _count_queries(
        app, lambda: client.get(f'/api/disciplines/{disc_id}/questions?page=1&size=10', headers=auth(user_token))
    )
    assert res_q.status_code == 200
    assert len(res_q.get_json()['items']) == 10
    assert count_q <= 6

    res_av, count_av = _count_queries(
        app, lambda: client.get('/api/evaluations?page=1&size=10', headers=auth(user_token))
    )
    assert res_av.status_code == 200
    assert len(res_av.get_json()['items']) == 5
    assert count_av <= 6

    res_u, count_u = _count_queries(
        app, lambda: client.get('/api/users?page=1&size=20', headers=auth(admin_token))
    )
    assert res_u.status_code == 200
    assert len(res_u.get_json()['items']) >= 9
    assert count_u <= 6
