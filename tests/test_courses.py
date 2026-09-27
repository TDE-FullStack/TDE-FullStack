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


def auth(token):
    return {'Authorization': f'Bearer {token}'}


def test_list_courses_is_public(client, admin_token):
    response = client.get('/api/courses')
    assert response.status_code == 200
    data = response.get_json()
    assert set(data) >= {'items', 'total', 'page', 'size', 'pages'}


def test_create_and_list_courses(client, admin_token):
    payload = {'nome': 'Engenharia', 'descricao': 'Curso de engenharia', 'formato_aula': 'presencial'}
    response = client.post('/api/courses', json=payload, headers=auth(admin_token))
    assert response.status_code == 201
    assert 'id' in response.get_json()

    response = client.get('/api/courses', headers=auth(admin_token))
    assert response.status_code == 200
    data = response.get_json()
    assert set(data) >= {'items', 'total', 'page', 'size', 'pages'}
    assert data['total'] == 1
    assert data['items'][0]['nome'] == 'Engenharia'


def test_create_course_forbidden_for_regular_user(client, user_token):
    payload = {'nome': 'Curso', 'formato_aula': 'EAD'}
    response = client.post('/api/courses', json=payload, headers=auth(user_token))
    assert response.status_code == 403


def test_create_course_invalid_payload(client, admin_token):
    response = client.post('/api/courses', json={'nome': '', 'formato_aula': 'invalido'}, headers=auth(admin_token))
    assert response.status_code == 400
    assert 'error' in response.get_json()


def test_get_course_by_id(client, admin_token):
    with client.application.app_context():
        course = Curso(nome='Curso X', formato_aula='EAD')
        db.session.add(course)
        db.session.commit()
        course_id = course.id

    response = client.get(f'/api/courses/{course_id}', headers=auth(admin_token))
    assert response.status_code == 200
    assert response.get_json()['nome'] == 'Curso X'

    response = client.get('/api/courses/9999', headers=auth(admin_token))
    assert response.status_code == 404


def test_update_course(client, admin_token, user_token):
    with client.application.app_context():
        course = Curso(nome='Antigo', formato_aula='EAD')
        db.session.add(course)
        db.session.commit()
        course_id = course.id

    response = client.put(f'/api/courses/{course_id}', json={'nome': 'Novo'}, headers=auth(user_token))
    assert response.status_code == 403

    response = client.put(f'/api/courses/{course_id}', json={'nome': 'Novo'}, headers=auth(admin_token))
    assert response.status_code == 200

    response = client.get(f'/api/courses/{course_id}', headers=auth(admin_token))
    assert response.get_json()['nome'] == 'Novo'

    response = client.put(f'/api/courses/{course_id}', json={'formato_aula': 'invalido'}, headers=auth(admin_token))
    assert response.status_code == 400


def test_delete_course_only_admin(client, admin_token, user_token):
    with client.application.app_context():
        course = Curso(nome='Deletavel', formato_aula='EAD')
        db.session.add(course)
        db.session.commit()
        course_id = course.id

    response = client.delete(f'/api/courses/{course_id}', headers=auth(user_token))
    assert response.status_code == 403

    response = client.delete(f'/api/courses/{course_id}', headers=auth(admin_token))
    assert response.status_code == 204

    response = client.get(f'/api/courses/{course_id}', headers=auth(admin_token))
    assert response.status_code == 404


def test_delete_course_with_discipline_fails(client, admin_token):
    with client.application.app_context():
        course = Curso(nome='Com disciplina', formato_aula='EAD')
        db.session.add(course)
        db.session.commit()
        discipline = Disciplina(nome='Disc', carga_horaria=60, turno='Noturno', curso_id=course.id)
        db.session.add(discipline)
        db.session.commit()
        course_id = course.id

    response = client.delete(f'/api/courses/{course_id}', headers=auth(admin_token))
    assert response.status_code == 400
    assert 'error' in response.get_json()


def test_courses_pagination_metadata(client, admin_token):
    with client.application.app_context():
        for i in range(5):
            db.session.add(Curso(nome=f'Curso {i}', formato_aula='EAD'))
        db.session.commit()

    response = client.get('/api/courses?page=1&size=2', headers=auth(admin_token))
    assert response.status_code == 200
    data = response.get_json()
    assert set(data) >= {'items', 'total', 'page', 'size', 'pages'}
    assert data['total'] == 5
    assert data['page'] == 1
    assert data['size'] == 2
    assert data['pages'] == 3
    assert len(data['items']) == 2