import pytest
from app import db
from app.models.curso import Curso
from app.models.disciplina import Disciplina
from app.models.usuario import Usuario
from tests.helpers import auth

@pytest.fixture
def setup_question_context(app, regular_user):
    with app.app_context():
        curso = Curso(nome="Computação", formato_aula="presencial")
        db.session.add(curso)
        db.session.commit()

        disc = Disciplina(nome="Estrutura de Dados", carga_horaria=60, turno="Noturno", curso_id=curso.id)
        db.session.add(disc)
        db.session.commit()
        
        user = db.session.get(Usuario, regular_user.id)
        user.disciplinas.append(disc)
        db.session.commit()

        return disc.id

def test_create_question_success(client, user_token, setup_question_context):
    disc_id = setup_question_context
    payload = {
        "tipo": "multipla_escolha",
        "dificuldade": "facil",
        "descricao": "Qual comando SQL é utilizado para remover registros de uma tabela?",
        "disciplina_id": disc_id,
        "opcoes": [
            {"texto": "DROP", "correta": False},
            {"texto": "DELETE", "correta": True},
            {"texto": "REMOVE", "correta": False},
            {"texto": "TRUNCATE TABLE", "correta": False}
        ]
    }
    response = client.post('/api/questions', json=payload, headers=auth(user_token))
    assert response.status_code == 201
    q_id = response.get_json()["id"]

    res_get = client.get(f'/api/questions/{q_id}', headers=auth(user_token))
    assert res_get.status_code == 200
    assert res_get.get_json()["qtd_opcoes"] == 4

def test_create_question_without_discipline_association(client, app, setup_question_context):
    with app.app_context():
        novo_autor = Usuario(nome="Outro Autor", email="outro@teste.com", tipo="autor")
        novo_autor.set_password("123456")
        db.session.add(novo_autor)
        db.session.commit()

    login = client.post('/api/login', json={"email": "outro@teste.com", "senha": "123456"})
    token = login.get_json()['access_token']

    payload = {
        "tipo": "aberta",
        "dificuldade": "media",
        "descricao": "Diferencie chaves primárias (Primary Keys) de chaves estrangeiras (Foreign Keys) em um banco de dados relacional.",
        "disciplina_id": setup_question_context
    }
    response = client.post('/api/questions', json=payload, headers=auth(token))
    assert response.status_code == 403

def test_list_questions_by_discipline(client, user_token, setup_question_context):
    disc_id = setup_question_context
    response = client.get(f'/api/disciplines/{disc_id}/questions', headers=auth(user_token))
    assert response.status_code == 200
    data = response.get_json()
    assert set(data) >= {'items', 'total', 'page', 'size', 'pages'}

def test_get_question_by_id_requires_discipline_association_or_admin(client, app, user_token, admin_token, setup_question_context):
    disc_id = setup_question_context
    create_res = client.post(
        '/api/questions',
        json={
            "tipo": "aberta",
            "dificuldade": "facil",
            "descricao": "Explique o conceito de fila.",
            "disciplina_id": disc_id,
        },
        headers=auth(user_token),
    )
    assert create_res.status_code == 201
    question_id = create_res.get_json()['id']

    with app.app_context():
        outro_autor = Usuario(nome="Outro Autor", email="sem-vinculo@teste.com", tipo="autor")
        outro_autor.set_password("123456")
        db.session.add(outro_autor)
        db.session.commit()

    login = client.post('/api/login', json={"email": "sem-vinculo@teste.com", "senha": "123456"})
    outro_token = login.get_json()['access_token']

    assert client.get(f'/api/questions/{question_id}', headers=auth(outro_token)).status_code == 403
    assert client.get(f'/api/questions/{question_id}', headers=auth(user_token)).status_code == 200
    assert client.get(f'/api/questions/{question_id}', headers=auth(admin_token)).status_code == 200


def test_list_questions_with_server_filters_and_pagination(
    client, app, regular_user, user_token, admin_token, setup_question_context
):
    from app.models.disciplina import Disciplina
    from app.models.questao import Questao

    disc_id = setup_question_context
    with app.app_context():
        disc_ref = db.session.get(Disciplina, disc_id)
        outra_disc = Disciplina(
            nome="Redes",
            carga_horaria=60,
            turno="Noturno",
            curso_id=disc_ref.curso_id,
        )
        db.session.add(outra_disc)
        db.session.commit()
        outra_disc_id = outra_disc.id

        db.session.add_all([
            Questao(
                tipo="aberta",
                dificuldade="facil",
                descricao="Explique índices em SQL",
                disciplina_id=disc_id,
                autor_id=regular_user.id,
            ),
            Questao(
                tipo="aberta",
                dificuldade="dificil",
                descricao="Otimização de planos de execução",
                disciplina_id=disc_id,
                autor_id=regular_user.id,
            ),
            Questao(
                tipo="aberta",
                dificuldade="facil",
                descricao="Protocolo TCP/IP",
                disciplina_id=outra_disc_id,
                autor_id=regular_user.id,
            ),
        ])
        db.session.commit()

    # Autor vê apenas questões das suas disciplinas vinculadas
    res_autor = client.get('/api/questions?page=1&size=10', headers=auth(user_token))
    assert res_autor.status_code == 200
    assert res_autor.get_json()['total'] == 2

    # Filtro por busca textual (case-insensitive) e dificuldade
    res_busca = client.get(
        '/api/questions?search=sql&dificuldade=facil&tipo=aberta',
        headers=auth(user_token),
    )
    assert res_busca.status_code == 200
    data_busca = res_busca.get_json()
    assert data_busca['total'] == 1
    assert 'SQL' in data_busca['items'][0]['descricao']

    # Autor tentando filtrar por disciplina sem vínculo recebe 403
    res_forbidden = client.get(
        f'/api/questions?disciplina_id={outra_disc_id}',
        headers=auth(user_token),
    )
    assert res_forbidden.status_code == 403

    # Admin enxerga todas as disciplinas e consegue filtrar pela outra disciplina
    res_admin = client.get(
        f'/api/questions?disciplina_id={outra_disc_id}',
        headers=auth(admin_token),
    )
    assert res_admin.status_code == 200
    assert res_admin.get_json()['total'] == 1


def test_question_qtd_opcoes_and_update_open_to_mc_validation(client, user_token, setup_question_context):
    disc_id = setup_question_context

    # Rejeita qtd_opcoes divergente da quantidade real de opções
    res_bad_qtd = client.post(
        '/api/questions',
        json={
            "tipo": "multipla_escolha",
            "dificuldade": "facil",
            "descricao": "Questão com qtd_opcoes inválida",
            "disciplina_id": disc_id,
            "qtd_opcoes": 5,
            "opcoes": [
                {"texto": "A", "correta": True},
                {"texto": "B", "correta": False},
            ],
        },
        headers=auth(user_token),
    )
    assert res_bad_qtd.status_code == 400

    # Cria questão aberta
    res_aberta = client.post(
        '/api/questions',
        json={
            "tipo": "aberta",
            "dificuldade": "media",
            "descricao": "Questão aberta inicial",
            "disciplina_id": disc_id,
        },
        headers=auth(user_token),
    )
    assert res_aberta.status_code == 201
    q_id = res_aberta.get_json()["id"]

    # Tentar converter para múltipla escolha sem enviar opções deve retornar 400
    res_put_invalid = client.put(
        f'/api/questions/{q_id}',
        json={"tipo": "multipla_escolha"},
        headers=auth(user_token),
    )
    assert res_put_invalid.status_code == 400
