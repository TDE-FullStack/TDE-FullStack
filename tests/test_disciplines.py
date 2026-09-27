import pytest
from app import db
from app.models.usuario import Usuario
from app.models.curso import Curso
from app.models.disciplina import Disciplina


def create_user(nome, email, senha, tipo):
    user = Usuario(nome=nome, email=email, tipo=tipo)
    user.set_password(senha)
    db.session.add(user)
    db.session.commit()
    return user


def get_token(client, email, senha):
    response = client.post('/api/login', json={'email': email, 'senha': senha})
    assert response.status_code == 200
    return response.json['access_token']


@pytest.fixture
def admin_token(app, client):
    with app.app_context():
        create_user('admin', 'admin@example.com', 'admin123', 'admin')
    return get_token(client, 'admin@example.com', 'admin123')


@pytest.fixture
def user_token(app, client):
    with app.app_context():
        create_user('user', 'user@example.com', 'user123', 'autor')
    return get_token(client, 'user@example.com', 'user123')


@pytest.fixture
def course_id(app):
    with app.app_context():
        course = Curso(nome='Curso Base', formato_aula='EAD')
        db.session.add(course)
        db.session.commit()
        return course.id


def auth(token):
    return {'Authorization': f'Bearer {token}'}


def test_list_disciplines_is_public(client, admin_token):
    response = client.get('/api/disciplines')
    assert response.status_code == 200
    data = response.get_json()
    assert set(data) >= {'items', 'total', 'page', 'size', 'pages'}


def test_create_and_list_disciplines(client, admin_token, course_id):
    payload = {'nome': 'Algoritmos', 'descricao': 'Logica', 'carga_horaria': 60, 'turno': 'Noturno', 'curso_id': course_id}
    response = client.post('/api/disciplines', json=payload, headers=auth(admin_token))
    assert response.status_code == 201
    assert 'id' in response.get_json()

    response = client.get('/api/disciplines', headers=auth(admin_token))
    assert response.status_code == 200
    data = response.get_json()
    assert set(data) >= {'items', 'total', 'page', 'size', 'pages'}
    assert data['total'] == 1
    assert data['items'][0]['nome'] == 'Algoritmos'


def test_create_discipline_forbidden_for_regular_user(client, user_token, course_id):
    payload = {'nome': 'Disc', 'carga_horaria': 60, 'turno': 'Noturno', 'curso_id': course_id}
    response = client.post('/api/disciplines', json=payload, headers=auth(user_token))
    assert response.status_code == 403


def test_create_discipline_invalid_payload(client, admin_token, course_id):
    response = client.post(
        '/api/disciplines',
        json={'nome': '', 'carga_horaria': -1, 'turno': 'Manha', 'curso_id': course_id},
        headers=auth(admin_token),
    )
    assert response.status_code == 400
    assert 'error' in response.get_json()

    response = client.post(
        '/api/disciplines',
        json={'nome': 'Disc', 'carga_horaria': 60, 'turno': 'Noturno', 'curso_id': 9999},
        headers=auth(admin_token),
    )
    assert response.status_code == 400


def test_get_discipline_by_id(client, admin_token, course_id):
    with client.application.app_context():
        discipline = Disciplina(nome='Disc', carga_horaria=60, turno='Noturno', curso_id=course_id)
        db.session.add(discipline)
        db.session.commit()
        discipline_id = discipline.id

    response = client.get(f'/api/disciplines/{discipline_id}', headers=auth(admin_token))
    assert response.status_code == 200
    assert response.get_json()['nome'] == 'Disc'

    response = client.get('/api/disciplines/9999', headers=auth(admin_token))
    assert response.status_code == 404


def test_get_disciplines_by_course(client, admin_token, course_id):
    with client.application.app_context():
        db.session.add(Disciplina(nome='D1', carga_horaria=60, turno='Noturno', curso_id=course_id))
        db.session.add(Disciplina(nome='D2', carga_horaria=30, turno='Vespertino', curso_id=course_id))
        db.session.commit()

    response = client.get(f'/api/courses/{course_id}/disciplines', headers=auth(admin_token))
    assert response.status_code == 200
    data = response.get_json()
    assert isinstance(data, dict)
    assert set(data) >= {'items', 'total', 'page', 'size', 'pages'}
    assert data['total'] == 2
    assert len(data['items']) == 2

    response = client.get('/api/courses/9999/disciplines', headers=auth(admin_token))
    assert response.status_code == 404


def test_update_discipline(client, admin_token, user_token, course_id):
    with client.application.app_context():
        discipline = Disciplina(nome='Antiga', carga_horaria=60, turno='Noturno', curso_id=course_id)
        db.session.add(discipline)
        db.session.commit()
        discipline_id = discipline.id

    response = client.put(f'/api/disciplines/{discipline_id}', json={'nome': 'Nova'}, headers=auth(user_token))
    assert response.status_code == 403

    response = client.put(f'/api/disciplines/{discipline_id}', json={'nome': 'Nova'}, headers=auth(admin_token))
    assert response.status_code == 200

    response = client.get(f'/api/disciplines/{discipline_id}', headers=auth(admin_token))
    assert response.get_json()['nome'] == 'Nova'

    response = client.put(f'/api/disciplines/{discipline_id}', json={'turno': 'Manha'}, headers=auth(admin_token))
    assert response.status_code == 400

    response = client.put(
        f'/api/disciplines/{discipline_id}',
        json={'nome': 'x' * 256},
        headers=auth(admin_token),
    )
    assert response.status_code == 400
    assert 'error' in response.get_json()


def test_delete_discipline_only_admin(client, admin_token, user_token, course_id):
    with client.application.app_context():
        discipline = Disciplina(nome='Deletavel', carga_horaria=60, turno='Noturno', curso_id=course_id)
        db.session.add(discipline)
        db.session.commit()
        discipline_id = discipline.id

    response = client.delete(f'/api/disciplines/{discipline_id}', headers=auth(user_token))
    assert response.status_code == 403

    response = client.delete(f'/api/disciplines/{discipline_id}', headers=auth(admin_token))
    assert response.status_code == 204

    response = client.get(f'/api/disciplines/{discipline_id}', headers=auth(admin_token))
    assert response.status_code == 404


def test_disciplines_pagination_metadata(client, admin_token, course_id):
    with client.application.app_context():
        for i in range(5):
            db.session.add(Disciplina(nome=f'Disc {i}', carga_horaria=60, turno='Noturno', curso_id=course_id))
        db.session.commit()

    response = client.get('/api/disciplines?page=1&size=2', headers=auth(admin_token))
    assert response.status_code == 200
    data = response.get_json()
    assert set(data) >= {'items', 'total', 'page', 'size', 'pages'}
    assert data['total'] == 5
    assert data['page'] == 1
    assert data['size'] == 2
    assert data['pages'] == 3
    assert len(data['items']) == 2