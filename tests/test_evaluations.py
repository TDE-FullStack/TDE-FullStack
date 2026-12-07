import pytest
from app import db
from app.models.curso import Curso
from app.models.disciplina import Disciplina
from app.models.questao import Questao, OpcaoQuestao
from app.models.usuario import Usuario
from tests.helpers import auth

@pytest.fixture
def setup_eval_context(app, regular_user):
    with app.app_context():
        curso = Curso(nome="Engenharia de Software", formato_aula="presencial")
        db.session.add(curso)
        db.session.commit()

        disc = Disciplina(nome="Banco de Dados", carga_horaria=60, turno="Noturno", curso_id=curso.id)
        db.session.add(disc)
        db.session.commit()

        user = db.session.get(Usuario, regular_user.id)
        user.disciplinas.append(disc)

        q1 = Questao(
            tipo="multipla_escolha",
            dificuldade="facil",
            descricao="Comando SQL para deletar registros:",
            disciplina_id=disc.id,
            autor_id=user.id
        )
        q1.opcoes.append(OpcaoQuestao(texto="DELETE", correta=True))
        q1.opcoes.append(OpcaoQuestao(texto="REMOVE", correta=False))

        q2 = Questao(
            tipo="aberta",
            dificuldade="media",
            descricao="Explique chaves primárias e estrangeiras:",
            disciplina_id=disc.id,
            autor_id=user.id
        )

        db.session.add_all([q1, q2])
        db.session.commit()

        return curso.id, disc.id, q1.id, q2.id

def test_create_evaluation_sum_mismatch(client, user_token, setup_eval_context):
    c_id, d_id, q1_id, q2_id = setup_eval_context
    payload = {
        "curso_id": c_id,
        "disciplina_id": d_id,
        "semestre": "2026.2",
        "data_avaliacao": "2026-12-10",
        "tipo": "AV1",
        "valor": 10.0,
        "qtd_multipla_escolha": 1,
        "qtd_abertas": 1,
        "questoes": [
            {"questao_id": q1_id, "valor_questao": 4.0},
            {"questao_id": q2_id, "valor_questao": 4.0}
        ]
    }
    response = client.post('/api/evaluations', json=payload, headers=auth(user_token))
    assert response.status_code == 400
    assert "soma das notas" in response.get_json()["error"]

def test_create_and_get_evaluation_success(client, user_token, setup_eval_context):
    c_id, d_id, q1_id, q2_id = setup_eval_context
    payload = {
        "curso_id": c_id,
        "disciplina_id": d_id,
        "semestre": "2026.2",
        "data_avaliacao": "2026-12-10",
        "tipo": "AV1",
        "valor": 10.0,
        "qtd_multipla_escolha": 1,
        "qtd_abertas": 1,
        "questoes": [
            {"questao_id": q1_id, "valor_questao": 5.0},
            {"questao_id": q2_id, "valor_questao": 5.0}
        ]
    }
    response = client.post('/api/evaluations', json=payload, headers=auth(user_token))
    assert response.status_code == 201
    eval_id = response.get_json()["id"]

    response = client.get(f'/api/evaluations/{eval_id}', headers=auth(user_token))
    assert response.status_code == 200
    data = response.get_json()
    assert data["valor"] == 10.0
    assert data["docente"] == "user"
    assert data["data_elaboracao"] is not None